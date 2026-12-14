# HANDOFF — AllWallet

**PHASE 06.1F.4** · PR [#47](https://github.com/shogoyos-dotcom/birga/pull/47) ochiq, v0.5.15 (515) QA. Avval [STATUS](STATUS.md), [TOKEN_RULES](TOKEN_RULES.md) va [DATA_SAFETY](DATA_SAFETY.md) ni o‘qing.

Qo‘llanmalar 17/20. Keyingi paket [it, th, fil](localization/USER-GUIDE-PACKETS.md). Yangi tillarni ommaviy tanlovga qo‘shmang. [UI auditi](localization/LOCALIZATION-STATUS.md) xeshli va eski tekshiruvlarni alohida sanaydi. Matn o‘zgarsa, manba va ko‘rsatiladigan tarjimani qayta solishtiring. Qayta tahrirsiz xeshlarni yangilamang.

- Katalog nazorati uchun `node tests/89-localization-catalog.mjs --require-full --check-status`.
- [PDF testi](../tests/guide-pdf-check.py) va [PWA yangilanishi](../tests/upgrade-web.mjs). Ikkinchisi 514 commitini va faqat lokal debug serverni talab qiladi.
- Android CI toza o‘rnatish va imzolangan APKlar sinovlarini ajratadi. 515 tegi ayni commitda bo‘lganda signed-qa ishini qayta ishga tushirish 514 ustidan 515 o‘rnatadi. [Sinov va cheklovlar](../screenshots/phase06.1F.4/).
- Xiaomi 11T va 14T Pro faqat ajratilgan QA profilida. Haqiqiy hisob, production migratsiya, main va Play taqiqlangan. [Imzo va zaxira](DEBUG-BACKUP-RESTORE.md).
- [Ilgari bajarilgan ishlar va sozlash havolalari](https://github.com/shogoyos-dotcom/birga/blob/cc820dbfb370cb37a090b2cf1b011fb53fc27f35/docs/HANDOFF.md).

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

- `BILLING_ON = false`, `ADS_ON = false`, `TIERS_PENDING = true`.
  Keyingi ish — haqiqiy Android mikrofon va kamera, restoran cheki, Admin MFA sinovi.
  `VOICE_AI_ON = false`, `SMART_CHECK_AI_ON = false`, `FINANCE_AI_ON = false`.
