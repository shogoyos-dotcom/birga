import { acctHash, googleToken, playAck, playGet, playSnapshot, rpc } from '../_shared/play.ts';

async function sessionUser(req: Request): Promise<string | null> {
  const bearer = req.headers.get('authorization');
  if (!bearer?.startsWith('Bearer ')) return null;
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !key) throw new Error('auth config');
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, authorization: bearer },
  });
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error('auth unavailable');
  const user = await res.json();
  return typeof user.id === 'string' && !user.is_anonymous ? user.id : null;
}

const cors = {
  'access-control-allow-origin': 'https://localhost',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const response = await verifyPurchase(req);
  for (const [key, value] of Object.entries(cors)) response.headers.set(key, value);
  return response;
});

async function verifyPurchase(req: Request): Promise<Response> {
  try {
    if (req.method !== 'POST') return new Response(null, { status: 405 });
    const uid = await sessionUser(req);
    if (!uid) return new Response(null, { status: 401 });
    const body = await req.json().catch(() => null);
    const token = body?.token;
    if (typeof token !== 'string' || !token || token.length > 4096) {
      return new Response(null, { status: 400 });
    }

    const access = await googleToken();
    // Order concurrent results by the start of the Play read, not response arrival.
    const observedAt = new Date().toISOString();
    const sub = await playGet(token, access);

    /* 404 — token umuman yo'q (soxta yoki boshqa ilovaniki) */
    if ((sub as { gone?: boolean }).gone) {
      return new Response(JSON.stringify({ ok: false, reason: 'not_found' }), { status: 200 });
    }

    /* 1) PAKET NOMI — javobdagi `lineItems` bizning mahsulotimizmi */
    const snapshot = playSnapshot(sub);
    if (!snapshot) return Response.json({ ok: false, reason: 'purchase' });
    const { productId, plan, tier, state, expiry, autoRenew } = snapshot;
    if (sub.externalAccountIdentifiers?.obfuscatedExternalAccountId !== await acctHash(uid)) {
      return Response.json({ ok: false, reason: 'account' });
    }
    const claimed = await rpc('claim_play_token', {
      p_token: token, p_user: uid, p_product: productId, p_plan: plan,
    });
    if (claimed !== true) return Response.json({ ok: false, reason: 'account' });
    if (state === 'pending') return Response.json({ ok: true, state });

    let ack = sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
    if (!ack && ['active', 'grace', 'cancelled'].includes(state)) {
      ack = await playAck(token, productId, access);
      if (!ack) return Response.json({ ok: false }, { status: 503 });
    }

    /* 5) HOLATNI QO'LLASH — `event_at` bilan, ya'ni eski hodisa
       yangisini bosib ketmaydi */
    const applied = await rpc('apply_sub_event', {
      p_user: uid,
      p_token: token,
      p_state: state,
      p_tier: tier,
      p_paid_until: expiry,
      p_auto_renew: autoRenew,
      p_event_at: observedAt,
      p_linked_token: snapshot.linkedToken,
      p_ack: ack,
    });

    return Response.json({ ok: applied === true, state, tier });
  } catch {
    console.warn('Purchase verification failed');
    /* 5xx — Supabase/Play qayta urinishi uchun */
    return new Response(JSON.stringify({ ok: false }), { status: 503 });
  }
}
