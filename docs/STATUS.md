# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-06 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 04.1 — tariflar, huquqlar va 30 kunlik bepul sinov** (bajarildi).
Keyingisi: **PHASE 04.2 — faqat mustaqil auditdan keyin.**

| Nima | Qayerda | Holat |
|---|---|---|
| Markazlashgan tarif konfiguratsiyasi `TIERS` + yagona `ENT` qatlami | `src/index.html` | ✅ |
| 30 kunlik sinov: **server vaqti**, bir marta, kartasiz, avtomatik to‘lovsiz | `trial_start()` | ✅ |
| Telefon soatini surish sinovni **uzaytirmaydi** | `ENT.srvNow()` | ✅ |
| Server tomoni: `subscriptions`, `tier_config`, `feature_usage`, `ai_usage` | `schema-04-obuna.sql` (**taklif**) | ✅ |
| RLS: foydalanuvchi o‘ziga tarif bera olmaydi, muddatni o‘zgartira olmaydi | yozish siyosati **umuman yo‘q** | ✅ |
| «Tariflar va obuna» ekrani (uz/ru/en, yorug‘/qorong‘i) | marshrut `plans` | ✅ |
| **Chegaralar MAJBURLANMAYDI** — `TIERS_PENDING`, `ENT.blocked()` doim `false` | — | ✅ |
| To‘lov, reklama, AI, admin panel | **ulanmagan** | ⛔ ataylab |

> **Narx va limitlar TASDIQLANMAGAN** (`MONETIZATION.md` ▸ 1).
> Shuning uchun ilovada narx **ko‘rsatilmaydi** va chegaralar hech
> qanday amalni **to‘smaydi**: tarif o‘zgarganda ham, sinov
> tugaganda ham birorta yozuv o‘chirilmaydi va yashirilmaydi.

## PHASE 04 (oldingi bosqich) — qisqacha

Android Capacitor, `ST` Storage Adapter (Web + SQLite), tranzaksion
saqlash, kanonik SHA-256 konverti, kamera/fayl/Share, o‘lchovlar va
yakuniy tekshiruv — hammasi bajarildi. Batafsil:
[`archive/HISOBOT-04.md`](archive/HISOBOT-04.md), CHANGELOG ▸ PHASE 04.

| Ochiq qolgani | Holat |
|---|---|
| Sessiya tokeni (Android Keystore) va native biometrika | ⚠️ **qurilmada sinalmagan** (`/dev/kvm` yo‘q) |
| Sinov APK si: guruh, kamera, bulut | ⛔ unda backend ataylab sozlanmagan |

> **Sinov APK si** — [run 47551933997](https://github.com/shogoyos-dotcom/birga/actions/runs/47551933997) ▸
> `birga-hamyon-debug-apk`, `sha256` =
> `8c0aaa7a96f9bd9575a750fc1ccc3c7b76fce5ca40c8ba23ece94ab1864c31a6`.
> Guruh/kamera/bulut sinovi uchun **alohida izolyatsiyalangan Supabase
> loyihasi** kerak ([`ANDROID-SINOV.md`](ANDROID-SINOV.md) ▸ 4a);
> production bazasida sinov **taqiqlangan**.

## Testlar

**67 ta to‘plam, 2 017 tekshiruv** — mahalliy yurgizishda hammasi o‘tadi
(`tests/logs/phase04.1/00-xulosa.txt`). Yangilari:
`66-obuna-server.mjs` (37 ta — RLS, parallel sinov, server vaqti),
`67-obuna.mjs` (67 ta — sinov, telefon soati, qayta o‘rnatish,
hisob almashishi, oflayn, tarif pasayganda **SHA-256** daxlsizligi).
Mexanik qo‘riqchilar:
`tests/boot-xavfsizligi.py`, `tools/build.py --check`,
`tools/csp-hash.py --check`, `tools/build.py --dist[--debug]`.

## Ochiq ishlar (PHASE 04.2 ga)

| # | Nima | Qayerda yozilgan |
|---|---|---|
| 1 | **Native qismni qurilmada sinash**: SQLite, Keystore, biometrika, kamera, WebView (`/dev/kvm` yo‘q) | [`ANDROID-SINOV.md`](ANDROID-SINOV.md) |
| 2 | R8/minify release da — APK hajmini o‘lchash | [`ANDROID-IMZOLASH.md`](../ANDROID-IMZOLASH.md) ▸ 5 |
| 3 | `schema-03-delta.sql` va `schema-04-obuna.sql` — **takliflar**, foydalanuvchi o‘zi run qiladi | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 4.3 |
| 4 | **Narx va limitlarni tasdiqlash**; shundan keyingina `TIERS_PENDING` olib tashlanadi | [`MONETIZATION.md`](MONETIZATION.md) ▸ 1 |

## Doimiy cheklovlar

- Production Supabase bazasiga **tegilmaydi**, haqiqiy hisobda test yo‘q.
- `main` ga **ruxsatsiz merge yo‘q**, Google Play ga yuklash yo‘q.
- To‘lov, reklama va AI xizmatlari **faollashtirilmagan**.
- Supabase **Free** tarifida qolamiz.

## Qayerdan davom etish

[`docs/HANDOFF.md`](HANDOFF.md) — muhit, buyruqlar va tuzoqlar.
