# Android qurilma sinovi

## PHASE 06.1B — 2026-12-10

ADB va Windows USB qurilmalar ro‘yxatida Xiaomi 14T Pro yoki tayyor emulyator aniqlanmadi. Kamera, OCR, mikrofon, shtrix-kod, biometrika, SQLite, bildirishnoma, fayl ulashish, launcher, sakkiz mavzu, Android 6/16 va 16 KB runtime qurilmada **NOT VERIFIED**. Alohida Supabase staging credentials ulanmagani sababli guruhlar, Delta Sync va tarmoq uzilishi ham **NOT VERIFIED**. Brauzer mavzu testi hamda statik 16 KB tekshiruvi qurilma dalili hisoblanmaydi. [Staging](STAGING-SETUP.md) · [Xavfsiz yangilanish](DEBUG-BACKUP-RESTORE.md)

## PHASE 06.1 — oldingi audit

**Sana:** 2026-12-09. **Audit bazasi:** `8b0f95d`.
ADB tekshiruvida jismoniy Android qurilma aniqlanmadi. API 36 16 KB x86_64 emulyatorida ADB guest yuklanishi tasdiqlanmadi. Phase 05 APK va AAB static ELF/ZIP alignment dalili saqlanadi. Runtime va tezlik holati quyida.

## Ishga tushirish

1. Alohida test telefonida Developer options → USB debugging’ni yoqing va shu kompyuterga RSA ruxsatini bering. `adb devices -l` natijasi `device` bo‘lsin. Bir nechta qurilmada buyruqlarga `-s SERIAL` qo‘shing.
2. [Phase 05 debug APK va SHA-256](https://github.com/shogoyos-dotcom/birga/releases/tag/birga-v0.5.0-debug) fayllarini oling, `Get-FileHash birga-hamyon-debug.apk -Algorithm SHA256` bilan solishtiring. `adb install birga-hamyon-debug.apk`. Guruhlar uchun [staging APK](STAGING-SETUP.md) ishlatiladi. Shaxsiy telefon profilida faqat ajratilgan test qurilmasi/profilini ishlating. Yangilanishdan avval debug paketidagi mavjud test ma’lumotini zaxiralang.
3. `adb shell getprop ro.build.version.sdk`, `adb shell getconf PAGE_SIZE`, `adb shell getprop ro.product.cpu.abi` natijalarini qayd eting. Android 16 uchun API 36, 16 KB muhit uchun 16384, Android 6 uchun API 23 dalilini yozing. 16 KB moslik rejimini o‘chirib, app ochilishi va SQLite saqlashini sinang. [Android yo‘riqnomasi](https://developer.android.com/guide/practices/page-sizes)

| Sinov | Amal | Natija |
| --- | --- | --- |
| SQLite va majburiy yopish | Sintetik yozuvni qo‘lda saqlang, tasdiqdan keyin `adb shell am force-stop uz.birga.hamyon.debug`, qayta oching va ID/qiymatni solishtiring. Saqlash davomida ham takrorlang, yarim yoki takror yozuv bo‘lmasin. | NOT VERIFIED |
| PIN, Keystore, biometrika | PINni o‘rnating, biometrikani yoqing, muvaffaqiyat/rad/bekor qilish va PIN orqali qaytishni tekshiring. | NOT VERIFIED |
| Kamera, galereya, OCR | Sun’iy restoran chekini suratga oling va galereyadan tanlang. Oflayn rejimda qator, jami va xizmat haqini solishtiring. | NOT VERIFIED |
| Ovozli qoralama, shtrix-kod | Mahalliy ovoz rejimida sintetik miqdor diktovka qiling, tahrirni sinang. Boshida noli bor sun’iy kodni tarmoqsiz o‘qing. | NOT VERIFIED |
| Bildirishnoma | Ruxsatni bering/rad eting, mahalliy eslatmani rejalashtiring, eslatma moliyaviy yozuv yaratmasin. | NOT VERIFIED |
| CSV/XLSX/PDF va share | Sintetik hisobotni uch formatda eksport qiling, tizim share menyusi bilan alohida test katalogiga saqlang, jami va kodlashni tekshiring. | NOT VERIFIED |
| Tarmoq, guruh va Delta Sync | A/B bilan stagingda ishlang, tarmoqni uzib tiklang. A’zo huquqlari, qo‘shimcha qatorlar va takror yozuvlarni solishtiring. | NOT VERIFIED |
| Mavzular, Back | Sakkiz mavzu, qayta ochilish, klaviatura, modal, saqlanmagan forma va bosh sahifadagi chiqish. | NOT VERIFIED |
| Yangilanish | Bir xil debug paket IDsi va imzoli eski/yangi buildlardan foydalaning. `adb install -r` bilan yangilang. Bir xil sintetik moliyaviy kanonik xesh, ID, qator soni va balansni solishtiring. Imzo mos kelmasa uninstall qilmang. | NOT VERIFIED |
| Android 16 / 16 KB va Android 6 | Har bir muhitda versiya, page size, ochilish, qo‘lda bitta SQLite saqlash va qayta ochilishni qayd eting. | NOT VERIFIED |

## Tezlik protokoli

Fizik qurilma, OS/build, WebView, APK SHA-256, yozuv hajmi, bo‘sh disk va energiya rejimini yozing. Bo‘sh, 50 000 va 100 000 sun’iy yozuvli test zaxiralarini alohida test profillarida qo‘lda import qiling. Mos hisobot oralig‘ini qo‘llang. O‘lchovni besh marta bajaring va median hamda eng sekin qiymatni yozing.

- Cold start uchun `adb shell am force-stop uz.birga.hamyon.debug`, keyin `adb shell am start -W -n uz.birga.hamyon.debug/uz.birga.hamyon.MainActivity`. Warm uchun ilovani HOME orqali fonlashtirib, shu launch buyrug‘ini qaytaring. `TotalTime` bilan birga dashboard foydalanishga tayyor vaqtini yozing.
- RAM uchun `adb shell dumpsys meminfo uz.birga.hamyon.debug` dan TOTAL PSS, bo‘sh turganda va ketma-ket og‘ir amallardan keyin.
- Dashboard, Ombor, OCR, PDF eksport va SQLite uchun bir xil test ma’lumotida amal boshlanganidan natija yoki saqlash tasdig‘i ko‘ringuncha vaqtni yozing. PDF uchun chegara ichida qator sonini qayd eting.
- Haqiqiy telefon skrinshotlarini sintetik profil bilan oling. Dalilda maxfiy identifikator, shaxsiy bildirishnoma yoki kalit bo‘lmasin.

Tezlik va telefon skrinshotlari **NOT VERIFIED**.
