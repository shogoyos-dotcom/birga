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

[Katalog](catalog-04-13.json) har bir kalit uchun `locales` tartibida 10 ta tarjima beradi. Arab va urdu tillari RTL deb belgilangan. Katalog 1 018 ta mavjud noyob kalitdan 35 tasini qamrab oladi. Tarjimalar sifat tekshiruvidan o‘tmagan. Sozlamalardagi sinov katalogi ularni ko‘rsatadi. Ilova tili o‘zgarmaydi. Arab va urdu namunalari Chromium brauzerida RTL holatida tekshirildi. Butun ilova va Android RTL sinovi NOT VERIFIED.

`node tests/89-localization-catalog.mjs` e’lon qilingan qamrov ichida to‘liq tarjima, noyob va mavjud kalitlar hamda til metama’lumotlarini tekshiradi. `--require-full` butun mavjud lug‘at uchun qat’iy rejim bo‘lib, hozircha 983 ta ochiq kalitni ko‘rsatadi.

## Yangi tillarda o‘lchangan qamrov

Foiz 1 018 ta mavjud lug‘at kalitiga nisbatan hisoblanadi. Ustunlar takrorlanmaydi: tekshirilgan qiymatlar qoralama sonidan chiqariladi. «Faol i18n» ilova tili sifatida ishlaydigan yangi tarjimalarni bildiradi. Sozlamalardagi namunalar bu songa kirmaydi.

<!-- localization-coverage -->
| Til | Qoralama va tekshirilmagan katalog | Mazmuni tekshirilgan | Faol i18n | Yetishmaydi |
|---|---:|---:|---:|---:|
| hi | 990/1018 (97.2%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 13/1018 (1.3%) |
| es | 961/1018 (94.4%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 42/1018 (4.1%) |
| pt-BR | 967/1018 (95.0%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 36/1018 (3.5%) |
| id | 960/1018 (94.3%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 43/1018 (4.2%) |
| ar | 986/1018 (96.9%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 17/1018 (1.7%) |
| tr | 963/1018 (94.6%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 40/1018 (3.9%) |
| fr | 947/1018 (93.0%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 56/1018 (5.5%) |
| ur | 990/1018 (97.2%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 13/1018 (1.3%) |
| bn | 983/1018 (96.6%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 20/1018 (2.0%) |
| vi | 967/1018 (95.0%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 36/1018 (3.5%) |
| de | 932/1018 (91.6%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 71/1018 (7.0%) |
| ja | 979/1018 (96.2%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 24/1018 (2.4%) |
| ko | 984/1018 (96.7%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 19/1018 (1.9%) |
| zh-CN | 983/1018 (96.6%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 20/1018 (2.0%) |
| it | 971/1018 (95.4%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 32/1018 (3.1%) |
| th | 989/1018 (97.2%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 14/1018 (1.4%) |
| fil | 991/1018 (97.3%) | 15/1018 (1.5%) | 0/1018 (0.0%) | 12/1018 (1.2%) |
<!-- /localization-coverage -->

[Moliyaviy lug‘at](finance-glossary.json) 20 tilda 13 ta tushunchani qamrab oladi. [Ko‘rib chiqilgan matnlar](reviewed-finance.json) o‘zbekcha manbaga solishtirildi. Hisobni o‘chirishdagi DELETE buyrug‘i aynan saqlandi. Lokal model paketlari sifat tekshiruvi kutilayotgan qoralamalardir. [M2M100 modeli](https://huggingface.co/facebook/m2m100_418M).

## Qo‘llanmalar va Play

O‘zbek, ingliz, rus, arab, urdu va ispan tillarida 41 bobli HTML va A4 PDF loyihalari mavjud. Arab va urdu qo‘llanmalari til namunalari orqali ochiladi va brauzerda RTL tekshirildi. [PDF fayllari](../user-guide/pdf/) ilovadan tashqarida saqlanadi. [Play nomi, tavsifi va reliz eslatmasi](play-listing-drafts.json) hamda [qisqa tavsiflar](play-short-descriptions.json) 20 tilni qamrab oladi. Ispan tili uchun ikkita variant mavjud. Mahalliylashtirilgan Play tasvirlari, maxfiylik matni va App Access yo‘riqnomasi ochiq. O‘zbekcha listing matni loyiha sifatida saqlanadi. [Store Listing tillari](https://support.google.com/googleplay/android-developer/answer/9844778#zippy=%2Cview-list-of-available-languages).

## Ixtiyoriy OCR modellari rejasi

Har bir model uchun til kodi, dvigatel versiyasi, manba, litsenziya, fayl hajmi va SHA-256 xeshini versiyalangan manifestda qayd eting. Foydalanuvchi hajmni ko‘rib, modelni o‘zi yuklasin. Vaqtinchalik faylning hajmi va SHA-256 qiymatini tekshirib, mos bo‘lsa lokal keshga o‘tkazing. Uzilish yoki xesh farqida avvalgi ishlaydigan modeldan foydalaning. Yuklash kanaliga chek, OCR matni va hisob ma’lumotlarini yubormang. Model yo‘q yoki mos kelmasa qo‘lda kiritish imkonini ko‘rsating.
