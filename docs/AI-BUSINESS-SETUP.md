# AI Business

Hisobotlar → **AI Business**. Ombor va davrni tanlang. Grafikdagi oy
tugmasi davrni o‘zgartiradi. Tovar qidiruvi reytingni toraytiradi.

- **Savdo** shaxsiy kassadagi mos savdo yozuvi bilan bog‘langan
  yoki foydalanuvchi tahlil uchun tasdiqlagan chiqimdan olinadi.
  Tasniflanmagan chiqim qoldiq va FIFO partiyasini kamaytiradi.
  Tasnifni tahliliy tur sozlamasida belgilang. Guruhda muharrir
  huquqi talab etiladi. Qurilmadagi tasnif yozuv qiymatlarini o‘zgartirmaydi.
- **Qaytarish** uchun kirimni asl savdoga bog‘lang. Tushum va tannarx
  asl savdodagi birlik qiymati bo‘yicha teskari hisoblanadi.
  Joriy ombor qiymatida kirimning kiritilgan tannarxi ishlatiladi.
  Tafovut yoki qoplanmagan FIFO hisobotni yakuniy emas qiladi.
- **Sof foyda** shaxsiy omborda bog‘lanmagan shaxsiy chiqimlarni
  operatsion xarajat sifatida oladigan taxmin. Guruh bo‘yicha
  ishonchli operatsion xarajat yoki kassa manbasi kiritilmagan.
  Guruh aylanma mablag‘lari ko‘rinadigan ombor va a’zoning sof qarziga asoslanadi.
- **Prognoz** kamida 14 kuzatuv kuni va 3 savdo kunini so‘raydi.
  Eng so‘nggi 56 kunlik tarix, so‘nggi ikki haftaning chegaralangan
  tendensiyasi va 28 kun bo‘lganda hafta kuni bo‘yicha taqsimot ishlatiladi.
  Tavsiya etilgan miqdor joriy qoldiqni hisobga oladi.
- **Minimal qoldiq** mavjud tovar sozlamasida belgilanadi.
  **30/60/90 kun** filtri oxirgi tasdiqlangan savdoni tekshiradi.
  Savdo kuzatilmagan tovar uchun birinchi ombor harakati olinadi.
- **Maxfiylik**. Tahlil lokal. Savollar va moliyaviy qiymatlar
  monitoringga o‘tmaydi. Qurilmada faqat hisoblagichlar mavjud.
  `BUSINESS_AI_ON=false`. Joriy tariflar majburiylashtirilmagan.

82-to‘plam 50 000 va 100 000 sun’iy ombor harakati, ruxsat,
valyuta, oflayn kesh va kanonik SHA-256 ni tekshiradi.
