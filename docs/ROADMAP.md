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

## Keyingi — PHASE 04.1 (mustaqil auditdan KEYIN)

| # | Vazifa | Nega |
|---|---|---|
| 1 | Qurilmada / emulatorda native sinov (SQLite, kamera, WebView) | konteynerda `/dev/kvm` yo‘q, freymvork yuklanmaydi |
| 2 | Eksportni matn maydonisiz, to‘g‘ridan-to‘g‘ri faylga | 100 000 yozuvda 18,7 s |
| 3 | Fayl tanlagich orqali import | hozir faqat matn maydoniga joylash |
| 4 | Sessiya tokenini Android Keystore bilan shifrlash | hozir SQLite da shifrlanmagan |
| 5 | R8/minify release da + hajm o‘lchovi | `classes*.dex` 13,7 MB |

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
