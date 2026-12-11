# HISOBOT — PHASE 04.2

**Google Play Billing va xavfsiz obuna.**
Shox `claude/phase-01-dashboard-hisobotlar`, PR
[#47](https://github.com/shogoyos-dotcom/birga/pull/47).
**`main` ga birlashtirilmagan.**

> **HAQIQIY TO‘LOV ULANMAGAN.** `BILLING_ON = false`: ilova Google
> Play ga xarid so‘rovi **yubormaydi**, pul **yechilmaydi**, narx
> **ko‘rsatilmaydi**. Edge Function lar **joylashtirilmagan**,
> Play Console da mahsulot **yaratilmagan**, service account
> **olinmagan**. Haqiqiy xarid sinovi **bajarilmagan**.

## 1. PHASE 04.1 auditidan kelgan tuzatishlar

| # | Kamchilik | Tuzatish | Tekshiruv |
|---|---|---|---|
| 1 | Anonim hisobni qayta ochib takroriy sinov | sinov **email bog‘langan** hisobga; serverda `trial_grants` da emailning **xeshi** bo‘yicha bir martalik yozuv | `68` ▸ 1–2 |
| 2 | Hisobni qayta yaratish | o‘sha email → o‘sha xesh → **yangi 30 kun yo‘q**. Email normallashtiriladi (bo‘shliq, registr) | `68` ▸ 2 |
| 3 | `srvNow()` telefon soatiga bog‘liq edi | **monoton soat** (`performance.now()`) + devor soati, **kattarog‘i** olinadi | `69` ▸ 7 |
| 4 | Oflaynda cheksiz huquq | **`OFF_MAX` = 7 kun**; undan keyin pullik tarif ko‘rsatilmaydi | `69` ▸ 6 |
| 5 | Server tekshiruvisiz huquq | `verified` + holat + muddat + eskirmaganlik — **to‘rttasi birga** | `69` ▸ 3 |
| 6 | Eski javob yangisini bosib ketardi | `SEQ`/`APPLIED` (tartib) + `GEN` (hisob almashishi) | `69` ▸ 10 |
| 7 | `ENT._set` production buildda | **olib tashlandi**; `boot-xavfsizligi.py` qo‘riqlaydi | salbiy sinov |
| 8 | Xabarlar faqat o‘zbekcha | uz/ru/en — 28 ta yangi kalit | — |

**Qurilma kuzatuvi ishlatilmadi.** Takroriy sinovdan himoya faqat
foydalanuvchining **o‘zi bergan** emailiga tayanadi, u ham ochiq
saqlanmaydi: `sha256(tuz || email)`, tuz bazada va tashqariga
chiqmaydi.

## 2. Billing adapteri (`BILL`)

Play ga tegadigan hamma chaqiruv bitta obyektdan o‘tadi. Product
ID va base plan ID **markazlashgan** (`PLAY_PRODUCTS`), narx esa
**kodda yo‘q** — u Play `ProductDetails` dan olinadi.

**Billing Library versiyasi.** Google ikki yillik sikl beradi:
7 — 2026-08-31, **8 — 2027-08-31**, **9 — 2028-08-31**
([deprecation FAQ](https://developer.android.com/google/play/billing/deprecation-faq)).
Bugungi kunda 7 va undan eskisi **muddati o‘tgan**. Tanlov —
**9.x** (oxirgisi 9.1.0, 2026-06-18): eng uzoq muddat va bitta
migratsiya tejaladi.

## 3. Server tomoni

`schema-04-2-billing.sql` (**taklif**, avtomatik ishlamaydi):

| Jadval | Nima |
|---|---|
| `purchase_tokens` | token → hisob; takroran ishlatishdan himoya |
| `trial_grants` | email xeshi bo‘yicha bir martalik sinov |
| `trial_salt` | tuz; **hech kim o‘qiy olmaydi** |
| `rtdn_events` | bildirishnoma navbati, `message_id` — PRIMARY KEY |

Funksiyalar: `sub_state()`, `trial_start()`, `purchase_submit()`
(mijoz chaqiradi) va `apply_sub_event()`,
`apply_sub_event_by_token()`, `rtdn_enqueue()` (**faqat
`service_role`** — `authenticated` ga GRANT yo‘q).

**Huquq zanjiri:** token → `purchase_submit()` (`pending`, huquq
yo‘q) → Edge Function → `subscriptionsv2.get` → `apply_sub_event()`
→ huquq. Mijoz zanjirning hech bir joyida huquq ocha olmaydi.

Qaytarish: `schema-04-2-billing-rollback.sql` — sinalgan,
jadvallar 11 → 11 va `subscriptions` ustunlari 10 ga qaytdi.

## 4. Obuna holatlari va RTDN

11 ta holat; huquq beradiganlar — `active`, `grace`, `cancelled`.
**Bekor qilingan obuna to‘langan muddat tugaguncha ishlaydi.**

RTDN ikki muammosi va ularning qo‘riqchisi:

| Muammo | Yechim | Tekshiruv |
|---|---|---|
| Takrorlanish («kamida bir marta») | `message_id` PRIMARY KEY | `68` ▸ 11 |
| Teskari tartib | `event_at` eski bo‘lsa **rad** | `68` ▸ 9 |

RTDN ning **o‘ziga ishonilmaydi**: Google «to‘liq ma‘lumot
bermaydi» deb yozgan, shuning uchun u faqat signal va holat
baribir Play API dan olinadi.

## 5. Testlar

| To‘plam | Nima | Tekshiruv |
|---|---|---|
| `68-billing-server.mjs` | RLS, token o‘g‘irlash, soxta token, parallel xarid, teskari tartib, refund/revoke, email xeshi | **61** |
| `69-billing.mjs` | 11 obuna holati, server tekshiruvi, oflayn chegarasi, telefon soati, kesh buzish, eski javob, maxfiy ma‘lumot | **55** |

Jami: **67 → 69 to‘plam, 2 133 tekshiruv** — mahalliy yurgizishda
hammasi o‘tadi (`tests/logs/phase04.2/00-xulosa.txt`). Eski 67
tasi saqlandi.

To‘liq yurgizishda `65-android-barqarorlik.mjs` bir marta yiqildi:
`[data-act="close-modal"]` **ikki** elementga (`.scrim` va
`.close-x`) mos kelardi va Playwright `.sheet` to‘sib turgan
scrim ni bosishga urinardi. Aniq tugma ko‘rsatildi
(`CLAUDE.md` ▸ 50-tuzoq) — bu test kamchiligi, mahsulot xatosi
emas.

**Mock ↔ haqiqiy sinov ajratilgan.** Yuqoridagilar Google Play
ning javobini **taqlid qiladi** — ular «bizning kod to‘g‘ri
ishlaydimi?» degan savolga javob beradi. «Google haqiqatan shunday
javob beradimi?» degan savolga faqat license tester bilan
o‘tkaziladigan sinov javob beradi va u
[`PLAY-BILLING-SINOV.md`](../PLAY-BILLING-SINOV.md) da,
**BAJARILMAGAN** (Play Console va qurilma yo‘q).

**Ma‘lumot daxlsizligi** kanonik SHA-256 bilan tekshirildi: obuna
tugaganda, bekor qilinganda, qaytarilganda va oflaynda —
hamma holatda xesh va yozuvlar soni **o‘zgarmadi**.

## 6. Xarajatlar

`MONETIZATION.md` ▸ 5.1 ga yangi bo‘lim qo‘shildi: Play
komissiyasi (**bizning bozorda 15 %**), Supabase Free va Pro
chegaralari, rentabellik formulasi va «zarur obunachilar soni»
jadvali. Raqamlar rasmiy sahifalardan, **2026-12-07** holatiga.
Narxning o‘zi **tasdiqlanmagan** va e‘lon qilinmagan.

## 7. Nima QILINMADI (ataylab)

- haqiqiy to‘lov, Play Console mahsulotlari, service account;
- Edge Function larni joylash;
- Play ning **avtomatik to‘lovli** trial offeri (bizning sinov
  kartasiz va avtomatik to‘lovsiz);
- AdMob, AI API, admin panel;
- chegaralarni majburan qo‘llash (`TIERS_PENDING` turibdi);
- obunani ilovada bekor qilish (Play qoidasi — uning o‘z ekranida).

## 8. Ochiq qolgani

| # | Nima |
|---|---|
| 1 | **Narx va limitlarni tasdiqlash** — shundan keyingina `TIERS_PENDING` va `BILLING_ON` o‘zgaradi |
| 2 | Play Console: mahsulot, service account, Edge Function joylash |
| 3 | **Haqiqiy xarid sinovi** (license tester) — 14 qadam tayyor |
| 4 | Native qismni qurilmada sinash (PHASE 04 dan qolgan) |

Skrinshotlar: [`screenshots/phase04.2/`](../../screenshots/phase04.2/).
