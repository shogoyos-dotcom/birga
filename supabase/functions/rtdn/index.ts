import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6.3.0';
import { acctHash, googleToken, PACKAGE_NAME, playAck, playGet, playSnapshot, rpc } from '../_shared/play.ts';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

async function authenticated(req: Request) {
  const audience = Deno.env.get('PLAY_RTDN_AUDIENCE');
  const account = Deno.env.get('PLAY_RTDN_SERVICE_ACCOUNT');
  const bearer = req.headers.get('authorization');
  if (!audience || !account || !bearer?.startsWith('Bearer ')) return false;
  try {
    const { payload } = await jwtVerify(bearer.slice(7), googleKeys, {
      algorithms: ['RS256'],
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
      requiredClaims: ['exp', 'iat', 'iss', 'aud'],
    });
    return payload.email_verified === true && payload.email === account;
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  if (!await authenticated(req)) return new Response(null, { status: 401 });
  let message, payload;
  try {
    message = (await req.json()).message;
    payload = JSON.parse(atob(message.data));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (payload?.packageName !== PACKAGE_NAME || typeof message.messageId !== 'string') {
    return new Response(null, { status: 400 });
  }
  const notification = payload.subscriptionNotification;
  if (!notification) return new Response(null, { status: 204 });
  const token = notification.purchaseToken;
  const eventTime = Number(payload.eventTimeMillis);
  if (typeof token !== 'string' || !token || token.length > 4096 ||
      !Number.isFinite(eventTime) || Math.abs(eventTime) > 8640000000000000) {
    return new Response(null, { status: 400 });
  }
  try {
    const pending = await rpc('rtdn_enqueue', {
      p_message_id: message.messageId,
      p_token: token,
      p_product: null,
      p_type: Number(notification.notificationType),
      p_event_at: new Date(eventTime).toISOString(),
      p_payload: {},
    });
    if (!pending && !await rpc('rtdn_pending', { p_message_id: message.messageId })) {
      return new Response(null, { status: 204 });
    }
    const owner = await rpc('rtdn_owner', { p_message_id: message.messageId });
    const access = await googleToken();
    const sub = await playGet(token, access);
    const snapshot = sub.gone ? null : playSnapshot(sub);
    if (!sub.gone && !snapshot) return new Response(null, { status: 503 });
    const state = snapshot?.state ?? 'expired';
    let ack: boolean | null = null;
    if (owner && snapshot && ['active', 'grace', 'cancelled'].includes(state)) {
      ack = sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
      if (!ack) {
        if (sub.externalAccountIdentifiers?.obfuscatedExternalAccountId !== await acctHash(owner)) {
          return new Response(null, { status: 503 });
        }
        ack = await playAck(token, snapshot.productId, access);
        if (!ack) return new Response(null, { status: 503 });
      }
    }
    await rpc('rtdn_complete', {
      p_message_id: message.messageId,
      p_state: state,
      p_paid_until: snapshot?.expiry ?? null,
      p_auto_renew: snapshot?.autoRenew ?? false,
      p_tier: snapshot?.tier ?? null,
      p_ack: ack,
    });
    return new Response(null, { status: 204 });
  } catch {
    console.warn('RTDN processing failed');
    return new Response(null, { status: 503 });
  }
});
