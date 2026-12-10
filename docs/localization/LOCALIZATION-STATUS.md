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
| hi | 994/1012 (98.2%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 10/1012 (1.0%) |
| es | 965/1012 (95.4%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 39/1012 (3.9%) |
| pt-BR | 971/1012 (95.9%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 33/1012 (3.3%) |
| id | 965/1012 (95.4%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 39/1012 (3.9%) |
| ar | 990/1012 (97.8%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 14/1012 (1.4%) |
| tr | 969/1012 (95.8%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 35/1012 (3.5%) |
| fr | 952/1012 (94.1%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 52/1012 (5.1%) |
| ur | 994/1012 (98.2%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 10/1012 (1.0%) |
| bn | 987/1012 (97.5%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 17/1012 (1.7%) |
| vi | 973/1012 (96.1%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 31/1012 (3.1%) |
| de | 937/1012 (92.6%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 67/1012 (6.6%) |
| ja | 984/1012 (97.2%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 20/1012 (2.0%) |
| ko | 988/1012 (97.6%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 16/1012 (1.6%) |
| zh-CN | 987/1012 (97.5%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 17/1012 (1.7%) |
| it | 976/1012 (96.4%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 28/1012 (2.8%) |
| th | 995/1012 (98.3%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 9/1012 (0.9%) |
| fil | 995/1012 (98.3%) | 8/1012 (0.8%) | 0/1012 (0.0%) | 9/1012 (0.9%) |
<!-- /localization-coverage -->

[Moliyaviy lug‘at](finance-glossary.json) 20 tilda 13 ta tushunchani qamrab oladi. [Ko‘rib chiqilgan matnlar](reviewed-finance.json) o‘zbekcha manbaga solishtirildi. Hisobni o‘chirishdagi DELETE buyrug‘i aynan saqlandi. Lokal model paketlari sifat tekshiruvi kutilayotgan qoralamalardir. [M2M100 modeli](https://huggingface.co/facebook/m2m100_418M).

## Qo‘llanmalar va Play

O‘zbek, ingliz, rus, arab, urdu va ispan tillarida 41 bobli HTML va A4 PDF loyihalari mavjud. Arab va urdu qo‘llanmalari til namunalari orqali ochiladi va brauzerda RTL tekshirildi. [PDF fayllari](../user-guide/pdf/) ilovadan tashqarida saqlanadi. [Play nomi, tavsifi va reliz eslatmasi](play-listing-drafts.json) hamda [qisqa tavsiflar](play-short-descriptions.json) 20 tilni qamrab oladi. Ispan tili uchun ikkita variant mavjud. Mahalliylashtirilgan Play tasvirlari, maxfiylik matni va App Access yo‘riqnomasi ochiq. O‘zbekcha listing matni loyiha sifatida saqlanadi. [Store Listing tillari](https://support.google.com/googleplay/android-developer/answer/9844778#zippy=%2Cview-list-of-available-languages).

## Ixtiyoriy OCR modellari rejasi

Har bir model uchun til kodi, dvigatel versiyasi, manba, litsenziya, fayl hajmi va SHA-256 xeshini versiyalangan manifestda qayd eting. Foydalanuvchi hajmni ko‘rib, modelni o‘zi yuklasin. Vaqtinchalik faylning hajmi va SHA-256 qiymatini tekshirib, mos bo‘lsa lokal keshga o‘tkazing. Uzilish yoki xesh farqida avvalgi ishlaydigan modeldan foydalaning. Yuklash kanaliga chek, OCR matni va hisob ma’lumotlarini yubormang. Model yo‘q yoki mos kelmasa qo‘lda kiritish imkonini ko‘rsating.
