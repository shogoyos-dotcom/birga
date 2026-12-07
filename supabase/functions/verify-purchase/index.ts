/* =====================================================================
 *  PHASE 04.2 — XARIDNI TEKSHIRISH (Supabase Edge Function)
 * =====================================================================
 *  ⚠️ BU FUNKSIYA ISHGA TUSHIRILMAGAN. Kod arxitektura sifatida
 *     yoziladi; joylash qadamlari `PLAY-BILLING-SETUP.md` ▸ 5 da.
 *     Haqiqiy to'lov FAOLLASHTIRILMAGAN.
 *
 *  NIMA UCHUN SERVERDA
 *  -------------------
 *  Telefondagi javobga ishonib tarif ochib bo'lmaydi: uni
 *  o'zgartirish mumkin. Shuning uchun zanjir shunday:
 *
 *    ilova  →  purchaseToken  →  purchase_submit()  (state='pending')
 *                                      ↓
 *                          SHU FUNKSIYA (service_role)
 *                                      ↓
 *                 Google Play Developer API: subscriptionsv2.get
 *                                      ↓
 *                   apply_sub_event()  →  huquq OCHILADI
 *
 *  MAXFIY MA'LUMOT
 *  ---------------
 *  Service account kaliti va `SUPABASE_SERVICE_ROLE_KEY` FAQAT
 *  Edge Function ning muhit o'zgaruvchilarida turadi. Ular:
 *    * frontendga TUSHMAYDI (ilova faqat `purchase_submit` ni biladi);
 *    * APK ga TUSHMAYDI;
 *    * loglarga YOZILMAYDI — pastdagi `safeLog()` ga qarang.
 * ===================================================================== */

const PACKAGE_NAME = 'uz.birga.hamyon';

/* Qabul qilinadigan mahsulotlar — qotirilgan ro'yxat. Boshqa
   product id bilan kelgan token RAD ETILADI. */
const PRODUCTS: Record<string, 'premium' | 'business'> = {
  birga_premium: 'premium',
  birga_business: 'business',
};

/* Play Developer API ning obuna holati → bizning holat.
   `SubscriptionState` qiymatlari subscriptionsv2 javobidan. */
const STATE_MAP: Record<string, string> = {
  SUBSCRIPTION_STATE_ACTIVE: 'active',
  SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'grace',
  SUBSCRIPTION_STATE_ON_HOLD: 'hold',
  SUBSCRIPTION_STATE_PAUSED: 'paused',
  SUBSCRIPTION_STATE_CANCELED: 'cancelled',
  SUBSCRIPTION_STATE_EXPIRED: 'expired',
  SUBSCRIPTION_STATE_PENDING: 'pending',
  SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED: 'expired',
  SUBSCRIPTION_STATE_UNSPECIFIED: 'pending',
};

/* MAXFIY MA'LUMOT LOGGA TUSHMASIN. `purchaseToken` ning o'zi ham
   maxfiy: uni bilgan odam xaridni boshqa hisobga bog'lashga
   urinishi mumkin. Shuning uchun faqat qisqa barmoq izi. */
function fp(token: string): string {
  return token ? token.slice(0, 6) + '…' + String(token.length) : '-';
}
function safeLog(msg: string, extra?: Record<string, unknown>) {
  const clean: Record<string, unknown> = {};
  for (const k of Object.keys(extra || {})) {
    if (/token|key|secret|password|authorization/i.test(k)) continue;
    clean[k] = (extra as Record<string, unknown>)[k];
  }
  console.log(JSON.stringify({ msg, ...clean }));
}

/* Google service account → OAuth2 access token (JWT bearer).
   Kalit muhit o'zgaruvchisidan, kodda EMAS. */
async function googleToken(): Promise<string> {
  const raw = Deno.env.get('PLAY_SERVICE_ACCOUNT_JSON');
  if (!raw) throw new Error('PLAY_SERVICE_ACCOUNT_JSON yo‘q');
  const sa = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  };
  const b64 = (o: unknown) =>
    btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unsigned = `${b64(header)}.${b64(claim)}`;

  const pem = String(sa.private_key).replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    'pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${sigB64}`,
    }),
  });
  if (!res.ok) throw new Error('oauth ' + res.status);
  const j = await res.json();
  return j.access_token;
}

