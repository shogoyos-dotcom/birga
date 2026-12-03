# Android (Capacitor) — texnik reja

> Bu **reja**, kod emas. PHASE 03 da Android loyihasi **yaratilmaydi**.
> `AGENTS.md` ▸ «0.0» ning hamma bandi bu yerda ham kuchda: ma‘lumot
> o‘chirilmaydi, almashtirilmaydi va avtomatik qo‘shilmaydi.
>
> Ma‘lumotni ko‘chirishning o‘zi [`MIGRATSIYA-ANDROID.md`](MIGRATSIYA-ANDROID.md)
> da. Bu fayl — **qanday qilib Android ilovasiga aylantirish** haqida.

## 0. Nega Capacitor

| Yo‘l | Nima bo‘ladi | Xulosa |
|---|---|---|
| **PWA ni «Add to Home screen»** | hozirgi holat; Play Store da yo‘q, barmoq izi WebAuthn orqali, fayl eksporti brauzer orqali | ishlayapti, lekin Play uchun yetarli emas |
| **Capacitor** | o‘sha `index.html` WebView da, ustiga native plaginlar (biometrika, fayl, Play Billing) | **tanlangan** |
| **Trusted Web Activity (TWA)** | Play da, lekin bu baribir brauzer: native plagin yo‘q, origin GitHub Pages da qoladi | ikkinchi variant |
| **Qayta yozish (Flutter/Compose)** | hamma narsa qaytadan; 7500 qatorli sinalgan kod va 47 ta test kuyadi | **yo‘q** |

Capacitor ustunligi: ilova **o‘sha fayllardan** iboratligi uchun web
versiyasi ham, Android versiyasi ham bitta manbadan yig‘iladi
(`tools/build.py`), ya‘ni ikkita hamyon bo‘lib ketmaydi.

## 1. Loyiha tuzilishi (kelgusi PHASE da)

```
birga/
  src/index.html        ← manba (hozirgidek)
  tools/build.py        ← ildizga va `android/app/src/main/assets/public/` ga
  index.html, app.<hash>.js, app.<hash>.css, sw.js
  capacitor.config.json
  android/              ← `npx cap add android` yasaydi (repoga tushadi)
```

`webDir` — repo ildizi emas, **alohida `dist/`**: `color_land/` va
boshqa papkalar APK ichiga tushib ketmasin. Ya‘ni `build.py` ga
`--dist dist/` bayrog‘i qo‘shiladi, ildizga yig‘ish esa GitHub Pages
uchun qoladi.

## 2. Eng muhim xavf: ORIGIN ALMASHADI

| | Web (PWA) | Capacitor |
|---|---|---|
| Origin | `https://shogoyos-dotcom.github.io` | `https://localhost` (Android da `capacitor://localhost` emas, sozlanadi) |
| `localStorage` | shu origin da | **boshqa origin, ya‘ni BO‘SH** |
| Supabase sessiyasi | `sb-*-auth-token` o‘sha origin da | **yo‘q — qaytadan kirish kerak** |

Shuning uchun **birinchi ochilishda Android ilovasi bo‘sh bo‘ladi** —
bu normal va `MIGRATSIYA-ANDROID.md` dagi fayl orqali ko‘chirish aynan
shu uchun kerak. **Avtomatik ko‘chirish yo‘q**: PWA dagi ma‘lumot
joyida qoladi, foydalanuvchi o‘zi fayl bilan olib o‘tadi va ikkala
tomonni solishtiradi.

`androidScheme: 'https'` qilinadi: `http` da WebView `localStorage` ni
«insecure» deb cheklaydi va `crypto.subtle` (qulf hashi) ishlamaydi.

## 3. Saqlash — WebView bilan farqlar

| Narsa | Holat | Nima qilinadi |
|---|---|---|
| `localStorage` hajmi | WebView da ham ≈5–10 MB | PHASE 03 o‘lchovi: 25 000 amaliyot ≈ 4,6 MB. **Chegara bor** |
| Tizim «Clear data» | hammasini o‘chiradi | zaxira eslatmasi: ilovada «Zaxira oling» kartasi |
| `localStorage` ni Android o‘zi tozalashi | kam, lekin xotira kam bo‘lsa mumkin | shuning uchun kelgusi qadam — **SQLite** (`@capacitor-community/sqlite`) ga ko‘chish, lekin **faqat migratsiya bilan**: avval o‘qiladi, solishtiriladi, keyin yoziladi |
| IndexedDB | ishlaydi | hozir ishlatilmaydi va ishlatilmaydi ham |
| `sessionStorage` | ilova yopilsa yo‘qoladi | faqat `birga_reload` bayrog‘i uchun (versiya qo‘riqchisi) |

