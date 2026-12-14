# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-14 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 06.1F.3 — v0.5.14 QA.** FR, BN, VI va DE tillarida 120 ta UI qiymati manba bilan solishtirildi. Oflayn qo‘llanma va PDF qamrovi 14 til. Android smoke bosh ekran va qayta ochilishni alohida tekshiradi. [Til auditi](localization/LOCALIZATION-STATUS.md) · [Qo‘llanmalar](user-guide/pdf/).

**PHASE 06.1F.2 — v0.5.13 QA.** Ombor jami va to‘liq to‘lov taklif bilan birga yangilanadi. Mijoz va ta’minotchi filtrlari nomni bir xil qoida bilan solishtiradi. 17 til katalogi auditdan o‘tdi, 335 qiymat mazmunan tekshirilgan. O‘nta oflayn qo‘llanma va PDF mavjud. [Til auditi](localization/LOCALIZATION-STATUS.md) · [Dalillar](../screenshots/phase06.1F.2/).

**PHASE 06.1F.1 — v0.5.12 QA.** Qaytarish filtrlari va xarid narxi tuzatildi. 17 yangi tilda 18 292 qiymat mavjud, 255 tasi tekshirilgan. [Til auditi](localization/LOCALIZATION-STATUS.md) · [Qo‘llanmalar](user-guide/) · [Skrinshotlar](../screenshots/phase06.1F.1/).

**PHASE 06.1E.4 — v0.5.11 QA.** Sahifadan mustaqil kassa qoralamasi, FIFO sinxron tartibi, sof qaytarish hisobi va ovozli apostroflar. [Regressiya](../tests/100-financial-consistency.mjs) · [Brauzer](../tests/101-consistency-browser.mjs) · [Skrinshotlar](../screenshots/phase06.1E.4/).

**PHASE 06.1E.3 — v0.5.10 QA.** Eski kassa qoralamasi, FIFO yaxlitlash qoldig‘i, ovozda qatnashchilar va to‘lovchini aniqlashtirish. [Sinov](../tests/98-cash-fifo-voice.mjs) · [Brauzer](../tests/99-cash-voice-browser.mjs) · [Skrinshotlar](../screenshots/phase06.1E.3/). Qurilma NOT VERIFIED.

**PHASE 06.1E.2 — v0.5.9 QA.** Kassa yozuvi, qayta yuborish, qat’iy summa, kasr hisobi, ovoz va chek regressiyalari. [Sinovlar](../tests/96-financial-integrity.mjs) · [Brauzer](../tests/97-financial-integrity-browser.mjs) · [Skrinshotlar](../screenshots/phase06.1E.2/). Qurilma NOT VERIFIED.

**PHASE 06.1E.1 — v0.5.8 QA.** Summa, ombor jami, ovozli kirim, sarlavhasiz chek va kassa qoralamalari tuzatildi. Qurilma sinovlari NOT VERIFIED. [Skrinshot](../screenshots/phase06.1E.1/).

**PHASE 06.1E — v0.5.7 QA.** Mahalliy OCR, Aniq/Teng, kategoriya, kalkulyator, profil, kassa, biometrik yo‘l, SQL tugmasini olib tashlash, amaliyot ichidagi ovoz va yangilash integratsiya qilindi. Oflayn muhitda 83 regressiya to‘plami va 6 Edge testi o‘tdi. Kassa migratsiyasi, RLS va FIFO vaqtinchalik PostgreSQL sinovida o‘tdi. Xiaomi 11T, Xiaomi 14T Pro, Android 16/16 KB va APK yangilanishi NOT VERIFIED. [Skrinshotlar](../screenshots/phase06.1E/).

**PHASE 06.1D.1 — v0.5.6 debug.** Obuna vaqti server tasdig‘i, qurilma soatlari va UID bo‘yicha saqlangan eng katta yosh bilan hisoblanadi. 7 kunlik oflayn huquqni restart yangilamaydi. Soat orqaga surilganda yangidan server tasdig‘i kerak. Premium mavzu vaqtida yopiladi va qayta tasdiqlanganda tiklanadi.

**PHASE 06.1D — v0.5.5 debug.** AllWallet splash resursi API 31+ ga ulandi, fon #03120F va Android 15+ tizim insetlari qo‘llandi. Yangi o‘rnatishda qorong‘i Emerald Glass. Qolgan 7 mavzu uchun tasdiqlangan pulli Premium yoki Business talab qilinadi. Xiaomi 11T Android 14 da v0.5.4 → v0.5.5 yangilanishi, splash va bosh ekran tekshirildi. Xiaomi 14T Pro va Android 16 runtime NOT VERIFIED. [Dalillar](DEVICE-TEST-RESULTS.md).

**PHASE 06.1C davom etmoqda.** Uz/en/ru/ar/ur/es tillarida 41 bobli oflayn qo‘llanmalar va [A4 PDF loyihalari](user-guide/pdf/) mavjud. [Til holati](localization/LOCALIZATION-STATUS.md) 8 paket, tekshirilgan matnlar va faol tillarni alohida hisoblaydi. 508 qiymat yetishmaydi; yangi tillar faollashtirilmagan. Arab va urdu sinov namunalari RTL, to‘liq RTL va reliz ochiq.

