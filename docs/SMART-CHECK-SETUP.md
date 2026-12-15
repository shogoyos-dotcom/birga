# Smart Check — PHASE 04.5

Guruh → Yangi amaliyot → AI Smart Check. Kamera yoki galereyadan rasm
tanlang, kesing va aylantiring. Chek tilini tanlab qurilmada skanerlang.
Past o‘lcham yoki kontrastda sifat ogohlantirishi chiqadi. O‘qilmagan
qatorlar alohida ko‘rsatiladi. Miqdor, narx va jami chek bilan
solishtiriladi. Qatnashchilarni har taom uchun ulush orqali belgilang.

## OCR va maxfiylik

Android va web bir xil mahalliy Tesseract.js 6.0.1 WASM workerini ishlatadi.
`uzb`, `uzb_cyrl`, `rus`, `eng` modellar APK ichida. PWA modellarni
birinchi ishlatishda ilovaning o‘zidan oladi. Mahalliy OCR ulanmasa
qo‘lda kiritish mumkin. Chek rasmi va OCR matni serverga yuborilmaydi.
Chek matni buyruq yoki HTML sifatida bajarilmaydi.
[Tesseract tillari](https://tesseract-ocr.github.io/tessdoc/Data-Files-in-different-versions)

Android ML Kit’dagi script qamrovi o‘rniga Tesseract tanlandi, chunki
o‘zbek kirill modeli aniq mavjud. OCR sifati sun’iy chekda tekshirildi.
Real chek korpusi va jismoniy Android kamera sinovi ochiq.

## Hisob va yozish

Avval qator chegirmasi, keyin umumiy chegirma ayriladi. Xizmat foizi
chegirmadan keyingi taomga qo‘llanadi. Qat’iy xizmat summasi ham mumkin.
Xizmat jami teng yoki ovqat xarajatiga mutanosib taqsimlanadi.
Soliq narxga kiritilgan bo‘lsa ikkinchi marta qo‘shilmaydi.
Chek jami va haqiqiy to‘lovlar yig‘indisi aniq mos kelishi shart.

Bir necha to‘lovchida amaldagi `entries.paid_by` sxemasi ishlatiladi.
Har to‘lovchi o‘z summasiga teng satr oladi. Satr va ustun ulushlari
jami saqlanadi. Barcha satrlar yakuniy tasdiqdan keyin bitta Supabase
INSERT orqali yoziladi. Bir ochiq qoralamani qayta yuborishda bir xil
UUID ishlatiladi. Smart Check kassa nusxasi yoki chek fayli yaratmaydi.
Mavjud qo‘lda Chek rejimi saqlangan.

## AI xarajatlari va monitoring

`SMART_CHECK_AI_ON=false`. Qurilmadagi OCR’da provider tokenlari va API
xarajati $0. Qurilmadagi kunlik va oylik hisob faqat so‘rov, muvaffaqiyat
va xatolar yig‘indisini saqlaydi. Admin uchun mos kalitlar
`smart_check_requests`, `smart_check_success`, `smart_check_errors`,
`smart_check_input`, `smart_check_output`, `smart_check_cost`.
Hisoblar Admin bazasiga avtomatik yuborilmaydi. Kunlik va oylik limitlar
tasdiqlanmaguncha majburlanmaydi.

Kelajakdagi misol: 1 000 chek × 800 kirish va 150 chiqish tokeni,
taxminiy $0,50 / 1M kirish va $2 / 1M chiqish bo‘lsa, jami $0,70.
Bu faraziy stavka. Rasm tokenlari va saqlash siyosati provayder
tanlanib tasdiqlangach tekshiriladi. Remote adapter faqat alohida
rozilikdan keyin, server kaliti bilan ishlashi kerak.
