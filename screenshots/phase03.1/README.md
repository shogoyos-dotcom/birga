# PHASE 03.1 — yakuniy barqarorlik va Android tayyorligi

Bu bosqichda tuzatishlar asosan **ko‘rinmaydigan** joylarda: parallel
yozish, saqlash xatolari, sinxronizatsiya, service worker. Shuning
uchun bu yerda ikkita **yangi holat** va oddiy ekranlarning
o‘zgarmaganini ko‘rsatuvchi to‘plam bor.

Hamma rasm **brauzerda ishlayotgan ilovadan** olingan
(`tests/shots.mjs`), ma‘lumot — **o‘ylab topilgan test ma‘lumoti**.

## Yangi holatlar

| Holat | Nima ko‘rinadi | Rasm |
|---|---|---|
| **Egasi noma‘lum guruhlar** | Birinchi autentifikatsiyada qurilmada boshqa hisobning guruhlari qolgan: ular **ko‘rsatilmaydi**, lekin «**o‘chirilmadi**» deb aytiladi va diskda joyida qoladi | [yorug‘](holatlar/07-egasi-nomalum-yorug.png) · [qorong‘i](holatlar/07-egasi-nomalum-qorongi.png) |
| **To‘liqsiz javob** | Serverdan noto‘liq javob keldi (ichki massiv massiv emas): ekranda oxirgi **ishonchli** nusxa turibdi va hisobot «**YAKUNIY emas**» deb ogohlantiriladi | [yorug‘](holatlar/08-toliqsiz-javob-yorug.png) · [qorong‘i](holatlar/08-toliqsiz-javob-qorongi.png) |

Telefon ko‘rinishi — [`viewport/`](viewport) papkasida.

## Oddiy ekranlar o‘zgarmadi

Uch kenglik × ikki mavzu × olti ekran qaytadan olindi va PHASE 03
bilan solishtirildi:

| | Natija |
|---|---|
| O‘lchamlar (piksel×piksel) | **hammasi aynan bir xil** |
| Bayt-baytigacha teng | 17 ta (va 12 ta `viewport/` ning hammasi) |
| Qolganlari | farq **1 500 pikseldan kam** (≈ 0,06 %) — matn tekislash (anti-aliasing) darajasidagi shovqin, joylashuv o‘zgarmagan |

Ya‘ni PHASE 03.1 tuzatishlari interfeysga tegmadi; yangi narsa —
faqat yuqoridagi ikkita ogohlantirish.

## Saqlash xatolari qanday ko‘rinadi

«Oxirgi amal saqlanmadi» kartasi PHASE 03 da olingan:
[xotira to‘ldi](../phase03/holatlar/05-xotira-toldi-yorug.png). PHASE
03.1 da uning **matni** biroz aniqlashtirildi («qurilma xotirasiga
yozib bo‘lmadi»), chunki endi u faqat kvota emas, `JSON.stringify`
xatosi va o‘qish/yozishning ikkalasi ham ishlamagan holatni ham
qamrab oladi.
