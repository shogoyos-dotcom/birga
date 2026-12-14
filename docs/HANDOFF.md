# HANDOFF — Birga Hamyon

PHASE 06.1F.3: fr/bn/vi/de qo‘llanmalari va A4 PDFlar qo‘shildi. Mazmunan tekshirilgan 120 UI qiymati xesh bilan bog‘langan. Faol tillar uz/ru/en. Android smoke uchun 4096 MB, ADB tiklash va bosh ekran mezoni ishlatiladi. Keyingi paket ja/ko/zh-CN.

PHASE 06.1F.2: ombor narx taklifi jami va to‘liq to‘lovni yangilaydi. Qisman to‘lov saqlanadi va limit oshsa ogohlantirish chiqadi. Nom filtrlari NFC, bo‘shliq va registrni bir xil qoida bilan tekshiradi. 17 til QA preview’da, faol i18n uz/ru/en. O‘nta 41 bobli qo‘llanma va PDF mavjud. Xiaomi hamda v0.5.12 ustidan yangilash NOT VERIFIED.

PHASE 06.1E.4: kassa qoralamasi guruh va harakat ID orqali tekshiriladi. Ombor hisobi sana, yaratilgan vaqt va ID bo‘yicha tartiblanadi. Eski vaqtsiz yozuvlar o‘z tartibida, qaytarishlar sof hisobotda teskari aks etadi. Android CI’ga alohida API 36 / 16 KB ishga tushirish sinovi qo‘shildi.

PHASE 06.1E.3: eski to‘lov UUID bilan tiklanadi. Yangi so‘rov kassadagi to‘langan summani birinchi yuborishdan oldin tekshiradi. FIFO har partiyaning yaxlitlangan qiymatini to‘liq taqsimlaydi. Noaniq to‘lovchi aniqlashtirilmaguncha saqlanmaydi. Qurilma NOT VERIFIED.

PHASE 06.1E.2: ombor summasi mingdan bir miqdor aniqligida hisoblanadi va kassaga PostgreSQL bilan bir xil butun qiymat yoziladi. Qoralamalar eski UUID bilan tiklanadi. Brauzer tablari Web Locks orqali navbatlanadi. Mavjud SQL o‘zgarishsiz. Qurilma NOT VERIFIED.

PHASE 06.1E.1: kasrli dona narxi kassa bigint sxemasi sabab bloklanadi. Ochiq qarzlar uchun lokal schema-06-1E1-group-cash-page.sql va rollback mavjud. Qurilma va QA backend NOT VERIFIED.

PHASE 06.1E v0.5.7 QA. `schema-06-1E-group-cash.sql` faqat izolyatsiyalangan muhitda sinovdan o‘tdi. Kassa amaliyoti, stock qatori va to‘lov atomar, eski yozuvlar qayta hisoblanmaydi. Tahrir tuzatish harakati orqali amalga oshiriladi; undan keyin harakatlar bo‘lgan xaridni reversal rad etadi. Rollback kassa bo‘sh bo‘lsa bajariladi. Ovoz maket sinovida ishladi. Kamera, mikrofon, biometrika va APK yangilanishi qurilmada NOT VERIFIED.

PHASE 06.1D.1 da ENT v3 keshi har UID uchun server vaqtini, kuzatilgan maksimal yoshni va soat bo‘yicha blokni saqlaydi. Vaqt kuzatuvi bo‘lmagan eski keshlar serverdan qayta tasdiqlanadi. Vaqt zonasi Unix vaqtiga ta’sir qilmaydi. To‘liq oflaynda o‘chiq qurilmadagi kuzatilmagan soat o‘zgarishi mustaqil aniqlanmaydi. Regressiya: `node tests/91-subscription-time-security.mjs`.

PHASE 06.1D da splash uchun repodagi tasdiqlangan AllWallet 3D resursi ishlatildi. AllWallet-Emerald.zip mavjud biriktirmalarda topilmadi. Emerald Glass yangi o‘rnatishda qorong‘i rejimda ochiladi; pulli mavzu tanlovi huquq tugaganda saqlanadi. Test: `node tests/90-premium-themes.mjs`.

PHASE 06.1C da uz/en/ru/ar/ur/es qo‘llanmalari ilovaga build paytida joylanadi. [PDF loyihalari](user-guide/pdf/) alohida. Sakkiz tarjima paketi saqlandi. 508 qiymat yetishmaydi. Qoralamalar sifat tahririni kutmoqda; 15 UI kaliti 17 tilda manba bilan solishtirildi. To‘liq RTL va reliz ochiq. [Til holati](localization/LOCALIZATION-STATUS.md).

