# AllWallet lokalizatsiya holati

Foydalanuvchi tillari — uz, ru, en. Yangi 17 til faqat QA ko‘rish rejimida. Qamrov amaldagi lug‘at, asosiy katalog, 01–10 paketlari va ilovada ustun turadigan moliyaviy lug‘at qiymatlari asosida hisoblanadi.

## PHASE 06.1F.6 · Tekshiruv manbalari

- [ES, AR, UR va obuna matnlari](reviewed-phase06.1F.6.json) ilova konteksti va [moliyaviy lug‘at](finance-glossary.json) bilan AI yordamida solishtirildi. Uch tilning barcha kalitlari, jumladan eski qaydlari qayta ko‘rildi. Ona tili mutaxassisi tasdig‘i olinmagan. 17 tilning barchasi faqat sinov namunalari sifatida ochiladi.
- Boshqa tillarda faqat obuna sinovi, tugmalar, qolgan kunlar va foydalanilgan muddatga tegishli so‘zlar tekshirildi. Oldingi xeshli qiymatlar takroran yozilmadi. “Sinov katalogi” alohida kontekst. Ispancha Plan, Total, No, Manual va oy qisqartmalari kabi tabiiy mosliklar kalit va xesh bilan himoyalangan.
- Joriy va [F.3](reviewed-phase06.1F.3.json), [F.4](reviewed-phase06.1F.4.json), [F.5](reviewed-phase06.1F.5.json) qaydlarida SHA-256 uchun UTF-8 dagi bo‘shliqsiz JSON massivi ishlatiladi — `[uzKalit, ruManba, enManba, ko‘rsatiladiganTarjima]`. Katalog, paket, lug‘at va maxsus tuzatmalar shu tartibda qo‘llanadi. [89-test](../../tests/89-localization-catalog.mjs) manba yoki yakuniy matn o‘zgarsa to‘xtaydi. [88-test](../../tests/88-user-guide-browser.mjs) xeshni DOM dagi matndan tekshiradi. Mazmunan qayta ko‘rmasdan xesh yangilanmaydi.
- [Eski moliyaviy lug‘at](reviewed-finance.json) va [F.2](reviewed-phase06.1F.2.json) dagi qaydlar yangi xeshli hisob bilan kesishsa, avtomatik ravishda eski ustundan chiqariladi. [Avtomatik audit](../../tests/localization-quality.mjs) aniqlagan ochiq belgilar “Shubhali” ustunida. Bu test mazmuniy yoki mutaxassis tasdig‘ini bermaydi.
- [RTL sinovi](../../tests/106-rtl-preview.mjs) arab va urdu namunalari hamda mahalliy qo‘llanmalarni qamraydi. To‘liq ilova oqimlari faqat faol tillarda mavjud. Qo‘llanma va PDF ustunlari boblar soni va fayl mavjudligini bildiradi. [Mazmun va ko‘rinish tekshiruvlari](USER-GUIDE-PACKETS.md).

### Ekran bo‘yicha tekshiruv

| Kontekst | Ajratilgan ma’nolar |
|---|---|
| Guruh balansi va hisob-kitob | «Sizga qaytariladi» — olinadigan, «Siz qaytarasiz» — beriladigan summa. Chekdagi to‘lovchi va tushumni qabul qiluvchi boshqa-boshqa rollar. |
| Ombor, guruh kassasi va FIFO | Kirim va chiqim pul oqimida daromad va xarajat, omborda tovar kirishi va chiqishi. Tovar qaytarish, harakatni teskari yozish va haqiqiy pulni qaytarish ajratildi. |
| AI Business va hisobot | Tushumdan FIFO tannarxi ayiriladi. Yalpi foydadan belgilangan operatsion xarajatlar ayirilsa taxminiy sof foyda chiqadi. Miqdor, birlik narxi va jami alohida. |
| Tarif va xavfsizlik | Bepul sinov, to‘lov kutilishi, avtomatik uzaytirishni bekor qilish, pul qaytarilishi va huquq bekor bo‘lishi ajratildi. PIN, biometrika, guruh huquqlari, zaxira, tiklash hamda DELETE buyrug‘i tekshirildi. |

<!-- localization-coverage -->
1082 noyob UI kalit · 17 yangi til · 18394 zarur qiymat · 9993 qoralama · 8201 xeshli · 200 eski qayd · 0 yetishmaydi · 0 ochiq kalit.

| Til | Qoralama | Xeshli | Eski qayd | Shubhali | Yetishmaydi | Faol i18n | Qo‘llanma | PDF |
|---|---:|---:|---:|---:|---:|---:|---|---|
| uz | — | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| ru | — | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| en | — | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| hi | 1038 | 9 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| es | 0 | 1082 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| pt-BR | 1038 | 9 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| id | 1038 | 9 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| ar | 0 | 1082 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| tr | 1038 | 9 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| fr | 1029 | 38 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| ur | 0 | 1082 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| bn | 1029 | 38 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| vi | 1029 | 38 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| de | 1029 | 38 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| ja | 324 | 758 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| ko | 324 | 758 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| zh-CN | 324 | 758 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| it | 251 | 831 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| th | 251 | 831 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| fil | 251 | 831 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
<!-- /localization-coverage -->

Jadvalni yangilash uchun `node tests/89-localization-catalog.mjs --write-status`. CI `--check-status` orqali tafovutni topadi. `--require-full` barcha 17 yangi tilning umumiy qamrovini tekshiradi.

Qo‘llanmalar tarixi [USER-GUIDE-PACKETS.md](USER-GUIDE-PACKETS.md) da.
