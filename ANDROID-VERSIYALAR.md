# Android build — ishlatilgan versiyalar (PHASE 04 ▸ B)

> Bu fayl **aynan shu repoda sinalgan** to‘plamni yozib qo‘yadi.
> Versiyani ko‘tarsangiz, APK ni qaytadan yig‘ib,
> `tests/logs/phase04/` dagi natijalarni yangilang.

## Asbob-uskuna

| Nima | Versiya | Qayerdan |
|---|---|---|
| JDK | **21.0.13** (OpenJDK, Ubuntu 24.04) | Capacitor 7 JDK 21 ni talab qiladi |
| Gradle | **8.14.3** | `android/gradle/wrapper` dagi wrapper bilan ham ishlaydi |
| Android Gradle Plugin | Capacitor 7 bilan kelgani | `android/build.gradle` |
| Android SDK Platform | **android-35** | `sdkmanager "platforms;android-35"` |
| Build Tools | **35.0.0** | `sdkmanager "build-tools;35.0.0"` |
| Platform Tools | **37.0.3** | `adb`, `apksigner` |
| `compileSdk` / `targetSdk` | **35** | `android/variables.gradle` |
| `minSdk` | **23** (Android 6.0) | Capacitor 7 ning eng pasti |

`ANDROID_HOME` / `ANDROID_SDK_ROOT` → SDK papkasi;
`android/local.properties` da `sdk.dir` (bu fayl **repoda yo‘q**).

## npm paketlari (aniq versiyaga qotirilgan)

| Paket | Versiya | Nima uchun |
|---|---|---|
| `@capacitor/core` | 7.6.11 | ko‘prik |
| `@capacitor/cli` | 7.6.11 | `cap sync`, `cap add` |
| `@capacitor/android` | 7.6.11 | native loyiha |
| `@capacitor/app` | 7.1.2 | orqaga tugmasi, holatni tiklash |
| `@capacitor/status-bar` | 7.0.6 | tizim paneli rangi |
| `@capacitor/keyboard` | 7.0.6 | virtual klaviatura |
| `@capacitor/splash-screen` | 7.0.5 | ochilish ekrani |
| `@capacitor/camera` | 7.0.5 | chek rasmi |
| `@capacitor/filesystem` | 7.1.9 | eksport/import |
| `@capacitor/share` | 7.0.4 | Android Share |
| `@capacitor/network` | 7.0.4 | internet holati |
| `@capacitor-community/sqlite` | 7.0.3 | tranzaksiyali saqlash |

**Versiyalar `^` siz yozilgan.** Sabab: `cap sync` native kodni
nusxalaydi, ya‘ni kichik versiya ham Gradle build ini o‘zgartirishi
mumkin. Yangilash — ataylab qilinadigan ish, tasodifan emas.

## Yig‘ish

```bash
# 1) web qism (PWA va Android BITTA manbadan)
python3 tools/build.py            # ildizga: index.html, app.<hash>.js/.css, sw.js
python3 tools/build.py --dist     # dist/ — Android uchun FAQAT zarur fayllar
python3 tools/build.py --dist --debug   # dist/ + SINOV konfiguratsiyasi

# 2) native
npx cap sync android
cd android && ./gradlew assembleDebug      # sinov APK
cd android && ./gradlew bundleRelease      # release AAB (imzo kerak)
```

`package.json` dagi qisqa yo‘llar: `npm run build`, `npm run sync`,
`npm run apk:debug`, `npm run aab:release`.

## Nima `dist/` ga tushadi

`index.html`, `app.<hash>.js`, `app.<hash>.css`, `config.js`,
`manifest.webmanifest`, uchta ikonka — **jami 8 fayl**.

**`sw.js` NUSXALANMAYDI.** Androidda ilova `https://localhost` dan
ochiladi va fayllar APK ichida; service worker esa yana bir kesh
qatlami qo‘shib, yangilanish mantig‘ini chalkashtirardi. Oflayn
ishlash WebView ning o‘zida.

## Ilova identifikatori

| | |
|---|---|
| Application ID | `uz.birga.hamyon` — **TAKLIF**, Play Market uchun yakuniy deb tasdiqlanmagan |
| Sinov build i | `uz.birga.hamyon.debug` (`applicationIdSuffix`) — telefonda **alohida ilova**, production nusxasiga tegmaydi |
| Ilova nomi | **Birga Hamyon** |
| Origin | `https://localhost` (`androidScheme: https`) |

