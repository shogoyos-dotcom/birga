# AllWallet 517 · tarjima va yangilanish sinovlari

[Audit](../../docs/localization/LOCALIZATION-STATUS.md) · [manba va xeshlar](../../docs/localization/reviewed-phase06.1F.6.json) · [ilovadagi qo‘llanmalar](../../docs/user-guide/) · [PDFlar](../../docs/user-guide/pdf/)

### Brauzer

[88-test](../../tests/88-user-guide-browser.mjs) QA namunasidagi o‘zgartirilmagan matnlarni DOM dan olib, ularning manba va tarjima xeshlariga mosligini tekshiradi. [106-test](../../tests/106-rtl-preview.mjs) alohida sinovda namunaga “Sana (QA)” satrini vaqtincha qo‘shadi. Ushbu satr ilovada saqlanmaydi. Lotincha ism, manfiy son, o‘nlik nuqta, UZS, USD, sana, FIFO va DELETE ketma-ketligi tekshiriladi.

Quyida 150% matnli sahifalar. Uchala kenglikda 100% va 150% sinovdan o‘tdi. Sinov doirasi tarjima namunalari, oflayn qidiruv, yo‘nalish, 41 bob navigatsiyasi va bobni tiklash bilan cheklangan. Faol interfeys tili o‘zgarmagan.

| Til, px | Sinov raqamlari | Mundarija | 18-bob | 39-bob |
|---|---|---|---|---|
| ar, 320 | [Sana va summa](ar-320-values.png) | [Boblar](ar-320-contents.png) | [FIFO](ar-320-FIFO.png) | [DELETE](ar-320-delete.png) |
| ar, 390 | [Sana va summa](ar-390-values.png) | [Boblar](ar-390-contents.png) | [FIFO](ar-390-FIFO.png) | [DELETE](ar-390-delete.png) |
| ar, 460 | [Sana va summa](ar-460-values.png) | [Boblar](ar-460-contents.png) | [FIFO](ar-460-FIFO.png) | [DELETE](ar-460-delete.png) |
| ur, 320 | [Sana va summa](ur-320-values.png) | [Boblar](ur-320-contents.png) | [FIFO](ur-320-FIFO.png) | [DELETE](ur-320-delete.png) |
| ur, 390 | [Sana va summa](ur-390-values.png) | [Boblar](ur-390-contents.png) | [FIFO](ur-390-FIFO.png) | [DELETE](ur-390-delete.png) |
| ur, 460 | [Sana va summa](ur-460-values.png) | [Boblar](ur-460-contents.png) | [FIFO](ur-460-FIFO.png) | [DELETE](ur-460-delete.png) |

### Oflayn matn va PDF

| Til | Ilova | PDFdagi FIFO | PDFdagi AI Smart Check |
|---|---|---|---|
| es | [18-bob](fifo-es.png) | [5-sahifa](pdf-ES-5.png) | [6-sahifa](pdf-ES-6.png) |
| ar | [18-bob](fifo-ar.png) | [5-sahifa](pdf-AR-5.png) | [6-sahifa](pdf-AR-6.png) |
| ur | [18-bob](fifo-ur.png) | [5-sahifa](pdf-UR-5.png) | [6-sahifa](pdf-UR-6.png) |

[PDF testi](../../tests/guide-pdf-check.py) 172 sahifa va 820 manzilni tekshirdi. PDFdagi tutash yozuv va lotincha nomlarni solishtirish uchun belgilar yo‘nalishi hisobga olindi. Mazmun AI yordamida tekshirildi. Ona tili mutaxassisi tasdig‘i olinmagan.

### Yangilanish

[Mahalliy brauzer](../../tests/upgrade-web.mjs) 516 manbasi 41e919c bilan yangilandi. [Sun’iy ma’lumot](../../tests/upgrade-fixture.mjs) saqlandi. Balans 530 000, qoldiq 3 dona, qarz 70 000, qoralama 200 000, profil QA 517, mavzu Pearl White.

- Moliyaviy SHA-256 `c506dacae2cfc3614c6b618394ee6b269f7fa9d77798f5e9508decfb0f1b1b07`
- Umumiy SHA-256 `16fd88c06b81a0affac222a43df432a950401e6161f06bcfc4b98635d1133ef1`

[Android sinovi](../../tests/upgrade-native.mjs) alohida baholanadi. [Reliz va yakuniy jurnal](https://github.com/shogoyos-dotcom/birga/releases/tag/allwallet-v0.5.17-debug) · [Actions](https://github.com/shogoyos-dotcom/birga/actions/workflows/android-apk.yml). 516 va 517 APKlarining manba commiti, paket, versiya, imzo va xesh tekshiruvlari majburiy.

ADB 36.0.2 ro‘yxatida qurilma yo‘q. Xiaomi 11T/14T Pro model va HyperOS versiyasi, ustidan yangilash, navigatsiya, oflayn qo‘llanma, restart, kamera/OCR, haqiqiy ovozli qoralama va biometrikadan muqobil qulfga qaytish — NOT VERIFIED.
