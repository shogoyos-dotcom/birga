# AllWallet lokalizatsiya holati

«Mavjud» joriy tarjima borligini bildiradi. To‘liqlik va ona tili darajasidagi sifat hali tekshirilmagan. Ovoz tanish qurilma va uning oflayn til paketiga bog‘liq. Moliyaviy va biznes yordamchilari uchun har bir tildagi savol-javob alohida sinovdan o‘tishi kerak.

| Til | Interfeys | Qo‘llanma | PDF | Play materiallari | OCR | Voice | Finance | Business | Sifat |
|---|---|---|---|---|---|---|---|---|---|
| uz | Mavjud | 41 bob, loyiha | A4 loyiha | Mavjud | Lokal lotin/kirill modellari | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| en | Mavjud | 41 bob, loyiha | A4 loyiha | Mavjud | Lokal model | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| ru | Mavjud | 41 bob, loyiha | A4 loyiha | Mavjud | Lokal model | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| hi | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| es | 35 kalitli katalog | 41 bob, loyiha | A4 loyiha | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| pt-BR | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| id | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| ar | 35 kalitli katalog | 41 bob, loyiha | RTL A4 loyiha | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| tr | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| fr | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| ur | 35 kalitli katalog | 41 bob, loyiha | RTL A4 loyiha | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| bn | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| vi | 35 kalitli katalog | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| de | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| ja | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| ko | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| zh-CN | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| it | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| th | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |
| fil | Ochiq | Ochiq | Ochiq | Qisqa tavsif loyihasi | Model yo‘q | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan | Tekshirilmagan |

## 4–13-tillar katalogi

[Katalog](catalog-04-13.json) har bir kalit uchun `locales` tartibida 10 ta tarjima beradi. Arab va urdu tillari RTL deb belgilangan. Katalog 1 012 ta mavjud noyob kalitdan 35 tasini qamrab oladi. Tarjimalar sifat tekshiruvidan o‘tmagan. Sozlamalardagi sinov katalogi ularni ko‘rsatadi. Ilova tili o‘zgarmaydi. Arab va urdu namunalari Chromium brauzerida RTL holatida tekshirildi. Butun ilova va Android RTL sinovi NOT VERIFIED.

`node tests/89-localization-catalog.mjs` e’lon qilingan qamrov ichida to‘liq tarjima, noyob va mavjud kalitlar hamda til metama’lumotlarini tekshiradi. `--require-full` butun mavjud lug‘at uchun qat’iy rejim bo‘lib, hozircha 977 ta ochiq kalitni ko‘rsatadi.

## Yangi tillarda o‘lchangan qamrov

Foiz 1 012 ta mavjud lug‘at kalitiga nisbatan hisoblanadi. Ustunlar takrorlanmaydi: tekshirilgan qiymatlar qoralama sonidan chiqariladi. «Faol i18n» ilova tili sifatida ishlaydigan yangi tarjimalarni bildiradi. Sozlamalardagi namunalar bu songa kirmaydi.

<!-- localization-coverage -->
| Til | Qoralama va tekshirilmagan katalog | Mazmuni tekshirilgan | Faol i18n | Yetishmaydi |
|---|---:|---:|---:|---:|
| hi | 783/1012 (77.4%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 221/1012 (21.8%) |
| es | 760/1012 (75.1%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 244/1012 (24.1%) |
| pt-BR | 762/1012 (75.3%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 242/1012 (23.9%) |
| id | 761/1012 (75.2%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 243/1012 (24.0%) |
| ar | 778/1012 (76.9%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 226/1012 (22.3%) |
| tr | 768/1012 (75.9%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 236/1012 (23.3%) |
| fr | 748/1012 (73.9%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 256/1012 (25.3%) |
| ur | 782/1012 (77.3%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 222/1012 (21.9%) |
| bn | 776/1012 (76.7%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 228/1012 (22.5%) |
| vi | 767/1012 (75.8%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 237/1012 (23.4%) |
| de | 724/1012 (71.5%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 280/1012 (27.7%) |
| ja | 746/1012 (73.7%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 258/1012 (25.5%) |
| ko | 751/1012 (74.2%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 253/1012 (25.0%) |
| zh-CN | 749/1012 (74.0%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 255/1012 (25.2%) |
| it | 743/1012 (73.4%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 261/1012 (25.8%) |
| th | 757/1012 (74.8%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 247/1012 (24.4%) |
| fil | 757/1012 (74.8%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 247/1012 (24.4%) |
<!-- /localization-coverage -->

[Moliyaviy lug‘at](finance-glossary.json) 20 tilda 13 ta tushunchani qamrab oladi. [Ko‘rib chiqilgan matnlar](reviewed-finance.json) o‘zbekcha manbaga solishtirildi. Hisobni o‘chirishdagi DELETE buyrug‘i aynan saqlandi. Lokal model paketlari sifat tekshiruvi kutilayotgan qoralamalardir. [M2M100 modeli](https://huggingface.co/facebook/m2m100_418M).

## Qo‘llanmalar va Play

O‘zbek, ingliz, rus, arab, urdu va ispan tillarida 41 bobli HTML va A4 PDF loyihalari mavjud. Arab va urdu qo‘llanmalari til namunalari orqali ochiladi va brauzerda RTL tekshirildi. [PDF fayllari](../user-guide/pdf/) ilovadan tashqarida saqlanadi. [Play nomi, tavsifi va reliz eslatmasi](play-listing-drafts.json) hamda [qisqa tavsiflar](play-short-descriptions.json) 20 tilni qamrab oladi. Ispan tili uchun ikkita variant mavjud. Mahalliylashtirilgan Play tasvirlari, maxfiylik matni va App Access yo‘riqnomasi ochiq. O‘zbekcha listing matni loyiha sifatida saqlanadi. [Store Listing tillari](https://support.google.com/googleplay/android-developer/answer/9844778#zippy=%2Cview-list-of-available-languages).

## Ixtiyoriy OCR modellari rejasi

Har bir model uchun til kodi, dvigatel versiyasi, manba, litsenziya, fayl hajmi va SHA-256 xeshini versiyalangan manifestda qayd eting. Foydalanuvchi hajmni ko‘rib, modelni o‘zi yuklasin. Vaqtinchalik faylning hajmi va SHA-256 qiymatini tekshirib, mos bo‘lsa lokal keshga o‘tkazing. Uzilish yoki xesh farqida avvalgi ishlaydigan modeldan foydalaning. Yuklash kanaliga chek, OCR matni va hisob ma’lumotlarini yubormang. Model yo‘q yoki mos kelmasa qo‘lda kiritish imkonini ko‘rsating.
