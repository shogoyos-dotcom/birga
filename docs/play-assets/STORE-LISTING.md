# Store Listing — uz / ru / en

**Nomi / Название / Name:** AllWallet: Finance & Business

| Til | Qisqa tavsif |
| --- | --- |
| O‘zbekcha | Kirim, chiqim, byudjet, ombor va guruh hisobini kuzating. |
| Русский | Учитывайте доходы, расходы, бюджеты, запасы и расходы группы. |
| English | Track income, spending, budgets, inventory, and group expenses. |

## O‘zbekcha

AllWallet shaxsiy kirim va chiqimlar, byudjet va ombor hisobini bir joyda yuritishga yordam beradi. Hisobotlarni faylga eksport qiling, chekni qurilmada o‘qing va to‘lovlar uchun eslatma belgilang. Hisob bilan guruh xarajatlari, a’zolar ulushi va kim kimga qarzdorligini kuzating. Ilova mablag‘ saqlamaydi, bank hisobini ochmaydi va to‘lov yoki pul o‘tkazmasini bajarmaydi.

## Русский

AllWallet помогает учитывать личные доходы, расходы, бюджеты и запасы. Экспортируйте отчёты, распознавайте чеки на устройстве и настраивайте напоминания о платежах. С аккаунтом доступны групповые расходы, доли участников и расчёт задолженности. Приложение не хранит деньги, не открывает банковские счета и не проводит платежи или переводы.

## English

AllWallet helps you track personal income, expenses, budgets, and inventory. Export reports, scan receipts on your device, and set payment reminders. With an account, track group expenses, member shares, and who owes whom. The app does not hold money, open bank accounts, or process payments or transfers.

**Shior / Слоган / Tagline**

- Barcha moliyaviy hisoblaringiz bir joyda
- Все ваши финансы в одном месте
- All your finances in one place

## Data Safety — yuboriladigan build bo‘yicha

| Savol yoki toifa | Tayyor javob va dalil |
| --- | --- |
| Ilova ma’lumot yig‘adimi? | Backendli buildda ha. Email bog‘lansa email, hisob UIDsi, guruh a’zoligi va foydalanuvchi saqlagan guruh yozuvlari, izohlar, summalar va biriktirilgan chek rasmlari stagingdagi kabi backendga uzatiladi. |
| Maqsad | Hisobni boshqarish, autentifikatsiya, guruh sinxroni va ilova funksiyalari. Chek biriktirish ixtiyoriy. Lokal wallet, ombor, byudjet, lokal OCR va AI hisoblari o‘z-o‘zidan backendga jo‘natilmaydi. |
| Audio va media | Kamera va tanlangan galereya rasmi lokal oqimda ishlatiladi. Guruhga biriktirilgan chek uzatiladi. Lokal OCR yuklamaydi. Tizim nutq rejimi alohida tanlanganda Android provayderi audio qayta ishlashi mumkin. Yakuniy SDK va provider oqimini tekshirib deklaratsiyaga kiriting. |
| Uchinchi tomonlarga ulashish | Ads, Billing va masofaviy AI o‘chiq. Supabase’ning operator nomidan xizmat ko‘rsatuvchi maqomi, guruh a’zolari va foydalanuvchi tanlagan eksport oluvchisi bo‘yicha Play istisnolarini haqiqiy tarqatish konfiguratsiyasida tasdiqlang. |
| Transport shifrlanishi | Backend HTTPS. Barcha final SDK va tizim provayderlari oqimi tekshirilgach Console’da tasdiqlang. |
| O‘chirish yo‘li | Staging navbati mavjud. Production so‘rov sahifasi, operator va ijro integratsiyasi tasdiqlanmaguncha Play’da ishlaydigan o‘chirish yo‘lini deklaratsiya qilmang. |

[Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469)

## Financial features declaration va App access

Moliyaviy funksiyalar shaxsiy va guruh hisobi, byudjet, ombor va hisobotlar. Qarz kalkulyatsiyasi ishtirokchilar hisobidir. Bank, kredit berish, to‘lov vositachiligi yoki pul o‘tkazish xizmatlari yo‘q. Console variantlarini shu amaldagi funksiyalar bilan solishtiring. [Google Play deklaratsiyasi](https://support.google.com/googleplay/android-developer/answer/13849271)

App access uchun lokal ekranlarga kirish qadamlarini yozing. Guruh, sinxron va hisob ekranlari uchun ajratilgan muhitda oldindan tasdiqlangan, haqiqiy ma’lumotga ega bo‘lmagan sinov hisobini tayyorlang. Reviewer oddiy login orqali zarur sahifaga yetib borsin. Amaldagi login, kirish qadamlari va tegishli izohni faqat Play Console reviewer maydoniga kiriting. Qoralama rekvizitlari tasdiqlanmagan.

### Доступ для проверки

Локальные разделы доступны без аккаунта. Для проверки групп и синхронизации войдите под заранее подтверждённым тестовым аккаунтом. Откройте «Группы» и выберите тестовую группу. Действующие реквизиты и точные шаги будут указаны в закрытом поле App access в Play Console после подготовки тестовой среды.

### Reviewer access

Local screens are available without an account. To review groups and sync, sign in with a preverified test account. Open Groups and select the test group. The working credentials and exact steps will be provided in the private Play Console App access field once the test environment is ready.
