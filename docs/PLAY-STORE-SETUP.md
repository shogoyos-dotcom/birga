# PLAY STORE SETUP — AllWallet

Holat: Play Console uchun qoralama. Developer rekvizitlari, URLlar, retention va production o‘chirishdan foydalanish tasdiqlanishi kerak.

| Maydon | Taklif |
| --- | --- |
| Ilova nomi | AllWallet: Finance & Business (29 belgi, uz/ru/en) |
| Qisqa tavsif | Kirim, chiqim, byudjet, ombor va guruh hisob-kitobini kuzating. |
| Kategoriya | Finance |
| Privacy Policy URL | Domen tasdiqlanishi kerak. [Uch tilli HTML](play-assets/privacy.html). |
| Account deletion URL | Domen va haqiqiy so‘rov yo‘li tasdiqlanishi kerak. [Alohida HTML](play-assets/account-deletion.html). |
| Reklama | Ushbu buildda berilmaydi. Play javobini tarqatiladigan build bo‘yicha qayta tekshiring. |
| Target audience | Kattalar uchun qoralama. Yosh auditoriyasi va hududni egasi tasdiqlaydi. |
| Content rating | IARC savollarini haqiqiy build bo‘yicha to‘ldiring. Guruh orqali matn va chek ulashish mavjud. |
| App access | Asosiy lokal yo‘llar ochiq. Guruh va hisob funksiyalari uchun ishlaydigan alohida tester hisoblari va ko‘rsatmalar tayyorlanadi. |

Google Play nomi uchun chegara 30 belgi. AllWallet savdo belgisi bo‘yicha yakuniy huquqiy tekshiruv ochiq. [Play Store nom talablari](https://support.google.com/googleplay/android-developer/answer/9859152) · [Uch tildagi listing](play-assets/STORE-LISTING.md)

## To‘liq tavsif

AllWallet shaxsiy kirim va chiqimlarni qayd qilish, byudjet tuzish, omborni kuzatish va guruh xarajatlarini hisoblash uchun mo‘ljallangan. Chekni qurilmada o‘qish, qarz tavsiyalari va hisobotlarni faylga chiqarish imkoniyatlari bor. Ilova bank hisobi ochmaydi, mablag‘ ushlamaydi va haqiqiy pul o‘tkazmalarini bajarmaydi.

## Data Safety va moliyaviy deklaratsiya

- Lokal hamyon, ombor va AI tahlillari qurilmada ishlaydi. Ularni serverga jo‘natilgan guruh yozuvlaridan ajrating.
- Sozlangan Supabase ishlatilganda hisob identifikatori, bog‘langan email, guruh a’zoligi, guruh amaliyotlari, summalar, izohlar hamda foydalanuvchi biriktirgan guruh cheklari serverda qayta ishlanadi. Ovozning tizim tanish rejimi OS xizmatiga audio yuborishi mumkin.
- Kamera chek yoki shtrix-kod uchun, mikrofon ixtiyoriy nutq yozish uchun, bildirishnoma foydalanuvchi yoqqan mahalliy eslatmalar uchun. Biometrika qurilma autentifikatsiyasiga bog‘liq. Fayllar foydalanuvchi amali bilan import, eksport yoki ulashiladi.
- Ma’lumot uzatishda release backend HTTPS bo‘lishi shart. Yig‘ish, ulashish, shifrlash va o‘chirish javoblarini final artefakt, SDKlar va real joylashuv bo‘yicha tasdiqlang. Accounting/budgeting tavsifidan foydalaning. Qarz qaydi kredit berish, to‘lov vositachiligi yoki pul o‘tkazish sifatida ko‘rsatilmaydi.
- Siyosat matni [PRIVACY-POLICY](PRIVACY-POLICY.md) da. [Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469) · [Financial features](https://support.google.com/googleplay/android-developer/answer/13849271) · [O‘chirish talabi](https://support.google.com/googleplay/android-developer/answer/13327111)

## Ommaviy sahifalar uchun qolgan ish

- Operatorning yuridik nomi, maxfiylik bo‘yicha aloqasi, domeni va saqlash muddatlarini egasi tasdiqlaydi. Joylashtirilgan Privacy Policy URLi ochiq HTTPS orqali uch tilda tekshiriladi.
- Alohida Account Deletion sahifasida amaldagi so‘rov usuli, tasdiqlash, status, guruh egaligi va saqlash istisnolarini e’lon qilishdan oldin operator bilan aniqlang. Staging navbatidagi qabulni real production ijrosi bilan tenglashtirmang. [Operator rejasi](ACCOUNT-DELETION-OPERATIONS.md)

## Platforma va yopiq sinov

API 36, minSdk 23. APK/AAB hamda 16 KB dalillarini [RELEASE-CHECKLIST](RELEASE-CHECKLIST.md) bo‘yicha yig‘ing. Android 16 uchun tizim paneli, klaviatura, gesture va uch tugmali Back holatlarini tekshiring. Joriy Back yo‘li uchun vaqtinchalik predictive-back opt-out ishlatiladi. [Target API](https://support.google.com/googleplay/android-developer/answer/11926878) · [Android 16](https://developer.android.com/about/versions/16/behavior-changes-16)

Izolyatsiyalangan backend va sun’iy akkauntlar bilan testni bajaring. Faqat alohida ruxsatdan keyin signed AAB yuboriladi. 2023-11-13 dan keyin ochilgan tegishli shaxsiy developer hisoblari uchun amaldagi qoida 12 tester uzluksiz 14 kun. [Yopiq test talablari](https://support.google.com/googleplay/android-developer/answer/14151465)
## Lokalizatsiya talablari

Play Store’da ilova nomi 30, qisqa tavsif 80, to‘liq tavsif 4 000 belgigacha. [Qisqa tavsif loyihalari](localization/play-short-descriptions.json) orasida Braziliya portugal tili `pt-BR`, Lotin Amerikasi va Ispaniya uchun `es-419` hamda `es-ES` bor. Google’ning rasmiy ro‘yxatida o‘zbek tili ko‘rsatilmagan. O‘zbekcha matn alohida loyiha sifatida saqlanadi. Inglizcha `en-US` asosiy variant sifatida tayyorlanishi mumkin. [Maydon cheklovlari](https://support.google.com/googleplay/android-developer/answer/9859152) · [Store Listing tillari](https://support.google.com/googleplay/android-developer/answer/9844778#zippy=%2Cview-list-of-available-languages).
