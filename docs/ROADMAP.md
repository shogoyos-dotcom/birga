# ROADMAP — texnik bosqichlar

Monetizatsiya va AI rejasi **alohida**:
[`MONETIZATION.md`](MONETIZATION.md). Bajarilgan bosqichlar:
[`CHANGELOG.md`](CHANGELOG.md). Hozirgi holat: [`STATUS.md`](STATUS.md).

## Davom etmoqda

**PHASE 06.1F.6.** 06.1C da boshlangan [oflayn qo‘llanmalar va A4 PDFlar](localization/USER-GUIDE-PACKETS.md) 20 tilda mavjud, har birida 41 bob. ES, AR va UR interfeys matnlari xeshli mazmuniy tekshiruvdan o‘tgan. Bu tillar ham 17 ta QA tili qatorida qoladi.

- Navbatdagi paket IT, TH va FIL tillarida qolgan 251 tadan matn. Keyin JA, KO, zh-CN qoralamalari, boshqa tillardagi matn va eski qaydlar. [Hisob](localization/LOCALIZATION-STATUS.md) katalogdan olinadi.
- Ona tili mutaxassislari bilan tekshirish, ommaviy til tanlovidan oldin to‘liq interfeys va RTL oqimlari, Play materiallari.
- Alohida QA profilida Xiaomi yangilanishi, oflayn qayta ochish, kamera va OCR, ovozli tuzatishlar hamda biometrikadan muqobil qulfga qaytish.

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
| **PHASE 04.3 – 04.3F** | Billing xavfsizligi, AdMob adapteri, ombor UX va sakkiz premium mavzu |
| **PHASE 04.4** | Alohida admin paneli va agregat monitoring |
| **PHASE 04.5 – 04.6** | Lokal Smart Check OCR, atomar saqlash va ovozli qoralama |
| **PHASE 04.7 – 04.8** | Lokal Finance Assistant va AI Business, FIFO ombor tahlili |
| **PHASE 04.9** | Smart Debt, Smart Budget, to‘lov eslatmalari, shtrix-kod, bildirishnomalar, eksport va xarid tavsiyalari |
| **PHASE 05** | Release tayyorgarligi, API 36 va 16 KB tekshiruvlari, Play hujjatlari hamda staging o‘chirish so‘rovi |

## Mustaqil auditdan keyin

- Izolyatsiyalangan Android qurilmasida kamera, bildirishnomalar,
  SQLite, mikrofon, biometrika va fayl ulashishni tekshirish.
- Tariflarni, qurilmalararo tasnif rejasini va release sinovlarini
  alohida tasdiqlash.
- PHASE 05 boshlanishidan oldin PHASE 04.9 mustaqil audit qilinadi.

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