PHASE 06.1B uchun PR [#47](https://github.com/shogoyos-dotcom/birga/pull/47).
Avval [STATUS](STATUS.md), [TOKEN_RULES](TOKEN_RULES.md) va
[DATA_SAFETY](DATA_SAFETY.md) ni o‘qing.

## Muhit

Windows’da JDK 21 va Android SDK 36 mavjud. Sessiyada JDK 21 ni
`JAVA_HOME` ga, SDK ni `ANDROID_HOME` va `ANDROID_SDK_ROOT` ga belgilang.
Windows’da `python`, `npm.cmd`, `npx.cmd` va `android/gradlew.bat` ishlatiladi.

```text
python tools/build.py --check
python tests/boot-xavfsizligi.py
python tools/csp-hash.py --check
python tools/build.py --dist --debug
npm ci
npx cap sync android
cd android
gradlew.bat --no-daemon :app:assembleDebug
```

GitHub Actions `android-debug-apk` artefakti SHA-256 bilan chiqadi. Reliz
oldidan uni [doimiy mahalliy debug kaliti](../ANDROID-IMZOLASH.md#allwallet-debug-relizi) bilan qayta imzolang.
Workflow APK ichida production endpoint va kalit topilsa muvaffaqiyatsiz
tugaydi. `tests/run.sh` izolyatsiyalangan PostgreSQL 16 va Playwright
bilan CI da ishlaydi. Alohida Edge testlari `tests/billing-edge.test.ts` da.

## PHASE yakunida GitHub Releases

Har PHASE yakunida `shogoyos-dotcom/birga` reposida yangi debug APK
uchun pre-release yarating. Muvaffaqiyatli `android-debug-apk` CI
artefakti yakuniy commitga tegishli ekanini va SHA-256 mosligini
tekshiring. Tagni aynan build commitiga bog‘lang. `allwallet-debug.apk`
va `allwallet-debug.apk.sha256` fayllarini GitHub Releases’ga
alohida biriktiring. Reliz pre-release ekanini va ikkala fayl bevosita
yuklab olinishini tekshiring.

## Qayerdan davom etish

- [Staging Android debug overlay](STAGING-SETUP.md) va [debug ko‘chirish](DEBUG-BACKUP-RESTORE.md). Free staging ulanmagan. Xiaomi Android 16 / 4 KB dalili bor. v0.5.4 USB yangilanishi uchun Xiaomi ruxsati kerak.

- [Tasdiqlangan AllWallet belgisi](branding/allwallet/README.md). Savdo belgisi tekshiruvi ochiq. Android launcher, splash va yangilanish NOT VERIFIED.

- [Staging](STAGING-SETUP.md), [qurilma dalillari](DEVICE-TEST-RESULTS.md) va
  [Play materiallari](play-assets/README.md). USB qurilma, staging ref,
  operator ma’lumoti va ochiq URLlar tasdiqlanishi kerak.

- [Release checklist](RELEASE-CHECKLIST.md), [Play Console](PLAY-STORE-SETUP.md),
  [uch tilli maxfiylik siyosati](PRIVACY-POLICY.md) va
  [production migratsiya rejasi](PRODUCTION-MIGRATION-PLAN.md).
  O‘chirish navbati faqat staging. Real qurilma natijalari NOT VERIFIED.

- [Smart Tools](SMART-TOOLS-SETUP.md) va
  [skrinshotlar](../screenshots/phase04.9/README.md). 83-to‘plam
  ma’lumot daxlsizligi, qarz, byudjet, shtrix-kod, to‘lov va eksportni tekshiradi.
  Qurilmalararo savdo tasnifi uchun reja shu hujjatda.

- [AI Business](AI-BUSINESS-SETUP.md) va
  [skrinshotlar](../screenshots/phase04.8/README.md). 82-to‘plam
  FIFO, qaytarish, huquq, prognoz va moliyaviy xeshni tekshiradi.
  `BUSINESS_AI_ON = false`.

- [AI Finance Assistant](FINANCE-ASSISTANT-SETUP.md) va
  [skrinshotlar](../screenshots/phase04.7/README.md). 81-to‘plam
  hisobot mosligi, izolyatsiya, tezlik va SHA-256 ni tekshiradi.

- [Ovozli qoralama](AI-VOICE-SETUP.md), 78–79 sinovlari va
  [ilova skrinshotlari](../screenshots/phase04.6/README.md). 80-to‘plam
  izolyatsiyalangan PostgreSQL da ko‘p to‘lovchili INSERT ni tekshiradi.

- [Smart Check](SMART-CHECK-SETUP.md), OCR kutubxonalari `ocr/` da.
  Sun’iy chek va saqlash sinovlari 76–77 to‘plamlarda.

- Alohida admin UI va SQL takliflari uchun [ADMIN-SETUP](ADMIN-SETUP.md).
  Admin testlari `73–75`, [mock skrinshotlar](../screenshots/phase04.4/README.md).

- Billing server taklifi `schema-04-2-billing.sql`, Edge funksiyalari
  `supabase/functions/`. Test loyihasidan tashqarida SQL yoki deploy
  bajarilmaydi. [Google Play sozlamalari](PLAY-BILLING-SETUP.md).
- Reklama faqat debug banner va UMP uchun tayyor.
  [AdMob yo‘riqnomasi](ADMOB-SETUP.md).
- Mavzular alohida `ST` kalitida. [Dizayn tizimi](DESIGN_SYSTEM.md) va
  [skrinshotlar](../screenshots/phase04.3F/README.md) tasdiqlash uchun.
- Asl PNG fayllar [design-references](design-references/README.md) da.
  Token almashuvi va parallel RTDN uchun 68-to‘plamni ishlating.
- `BILLING_ON = false`, `ADS_ON = false`, `TIERS_PENDING = true`.
  Keyingi ish — haqiqiy Android mikrofon va kamera, restoran cheki, Admin MFA sinovi.
  `VOICE_AI_ON = false`, `SMART_CHECK_AI_ON = false`, `FINANCE_AI_ON = false`.
