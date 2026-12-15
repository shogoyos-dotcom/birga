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
 *    * loglarga YOZILMAYDI.
 * ===================================================================== */

export const PACKAGE_NAME = 'uz.birga.hamyon';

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

/* Google service account → OAuth2 access token (JWT bearer).
   Kalit muhit o'zgaruvchisidan, kodda EMAS. */
export async function googleToken(): Promise<string> {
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
export async function playGet(token: string, access: string) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
    `${encodeURIComponent(PACKAGE_NAME)}/purchases/subscriptionsv2/tokens/` +
    `${encodeURIComponent(token)}`;
  const res = await fetch(url, { headers: { authorization: `Bearer ${access}` } });
  if (res.status === 404 || res.status === 410) return { gone: true };
  if (!res.ok) throw new Error('play ' + res.status);
  return await res.json();
}

/* Xaridni QABUL QILISH (acknowledge). Play qoidasi: tasdiqlanmagan
   xarid uch kundan keyin AVTOMATIK qaytariladi. Acknowledge FAQAT
   shu yerda — mijozda qilinsa, tekshirilmagan xarid «qabul
   qilingan» bo'lib qolardi. */
export async function playAck(token: string, productId: string, access: string) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
    `${encodeURIComponent(PACKAGE_NAME)}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/` +
    `${encodeURIComponent(token)}:acknowledge`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' },
    body: '{}',
  });
  return res.ok;
}

export async function rpc(fn: string, args: Record<string, unknown>) {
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
export async function acctHash(uid: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('birga-acct:' + uid));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 64);
}


export function playSnapshot(sub: any) {
  const item = Array.isArray(sub.lineItems) && sub.lineItems.length === 1
    ? sub.lineItems[0]
    : null;
  const productId = item?.productId;
  const tier = Object.hasOwn(PRODUCTS, productId) ? PRODUCTS[productId] : null;
  const plan = item?.offerDetails?.basePlanId;
  const state = Object.hasOwn(STATE_MAP, sub.subscriptionState)
    ? STATE_MAP[sub.subscriptionState]
    : null;
  if (!tier || !state || (plan !== `${tier}-monthly` && plan !== `${tier}-yearly`)) {
    return null;
  }
  const expiry = item.expiryTime;
  if (state !== 'pending' && !Number.isFinite(Date.parse(expiry))) return null;
  const linkedToken = sub.linkedPurchaseToken;
  if (linkedToken != null && (typeof linkedToken !== 'string' || !linkedToken.trim() || linkedToken.length > 4096)) {
    return null;
  }
  return { productId, plan, tier, state, expiry, linkedToken: linkedToken ?? null,
    autoRenew: item.autoRenewingPlan?.autoRenewEnabled === true };
}
