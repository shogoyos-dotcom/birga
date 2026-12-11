# PRODUCTION MIGRATION PLAN — tasdiqqa tayyor qoralama

1. Faqat izolyatsiyalangan stagingga sintetik jadvallar va hisoblar yarating. 04.9 va 05 klientlari bilan alohida va parallel o‘qish/yozishni tekshiring. Productionga ulanish uchun alohida ruxsat talab qilinadi.
2. Ruxsatdan keyin ma’lumotlar va auth identifikatorlari uchun shifrlangan DB backup, schema, RLS, RPC, trigger va konfiguratsiya inventarini tayyorlang. Zaxirani boshqa muhitga tiklab, qatorlar, IDlar, valyuta, balans, a’zolik va canonical SHA-256 ni solishtiring. Free tarifida avtomatik backup bor deb hisoblamang.
3. Staging tartibi: mavjud asosiy `schema.sql` baseline, keyin audit qilingan `schema-02-security.sql`, `schema-03-indekslar.sql`, `schema-03-delta.sql`, zarurat bo‘lsa mavjud obuna, billing va admin skriptlari. Productionda allaqachon qo‘llangan fayllarni qayta ishlatishdan avval ledger va diff tekshiriladi. `schema-05-deletion-staging.sql` ushbu rollout tartibiga kirmaydi.
4. Eski klient uchun mavjud ustunlar, RLS/RPC imzolari va delta formatini saqlang. Dastlab schema qo‘shimchalarini stagingda eski klient bilan tekshiring. Yangi klientni kichik guruhga chiqarish va qaytarish uchun eski artefaktni saqlang.
5. Anonim hisob identifikatori o‘zgarmasligi kerak. Mavjud sessiyani yangilang, qayta yangi anonim hisob yaratishdan oldin eski storage va platforma holatini tekshiring. PWA → Android’da foydalanuvchi kanonik xeshli zaxirani eksport/import qiladi. Guruhlarga mavjud hisobni email orqali bog‘lab kiriladi. Token va PIN zaxiraga ko‘chirilmaydi.
6. Xesh, balans, guruh yoki sessiya farqida rolloutni to‘xtating. Avval klientni qaytaring va yozuvlarni vaqtincha boshqaring. Destruktiv SQL rollback o‘rniga yangi yozuvlar diffini saqlab, tiklashni nusxada mashq qiling. Faqat tasdiqlangan snapshot va vaqt oralig‘i bilan tiklang.

## Hisobni o‘chirish so‘rovi — staging

Brauzer kirishi `?account-deletion=1` orqali, ilovada Sozlamalardan. Staging funksiyasi tasdiqlangan email sessiyasi, parolni qayta tekshirish va DELETE tasdig‘ini talab qiladi. Navbatdagi yagona yozuv tasdiqlangan UID va vaqtni saqlaydi. O‘chirish operatori yoki avtomatik purge ushbu bosqichda ishlatilmaydi.

Staging uchun `DELETION_REQUEST_MODE=staging`, aniq `DELETION_STAGING_URL`, mos `DELETION_STAGING_WEB_ORIGIN`; klientda `enableStagingDeletionRequests` va `deletionStagingUrl` faqat shu muhitda beriladi. Staging JWT verifikatsiyasi va gateway rate limit tekshiriladi. Passwordless, OAuth va anonim hisoblar uchun qayta tekshirish yo‘li alohida ishlab chiqilishi kerak.

Production ijrosidan oldin operator shaxsni tekshirishi, zaxira tanlovini berishi, Play obunasi alohida boshqarilishini tushuntirishi va guruh egasi holatini xavfsiz topshirishni rejalashi kerak. Maxfiy profil ma’lumotlari va boshqa a’zolarning audit yozuvlari ajratiladi. Qonun talab qilgan saqlash toifasi, sabab, muddat, kirish huquqi, zaxira va yakuniy yo‘qotish jarayoni tasdiqlangan retention jadvaliga kiritiladi. Muddatlar tasdiqlanmagan.
