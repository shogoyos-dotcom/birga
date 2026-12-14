# AllWallet qo‘llanmalari

20 tilda 41 bobdan, jami 820 bob. [Markdown manbalari](../user-guide/) va [A4 PDFlar](../user-guide/pdf/) bir xil bob tartibidan foydalanadi. Sozlamalar → Tarjima namunalari orqali tegishli qo‘llanma ochiladi. Ilovaning asosiy tillari o‘zbek, rus va ingliz.

| Paket | Tillar | Manba, oflayn va PDF | Mazmuniy tekshiruv | PDF ko‘rinishi |
|---|---|---|---|---|
| Avvalgi | uz, ru, en | 3 × 41 bob | Avvalgi nashr | A4 va manzillar |
| F.6 tahriri | es, ar, ur | 3 × 41 bob | Qarz, kassa, FIFO, qaytarish, obuna, o‘chirish va zaxira ko‘rsatmalari AI yordamida solishtirildi | 27 sahifa va 123 manzil, matn va shriftlar |
| 01 | hi, pt-BR, id, tr | 4 × 41 bob | Avvalgi nashr, F.4 da qayta tahrirlanmadi | A4 va havolalar soni qayta tekshirildi |
| 02 | fr, bn, vi, de | 4 × 41 bob | 164 bob manba va amaldagi ekranlar bilan qayta solishtirildi | 34 sahifa, 164 manzil, tanlangan sahifalar vizual ko‘rildi |
| 03 | ja, ko, zh-CN | 3 × 41 bob | 123 yangi bob, UI amallari va misollar solishtirildi | 26 sahifa, 123 manzil, CJK harflari va tanlangan sahifalar tekshirildi |
| 04 | it, th, fil | 3 × 41 bob | 123 bob va misollar AI yordamida tekshirildi | 27 sahifa ochib ko‘rildi, 123 manzil va asosiy matn manba bilan solishtirildi |

## 06.1F.6 tekshiruvlari

- Uchta tahrirlangan nashrda import mahalliy ma’lumotlarni almashtirishi va guruh kassasi shaxsiy hamyondan ajratilishi tushuntirildi. 20 × 41 bob. Yangi qo‘llanma tili qolmagan.
- [PDF testi](../../tests/guide-pdf-check.py) 172 sahifani qayta chizadi. 820 havola, A4 chegaralari va yangi 27 sahifada shriftlar, sarlavhalar va matn tekshiriladi. Arab va urdu harf birikmalari ActualText orqali o‘qiladi. Raqamlar va lotincha nomlar satr ichida alohida yo‘nalishda qoladi. Mundarija va moliyaviy misollar sahifalari ko‘zdan kechirildi.
- [Sinov dalillari](../../screenshots/phase06.1F.6/) ilovadagi oflayn nusxa, 150% matn va PDF tasvirlarini ajratadi. Tashqi shrift talab qilinmaydi. Ona tili mutaxassisi tasdig‘i olinmagan.

## 06.1F.5 tekshiruvlari

- [PDF testi](../../tests/guide-pdf-check.py) 20 tilni manifest bilan solishtirdi. 169 ta A4 sahifani qayta chizdi, 820 ta havolaning bob raqami va manzilini tekshirdi. Yangi uch nashrda mundarija, sarlavhalar va matn ketma-ketligi asl nusxaga mos. Tay yozuvida joylashuvi alohida kodlangan belgilar PDF dagi ActualText orqali solishtiriladi. ID va pt-BR manba sarlavhalaridagi nashr raqami mavjud muqovalarga moslandi.
- [Brauzer sinovi](../../tests/88-user-guide-browser.mjs) ko‘rsatilgan tarjima xeshlarini tekshiradi. Oflayn qidiruv, oldingi va keyingi bob, qayta ochishda 19-bobning tiklanishi, til va moliyaviy ma’lumotlarning saqlanishi sinovdan o‘tdi. [Sahifa namunalari](../../screenshots/phase06.1F.5/).
- 04-paketda 1 000 000 − 400 000 = 600 000 UZS qarz, 160 000 − 100 000 = 60 000 UZS yalpi foyda. 102 000 UZS chek 49 000, 49 000 va 4 000 ga bo‘linadi. Hisob o‘chirish so‘rovi va yakuniy o‘chirish, tovar va pul qaytarilishi alohida tushuntirildi. Ona tili mutaxassisi tasdig‘i olinmagan.

## 06.1F.4 tekshiruvlari

- 02-paketda zaxiralash, import paytida mahalliy nusxa almashishi, imzo mosligi, hisobni o‘chirish so‘rovi, guruh ruxsatlari va haqiqiy to‘lovlar bo‘yicha qadamlar yangilandi. Bengalcha navigatsiya, bildirishnomalar va tiklash, nemischa sinxronizatsiya hamda fransuzcha AI Business sarlavhalari tuzatildi.
- 03-paketda 100 000 × 5 = 500 000 UZS. 20 000 × 8 sotilsa, tushum 160 000, FIFO tannarxi 100 000, yalpi foyda 60 000, qolgan ombor qiymati 400 000. Chekda 2 × 45 000 + 12 000 = 102 000 va 49 000 + 49 000 + 4 000 = 102 000.
- [88-test](../../tests/88-user-guide-browser.mjs) oflayn qidiruv, bob tanlash, navigatsiya, avvalgi bobni eslash, interfeys tili va moliyaviy yozuvlarning saqlanishini tekshiradi. Tashqi shrift so‘ralmaydi. [PDF testi](../../tests/guide-pdf-check.py) yetti PDF sahifalarini qayta ochadi, bosma chegaralar va havola manzillarini tekshiradi. Uchta yangi PDFdagi yapon, koreys va xitoy harflari ketma-ketligi manbaga solishtiriladi.
- [Brauzer va PDF tasvirlari](../../screenshots/phase06.1F.4/). Mazmuniy tahrir AI yordamida bajarildi. Ona tili mutaxassisi tasdig‘i olinmagan.
