/* =====================================================================
 *  PHASE 04.2 — RTDN (Real-time Developer Notifications)
 * =====================================================================
 *  ⚠️ ISHGA TUSHIRILMAGAN. Joylash — `PLAY-BILLING-SETUP.md` ▸ 5.3.
 *
 *  Google Play obuna o'zgarganda Pub/Sub orqali xabar yuboradi.
 *  IKKI QOIDA, ikkalasi ham Google ning o'z hujjatida yozilgan:
 *
 *  1. XABARNING O'ZIGA ISHONMANG. RTDN «to'liq ma'lumot bermaydi»
 *     (Google ning so'zi), shuning uchun u faqat SIGNAL: kelgandan
 *     keyin BARIBIR `subscriptionsv2.get` chaqiriladi va holat
 *     o'sha javobdan olinadi.
 *  2. TAKRORLANADI va NOTO'G'RI TARTIBDA KELADI. Pub/Sub «kamida
 *     bir marta» yetkazadi, ya'ni bitta xabar bir necha marta
 *     kelishi va kechikkani yangisidan KEYIN tushishi mumkin.
 *
 *  Shuning uchun:
 *    * `message_id` — PRIMARY KEY (`rtdn_events`), takroriy xabar
 *      ikkinchi marta ISHLANMAYDI;
 *    * holat `apply_sub_event(... p_event_at ...)` orqali qo'llanadi
 *      va u eski hodisani RAD ETADI.
 * ===================================================================== */

/* Google ning SubscriptionNotificationType qiymatlari.
   Manba: developer.android.com/google/play/billing/rtdn-reference
   (14, 15, 16 — ro'yxatda yo'q). */
const NOTIFY: Record<number, string> = {
  1: 'SUBSCRIPTION_RECOVERED',
  2: 'SUBSCRIPTION_RENEWED',
  3: 'SUBSCRIPTION_CANCELED',
  4: 'SUBSCRIPTION_PURCHASED',
  5: 'SUBSCRIPTION_ON_HOLD',
  6: 'SUBSCRIPTION_IN_GRACE_PERIOD',
  7: 'SUBSCRIPTION_RESTARTED',
  8: 'SUBSCRIPTION_PRICE_CHANGE_CONFIRMED',   /* DEPRECATED */
  9: 'SUBSCRIPTION_DEFERRED',
  10: 'SUBSCRIPTION_PAUSED',
  11: 'SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED',
  12: 'SUBSCRIPTION_REVOKED',
  13: 'SUBSCRIPTION_EXPIRED',
  17: 'SUBSCRIPTION_ITEMS_CHANGED',
  18: 'SUBSCRIPTION_CANCELLATION_SCHEDULED',
  19: 'SUBSCRIPTION_PRICE_CHANGE_UPDATED',
  20: 'SUBSCRIPTION_PENDING_PURCHASE_CANCELED',
  21: 'SUBSCRIPTION_PLAN_TRANSITION_UPDATED',
  22: 'SUBSCRIPTION_PRICE_STEP_UP_CONSENT_UPDATED',
};

/* `REVOKED` — pul qaytarildi va huquq DARHOL olinadi. Qolganlari
   uchun holatni Play API ning o'zi aytadi. */
const IMMEDIATE: Record<number, string> = {
  12: 'revoked',
};

function fp(t: string) { return t ? t.slice(0, 6) + '…' + String(t.length) : '-'; }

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

Deno.serve(async (req) => {
  try {
    /* Pub/Sub push: {message:{data: <base64>, messageId, publishTime}} */
    const body = await req.json();
    const m = body.message || {};
    const messageId = String(m.messageId || m.message_id || '');
    if (!messageId) return new Response('no messageId', { status: 400 });

    const raw = m.data ? atob(String(m.data)) : '{}';
    const payload = JSON.parse(raw);
    const sn = payload.subscriptionNotification || {};
    const token = String(sn.purchaseToken || '');
    const type = Number(sn.notificationType || 0);

    /* IDEMPOTENT: takroriy `messageId` ikkinchi marta ishlanmaydi.
       `rtdn_enqueue` `false` qaytarsa — bu xabarni allaqachon
       ko'rganmiz, Pub/Sub ga 200 beramiz va chiqamiz. */
    const fresh = await rpc('rtdn_enqueue', {
      p_message_id: messageId,
      p_token: token || null,
      p_product: sn.subscriptionId || null,
      p_type: type,
      p_event_at: m.publishTime || new Date().toISOString(),
      p_payload: payload,
    });
    if (fresh === false) {
      console.log(JSON.stringify({ msg: 'takroriy RTDN', messageId }));
      return new Response('dup', { status: 200 });
    }

    /* `REVOKED` — huquq darhol olinadi, Play API javobini
       kutmasdan. Qolgan hamma holat uchun HAQIQIY holat
       `verify-purchase` dan keladi. */
    const now = m.publishTime || new Date().toISOString();
    if (IMMEDIATE[type] && token) {
      /* Egasini `purchase_tokens` dan topadi. Noma'lum token bilan
         boshqa odamning huquqini o'zgartirib bo'lmaydi. */
      await rpc('apply_sub_event_by_token', {
        p_token: token, p_state: IMMEDIATE[type], p_event_at: now,
      }).catch(() => {});
    }

    console.log(JSON.stringify({
      msg: 'RTDN', type, name: NOTIFY[type] || 'UNKNOWN', fp: fp(token),
    }));

    /* 200 — Pub/Sub xabarni o'chiradi. Xato bo'lsa 5xx qaytaramiz
       va Google QAYTA yuboradi (navbat `rtdn_events` da qoladi). */
    return new Response('ok', { status: 200 });
  } catch (e) {
    console.log(JSON.stringify({ msg: 'RTDN xato', kind: (e as Error).message.slice(0, 40) }));
    return new Response('retry', { status: 503 });
  }
});
