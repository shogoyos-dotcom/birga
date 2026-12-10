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

[Katalog](catalog-04-13.json) har bir kalit uchun `locales` tartibida 10 ta tarjima beradi. Arab va urdu tillari RTL deb belgilangan. Katalog 1 017 ta mavjud noyob kalitdan 35 tasini qamrab oladi. Tarjimalar sifat tekshiruvidan o‘tmagan. Sozlamalardagi sinov katalogi ularni ko‘rsatadi. Ilova tili o‘zgarmaydi. Arab va urdu namunalari Chromium brauzerida RTL holatida tekshirildi. Butun ilova va Android RTL sinovi NOT VERIFIED.

`node tests/89-localization-catalog.mjs` e’lon qilingan qamrov ichida to‘liq tarjima, noyob va mavjud kalitlar hamda til metama’lumotlarini tekshiradi. `--require-full` butun mavjud lug‘at uchun qat’iy rejim bo‘lib, hozircha 982 ta ochiq kalitni ko‘rsatadi.

## Yangi tillarda o‘lchangan qamrov

Foiz 1 017 ta mavjud lug‘at kalitiga nisbatan hisoblanadi. Ustunlar takrorlanmaydi: tekshirilgan qiymatlar qoralama sonidan chiqariladi. «Faol i18n» ilova tili sifatida ishlaydigan yangi tarjimalarni bildiradi. Sozlamalardagi namunalar bu songa kirmaydi.

<!-- localization-coverage -->
| Til | Qoralama va tekshirilmagan katalog | Mazmuni tekshirilgan | Faol i18n | Yetishmaydi |
|---|---:|---:|---:|---:|
| hi | 990/1017 (97.3%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 12/1017 (1.2%) |
| es | 961/1017 (94.5%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 41/1017 (4.0%) |
| pt-BR | 967/1017 (95.1%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 35/1017 (3.4%) |
| id | 960/1017 (94.4%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 42/1017 (4.1%) |
| ar | 986/1017 (97.0%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 16/1017 (1.6%) |
| tr | 963/1017 (94.7%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 39/1017 (3.8%) |
| fr | 947/1017 (93.1%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 55/1017 (5.4%) |
| ur | 990/1017 (97.3%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 12/1017 (1.2%) |
| bn | 983/1017 (96.7%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 19/1017 (1.9%) |
| vi | 967/1017 (95.1%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 35/1017 (3.4%) |
| de | 932/1017 (91.6%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 70/1017 (6.9%) |
| ja | 979/1017 (96.3%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 23/1017 (2.3%) |
| ko | 984/1017 (96.8%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 18/1017 (1.8%) |
| zh-CN | 983/1017 (96.7%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 19/1017 (1.9%) |
| it | 971/1017 (95.5%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 31/1017 (3.0%) |
| th | 989/1017 (97.2%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 13/1017 (1.3%) |
| fil | 991/1017 (97.4%) | 15/1017 (1.5%) | 0/1017 (0.0%) | 11/1017 (1.1%) |
<!-- /localization-coverage -->

[Moliyaviy lug‘at](finance-glossary.json) 20 tilda 13 ta tushunchani qamrab oladi. [Ko‘rib chiqilgan matnlar](reviewed-finance.json) o‘zbekcha manbaga solishtirildi. Hisobni o‘chirishdagi DELETE buyrug‘i aynan saqlandi. Lokal model paketlari sifat tekshiruvi kutilayotgan qoralamalardir. [M2M100 modeli](https://huggingface.co/facebook/m2m100_418M).

## Qo‘llanmalar va Play

O‘zbek, ingliz, rus, arab, urdu va ispan tillarida 41 bobli HTML va A4 PDF loyihalari mavjud. Arab va urdu qo‘llanmalari til namunalari orqali ochiladi va brauzerda RTL tekshirildi. [PDF fayllari](../user-guide/pdf/) ilovadan tashqarida saqlanadi. [Play nomi, tavsifi va reliz eslatmasi](play-listing-drafts.json) hamda [qisqa tavsiflar](play-short-descriptions.json) 20 tilni qamrab oladi. Ispan tili uchun ikkita variant mavjud. Mahalliylashtirilgan Play tasvirlari, maxfiylik matni va App Access yo‘riqnomasi ochiq. O‘zbekcha listing matni loyiha sifatida saqlanadi. [Store Listing tillari](https://support.google.com/googleplay/android-developer/answer/9844778#zippy=%2Cview-list-of-available-languages).

## Ixtiyoriy OCR modellari rejasi

Har bir model uchun til kodi, dvigatel versiyasi, manba, litsenziya, fayl hajmi va SHA-256 xeshini versiyalangan manifestda qayd eting. Foydalanuvchi hajmni ko‘rib, modelni o‘zi yuklasin. Vaqtinchalik faylning hajmi va SHA-256 qiymatini tekshirib, mos bo‘lsa lokal keshga o‘tkazing. Uzilish yoki xesh farqida avvalgi ishlaydigan modeldan foydalaning. Yuklash kanaliga chek, OCR matni va hisob ma’lumotlarini yubormang. Model yo‘q yoki mos kelmasa qo‘lda kiritish imkonini ko‘rsating.
