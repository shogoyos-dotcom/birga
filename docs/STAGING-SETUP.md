# PHASE 06.1B — AllWallet izolyatsiyalangan staging

1. Supabase Dashboard’da alohida AllWallet Staging **Free** loyihasini oching. Project ref va Connect dialogidagi URL’ni yozib oling. Production zaxirasi, hisoblari va fayllarini stagingga ko‘chirmang. [Supabase API kalitlari](https://supabase.com/docs/guides/getting-started/api-keys)
2. Bo‘sh staging schema snapshotini oling. [Migratsiya rejasi](PRODUCTION-MIGRATION-PLAN.md) bo‘yicha staging bazasiga baseline, security, indeks va Delta Sync fayllarini ketma-ket qo‘llang. SQL Editor sarlavhasida refni tekshiring. Chek fayllari uchun [Smart Check](SMART-CHECK-SETUP.md) yo‘riqnomasini qo‘llang.
3. Email tasdig‘ini saqlang. Egasi, a’zosi va begona foydalanuvchi rollari uchun faqat sun’iy A/B/C hisoblar yarating. Billing, Ads va masofaviy AI o‘chiq.
4. A va B’da guruh va Delta Sync’ni sinang. C guruh yozuvlarini o‘qiy yoki yoza olmasin. B tarmoqdan uzilganda A’da bitta sun’iy yozuvni qo‘lda yarating. B qayta ulanganda ID, miqdor, balans va takror yozuvni tekshiring.

## Faqat ichki Android debug APK

Vaqtinchalik checkoutda `python tools/build.py --dist --debug`, `npm ci` va `npx cap sync android` ni bajaring. So‘ng `python tools/staging-apk.py --project-ref <STAGING_REF> --url https://<STAGING_REF>.supabase.co` ni ishga tushiring. Shu staging loyihasi Connect dialogidan `sb_publishable_…` kalitni yashirin promptga yozing. Opaque publishable kalitning qaysi loyihaga tegishliligi Dashboard’da tekshiriladi. Tool production ref va kalitni lokal konfiguratsiya bilan solishtirib rad etadi. Faqat refga aynan mos canonical HTTPS originni qabul qiladi.

Konfiguratsiya Git e’tiborsiz qoldiradigan Android `src/debug` overlay’iga yoziladi. `cd android` va `gradlew.bat :app:assembleDebug` dan keyin APK application IDsi `uz.birga.hamyon.debug` va `assets/public/config.js` ichidagi URL staging originiga aynan tengligini tekshiring. Staging APK faqat ajratilgan sinov qurilmasi yoki test profilida ishlatiladi. Bitta debug package ID sababli bir profilda staging va oflayn debug saqlovi aralashishi mumkin. Ommaviy reliz imzolash vositasi staging konfiguratsiyasi bor APK’ni rad etadi.

Sinov tugaganda `python tools/staging-apk.py --clear` bilan faqat yaratilgan overlay’ni olib tashlang. Oflayn APK kerak bo‘lsa, qayta yig‘ing. Qurilmadagi saqlovga tegilmaydi.

## O‘chirish so‘rovi

Navbat va Edge funksiyasi uchun [operator tartibi](ACCOUNT-DELETION-OPERATIONS.md) hamda [staging o‘chirish rejasi](PRODUCTION-MIGRATION-PLAN.md#hisobni-ochirish-sorovi--staging) amal qiladi. Ommaviy so‘rov URLi, operator rekvizitlari va saqlash muddatlari tasdiqlanishi kerak.
