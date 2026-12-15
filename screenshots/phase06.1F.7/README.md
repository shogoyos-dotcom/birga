# AllWallet 518 · tarjima va yangilanish dalillari

[Audit va qamrov](../../docs/localization/LOCALIZATION-STATUS.md) · [Ko‘rib chiqilgan matnlar](../../docs/localization/reviewed-phase06.1F.7.json) · [Qo‘llanmalar](../../docs/localization/USER-GUIDE-PACKETS.md)

[88-test](../../tests/88-user-guide-browser.mjs) mahalliy debug buildda katalogni ochadi. Namuna ichida yuqorida tarjima, pastda manba ko‘rinadi. Asosiy interfeys tili o‘zgarmaydi. Qo‘llanmada tarmoq uzilgan holda 18-bob topiladi, 19-bobga o‘tiladi. Oyna yopilib qayta ochilganda 19-bob tiklanadi. Oldingi bob tugmasi 18-bobni ochadi.

| 320 px, 150% | Tarjima | Mundarija | Oflayn qidiruv | Tiklangan 19-bob | Oldingi bob | A4 PDF, 5-bet |
|---|---|---|---|---|---|---|
| IT | [Yangilash](locale-preview-it.png) | [Ro‘yxat](guide-it.png) | [utile](search-it.png) | [Qaytarish](resumed-19-it.png) | [FIFO](restored-it.png) | [PDF](pdf-it.png) |
| TH | [Yangilash](locale-preview-th.png) | [Ro‘yxat](guide-th.png) | [กำไร](search-th.png) | [Qaytarish](resumed-19-th.png) | [FIFO](restored-th.png) | [PDF](pdf-th.png) |
| FIL | [Yangilash](locale-preview-fil.png) | [Ro‘yxat](guide-fil.png) | [tubo](search-fil.png) | [Qaytarish](resumed-19-fil.png) | [FIFO](restored-fil.png) | [PDF](pdf-fil.png) |

[106-test](../../tests/106-rtl-preview.mjs) AR va UR tarjima ko‘rigi va oflayn qo‘llanmalarini 320, 390 va 460 px oynada 100% va 150% matn bilan tekshiradi. To‘liq ilova RTL integratsiyasi bu sinovga kirmaydi.

## Android

[Yangilanish konfiguratsiyasi](../../tests/upgrade-release.json) 517 relizining imzolangan faylini ee42f95 manbasi va SHA-256 bilan bog‘laydi. 518 uchun joriy build manbasi tekshiriladi. [Reliz](https://github.com/shogoyos-dotcom/birga/releases/tag/allwallet-v0.5.18-debug) va [jurnal](https://github.com/shogoyos-dotcom/birga/releases/download/allwallet-v0.5.18-debug/allwallet-v0.5.18-android-qa.log) toza CI o‘rnatish va imzolangan APK ustidan yangilashni ajratadi. Android sinovida jarayon yopilib qayta ochilgach 18-bob tiklanishi kerak.

ADB’da Xiaomi aniqlanmadi. Xiaomi 11T va 14T Pro uchun yangilash, kamera/OCR, ovoz, biometrika va muqobil qulf, oflayn qo‘llanmani qayta ochish — NOT VERIFIED.
