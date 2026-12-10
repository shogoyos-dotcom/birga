# Android qurilma sinovi

## PHASE 06.1D — Xiaomi 11T

2026-12-11. Android 14 (API 34), 4 KB. AllWallet-QA profilida v0.5.4 ishga tushdi va CI da yig‘ilgan imzolangan v0.5.5 APK ustidan o‘rnatildi. Paket ID, sertifikat va QA ma’lumot katalogining inode qiymati mos. Asosiy profilda debug APK o‘rnatilmagan. [Splash](../screenshots/phase06.1D/xiaomi-11t-splash.png) · [Emerald Glass](../screenshots/phase06.1D/xiaomi-11t-emerald.png). Oq chaqnash butun o‘tish davomida alohida o‘lchanmagan; Xiaomi 14T Pro va Android 16 runtime NOT VERIFIED.


## PHASE 06.1B — 2026-12-10

- Xiaomi 14T Pro (2407FPN8EG) ADB’da `device`. Android 16 / API 36, ARM64, sahifa o‘lchami 4096 bayt.
- Oflayn v0.5.3 debug APK SHA-256 tasdiqlandi va alohida AllWallet-QA profilida o‘rnatildi. Birinchi ochilishda SQLite ulanishi uzildi. Ikkinchi sovuq ishga tushirishda Dashboard ochildi. [Haqiqiy qurilma skrinshotlari](../screenshots/phase06.1B/README.md)
- Xato sababi: SQLite plagini ilk shifrlash kaliti yaratilganda barcha ulanishlarni yopadi. v0.5.4 xavfsiz do‘konni asosiy SQLite ulanishidan avval ochadi. Regressiya dublyori ulanishlarning yopilishini taqlid qiladi. Android Capacitor bridge loglari o‘chirildi.
- v0.5.4 bir xil doimiy sertifikat bilan yig‘ildi. Xiaomi USB o‘rnatish siyosati yangilanishni `INSTALL_FAILED_USER_RESTRICTED` bilan rad etdi. v0.5.4 qurilmada qayta tekshirish va SQLite yozuvi/force-stop **NOT VERIFIED**. Qurilma ADB input yuborishni ham rad etdi.
- Kamera, OCR, mikrofon, shtrix-kod, biometrika, bildirishnoma, fayl ulashish, sakkiz mavzu va launcher **NOT VERIFIED**. Alohida Supabase staging ulanmagani sababli guruh, Delta Sync va tarmoq uzilishi **NOT VERIFIED**. Android 6 va 16 KB runtime **NOT VERIFIED**. [Staging](STAGING-SETUP.md) · [Xavfsiz yangilanish](DEBUG-BACKUP-RESTORE.md)


## PHASE 06.1 — oldingi audit

**Sana:** 2026-12-09. **Audit bazasi:** `8b0f95d`.
ADB tekshiruvida jismoniy Android qurilma aniqlanmadi. API 36 16 KB x86_64 emulyatorida ADB guest yuklanishi tasdiqlanmadi. Phase 05 APK va AAB static ELF/ZIP alignment dalili saqlanadi. Runtime va tezlik holati quyida.

## Ishga tushirish

1. Alohida test telefonida Developer options → USB debugging’ni yoqing va shu kompyuterga RSA ruxsatini bering. `adb devices -l` natijasi `device` bo‘lsin. Bir nechta qurilmada buyruqlarga `-s SERIAL` qo‘shing.
2. [AllWallet v0.5.3 debug APK va SHA-256](https://github.com/shogoyos-dotcom/birga/releases/tag/allwallet-v0.5.3-debug) fayllarini oling, `Get-FileHash birga-hamyon-debug.apk -Algorithm SHA256` bilan solishtiring. `adb install allwallet-debug.apk`. Guruhlar uchun [staging APK](STAGING-SETUP.md) ishlatiladi. Shaxsiy telefon profilida faqat ajratilgan test qurilmasi/profilini ishlating. Yangilanishdan avval debug paketidagi mavjud test ma’lumotini zaxiralang.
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