**PHASE 06.1B — staging va qurilma verifikatsiyasi.** Lokal staging overlay production refini rad etadi. [Staging](STAGING-SETUP.md) · [Qurilma dalillari](DEVICE-TEST-RESULTS.md) · [Backup/restore](DEBUG-BACKUP-RESTORE.md). Xiaomi 14T Pro / Android 16 (4 KB) da v0.5.3 ishga tushirildi va SQLite xatosi topildi. v0.5.4 tuzatildi; qurilmada qayta tekshirish va backendli sinovlar NOT VERIFIED.

**PHASE 06.1A.1 — tasdiqlangan AllWallet logotipi.** Yo‘qotishsiz [asl grafik](branding/allwallet/final-logo.webp) Android, PWA, Admin va Play materiallarida. Mahalliy doimiy debug sertifikati joriy etildi. Qurilma sinovlari NOT VERIFIED.

**PHASE 06.1A — AllWallet.** Uchta [logotip varianti](branding/allwallet/README.md). Yakuniy 3D logotip PHASE 06.1A.1 da tasdiqlangan. Identifikatorlar saqlangan. Android launcher, splash va qurilmada yangilanish NOT VERIFIED.

**PHASE 06.1 — staging va qurilma sinoviga tayyorgarlik.**
[Staging](STAGING-SETUP.md) · [Android dalillari](DEVICE-TEST-RESULTS.md) · [Play materiallari](play-assets/README.md).
Qurilma va masofaviy staging sinovlari NOT VERIFIED. Feature freeze.

**PHASE 05 — security, stability va Google Play tayyorgarligi.**
API 36, izolyatsiyalangan APK/AAB va native alignment nazorati.
86 regressiya to‘plami va 6 Edge testi mavjud.
Takroriy to‘lov COMMIT tekshiruvi, PDF chegarasi va staging o‘chirish navbati.
Haqiqiy qurilma, production retention va ochiq Play URLlar hali tekshirilmagan.
[Release checklist](RELEASE-CHECKLIST.md) · [Play Console](PLAY-STORE-SETUP.md).

**PHASE 04.9 — Smart Tools.**
Smart Debt, Smart Budget, foydalanuvchi tasdiqlaydigan takroriy to‘lovlar,
lokal shtrix-kod, bildirishnomalar, hisobot eksporti va Smart Purchase.
Biznes operatsion xarajatlari faqat qo‘lda belgilangan amaliyotlardan olinadi.
83 regressiya to‘plami va 5 Edge testi mavjud.
Haqiqiy Android kamera, bildirishnoma va fayl ulashish **NOT VERIFIED**.

**PHASE 04.8 — AI Business va aqlli ombor tahlili.**
Hisobotlarda mahalliy biznes tahlili, tasdiqlangan savdo, FIFO tannarxi,
qaytarishlar, zaxira ogohlantirishlari va 7/14/30 kunlik prognoz mavjud.
Shaxsiy va guruh omborlari ruxsat hamda valyuta bo‘yicha alohida tahlil qilinadi.
82 regressiya to‘plami va 5 Edge testi mavjud.
`BUSINESS_AI_ON=false`. Tahliliy tur sozlamasi moliyaviy yozuvga tegmaydi.

**PHASE 04.7 — AI Finance Assistant.**
Hisobotlardagi yordamchi uz/ru/en savollariga lokal hisob bilan javob beradi.
Davr, valyuta, manba va hisob usuli ko‘rinadi. Aralash valyuta uchun kurs,
to‘liqsiz kesh uchun «YAKUNIY emas» holati ko‘rsatiladi.
Moliyaviy yozuvlar o‘zgarmaydi. Masofaviy provayder ulanmagan.
81 regressiya to‘plami va 5 Edge testi mavjud.
`FINANCE_AI_ON=false`.

**PHASE 04.6 — AI Voice va Smart Check.**
Android nutq xizmati uchun mahalliy va alohida rozilikli tizim rejimlari
mavjud. Ovozdan shaxsiy amaliyot, ombor va guruh xarajati qoralamasi
ochiladi. Yozuvni foydalanuvchi odatiy shakl orqali tasdiqlaydi.
Chek parseri ko‘p tilli ustun va davomi bor qatorlarni o‘qiydi.
Tasdiqlangan ko‘p to‘lovchili yozuv qayta ochilganda barqaror ID bilan tiklanadi.
Kasrli pul qiymatlari qoralamada ko‘rinadi va saqlash ogohlantirish bilan bloklanadi.

**PHASE 04.5 — Smart Check asosi.**
Guruh chek rasmini qurilmada o‘qiydi. Qatorlar tahrirlanadi va
qatnashchilar qo‘lda tasdiqlanadi. Ikki xizmat haqi usuli, chegirma,
soliq va bir necha to‘lovchi hisoblanadi. Yakuniy saqlash bitta
atomar INSERT orqali.

Admin hisobotida faol to‘langan obuna verified, state va paid_until
bilan tekshiriladi. Tarif davri joriy token bilan bog‘lanadi. Faol
sinov va amaldagi pullik obuna bir-biridan ajratiladi.

- `VOICE_AI_ON=false`, `SMART_CHECK_AI_ON=false`, `BILLING_ON=false`, `ADS_ON=false`, `TIERS_PENDING=true`.
- 80 regressiya to‘plami va 5 Edge testi.
- Jismoniy Android kamera, real chek korpusi va jonli Admin MFA **NOT VERIFIED**.

[Smart Check sozlash](SMART-CHECK-SETUP.md) · [Skrinshotlar](../screenshots/phase04.5/README.md)

Ovoz ruxsati va tarmoq xatosi brauzer mock testida qamralgan. Haqiqiy Android mikrofon, kamera va restoran cheki sinovi ochiq.
