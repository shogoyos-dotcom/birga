# Android: imzolash va chiqarish (PHASE 04 I)

> **Bu hujjat — qo‘llanma, avtomatik jarayon emas.** Repoda hech
> qanday kalit, parol yoki keystore YO‘Q va bo‘lmaydi ham. APK/AAB ni
> Google Play ga **faqat loyiha egasi** yuklaydi.

---

## 0. Nima qayerda

| Fayl | Nima | Repoda? |
|---|---|---|
| `android/app/build.gradle` | `signingConfigs.release` — kalitni **fayldan** o‘qiydi | ✅ bor |
| `android/keystore.properties` | kalit yo‘li va **parollar** | ❌ `.gitignore` da |
| `upload-keystore.jks` | kalitning o‘zi | ❌ `.gitignore` da |
| `config.js` | production backend sozlamasi | ✅ bor |
| `config.debug.js` | **backend UMUMAN sozlanmagan** (sinov APK uchun) | ✅ bor |

`build.gradle` dagi shart oddiy: `keystore.properties` **bo‘lsa** release
build shu kalit bilan imzolanadi, **bo‘lmasa** — imzosiz chiqadi va
Play qabul qilmaydi. Ya‘ni kalitni tasodifan repoga qo‘shmaslik uchun
maxsus harakat qilish kerak emas — sukut bo‘yicha shunday.

---

## 1. Upload kalitini yaratish (BIR MARTA)

```bash
keytool -genkeypair -v \
  -keystore upload-keystore.jks \
  -alias birga-upload \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -storetype PKCS12
```

- **`-validity 10000`** (≈ 27 yil) — Play talabi: kalit 2033-yildan
  keyin tugamasligi kerak.
- Parolni **parol menejerida** saqlang. Kalit yo‘qolsa, ilovani o‘sha
  nom bilan yangilash **imkonsiz** bo‘ladi (Play App Signing
  yoqilmagan bo‘lsa).
- Keystore ni **repoga qo‘shmang**, chat yoki elektron pochtaga
  yubormang, CI sekretiga ham faqat zarur bo‘lsa qo‘ying.

### Zaxirasi

Keystore ning **ikkita** nusxasi boshqa-boshqa joyda turishi kerak
(masalan shifrlangan tashqi disk + parol menejerining fayl bo‘limi).
Yo‘qolsa qaytarib bo‘lmaydi.

---

## 2. `keystore.properties`

`android/keystore.properties` (repoda **yo‘q**, `.gitignore` da):

```properties
storeFile=/абсолют/yo'l/upload-keystore.jks
storePassword=…
keyAlias=birga-upload
keyPassword=…
```

Tekshirish:

```bash
cd android && ls -l keystore.properties && git check-ignore -v keystore.properties
# ↑ `.gitignore:NN:android/keystore.properties` chiqishi SHART
```

---

## 3. Chiqarish

```bash
# 1) Veb qismini yig'ish (ildizdagi fayllar → dist/)
python3 tools/build.py
python3 tools/build.py --dist          # production backend bilan
npx cap sync android

# 2) Play uchun AAB
cd android && ./gradlew bundleRelease
# → android/app/build/outputs/bundle/release/app-release.aab

# 3) Qo'lda tarqatish uchun APK (Play uchun EMAS)
./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

Imzo tekshiruvi:

```bash
$ANDROID_SDK_ROOT/build-tools/35.0.0/apksigner verify --print-certs \
  android/app/build/outputs/apk/release/app-release.apk
