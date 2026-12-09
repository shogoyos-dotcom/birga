# RELEASE CHECKLIST — PHASE 05

## Build va dalillar

- API 36 compile/target, minSdk 23, AGP 8.10.1, Gradle 8.11.1 va CI JDK 21. [AGP mosligi](https://developer.android.com/build/releases/agp-8-10-0-release-notes)
- CI izolyatsiyalangan debug APK va imzosiz release AAB yig‘adi. Har bir native ELF segment, ARM64, APK `zipalign -c -P 16 4`, bundletool konfiguratsiyasi va SHA-256 tekshiriladi. [16 KB yo‘riqnomasi](https://developer.android.com/guide/practices/page-sizes)
- APK Analyzer’da DEX, `lib/`, `assets/public/ocr/` va resurslar ulushini ko‘ring. CI zip tahlili va xeshni hisobotga chiqaradi. OCR modellari saqlanadi. R8/minify sozlamasi avvalgi holatda. Shrink sinovi, startup va RAM qurilmada o‘lchanadi.
- Billing, Ads va masofaviy AI bayroqlari o‘chiq. Release AAB build dalili tarqatish ruxsati hisoblanmaydi. GitHub debug pre-release tagi build commitiga bog‘lanadi.

## Izolyatsiyalangan qurilma sinovi — NOT VERIFIED

PHASE 06.1 ADB tekshiruvida jismoniy qurilma aniqlanmadi. API 36 16 KB emulyatori ADB orqali boot yakunini tasdiqlamadi. [Qadamlar va dalillar](DEVICE-TEST-RESULTS.md) · [Staging](STAGING-SETUP.md) · [Play materiallari](play-assets/README.md).

Birga Hamyon debug paketini alohida test Supabase loyihasi va sun’iy hisob bilan ishga tushiring. Xiaomi 14T Pro va Android 16/16 KB qurilmasini alohida qayd eting. `adb shell getconf PAGE_SIZE` 16 KB sinovida 16384 qaytarishi kerak.

| Sinov | Holat |
| --- | --- |
| SQLite, majburiy yopish, ikki marta bosish, retry, parallel yozish | NOT VERIFIED — qurilma |
| PIN, biometrika va Keystore | NOT VERIFIED |
| Kamera, galereya, restoran cheki OCR, mikrofon, shtrix-kod | NOT VERIFIED |
| Mahalliy bildirishnoma va CSV/XLSX/PDF ulashish | NOT VERIFIED |
| Oflayn, tarmoq tiklanishi va guruh sinxroni | NOT VERIFIED — qurilma |
| Sakkiz mavzu, inset, gesture/uch tugmali Back, klaviatura | NOT VERIFIED — qurilma |
| 04.9 dan yangilash, ma’lumot xeshi va qayta ochish | NOT VERIFIED — qurilma |
| Android 6 smoke va Android 16 16 KB runtime | NOT VERIFIED |

## Xavfsizlik dalillari

CI izolyatsiyalangan RLS/RPC, delta, kassa va FIFO, qaytarish, Smart Check, billing/RTDN, admin MFA siyosati, storage, import/eksport va parallel yozish regressiyalarini yuritadi. Testlarni haqiqiy MFA, Keystore, biometrika va 16 KB runtime verifikatsiyasi bilan aralashtirmang. Release chiqarishdan oldin [Play hujjatlari](PLAY-STORE-SETUP.md), retention va [migratsiya rejasi](PRODUCTION-MIGRATION-PLAN.md) tasdiqlanadi.

Android biometrik plagini per-operation Keystore kaliti bilan almashtirildi.
Biometrik tasdiq CryptoObject va muvaffaqiyatli shifrlashga bog‘liq. PIN
muqobil usul bo‘lib qoladi. [Advisory](https://github.com/advisories/GHSA-vx5f-vmr6-32wf)

Build CLI uchun node-tar override tekshirildi. CI JDK 21 va Node 22 ishlatadi.
