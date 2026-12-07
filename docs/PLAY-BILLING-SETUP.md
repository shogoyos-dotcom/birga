# Google Play Billing — sozlash qo‘llanmasi

> **Hozir HECH NARSA ULANMAGAN.** `BILLING_ON = false`, Edge
> Function lar joylashtirilmagan, Play Console da mahsulot
> yaratilmagan. Bu hujjat — **qadamlar ro‘yxati**, bajarilgan ish
> hisoboti emas. Har bir qadam foydalanuvchining **o‘z qarori**
> bilan bajariladi.

## 0. Nima tayyor, nima yo‘q

| Qism | Holat |
|---|---|
| `BILL` adapteri (`src/index.html`) | ✅ yozilgan, **o‘chiq** |
| Product ID va base plan ID (markazlashgan) | ✅ `PLAY_PRODUCTS` |
| Server sxemasi (`schema-04-2-billing.sql`) | ✅ **taklif**, ishga tushirilmagan |
| Edge Function `verify-purchase` | ✅ yozilgan, **joylashtirilmagan** |
| Edge Function `rtdn` | ✅ yozilgan, **joylashtirilmagan** |
| Play Console mahsulotlari | ⛔ yaratilmagan |
| Service account va kalit | ⛔ olinmagan |
| Narxlar | ⛔ **tasdiqlanmagan** |
| Haqiqiy xarid sinovi | ⛔ bajarilmagan |

## 1. Billing Library versiyasi

