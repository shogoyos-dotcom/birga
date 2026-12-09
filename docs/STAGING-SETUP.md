# PHASE 06.1 — Izolyatsiyalangan staging

1. Supabase Dashboard’da Birga Hamyon Staging nomli yangi **Free** loyiha oching. Free kvota to‘lgan bo‘lsa to‘xtang. Dashboard’dan staging project refni yozib olib, production refdan farqini tekshiring. Production backup, foydalanuvchi, kalit yoki fayllarini ko‘chirmang.
2. Bo‘sh staging schema snapshotini oling. [Migratsiya rejasi](PRODUCTION-MIGRATION-PLAN.md) dagi baseline, security, indeks va Delta Sync SQL fayllarini ketma-ket qo‘llang. Har SQL Editor amali oldidan staging refni tekshiring. Chek fayllari uchun [Smart Check](SMART-CHECK-SETUP.md) yo‘riqnomasini qo‘llang.
3. Email tasdig‘ini saqlang, jamoa boshqaradigan alohida sun’iy A/B hisoblar bilan sinang. Guest test uchun anonim kirishni faqat stagingda yoqing. Redirect ro‘yxatida aniq staging originlaridan foydalaning. Billing, Ads, masofaviy AI va Admin integratsiyalarini yoqmang. [Supabase Auth](https://supabase.com/docs/guides/auth/general-configuration)
4. A/B bilan guruh egasi va a’zo rollarini tekshiring. A’zo bo‘lmagan hisobda guruh o‘qish va yozish rad etilsin. Uzilishdan keyin ID, summa va balansni solishtiring.

## Klient konfiguratsiyasi

Vaqtinchalik checkoutda `python tools/build.py --dist --debug` bajaring, keyin **faqat dist/config.js** ichiga quyidagi shablonni haqiqiy staging qiymatlari bilan yozing.

```js
window.BIRGA_CONFIG = {
  backend: "supabase",
  apiUrl: "https://STAGING_PROJECT_REF.supabase.co",
  anonKey: "STAGING_PUBLIC_KEY"
};
```

`npm ci`, `npx cap sync android`, `cd android`, `gradlew.bat :app:assembleDebug`. APK ichidagi `assets/public/config.js` URL va kalitini staging Dashboard bilan solishtiring. Kalit publishable/anon turida bo‘lsin. Secret, service role va DB parolni klientga bermang. `apkanalyzer manifest application-id app-debug.apk` natijasi `uz.birga.hamyon.debug` bo‘lsin. Staging APK faqat ichki test uchun. Ommaviy debug CI buildi bo‘sh backend bilan chiqadi. Production paket IDsi `uz.birga.hamyon`.

Staging PWA’ni alohida aniq HTTPS originda ishlating. Production bilan origin yoki storage umumiy bo‘lmasin. Staging shablonini production fayllariga yoki Gitga yozmang.

## O‘chirish so‘rovi

Faqat stagingda `schema-05-deletion-staging.sql`ni qo‘llang va `request-account-deletion` Edge funksiyasini aniq staging project ref bilan deploy qiling. `DELETION_REQUEST_MODE=staging`, `DELETION_STAGING_URL` (aniq backend URL) va `DELETION_STAGING_WEB_ORIGIN` (aniq staging PWA origin) belgilang. Faqat staging PWA klient configiga `enableStagingDeletionRequests: true` va `deletionStagingUrl` (apiUrl bilan bir xil) qo‘shing. `?account-deletion=1` orqali tasdiqlangan sun’iy email/parol bilan yuboring, bitta navbat yozuvi hosil bo‘lishini, takroriy so‘rov yozuvni ko‘paytirmasligini va boshqa hisob bevosita kira olmasligini tekshiring. [Operator tartibi](ACCOUNT-DELETION-OPERATIONS.md)
