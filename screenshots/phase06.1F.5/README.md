# AllWallet · v0.5.16 QA

| Til | Oflayn qo‘llanma | FIFO misoli | PDF sahifasi |
|---|---|---|---|
| Italiano | [Mundarija](guide-it.png) | [18-bob](fifo-it.png) | [5-sahifa](pdf-IT-5.png) |
| ไทย | [Mundarija](guide-th.png) | [18-bob](fifo-th.png) | [5-sahifa](pdf-TH-5.png) |
| Filipino | [Mundarija](guide-fil.png) | [18-bob](fifo-fil.png) | [5-sahifa](pdf-FIL-5.png) |

Tasvirlar lokal brauzer va PDF sahifalaridan. [88-test](../../tests/88-user-guide-browser.mjs) va [PDF hisoboti](../../docs/localization/USER-GUIDE-PACKETS.md). Faol interfeys tillari o‘zgarmadi. Sinovlar sun’iy ma’lumot bilan bajarildi.

## Brauzer

[515 → 516](../../tests/upgrade-web.mjs) lokal yangilash, oflayn navigatsiya va qayta ochishdan keyin [sinov yozuvlari](../../tests/upgrade-fixture.mjs) to‘liq teng. Balans 530 000, qoldiq 3 dona (36 000), qarz 70 000, kutilayotgan to‘lov 200 000. QA 516 va Pearl White saqlandi.

- Moliyaviy SHA-256 `e00225f039ecc7d12304143fa0954d72fd5d93ced4b8677994a6667e85743607`
- Barcha sinov yozuvlari `4c6931575a4030640da131c3adc541c9d71cef374ee5dcff8bd8a2322f1ba5d8`

## Android

[Relizdagi dalillar va yakuniy natijalar](https://github.com/shogoyos-dotcom/birga/releases/tag/allwallet-v0.5.16-debug) · [Actions](https://github.com/shogoyos-dotcom/birga/actions/workflows/android-apk.yml) · [Mahalliy SQLite sinovi](../../tests/upgrade-native.mjs).

Toza o‘rnatish va imzoli yangilash alohida ishlaydi. Ikkinchisi ikkala teg, commit, APK, SHA-256, paket, versiya va doimiy sertifikatni tekshiradi. Qabul mezoni 515 ustidan 516 ni `install -r` bilan o‘rnatish, SQLite yozuvlari va ikkala xeshning saqlanishi, oflayn rejimda uch tilda 18-bobni qayta ochish. [105-test](../../tests/105-upgrade-contract.mjs) yetishmagan APK bilan yangilashga yo‘l qo‘ymaydi.

ADB ro‘yxatida telefon yo‘q. Xiaomi 11T, 14T Pro, kamera, mikrofon va biometrika — NOT VERIFIED.

## Dastlabki sinov va qayta tekshiruv

[41e919c sinovi](https://github.com/shogoyos-dotcom/birga/actions/runs/49368051346) API 36 va 16 KB da 515 → 516 ustidan o‘rnatish, SQLite, navigatsiya, qayta ochish va uchala bobni tanlashdan o‘tdi. Birinchi tiklangan italyancha bobda qidiruv maydoni ko‘ringanda matn 102 piksel pastga siljidi. Shu sabab butun smoke sinovi FAIL.

[Taqqoslash](../../tests/upgrade-chapter.py) endi vertikal siljishni o‘lchaydi. Avvalgi ikki rasmning mos qismida farq 0,601. Boshqa til yoki mundarija bilan almashtirilganda test rad etdi. Matn, dialog sarlavhasi va SQLite indeksi mustaqil tekshiriladi. Reliz tegi, ilova kodi va imzolangan APK o‘zgarishsiz. Qayta sinov faqat ruxsat etilgan QA fayllari o‘zgarganda ota commitdagi ayni APKni qabul qiladi.
