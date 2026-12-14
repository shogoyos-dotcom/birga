# AllWallet lokalizatsiya holati

Foydalanuvchi tillari — uz, ru, en. Yangi 17 til faqat QA ko‘rish rejimida. Qamrov amaldagi lug‘at, asosiy katalog, 01–10 paketlari va ilovada ustun turadigan moliyaviy lug‘at qiymatlari asosida hisoblanadi.

## PHASE 06.1F.5 · Tekshiruv manbalari

- [IT, TH, FIL konteksti va xeshlari](reviewed-phase06.1F.5.json) — har tilda oldingi 758 kalit va 73 qo‘shimcha matn. To‘lovchi, qarz yo‘nalishi, tushum, FIFO, sinov muddati, ma’lumotni almashtirish, tiklash va o‘chirish ogohlantirishlari tekshirildi. Har birida 251 ta qoralama qoldi. [Brauzer testi](../../tests/88-user-guide-browser.mjs) yakuniy ko‘rsatilgan matn va manbani xesh bilan solishtiradi.
- [Mavzular va xeshlar](reviewed-phase06.1F.4.json) — ja, ko, zh-CN tillarining har birida 13 mavzudagi 758 ta kalit ilova konteksti va [lug‘at](finance-glossary.json) bilan solishtirildi. Bu AI orqali mazmuniy tekshiruv. **Ona tili mutaxassisi tasdig‘i olinmagan.** Qolgan 324 tadan matn qoralama.
- Xeshli hisobga [F.3 dagi 120 ta](reviewed-phase06.1F.3.json), F.4 dagi 2 274 ta va F.5 dagi 2 493 ta kiradi. Har qaydda manba commiti bor. SHA-256 uchun UTF-8 da bo‘shliqsiz JSON massivi olinadi — `[uzKalit, ruManba, enManba, ko‘rsatiladiganTarjima]`. Matn o‘zgarsa 89-test qayta ko‘rib chiqishni talab qiladi.
- Eski 335 qayd [17 × 15](reviewed-finance.json) va [4 × 20](reviewed-phase06.1F.2.json) qiymatdan iborat. JA, KO, zh-CN, IT, TH va FIL uchun 90 tasi qayta tekshirildi va yuqoridagi xeshli songa kirdi. Qolgan 245 tasi manba va tarjima xeshiga bog‘lanmagan. Ular alohida ustunda.
- “Shubhali” ustuni [avtomatik tekshiruv](../../tests/localization-quality.mjs) topgan ochiq belgilarni hisoblaydi. Nol natija matn ma’nosini tasdiqlamaydi. Qo‘llanma va PDF ustunlari faqat boblar soni va fayl mavjudligini bildiradi. Mazmun hamda ko‘rinish holati [paketlar jadvalida](USER-GUIDE-PACKETS.md).

### Ekran bo‘yicha tekshiruv

| Kontekst | Ajratilgan ma’nolar |
|---|---|
| Guruh balansi va hisob-kitob | «Sizga qaytariladi» — olinadigan, «Siz qaytarasiz» — beriladigan summa. Chekdagi to‘lovchi va tushumni qabul qiluvchi boshqa-boshqa rollar. |
| Ombor, guruh kassasi va FIFO | Kirim va chiqim pul oqimida daromad va xarajat, omborda tovar kirishi va chiqishi. Tovar qaytarish, harakatni teskari yozish va haqiqiy pulni qaytarish ajratildi. |
| AI Business va hisobot | Tushumdan FIFO tannarxi ayiriladi. Yalpi foydadan belgilangan operatsion xarajatlar ayirilsa taxminiy sof foyda chiqadi. Miqdor, birlik narxi va jami alohida. |
| Tarif va xavfsizlik | Bepul sinov, to‘lov kutilishi, avtomatik uzaytirishni bekor qilish, pul qaytarilishi va huquq bekor bo‘lishi ajratildi. PIN, biometrika, guruh huquqlari, zaxira, tiklash hamda DELETE buyrug‘i tekshirildi. |

<!-- localization-coverage -->
1082 noyob UI kalit · 17 yangi til · 18394 zarur qiymat · 13262 qoralama · 4887 xeshli · 245 eski qayd · 0 yetishmaydi · 0 ochiq kalit.

| Til | Qoralama | Xeshli | Eski qayd | Shubhali | Yetishmaydi | Faol i18n | Qo‘llanma | PDF |
|---|---:|---:|---:|---:|---:|---:|---|---|
| uz | — | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| ru | — | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| en | — | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| hi | 1047 | 0 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| es | 1067 | 0 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| pt-BR | 1047 | 0 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| id | 1047 | 0 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| ar | 1067 | 0 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| tr | 1047 | 0 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| fr | 1037 | 30 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| ur | 1067 | 0 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| bn | 1037 | 30 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| vi | 1037 | 30 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| de | 1037 | 30 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| ja | 324 | 758 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| ko | 324 | 758 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| zh-CN | 324 | 758 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| it | 251 | 831 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| th | 251 | 831 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
| fil | 251 | 831 | 0 | 0 | 0 | 0 | 41 bob | Mavjud |
<!-- /localization-coverage -->

Jadvalni yangilash uchun `node tests/89-localization-catalog.mjs --write-status`. CI `--check-status` orqali tafovutni topadi. `--require-full` barcha 17 yangi tilning umumiy qamrovini tekshiradi.

Qolgan qo‘llanmalar rejasi [USER-GUIDE-PACKETS.md](USER-GUIDE-PACKETS.md) da.
