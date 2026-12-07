# ROADMAP — texnik bosqichlar

Monetizatsiya va AI rejasi **alohida**:
[`MONETIZATION.md`](MONETIZATION.md). Bajarilgan bosqichlar:
[`CHANGELOG.md`](CHANGELOG.md). Hozirgi holat: [`STATUS.md`](STATUS.md).

## Bajarilgan

| Bosqich | Mavzu |
|---|---|
| PHASE 01 – 01.4 | Dashboard, hisobotlar, ma‘lumot daxlsizligi |
| PHASE 02 – 02.1 | Xavfsizlik: XSS, CSP, SRI, RLS, taklif RPC lari |
| PHASE 03 – 03.1 | Yig‘ish (`build.py`), qat‘iy CSP, SW tiklanishi |
| PHASE 03.2 – 03.4 | Sinxronni tejash, haqiqiy delta, delta izchilligi |
| **PHASE 04** | Android Capacitor, `ST` adapteri, tranzaksion saqlash |
| **PHASE 04.1** | Tariflar, huquqlar (`ENT`) va 30 kunlik bepul sinov |
| **PHASE 04.2** | Google Play Billing arxitekturasi (**ulanmagan**) va obuna holatlari |

## Keyingi — PHASE 04.3 (mustaqil auditdan KEYIN)

| # | Vazifa | Nega |
|---|---|---|
| 1 | Qurilmada / emulatorda native sinov (SQLite, Keystore, biometrika, kamera) | konteynerda `/dev/kvm` yo‘q, freymvork yuklanmaydi |
| 2 | R8/minify release da + hajm o‘lchovi | `classes*.dex` 13,7 MB |
| 3 | **Narx va limitlarni tasdiqlash** | shundan keyingina `TIERS_PENDING` va `BILLING_ON` o‘zgaradi ([`MONETIZATION.md`](MONETIZATION.md) ▸ 5.1) |
| 4 | Play Console, service account, Edge Function joylash | [`PLAY-BILLING-SETUP.md`](PLAY-BILLING-SETUP.md) |
| 5 | **Haqiqiy xarid sinovi** (license tester) | [`PLAY-BILLING-SINOV.md`](PLAY-BILLING-SINOV.md) — **bajarilmagan** |
| 6 | Smart Check: xizmat haqini ikki usulda hisoblash (A va B) | [`MONETIZATION.md`](MONETIZATION.md) ▸ 3.2 — **rejada qoladi** |
| 7 | AdMob, AI API, admin panel | **ulanmaydi**; tartib [`MONETIZATION.md`](MONETIZATION.md) ▸ 6 da |

## Keyinroq (tartib tasdiqlanmagan)

| Mavzu | Qayerda rejalashtirilgan |
|---|---|
| SQLite ga **maydon-maydon** o‘tish (hujjat o‘rniga jadvallar) | [`../ANDROID-CAPACITOR-REJA.md`](../ANDROID-CAPACITOR-REJA.md) ▸ 3 |
| Chek rasmlarini Storage ga chiqarish | [`MONETIZATION.md`](MONETIZATION.md) ▸ 5 |
| Backend ko‘chirish (Cloud → self-hosted) | [`../BACKEND-MIGRATION.md`](../BACKEND-MIGRATION.md) |
| Monetizatsiya va AI | [`MONETIZATION.md`](MONETIZATION.md) |
| Google Play ga chiqish | [`../ANDROID-IMZOLASH.md`](../ANDROID-IMZOLASH.md) |

**Hech biri ruxsatsiz boshlanmaydi.** To‘lov, reklama va AI
xizmatlari **faollashtirilmaydi**; `main` ga ruxsatsiz merge yo‘q.