**Qoida:** SQLite ga o‘tish — alohida PHASE. `localStorage` dan
o‘qilgan holat avval **o‘zi joyida qoladi**, SQLite ga nusxa olinadi,
ikkala tomon canonical hash bilan solishtiriladi, shundan keyingina
yozish SQLite ga o‘tadi. Hashlar mos kelmasa — `localStorage` asosiy
bo‘lib qoladi.

## 4. Supabase sessiyasi

- `supabase-js` sessiyani `localStorage` da saqlaydi — WebView da ham
  shunday, ya‘ni **qayta kirish faqat bir marta** kerak.
- `detectSessionInUrl: false` qo‘yiladi: Android da magic-link
  qaytishi boshqacha, URL dan token o‘qishga urinmasin.
- **Anonim hisob** Capacitor da ham ishlaydi, lekin PWA dagi anonim
  hisob **o‘sha qurilmada ham boshqa hisob** bo‘ladi (origin boshqa).
  Shuning uchun ko‘chirishdan oldin foydalanuvchiga **emailga bog‘lash**
  taklif qilinadi (`openLinkEmail`), aks holda guruhlari Android da
  ko‘rinmaydi. Bu PWA dagi ma‘lumotga **tegmaydi**.
- Token yangilash fon rejimida uzilib qolmasligi uchun
  `App.addListener('resume')` da `getSession()` chaqiriladi.

## 5. Oflayn

Capacitor da fayllar **APK ichida**, ya‘ni oflayn ochilish service
worker ga bog‘liq emas. Shunga qaramay `sw.js` qoldiriladi: Supabase
javoblari emas, faqat qobiq keshlanadi va web versiya bilan bitta kod
bo‘lib qoladi. `CACHE_PREFIX = 'birga-'` qoidasi o‘zgarmaydi.

**Yangilanish:** APK yangilanishi Play orqali bo‘ladi, ya‘ni
HTML/CSS/JS **bir vaqtda** almashadi — PHASE 03 dagi versiya qo‘riqchisi
(`meta[name=birga-build]` ↔ `window.BIRGA_BUILD`) baribir qoladi,
chunki u yarim yangilangan holatni ham sezadi.

## 6. «Orqaga» tugmasi

Hozir `navGuard()` + `popstate` bilan ishlangan (CLAUDE.md ▸ «Telefondagi
orqaga tugmasi»). Capacitor da native hodisa ham bor:

```js
App.addListener('backButton', function (e) {
  /* ilovaning o'z tartibi: chiqish so'rovi → rasm → modal → qulf →
     goBack() → askExit(); `history` ga tegmaydi */
});
```

Native listener qo‘yilsa `history.go(-2)` **kerak emas** va
`navGuard()` dagi qo‘riqchi yozuv ham olib tashlanadi — ikkisi birga
ishlasa orqaga bosish ikki qadam sakrardi. Shuning uchun kod
`window.Capacitor ? nativeBack() : webBack()` bo‘lib ajratiladi,
`24-orqaga.mjs` esa ikkala yo‘l uchun ham yuritiladi.

**Chiqish** `App.exitApp()` bilan bo‘ladi, lekin **avval
`askExit()` so‘raydi** — hozirgidek.

## 7. Safe area

Hozir CSS da `env(safe-area-inset-*)` ishlatilgan va
`viewport-fit=cover` qo‘yilgan. Capacitor da qo‘shimcha:

- `android:windowLayoutInDisplayCutoutMode="shortEdges"` — kesilgan
  ekran (notch) ostiga chiqish uchun;
- `StatusBar.setStyle()` — `applyTheme()` dagi `theme-color` bilan
  bitta joydan, ya‘ni mavzu almashganda tizim paneli ham almashadi;
- `.tabbar` da `padding-bottom:env(safe-area-inset-bottom)` allaqachon
  bor — gesture navigation bilan tekshiriladi (Pixel va Samsung da
  farq qiladi).

## 8. Barmoq izi / Face ID

| Hozir (PWA) | Capacitor |
|---|---|
| WebAuthn platforma autentifikatori (`bioEnroll`/`bioCheck`) | WebAuthn WebView da **ishlamaydi** (Credential Manager kerak) |

