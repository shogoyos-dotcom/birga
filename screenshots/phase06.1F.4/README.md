# AllWallet 0.5.15 · PHASE 06.1F.4

## Qo‘llanmalar va brauzer

- [Yapon](fifo-ja.png), [koreys](fifo-ko.png) va [xitoy](fifo-zh-CN.png) tillaridagi 18-boblar haqiqiy Chromium ekranidan olindi. [88-test](../../tests/88-user-guide-browser.mjs) qidiruv, o‘tish va avvalgi bobni tiklashni tekshiradi. [89-test](../../tests/89-localization-catalog.mjs) lug‘atdagi manba va tarjima xeshini solishtiradi.
- PDFdan olingan to‘liq A4 sahifalar — [JA](pdf-JA-5.png), [KO](pdf-KO-5.png), [zh-CN](pdf-ZH-CN-5.png), [FR](pdf-FR-8.png), [BN](pdf-BN-7.png), [VI](pdf-VI-8.png), [DE](pdf-DE-8.png). [PDF tekshiruvi](../../tests/guide-pdf-check.py) yetti nashrning 60 sahifasini qayta ochdi. Har birida 41 bob va mundarijadan 41 manzil tekshirildi. [Mazmuniy tahrir holati](../../docs/localization/USER-GUIDE-PACKETS.md).
- [Brauzer yangilanishi](../../tests/upgrade-web.mjs) 514 commitidagi resurslarni ochib, shu manzilda yangi buildga o‘tadi. Tashqi tarmoq yopiq, service worker chetlab o‘tiladi. Bu sinov Android SQLite natijasini bildirmaydi.
- [Sun’iy holat](../../tests/upgrade-fixture.mjs) — 500 000 + 30 000 = 530 000 UZS, 3 dona × 12 000 = 36 000 UZS ombor, 80 000 − 10 000 = 70 000 UZS qarz, 200 000 UZS to‘lov qoralamasi, QA 515 profil va Pearl White tanlovi. Profilning saqlangan tanlovi pulli huquq bermaydi.
- Moliyaviy SHA-256 yangilashdan oldin, keyin va brauzer qayta ochilganda bir xil — `808ec84ee23df6a71732f5b24f2f3de63025c14a68a42ac0432ebcb309f8ad00`. Qoralama va sozlamalar ham kiritilgan xesh — `b6c5e9aadf1295dc7fa60f1e128f9474712f8934ae52dd30bc91b7ca090a89bd`. Kutilgan moliyaviy migratsiya yo‘q.

## Android

[514 diagnostikasi](https://github.com/shogoyos-dotcom/birga/releases/download/allwallet-v0.5.14-debug/allwallet-v0.5.14-android-qa.log) host emulyatori qulaganini ko‘rsatdi. Ilova sabab bo‘lgani tasdiqlanmadi. [Birinchi qayta sinovda](https://github.com/shogoyos-dotcom/birga/actions/runs/49341476216) Ubuntu 26.04 runnerida `emulator -version` grafik binari libpulse.so.0 kutubxonasini topmadi. Sinov Ubuntu 24.04 ga ajratildi. SDK versiyasi source.properties dan olinadi. [Android tavsiyasiga](https://developer.android.com/studio/run/emulator-acceleration) ko‘ra eskirgan swiftshader_indirect o‘rniga swiftshader sinab ko‘rildi. [514 sinovida](https://github.com/shogoyos-dotcom/birga/actions/runs/49342894242/job/151842774040) ikkala rejim ham SwiftShader Indirect yo‘lini tanlagan. API 36, 16 384 bayt, APKsiz 80 soniya va toza o‘rnatish o‘tdi. WebView grafik xotira ogohlantirishidan keyin host 139 kodi bilan to‘xtadi. Keyingi sinov uchun Mesa lavapipe tanlandi. Vulkan o‘chiq. WebView debugging o‘chiq qoladi, boshqaruv Android UI Automator orqali.

[Emulyator nazorati](../../tools/android-emulator-qa.sh) va [WebView/SQLite sinovi](../../tests/upgrade-native.mjs) faqat vaqtinchalik CI emulyatorida ishlaydi. Avval 80 soniya APKsiz tizim ekraniga yuklama beriladi. Keyin WebView, real SQLite, navigatsiya, oflayn matn, PNG mazmuni va qayta ishga tushirish sinaladi. Imzoli sinov qayta ishga tushirilganda aynan reliz APKlari solishtiriladi. Natijani [reliz dalillarida](https://github.com/shogoyos-dotcom/birga/releases/tag/allwallet-v0.5.15-debug) alohida tekshiring.

Xiaomi 11T va 14T Pro ADB ro‘yxatida yo‘q. Jismoniy qurilma, kamera, mikrofon va biometrika **NOT VERIFIED**.

[Mesa sinovida](https://github.com/shogoyos-dotcom/birga/actions/runs/49344796331/job/151857603214) 515 toza o‘rnatildi, bosh ekran va besh bo‘lim ochildi. UI Automator pastki panel yopib turgan tugmani bosib, «Amaliyotlar»ga qaytgan. Sinov shu nuqtada FAIL. Host va ilova crash jurnallari bo‘sh. Keyingi tekshiruv tugmani paneldan yuqoriga aylantiradi, ochilgan oynani tasdiqlaydi va SQLite qayta ochilishini qo‘llanmalardan oldin ham tekshiradi.