## Debug va release ajratilgan

| | debug | release |
|---|---|---|
| Application ID | `uz.birga.hamyon.debug` | `uz.birga.hamyon` |
| Backend | **`config.debug.js`** — sozlanmagan (production bazasiga **ulanmaydi**) | `config.js` |
| Imzo | debug keystore (Android SDK ning o‘zi) | `android/keystore.properties` bo‘lsa — u bilan, bo‘lmasa **imzolanmaydi** |
| WebView debug | o‘chiq (`webContentsDebuggingEnabled: false`) | o‘chiq |

**Sinov APK si production bazasiga ulanmaydi** va buni build ning
o‘zi ta‘minlaydi: `--debug` bilan `config.js` o‘rniga
`config.debug.js` qo‘yiladi, `tools/build.py` esa u fayl topilmasa
**yig‘ishni to‘xtatadi**.

## Production da demo ma‘lumot YO‘Q

`isTestEnv()` birinchi navbatda `window.Capacitor` ni tekshiradi va
native qobiqda **darhol `false`** qaytaradi — ya‘ni Android buildda
`?demo=1` ham hech narsa yozmaydi. Buni `38-production-himoya.mjs`
Capacitor ni taqlid qilib tekshiradi (PHASE 03.1 dan beri).

## Repoda nima YO‘Q

`node_modules/`, `dist/`, `android/local.properties`,
`android/keystore.properties`, `android/**/build/`,
`android/app/src/main/assets/public/`, `*.keystore`, `*.jks` —
hammasi `.gitignore` da. Imzolash kaliti va parollar **GitHub ga
joylanmaydi** (`ANDROID-IMZOLASH.md`).

## Ikonka va ochilish ekrani

Hammasi `icon-512.png` dan yasaladi (ImageMagick), keyin PNG8 ga
siqiladi:

| Resurs | Zichliklar | Nima |
|---|---|---|
| `mipmap-*/ic_launcher.png` | mdpi 48 → xxxhdpi 192 | kvadrat ikonka |
| `mipmap-*/ic_launcher_round.png` | shu zichliklar | doira (Android 7.1) |
| `mipmap-*/ic_launcher_foreground.png` | mdpi 108 → xxxhdpi 432 | adaptiv ikonaning old plani (belgi markazda, 58 %) |
| `values/ic_launcher_background.xml` | — | adaptiv fon = `#0E7C6B` |
| `drawable-{port,land}-*/splash.png` | mdpi → xxxhdpi | brend foni + belgi markazda |
| `values-v31/styles.xml` | — | **Android 12+**: tizim ochilish ekrani |

**Brend rangi `#0E7C6B` UCHTA joyda bir xil bo‘lishi shart:**
`manifest.webmanifest` ▸ `theme_color`, `values/colors.xml` ▸
`brandBg`, `values-v31/styles.xml` ▸ `windowSplashScreenBackground`.
Aks holda ochilish ekrani bilan ilova foni orasida oq chaqnash
ko‘rinadi.

**Android 12 (API 31) dan boshlab ochilish ekranini TIZIM chizadi:**
`@drawable/splash` e‘tiborga olinmaydi, fon va belgi alohida
atributlardan olinadi. Shuning uchun `values-v31/styles.xml` kerak.

**Diqqat:** Android resurs XML ida izoh ichida `--` bo‘lishi mumkin
emas — aapt `The string "--" is not permitted within comments` deb
butun build ni yiqitadi.

## O‘lchamlar (2026-12-05 da o‘lchangan)

| Artefakt | Hajm |
|---|---:|
| `app-debug.apk` (universal, 4 ABI) | **28,3 MB** |
| `app-release.aab` (imzosiz) | **14,9 MB** |
| bitta ABI ulushi (`arm64-v8a`) | ~4,9 MB |
| foydalanuvchi yuklaydigan hajm (Play, baho) | ≈ **6 MB** |

Asosiy sabab — `@capacitor-community/sqlite` ichidagi **SQLCipher**
(`libsqlcipher.so`, ABI boshiga 3,4–5,5 MB). Shifrlash
**ishlatilmaydi** (`mode: 'no-encryption'`), lekin plagin kutubxonani
baribir bog‘laydi. Batafsil: `ANDROID-IMZOLASH.md` ▸ 5.