```

---

## 4. Sinov APK — production ga ULANMAYDI

```bash
python3 tools/build.py --dist --debug   # config.debug.js ni qo'yadi
npx cap sync android
cd android && ./gradlew assembleDebug
```

| | Debug | Release |
|---|---|---|
| Application ID | `uz.birga.hamyon.debug` | `uz.birga.hamyon` |
| Backend | **sozlanmagan** (`config.debug.js`) | `config.js` |
| Imzo | Android SDK ning debug kaliti | upload keystore |
| O‘rnatilishi | release bilan **yonma-yon** turadi | — |

Debug build ning `applicationId` i boshqa, ya‘ni sinov ilovasi
foydalanuvchining haqiqiy ilovasi **ustiga yozilmaydi** va uning
ma‘lumotini ko‘rmaydi (Android da har `applicationId` ning xotirasi
alohida).

**Sinov APK ni avtomatik tarqatmaymiz:** CI da release build yo‘q,
artefakt sifatida APK yuklanmaydi, Play ga avtomatik chiqish yo‘q.

---

## 5. O‘lchamlar (o‘lchangan, 2026-12-05)

| Artefakt | Hajm | Izoh |
|---|---:|---|
| `app-debug.apk` (universal) | **28,3 MB** | to‘rtta ABI birga, minify yo‘q |
| `app-release.aab` (imzosiz) | **14,9 MB** | Play uni ABI bo‘yicha bo‘lib beradi |
| bitta ABI ulushi (`arm64-v8a`) | ~4,9 MB | `libsqlcipher.so` |

Hajmning asosiy qismi — `@capacitor-community/sqlite` ichidagi
**SQLCipher** (`libsqlcipher.so`, ABI boshiga 3,4–5,5 MB). Biz
shifrlashni **ishlatmaymiz** (`mode: 'no-encryption'`), lekin plagin
kutubxonani baribir bog‘laydi.

| Nima | Natija |
|---|---|
| AAB (Play) | foydalanuvchi faqat **o‘z ABI** sini yuklaydi → ≈ **6 MB** (hisoblangan baho, `bundletool` bilan tasdiqlanmagan) |
| Universal APK | 28 MB — faqat qo‘lda sinash uchun |
| R8/minify | release da hozircha **o‘chiq** (Capacitor sukuti). Yoqilsa `classes*.dex` (13,7 MB) sezilarli kichrayadi — PHASE 04.1 da o‘lchanadi |

---

## 6. Play App Signing

Play ga birinchi yuklashda Google **o‘z imzo kalitini** yaratadi,
sizning keystore esa «upload key» bo‘lib qoladi. Shunda upload kaliti
yo‘qolsa ham Google orqali almashtirish mumkin — **shuning uchun Play
App Signing yoqilgan bo‘lishi tavsiya etiladi**.

---

## 7. Qilinmaydigan ishlar

- Release keystore yoki parolni **repoga, PR ga, chatga** qo‘yish.
- Production backendga ulanadigan APK ni **avtomatik** tarqatish.
- CI da release build va imzolash (hozir yo‘q va qo‘shilmaydi).
- `applicationId` ni tasdiqlanmagan holda Play ga yuborish —
  `uz.birga.hamyon` hozircha **TAKLIF**, yakuniy identifikator emas
  (`ANDROID-VERSIYALAR.md` ▸ «Ilova identifikatorlari»).

## AllWallet debug relizi

CI APK va uning SHA-256 faylini aynan reliz commitidan oling. CI dagi vaqtinchalik Android debug imzosi GitHub Releases uchun ishlatilmaydi. Windowsdagi doimiy debug imzosi `%USERPROFILE%/.android/allwallet-debug.keystore` faylida saqlanadi. Ushbu debug nusxa eski mahalliy debug kalitidan olingan. Uni almashtirmang, Git yoki GitHub Secrets’ga yuklamang. Xavfsiz, shifrlangan ichki zaxira nusxasi SAQLANSIN.

```powershell
$ciHash = ((Get-Content .\birga-hamyon-debug.apk.sha256) -split '\s+')[0]
.\tools\sign-allwallet-debug.ps1 -CiApk .\birga-hamyon-debug.apk -CiSha256 $ciHash -OutputDirectory .\out\allwallet-debug
```

Skript paket ID, manba SHA-256, yakuniy imzo sertifikati va 16 KB ZIP alignmentni tekshiradi. GitHub Releases’ga faqat yakuniy APK va yangi SHA-256 fayli yuklanadi. Tag CI build commitiga biriktiriladi. Imzo: `eb805720a99851ce139899c0116438910599e0aa09bfdece861fcf463f803ae3` (ommaviy sertifikat SHA-256).

v0.5.1 GitHub pre-release vaqtinchalik CI sertifikati bilan imzolangan. Uning maxfiy kaliti mahalliy muhitda topilmadi. v0.5.2 o‘sha APK ustidan o‘rnatilmaydi. Sinov ma’lumotiga ega o‘rnatmani saqlang va [zaxira/ko‘chirish tartibi](docs/DATA_SAFETY.md) dan foydalaning. Production imzosi va paketiga ushbu jarayon tatbiq etilmaydi.

### Shifrlangan debug kalit zaxirasi

1. Doimiy keystore nusxasini AES-256 bilan shifrlangan ichki vaultga saqlang. Ikkinchi nusxani shifrlangan oflayn diskda saqlang. Vault paroli va tiklash rekvizitlari uchun alohida, ruxsatlari cheklangan parol menejeridan foydalaning. Git, GitHub Secrets, CI artefaktlari va umumiy diskka joylamang.
2. Keystore’ni shifrlangan ish katalogiga vaqtincha tiklab, `keytool -list -v` bilan ma’lum debug sertifikat SHA-256 qiymatini solishtiring. Qayta imzolash skriptini ajratilgan ommaviy debug APKga ishlatib, `apksigner verify --print-certs` bilan tasdiqlang. Zaxira nusxasining ishlashini sinovdan keyin qayd eting.
3. Kalitdan foydalanish va tiklash huquqi faqat reliz mas’ullariga beriladi. Imzo yo‘qolsa mavjud reliz uchun avtomatik yangi kalit tanlanmaydi. [Ma’lumotlarni xavfsiz ko‘chirish](docs/DEBUG-BACKUP-RESTORE.md)
