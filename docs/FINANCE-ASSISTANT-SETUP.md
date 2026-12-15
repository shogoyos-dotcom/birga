# AI Finance Assistant

Hisobotlar ekranidagi **AI Yordamchi** orqali o‘zbekcha, ruscha yoki
inglizcha savol tanlang yoki tahrirlang. Davrni belgilang. «Qanday
hisoblandi?» bo‘limida manba va hisob usulini ko‘ring.

- Iqtisodiy oqim `myFlow(period)`, kassa dinamikasi
  `cashSeries(keyOf, slots, from, to)`, hozirgi qarzlar `debtNow()`,
  ombor qiymati `catTotals()` va FIFO orqali hisoblanadi.
- Katta va takroriy chiqimlar joriy davrning shaxsiy kassa yozuvlaridan
  olinadi. Takroriy chiqimlar kategoriya bo‘yicha guruhlanadi.
- Aralash valyutali jamlanma tasdiqlangan konvertatsiya bo‘lmaganda
  chiqarilmaydi. To‘liqsiz bulut keshi «YAKUNIY emas» bilan belgilanadi.
- Tizimdagi mavjud mahalliy SpeechRecognizer yozishni 20 soniyada
  to‘xtatadi. Haqiqiy mikrofon, kamera va OCR **NOT VERIFIED**.
- Savol va javob joriy oynaning xotirasida qoladi. Hisob o‘zgarsa
  oyna yopiladi. Moliyaviy yozuvlar uchun faqat o‘qish yo‘li ishlatiladi.
- Lokal agregatlar so‘rov, javob, xato va lokal/masofaviy hisoblarni
  saqlaydi. Lokal token va xarajat nol. Admin modelida limit va
  budjet metrikalari mavjud. Agregatni serverga jo‘natish sozlanmagan.
- `FINANCE_AI_ON=false` holatida masofaviy AI ulanmagan. Kelajakdagi
  provider faqat aniq rozilik bilan hisoblangan minimal agregatni
  izohlashi mumkin.

78–81 to‘plamlari ovoz, receipt migratsiyalari, uch tilli javob,
hisobot mosligi, 50 000 va 100 000 sun’iy yozuv hamda kanonik SHA-256
daxlsizligini qamrab oladi.