/* purchases.subscriptionsv2.get — xaridning HAQIQIY holati */
async function playGet(token: string, access: string) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
    `${encodeURIComponent(PACKAGE_NAME)}/purchases/subscriptionsv2/tokens/` +
    `${encodeURIComponent(token)}`;
  const res = await fetch(url, { headers: { authorization: `Bearer ${access}` } });
  if (res.status === 404) return { gone: true };
  if (!res.ok) throw new Error('play ' + res.status);
  return await res.json();
}

/* Xaridni QABUL QILISH (acknowledge). Play qoidasi: tasdiqlanmagan
   xarid uch kundan keyin AVTOMATIK qaytariladi. Acknowledge FAQAT
   shu yerda — mijozda qilinsa, tekshirilmagan xarid «qabul
   qilingan» bo'lib qolardi. */
async function playAck(token: string, access: string) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
    `${encodeURIComponent(PACKAGE_NAME)}/purchases/subscriptions/tokens/` +
    `${encodeURIComponent(token)}:acknowledge`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' },
    body: '{}',
  });
  /* 400 «already acknowledged» — xato emas */
  return res.ok || res.status === 400;
}

async function rpc(fn: string, args: Record<string, unknown>) {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('supabase env yo‘q');
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`rpc ${fn} ${res.status}`);
  return await res.json();
}

/* `obfuscatedExternalAccountId` — ilova yuborgan uid ning SHA-256 i.
   Server ham shuni hisoblaydi va solishtiradi: BOSHQA odamning
   xaridini o'zlashtirib bo'lmaydi. */
async function acctHash(uid: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('birga-acct:' + uid));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 64);
}

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const token = String(body.token || '');
    const uid = String(body.user_id || '');
    if (!token || !uid) return new Response('bad request', { status: 400 });

    const access = await googleToken();
    const sub = await playGet(token, access);

    /* 404 — token umuman yo'q (soxta yoki boshqa ilovaniki) */
    if ((sub as { gone?: boolean }).gone) {
      safeLog('token topilmadi', { fp: fp(token) });
      return new Response(JSON.stringify({ ok: false, reason: 'not_found' }), { status: 200 });
    }

    /* 1) PAKET NOMI — javobdagi `lineItems` bizning mahsulotimizmi */
    const items = (sub.lineItems || []) as Array<Record<string, string>>;
    const productId = items.length ? items[0].productId : '';
    const tier = PRODUCTS[productId];
    if (!tier) {
      safeLog('begona mahsulot', { fp: fp(token), productId });
      return new Response(JSON.stringify({ ok: false, reason: 'product' }), { status: 200 });
    }

    /* 2) HISOB — xarid shu foydalanuvchiniki ekanini tekshiramiz */
    const want = await acctHash(uid);
    const got = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId || '';
    if (got && got !== want) {
      safeLog('begona hisob', { fp: fp(token) });
      return new Response(JSON.stringify({ ok: false, reason: 'account' }), { status: 200 });
    }

    /* 3) HOLAT va to'langan muddat — Google ning javobidan */
    const state = STATE_MAP[String(sub.subscriptionState || '')] || 'pending';
    const expiry = items.length ? items[0].expiryTime : null;
    const autoRenew = !!(items.length && items[0].autoRenewingPlan?.autoRenewEnabled);
    /* Qaytarilgan (refund) — alohida maydon */
    const refunded = !!sub.canceledStateContext?.systemInitiatedCancellation ||
      String(sub.acknowledgementState || '') === 'ACKNOWLEDGEMENT_STATE_PENDING' && state === 'expired';

    /* 4) ACKNOWLEDGE — faqat haqiqatan faol xaridda */
    let ack = false;
    if (state === 'active' || state === 'grace') ack = await playAck(token, access);

    /* 5) HOLATNI QO'LLASH — `event_at` bilan, ya'ni eski hodisa
       yangisini bosib ketmaydi */
    await rpc('apply_sub_event', {
      p_user: uid,
      p_token: token,
      p_state: refunded ? 'refunded' : state,
      p_tier: tier,
      p_paid_until: expiry,
      p_auto_renew: autoRenew,
      p_event_at: new Date().toISOString(),
      p_ack: ack,
    });

    safeLog('tekshirildi', { fp: fp(token), state, tier });
    return new Response(JSON.stringify({ ok: true, state, tier }), { status: 200 });
  } catch (e) {
    /* XATO MATNIDA token bo'lishi mumkin — faqat turini yozamiz */
    safeLog('xato', { kind: (e as Error).message.slice(0, 40) });
    /* 5xx — Supabase/Play qayta urinishi uchun */
    return new Response(JSON.stringify({ ok: false }), { status: 503 });
  }
});
