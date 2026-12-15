# AllWallet qo‘llanmalari

20 tilda 41 bobdan, jami 820 bob. [Markdown manbalari](../user-guide/) va [A4 PDFlar](../user-guide/pdf/) bir xil bob tartibidan foydalanadi. QA yig‘ilishida Profil → Sozlamalar → Til orqali tanlangan tilga mos yordam ochiladi. Namuna oynasi ham mavjud.

## 06.1G · 0.5.22

20 nashrning 04-bobida tilni tanlash, foydalanuvchi matni va ovoz/OCR chegarasi tushuntirildi. 20 PDF qayta yig‘ildi. [Sinov](../../tests/guide-pdf-check.py) 181 sahifani ochdi va 820 bob manzilini tekshirdi. Besh nashrning 46 sahifasi kengaytirilgan tekshiruvdan o‘tdi. AR, UR, HI, JA va PT-BR 04-bob sahifalari ko‘zdan kechirildi. [Mutaxassis tahriri](QA-06.1G.md) ochiq.

| Paket | Tillar | Manba, oflayn va PDF | Mazmuniy tekshiruv | PDF ko‘rinishi |
|---|---|---|---|---|
| Avvalgi | uz, ru, en | 3 × 41 bob | Avvalgi nashr | A4 va manzillar |
| F.6 tahriri | es, ar, ur | 3 × 41 bob | Qarz, kassa, FIFO, qaytarish, obuna, o‘chirish va zaxira ko‘rsatmalari AI yordamida solishtirildi | 27 sahifa va 123 manzil, matn va shriftlar |
| 01 · F.10 tahriri | hi, pt-BR, id, tr | 4 × 41 bob | AI tahriri, UI atamalari, to‘lov, qaytarish, ovoz, tiklash va ruxsatlar | 37 sahifa, 164 manzil, manba matni va ichki shriftlar |
| 02 · F.9 tahriri | fr, bn, vi, de | 4 × 41 bob | UI atamalari, ombor, kassa va ovozli qoralama yo‘riqlari yangilandi | 36 sahifa, 164 manzil, matn va ichki shriftlar |
| 03 · F.8 tahriri | ja, ko, zh-CN | 3 × 41 bob | Avvalgi 123 bobda yangilangan UI atamalari moslashtirildi | 27 sahifa, 123 manzil, CJK shriftlari va FIFO sahifalari tekshirildi |
| 04 · F.7 tahriri | it, th, fil | 3 × 41 bob | 123 bob va misollar AI yordamida solishtirildi | 28 sahifa, 123 manzil, matn va shriftlar |

## 06.1F.10 tekshiruvlari

HI, PT-BR, ID va TR nashrlari 0.5.21. Ilova va A4 bir xil manbadan yig‘ildi. [PDF sinovi](../../tests/guide-pdf-check.py) 20 tilda 181 sahifa va 820 bob havolasini tekshirdi. Hindcha matnda oddiy ajratish «में» belgisini yo‘qotdi. ActualText orqali qo‘shma belgilar asl tartibda solishtirildi. [Tasvirlar](../../screenshots/phase06.1F.10/) ichidagi mundarija va to‘rt tildagi FIFO sahifalari ko‘zdan kechirildi. Ona tili mutaxassisi tasdig‘i olinmagan.

## 06.1F.9 tekshiruvlari

0.5.20 nashridagi FR, BN, VI, DE qo‘llanmalari va PDFlar bir xil Markdown manbadan tayyorlandi. Qolgan nashrlar o‘zgarmadi. [Ko‘rinish sinovi](../../screenshots/phase06.1F.9/) 320 px, 150% matn, oflayn qidiruv, boblar bo‘ylab yurish va qayta ochishni qamraydi.

[PDF tekshiruvi](../../tests/guide-pdf-check.py) 176 ta A4 sahifa va 820 mundarija manzilini qamradi. Yangi to‘rtta PDFda sarlavhalar, matn va ichki shriftlar tekshirildi. Bengalcha mundarijaning ikki ustunidagi matnni ajratishda bir xil balandlikdagi turli satrlarni qo‘shib yuborish tuzatildi. Har bir nashrdagi 5-sahifa va BN mundarijasi vizual tekshirildi.

## 06.1F.8 tekshiruvlari

JA, KO va zh-CN nashrlari 0.5.19. Oflayn matn va PDF bir xil Markdown manbadan yig‘ildi. Chek, ovozli qoralama va hisob natijalariga oid atamalar yangilandi. [Brauzerda](../../screenshots/phase06.1F.8/) oflayn qidiruv, 18–19-boblar navigatsiyasi va bobni tiklash tekshirildi. QA namunalari ilova tilini o‘zgartirmaydi.

[PDF tekshiruvi](../../tests/guide-pdf-check.py) 20 tilda 174 sahifani ochdi, A4 chegaralari va 820 mundarija manzilini tekshirdi. Uch nashrning to‘liq matni, sarlavhalari va ichki shriftlari, jumladan PDFga chizma sifatida joylangan belgilar tekshirildi. Har biridagi 5-sahifa vizual ko‘rildi. Bu tekshiruv ona tili mutaxassisi tasdig‘ini anglatmaydi.

## 06.1F.7 tekshiruvlari

- IT, TH, FIL nashrlari 0.5.18 uchun yangilandi. Guruhga taklif qilish, chek rasmini tanlash, ovoz, yangilash va chiqish amallari yangi atamalarga moslashtirildi. Boshqa 17 nashr saqlandi.
- [PDF testi](../../tests/guide-pdf-check.py) 20 PDF, 173 sahifa, 820 ta mundarija manzili va A4 chegaralarini tekshirdi. Uch yangi nashrning matni, sarlavhalari, shriftlari tekshirildi. IT, TH, FIL dagi FIFO misollari va tay yozuvi [sahifa tasvirlarida](../../screenshots/phase06.1F.7/) ko‘rildi.
- [Brauzer](../../tests/88-user-guide-browser.mjs) 320 px da 150% matn, oflayn qidiruv va bobni qayta ochishni tekshiradi. [RTL sinovi](../../tests/106-rtl-preview.mjs) AR va UR qidiruvini reliz tillaridan mustaqil bajaradi. To‘liq interfeys tillari hozircha UZ, RU va EN.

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
