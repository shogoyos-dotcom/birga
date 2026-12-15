# Hisobni o‘chirish — operator tartibi

Stagingda email + parol bilan navbatga yozish mavjud. Operator ijrosi va boshqa autentifikatsiya usullari tasdiqlash uchun taklif.

| Hisob | Qayta autentifikatsiya |
| --- | --- |
| Tasdiqlangan email + parol | Serverda joriy sessiyani tekshiring va parolni qayta tekshiring. Ikkala sessiya UIDsi ayni hisobga tegishli bo‘lsin. |
| Parolsiz email yoki OAuth | Mavjud identifikator orqali yangi bir martalik OTP yoki provider reauth. Server tasdiqni UID, sessiya va bitta o‘chirish so‘roviga bog‘laydi. Token refreshning o‘zi yetarli dalil bo‘lmaydi. |
| Faol anonim sessiya | Shu UIDga tasdiqlangan identifikator bog‘lansin. Sessiyani yangilang va serverda UID o‘zgarmaganini tekshiring. |
| Sessiyasi yo‘q anonim hisob | Faqat tasdiqlangan egalik dalili asosida operator ko‘rib chiqadi. Ochiq UID, guruh nomi va summa yetarli dalil bo‘lmaydi. |
| Lokal profil | Eksport va lokal ma’lumot boshqaruvi uchun ilovadagi tartib. Bulut hisobi mavjud bo‘lsa tegishli hisob yo‘li ishlatiladi. |

[Supabase anonymous sign-in](https://supabase.com/docs/guides/auth/auth-anonymous) · [Identity linking](https://supabase.com/docs/guides/auth/auth-identity-linking)

1. **Qabul qilindi.** Zaxira, obunani alohida boshqarish va guruhga ta’sirini tushuntiring. Aniq tasdiqdan so‘ng takrorlanmaydigan so‘rov IDsi bering.
2. **Ko‘rib chiqilmoqda.** Cheklangan operator roli egalik, a’zolik va saqlash majburiyatini ko‘rib chiqadi. Guruh egasi mos a’zoga rolini topshirishi mumkin. Voris bo‘lmasa operator umumiy yozuvlar va boshqa a’zolar balansini himoyalovchi yo‘lni tanlaydi.
3. **Bajarilmoqda.** Tasdiqlangan ijrochi o‘sha UIDga tegishli elementlar bo‘yicha tasdiqlangan rejani bajaradi. Umumiy moliya uchun kaskad ishlatilmaydi. Sintetik stagingda takroriy chaqiruv, sessiya va boshqa a’zolar huquqlarini tekshiring.
4. **Yakunlandi yoki qo‘shimcha tasdiq kerak.** Holatni autentifikatsiyalangan kanal orqali ko‘rsating. Tasdiqlangan kontakt mavjud bo‘lsa neytral xabar yuboring. Saqlangan ma’lumot toifasi, sabab va tasdiqlangan muddatini tushuntiring.

| Retention toifasi | Boshlanishi | Taklif |
| --- | --- | --- |
| Profil va auth | Tasdiqlangan ijro | Majburiy saqlash asoslari tekshirilib, qolgan shaxsiy atributlar va sessiyalar ishlanadi. |
| Umumiy guruh tarixi | A’zolik tugashi | Boshqalar hisobi saqlanadi. Keraksiz shaxsiy atributlar ajratiladi. |
| Zaxiralar | Snapshot sanasi | Tasdiqlangan aylanish davrida yo‘qotish. Restore’da bajarilgan so‘rovlar qayta tatbiq etiladi. |
| So‘rov va xavfsizlik jurnali | So‘rov yopilishi | Audit uchun minimal atributlar va cheklangan kirish. |

Har qator uchun raqamli muddat, yuridik asos, mas’ul va tekshiruv davri e’lon qilishdan oldin tasdiqlanadi. Operator rekvizitlari kutilmoqda.