Shuning uchun native plagin: `@aparajita/capacitor-biometric-auth`
yoki `capacitor-native-biometric`. Kod `bioMaybe()` / `bioEnroll()` /
`bioCheck()` ichida **faqat bitta joyda** ajratilad:

```js
function bioCheck(cb){
  if(window.Capacitor && Capacitor.isPluginAvailable('BiometricAuth')) nativeBio(cb);
  else webauthnBio(cb);
}
```

**Qoida o‘zgarmaydi:** barmoq izi — **qurilma qulfi**, shifr emas
(CLAUDE.md ▸ «Qulf»). `birga_lock` baribir `state` dan alohida
turadi va zaxira bilan ko‘chmaydi.

## 9. Fayl eksport / import

Hozir zaxira `<a download>` va `<input type=file>` orqali. WebView da
`download` **ishlamaydi** (fayl hech qayerga tushmaydi).

- eksport: `Filesystem.writeFile({directory: Directory.Documents})` +
  `Share.share()` — foydalanuvchi o‘zi qayerga yuborishini tanlaydi;
- import: `@capawesome/capacitor-file-picker` yoki
  `<input type=file>` (WebView da o‘qish ishlaydi).

`openDataIO()` dagi tasdiq, ogohlantirish va `stateCounts` solishtiruvi
**o‘zgarmaydi** — faqat faylni berish/olish qismi almashadi.

## 10. Android versiyalari bo‘yicha ma‘lumot saqlanishi

| Android | WebView | Xavf | Nima qilinadi |
|---|---|---|---|
| 8–9 | o‘rnatilgan WebView eski bo‘lishi mumkin | `crypto.subtle` bor, lekin `:has()` kabi yangi CSS yo‘q | `minSdk 24`, CSS da `:has()` ishlatilmaydi |
| 10–12 | Play orqali yangilanadi | — | — |
| 13+ | scoped storage | eksport yo‘li | `Directory.Documents` + Share |
| 14+ | fon cheklovlari qattiq | sessiya yangilanishi | `resume` da `getSession()` |

**Ma‘lumot saqlanishining asosiy sharti** — `applicationId` va
`androidScheme` **hech qachon o‘zgarmasligi**. O‘zgarsa origin ham
o‘zgaradi va `localStorage` bo‘shab qoladi. Shuning uchun ular
`capacitor.config.json` da bir marta yoziladi va **qotiriladi**
(`uz.birga.hamyon`), CI esa o‘zgarganini sezib yiqiladi.

`android:allowBackup` — **`false`**: Google Drive ga avtomatik zaxira
moliyaviy ma‘lumotni foydalanuvchi so‘ramasdan bulutga olib chiqardi.
Zaxira faqat ilovaning o‘z «Shaxsiy ma‘lumot» oynasi orqali.

## 11. Nima qilinmaydi (bu PHASE da)

- `android/` papkasi yaratilmaydi, `npx cap add android` chaqirilmaydi;
- Play Console, imzo kaliti, versiya kodi — tegilmaydi;
- `localStorage` → SQLite ko‘chirish boshlanmaydi;
- hozirgi PWA ning origini, keshi va ma‘lumoti o‘zgarmaydi.

## 12. Tekshiruv ro‘yxati (Android PHASE boshlanganda)

1. `tools/build.py --dist` natijasi APK ichida to‘liq (JS, CSS, ikonka,
   `config.js`).
2. Birinchi ochilish — **bo‘sh** holat, demo ma‘lumot **qo‘shilmaydi**
   (`isTestEnv()` `https://localhost` ni test muhiti deb hisoblamasligi
   **alohida tekshiriladi** — aks holda Android da `?demo=1` ishlab
   ketardi; `38-production-himoya.mjs` ga shu holat qo‘shiladi).
3. Fayl orqali ko‘chirish: canonical hash ikkala tomonda bir xil.
4. Supabase ga kirish, guruhlar ko‘rinishi, ombor huquqlari.
5. Orqaga tugmasi — 6 ta holat (`24-orqaga.mjs`).
6. Qulf: PIN, grafik kalit, native biometrika.
7. Oflayn: aviarejimda ochilish va ishlash.
8. Eksport fayli: Documents ga tushishi va qayta import.
9. 320 px (kichik telefon) va planshet.
10. Yorug‘ / qorong‘i mavzu, tizim paneli rangi.