Google har versiyaga **ikki yillik** muddat beradi. Rasmiy jadval
([deprecation FAQ](https://developer.android.com/google/play/billing/deprecation-faq)):

| Versiya | Yangi ilova va yangilanish muddati | Uzaytirish |
|---|---|---|
| 7 | 2026-08-31 | 2026-11-01 |
| **8** | **2027-08-31** | 2027-11-01 |
| **9** | **2028-08-31** | 2028-11-01 |

**2026-12-07 holatiga:** 7 va undan eskisining muddati **o‘tgan** —
ular bilan Play ga yangilanish yuborib bo‘lmaydi. Oxirgi chiqqan
versiya — **9.1.0** (2026-06-18)
([release notes](https://developer.android.com/google/play/billing/release-notes)).

**Tanlov: 9.x.** Sababi — eng uzoq muddat (2028-08-31) va bitta
migratsiya tejaladi. Capacitor plagini shu versiyani qo‘llashi
shart; qo‘llamasa, o‘z plaginimiz yoziladi (`BILL` adapteri aynan
shuning uchun bor — ilovaning qolgan qismi o‘zgarmaydi).

## 2. Play Console: mahsulotlar

Monetize ▸ Products ▸ **Subscriptions**. Nomlar `PLAY_PRODUCTS`
bilan **aynan bir xil** bo‘lishi shart:

| Product ID | Base plan ID | Nima |
|---|---|---|
| `birga_premium` | `premium-monthly` | Premium, oylik |
| `birga_premium` | `premium-yearly` | Premium, yillik |
| `birga_business` | `business-monthly` | Business, oylik |
| `birga_business` | `business-yearly` | Business, yillik |

**Narx bu yerda qo‘yiladi, kodda emas.** Ilova narxni
`ProductDetails` orqali o‘qiydi — shuning uchun mamlakat, valyuta
va aksiya o‘zgarsa kod tegilmaydi.

> **Play ning o‘z bepul sinovi (free trial offer) SHART EMAS.**
> Bizning 30 kunlik sinovimiz serverda boshqariladi, kartasiz va
> avtomatik to‘lovsiz. Play ning trial offeri esa kartani talab
> qiladi va muddat tugagach **avtomatik pul yechadi** — bu bizning
> va‘damizga zid (`MONETIZATION.md` ▸ 7).

## 3. Service account

1. Play Console ▸ Users and permissions ▸ API access — Google Cloud
   loyihasini bog‘lang.
2. Google Cloud ▸ IAM ▸ Service Accounts — yangi hisob yarating,
   JSON kalitini yuklab oling.
3. Play Console da shu hisobga **«View financial data»** va
   **«Manage orders and subscriptions»** huquqini bering. Boshqa
   huquq **BERMANG** — eng kam huquq qoidasi.

> **Kalit repoga TUSHMAYDI.** U faqat Supabase Edge Function ning
> muhit o‘zgaruvchisida turadi (`PLAY_SERVICE_ACCOUNT_JSON`).
> `.gitignore` va `tests/boot-xavfsizligi.py` buni qo‘riqlaydi:
> `PLAY_SERVICE_ACCOUNT` satri `src/index.html` da bo‘lsa CI
> yiqiladi.

## 4. Server sxemasi

Zaxira olib, SQL Editor da:

```sql
-- tartib muhim
\i schema.sql
\i schema-02-security.sql
\i schema-03-indekslar.sql
\i schema-03-delta.sql
\i schema-04-obuna.sql
\i schema-04-2-billing.sql
```

Qaytarish: `schema-04-2-billing-rollback.sql` (foydalanuvchi
ma‘lumotiga tegmaydi; sinalgan — jadvallar soni 11 → 11).

## 5. Edge Function lar

### 5.1 `verify-purchase`

```bash
supabase functions deploy verify-purchase
supabase secrets set PLAY_SERVICE_ACCOUNT_JSON="$(cat sa.json)"
```

Nima qiladi: `purchases.subscriptionsv2.get` → mahsulot va hisob
tekshiriladi → `apply_sub_event()` huquqni ochadi → faol xarid
**acknowledge** qilinadi.

> **Acknowledge SERVERDA.** Play qoidasi: tasdiqlanmagan xarid uch
> kundan keyin avtomatik qaytariladi. Mijozda acknowledge qilinsa,
> tekshirilmagan xarid «qabul qilingan» bo‘lib qolardi.

### 5.2 Tekshiruv zanjiri

```
ilova → purchaseToken → purchase_submit()   state='pending', HUQUQ YO‘Q
                               ↓
                   verify-purchase (service_role)
                               ↓
                 Google Play: subscriptionsv2.get
                               ↓
                     apply_sub_event()   HUQUQ OCHILADI
```

Har bosqichda tekshiriladi:

| Nima | Qayerda |
|---|---|
| Token boshqa hisobniki emasmi | `purchase_submit()` (SQL) |
| `obfuscatedExternalAccountId` mos keladimi | `verify-purchase` |
| Mahsulot bizniki ekanmi | `PRODUCTS` ro‘yxati |
| Paket nomi | `PACKAGE_NAME` |
| Holat va to‘langan muddat | Play javobidan |

### 5.3 RTDN (Real-time Developer Notifications)

1. Google Cloud ▸ Pub/Sub ▸ yangi topic.
2. Play Console ▸ Monetization setup ▸ Real-time developer
   notifications ▸ topic nomini kiriting.
3. Pub/Sub ▸ Subscription ▸ **Push** ▸ Edge Function manzili.

```bash
supabase functions deploy rtdn
```

**Ikki qoida, ikkalasi ham Google ning hujjatidan:**

- RTDN «xaridning to‘liq ma‘lumotini bermaydi» — shuning uchun u
  faqat **signal**, holat baribir Play API dan olinadi;
- Pub/Sub «kamida bir marta» yetkazadi va **tartibni
  kafolatlamaydi** — shuning uchun `message_id` PRIMARY KEY
  (takrorlanish) va `event_at` tekshiruvi (tartib) bor.

Bildirishnoma turlari
([rtdn-reference](https://developer.android.com/google/play/billing/rtdn-reference)):
1 RECOVERED · 2 RENEWED · 3 CANCELED · 4 PURCHASED · 5 ON_HOLD ·
6 IN_GRACE_PERIOD · 7 RESTARTED · 8 PRICE_CHANGE_CONFIRMED
(deprecated) · 9 DEFERRED · 10 PAUSED · 11 PAUSE_SCHEDULE_CHANGED ·
12 REVOKED · 13 EXPIRED · 17 ITEMS_CHANGED ·
18 CANCELLATION_SCHEDULED · 19 PRICE_CHANGE_UPDATED ·
20 PENDING_PURCHASE_CANCELED · 21 PLAN_TRANSITION_UPDATED ·
22 PRICE_STEP_UP_CONSENT_UPDATED (14, 15, 16 — yo‘q).

## 6. Ilovada yoqish

`src/index.html` da:

```js
var BILLING_ON = true;
```

**Shundan OLDIN:**

1. narxlar tasdiqlanishi va `MONETIZATION.md` ▸ «Xarajatlar»
   jadvali to‘ldirilishi;
2. `schema-04-2-billing.sql` ishga tushirilgan bo‘lishi;
3. ikkala Edge Function joylashtirilgan bo‘lishi;
4. Play Console da **license tester** bilan haqiqiy sinov
   o‘tkazilishi (`PLAY-BILLING-SINOV.md`);
5. `TIERS_PENDING = false` qilish — **faqat limitlar
   tasdiqlangandan keyin**.

## 7. Nima QILINMAYDI

- narxni kodga yozish — **yo‘q** (Play ProductDetails dan);
- xaridni ilovada acknowledge qilish — **yo‘q** (serverda);
- mijozning javobiga ishonib tarif ochish — **yo‘q**;
- obunani ilovada bekor qilish — **yo‘q** (Play qoidasi, uning
  o‘z ekranida);
- service account kalitini repoga yoki APK ga qo‘yish — **yo‘q**;
- `purchaseToken` ni logga yozish — **yo‘q** (faqat barmoq izi);
- Play ning avtomatik to‘lovli trial offeri — **yo‘q**.
