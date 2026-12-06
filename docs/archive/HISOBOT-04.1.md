# HISOBOT — PHASE 04.1

**Tariflar, huquqlar va 30 kunlik bepul sinov.**
Shox `claude/phase-01-dashboard-hisobotlar`, PR
[#47](https://github.com/shogoyos-dotcom/birga/pull/47).
**`main` ga birlashtirilmagan.**

> **To‘lov, reklama, AI va admin panel ULANMAGAN.** Haqiqiy xarid yo‘q,
> bank kartasi so‘ralmaydi, Google Play Billing va AdMob qo‘shilmagan.
> Narx va limitlar [`MONETIZATION.md`](../MONETIZATION.md) ▸ 1 da
> **TASDIQLANMAGAN** deb yozilgan va shuning uchun ilovada narx
> **ko‘rsatilmaydi**, chegaralar esa **majburlanmaydi**.

## 1. Nima qilindi

### 1.1 Yagona huquq qatlami (`ENT`)

Tarifga tegadigan hamma joy bitta obyektdan o‘tadi — `BE` serverga,
`ST` diskka tegganidek. Ekranlarga `tier === 'premium'` kabi shart
yozilmaydi.

| Amal | Nima beradi |
|---|---|
| `ENT.tier()` | joriy tarif (sinov faol bo‘lsa — sinov tarifi) |
| `ENT.can(f)` / `ENT.limit(k)` | imkoniyat va chegara |
| `ENT.usage(k)` | `{used, limit, pct}` — faqat ko‘rsatish uchun |
| `ENT.trial()` | `{active, tier, endsAt, daysLeft, used}` |
| `ENT.refresh()` / `ENT.startTrial(t)` | `sub_state()` / `trial_start()` RPC |
| `ENT.applyConfig(cfg)` | kelajakdagi admin panel uchun — `tier_config` ni ustiga qo‘yadi |

Konfiguratsiya markazlashgan: `TIERS` obyekti (Free / Premium /
Business). Yangi tarif qo‘shish — shu obyektga bitta qator.

### 1.2 Uchta qat‘iy qoida

**Chegaralar MAJBURLANMAYDI.** `TIERS_PENDING = true` turgan ekan
`ENT.enforced()` — `false`, `ENT.blocked()` esa hech qachon `true`
emas. Tarif pasayganda ham birorta yozuv o‘chirilmaydi,
yashirilmaydi va faqat o‘qishga o‘tkazilmaydi.

**Huquqni SERVER beradi.** Telefondagi `birga_ent_<uid>` keshi
serverning oldingi javobidan iborat, egasi tekshiriladi va server
javobi kelishi bilan ustiga yoziladi. Testda keshga qo‘lda
`business` yozilganda server «free» deganidan keyin u **bekor**
bo‘ldi.

**Telefon vaqti huquq bermaydi.** `ENT.srvNow()` = serverning
oxirgi javobidagi vaqt + **o‘tgan** vaqt; manfiy bo‘lsa 0. Soatni
60 kun orqaga surish sinovni uzaytirmadi, 40 kun oldinga surish esa
uni (xavfsiz tomonga) tugatdi.

### 1.3 30 kunlik sinov

- faqat foydalanuvchi bosganda (`trialAsk`) — **avtomatik chaqiruv
  yo‘q**, mavjud foydalanuvchiga ham berilmaydi;
- muddatni **server** qo‘yadi (`now() + 30 kun`), argumentdan
  olinmaydi;
- `subscriptions.user_id` — PRIMARY KEY: oltita parallel so‘rovdan
  keyin ham aynan **bitta** qator va **bitta** 30 kunlik muddat;
- `trial_used` serverda — ilovani qayta o‘rnatish yangi sinov
  bermaydi;
- Premium ↔ Business almashish muddatni **uzaytirmaydi**
  (`trial_switch()`);
- karta so‘ralmaydi, tugagach avtomatik pul olinmaydi — hisob o‘zi
  Free ga qaytadi;
- sinov davrida reklama yo‘q (reklamaning o‘zi ham ulanmagan).

### 1.4 Server tomoni — `schema-04-obuna.sql` (**taklif**)

Avtomatik ishlamaydi: foydalanuvchi zaxira olib, SQL Editor da o‘zi
run qiladi. Ilova usiz ham to‘liq ishlaydi (`isMissingFn` → Free).

| Jadval | Nima |
|---|---|
| `tier_config` | tarif konfiguratsiyasi (kelajakdagi admin panel uchun) |
| `subscriptions` | foydalanuvchi obunasi va sinov muddati |
| `feature_usage` | oylik hisoblagich (hozir ilova yozmaydi) |
| `ai_usage` | AI sarfi — **kelajakdagi arxitektura** |

**RLS:** `subscriptions` da **yozish siyosati umuman yo‘q**, ya‘ni
PostgreSQL hamma INSERT/UPDATE/DELETE ni rad etadi. Yozishni faqat
SECURITY DEFINER funksiyasi qiladi, `user_id` esa `auth.uid()` dan
olinadi. `tier_config` hammaga o‘qishga ochiq, yozishga yopiq.
Narx ustuni **ataylab yo‘q** — tasdiqlanmagan son bazaga tushmasin.

Qaytarish: `schema-04-obuna-rollback.sql` (foydalanuvchi
ma‘lumotiga tegmaydi; tekshirildi — jadvallar soni 7 → 7).

### 1.5 Ekran

Sozlamalar ▸ **«Tariflar va obuna»** (marshrut `plans`): joriy tarif,
qolgan kun va tugash sanasi, 30 kunlik sinovni boshlash, uchta
tarifni solishtirish jadvali, limitlardan foydalanish. Uch kenglik
(320/390/460), yorug‘ va qorong‘i rejim, uz/ru/en.

## 2. Testlar

| To‘plam | Nima | Tekshiruv |
|---|---|---|
| `66-obuna-server.mjs` | RLS, parallel sinov, server vaqti, idempotentlik | **37** |
| `67-obuna.mjs` | mijoz: sinov, telefon soati, qayta o‘rnatish, hisob almashishi, oflayn, eski server, tarif pasayganda daxlsizlik | **67** |

**Ma‘lumot daxlsizligi — kanonik SHA-256 bilan.** Xesh testning
O‘ZIDA hisoblanadi (ilovaning funksiyalari bilan emas), shunda
ilovadagi xato xeshni ham «tuzatib» qo‘ya olmaydi. Natija: sinov
boshlanganda, tarif almashganda, oflaynda, eski serverda va tarif
**pasayganda** — hamma holatda xesh **o‘zgarmadi**.

Jami: **65 → 67 ta to‘plam, 2 017 tekshiruv** — mahalliy yurgizishda
hammasi o‘tadi (`tests/logs/phase04.1/00-xulosa.txt`). Eski 65 tasi
saqlandi.

### To‘liq yurgizishda topilgan kamchilik (tuzatildi)

Birinchi to‘liq yurgizishda **7 ta to‘plam yiqildi**:
`SB.rpc is not a function`. `sbStart()` dan chaqiriladigan
`entTick(true)` backendda `rpc` bo‘lmaganda xato tashlardi va u
`sbStart().catch()` ga tushib **butun autentifikatsiyani** «auth
xatosi» qilib qo‘yardi — ya‘ni **guruhlar yuklanmay qolardi**. Bu
faqat test dublyorida emas: boshqa backend drayveri ulanganda
production da ham shunday bo‘lardi.

Tuzatish: `ENT.refresh()`, `ENT.startTrial()`, `entTick()` va
`trialSwitch()` `BE.hasRpc()` ni tekshiradi (`probeAsk()` /
`revAsk()` dagidek) va chaqiruv `try/catch` bilan o‘ralgan.
`CLAUDE.md` ▸ 46-tuzoq.

## 3. Nima QILINMADI (ataylab)

- Google Play Billing, haqiqiy to‘lov, karta — **yo‘q**;
- AdMob va reklama — **yo‘q**;
- AI API chaqiruvi — **yo‘q** (`ai_usage` jadvali faqat shakl);
- admin panel — **yo‘q** (`ENT.applyConfig()` tayyor turibdi);
- Smart Check va xizmat haqini ikki usulda hisoblash —
  [`MONETIZATION.md`](../MONETIZATION.md) ▸ 3.2 da **rejada qoladi**;
- chegaralarni majburan qo‘llash — **yo‘q** (narxlar tasdiqlanmagan);
- mavjud foydalanuvchiga sinovni avtomatik faollashtirish — **yo‘q**.

## 4. Ochiq qolgani

| # | Nima |
|---|---|
| 1 | **Narx va limitlarni tasdiqlash** — shundan keyingina `TIERS_PENDING` olib tashlanadi |
| 2 | Native qismni haqiqiy Android qurilmasida sinash (PHASE 04 dan qolgan): SQLite, Keystore, biometrika, kamera |
| 3 | `schema-04-obuna.sql` ni foydalanuvchi o‘zi run qilishi kerak |

Skrinshotlar: [`screenshots/phase04.1/`](../../screenshots/phase04.1/).
