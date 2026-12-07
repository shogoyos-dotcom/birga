# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-07 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 04.2 — Google Play Billing va xavfsiz obuna** (bajarildi).
Keyingisi: **PHASE 04.3 — faqat mustaqil auditdan keyin.**

> **HAQIQIY TO‘LOV ULANMAGAN.** `BILLING_ON = false`: Play ga xarid
> so‘rovi **yuborilmaydi**, pul **yechilmaydi**, narx
> **ko‘rsatilmaydi**. Yoqish —
> [`PLAY-BILLING-SETUP.md`](PLAY-BILLING-SETUP.md) ▸ 6.

| Nima | Qayerda | Holat |
|---|---|---|
| `BILL` — Play ga tegadigan yagona joy; Product ID markazlashgan | `src/index.html` | ✅ **o‘chiq** |
| Server tekshiruvi (`subscriptionsv2.get`, acknowledge) va RTDN | `supabase/functions/` | ✅ **joylashtirilmagan** |
| 11 obuna holati; bekor qilinganda muddatgacha huquq | `SUB_STATES` / `SUB_KEEP` | ✅ |
| Token takroran ishlatilishi, begona hisob, teskari tartib | `schema-04-2-billing.sql` | ✅ **taklif** |

### PHASE 04.1 auditidan kelgan tuzatishlar

Sinov **email bog‘langan** hisobga, serverda email **xeshi**
bo‘yicha bir marta (qurilma kuzatilmaydi); `srvNow()` —
**monoton soat** + devor soatining kattarog‘i; oflayn huquq
**7 kun** bilan chegaralangan; pullik tarif uchun `verified` +
holat + muddat shart; `SEQ`/`APPLIED` + `GEN` eski javobni rad
etadi; `ENT._set` olib tashlandi; xabarlar uz/ru/en.
Batafsil: [`CLAUDE.md`](../CLAUDE.md) ▸ «Tariflar va huquqlar».

## Oldingi bosqichlar

**04.1** — tariflar va `ENT` qatlami
([hisobot](archive/HISOBOT-04.1.md)); **04** — Android Capacitor
va `ST` adapteri ([hisobot](archive/HISOBOT-04.md)). To‘liq
tarix: [`CHANGELOG.md`](CHANGELOG.md).

Sinov APK si — GitHub Actions ▸ `android-debug-apk` ▸ Artifacts.
Unda backend ataylab sozlanmagan, ya‘ni guruh, kamera va bulut
sinalmaydi — buning uchun alohida Supabase loyihasi kerak
([`ANDROID-SINOV.md`](ANDROID-SINOV.md) ▸ 4a).

## Testlar

**69 ta to‘plam, 2 133 tekshiruv** — mahalliy yurgizishda hammasi o‘tadi
(`tests/logs/phase04.2/00-xulosa.txt`). Yangilari:
`68-billing-server.mjs` (61 — token o‘g‘irlash, RLS, teskari
tartibdagi RTDN, parallel xarid, email xeshi) va `69-billing.mjs`
(55 — 11 obuna holati, oflayn chegarasi, telefon soati, eski
javob, maxfiy ma‘lumot ilovada yo‘qligi).

> **Bular MOCK testlar** — Play ning javobini taqlid qiladi.
> Haqiqiy license tester sinovi
> [`PLAY-BILLING-SINOV.md`](PLAY-BILLING-SINOV.md) da, u
> **BAJARILMAGAN**.

Mexanik qo‘riqchilar: `tests/boot-xavfsizligi.py`,
`tools/build.py --check`, `tools/csp-hash.py --check`.

## Ochiq ishlar (PHASE 04.3 ga)

1. **Narx va limitlarni tasdiqlash** — shundan keyingina
   `TIERS_PENDING` va `BILLING_ON` o‘zgaradi
   ([`MONETIZATION.md`](MONETIZATION.md) ▸ 1, 5.1).
2. Play Console: mahsulot, service account, Edge Function joylash
   ([`PLAY-BILLING-SETUP.md`](PLAY-BILLING-SETUP.md)).
3. **Haqiqiy xarid sinovi**
   ([`PLAY-BILLING-SINOV.md`](PLAY-BILLING-SINOV.md)).
4. Native qismni qurilmada sinash
   ([`ANDROID-SINOV.md`](ANDROID-SINOV.md)); R8/minify o‘lchovi.
5. SQL takliflarini foydalanuvchi o‘zi run qiladi.

## Doimiy cheklovlar

Production bazaga tegilmaydi va haqiqiy hisobda test yo‘q;
`main` ga ruxsatsiz merge va Play ga yuklash yo‘q; to‘lov,
reklama va AI **faollashtirilmagan**; Supabase **Free** da
qolamiz.

## Qayerdan davom etish

[`docs/HANDOFF.md`](HANDOFF.md) — muhit, buyruqlar va tuzoqlar.
