# HISOBOT 04 — ANDROID CAPACITOR VA TRANZAKSION SAQLASH

**Repo:** `shogoyos-dotcom/birga` · **PR:** #47 ·
**Boshlang‘ich commit:** `e0739a4` · **Shox:** `claude/phase-01-dashboard-hisobotlar`

> **Main ga birlashtirilmadi. Production SQL ishga tushirilmadi.
> Google Play ga yuklanmadi. To‘lov, reklama va AI xizmatlari
> faollashtirilmadi.** Mustaqil auditdan oldin PHASE 04.1 boshlanmaydi.

---

## 0. Qisqa xulosa

| Qism | Nima qilindi | Holat |
|---|---|---|
| **A** | Delta sinxronning yakuniy himoyasi — 7 band + regressiya testi | ✅ |
| **B** | Capacitor Android loyihasi, versiyalar qotirilgan, debug APK yig‘ildi | ✅ |
| **C** | Status bar, orqaga tugmasi, klaviatura, safe area, ikonka, splash | ✅ |
| **D** | `ST` Storage Adapter: `WebStorageAdapter` + `SQLiteStorageAdapter` | ✅ |
| **E** | Kanonik SHA-256 konverti bilan xavfsiz ko‘chirish | ✅ |
| **F** | Kamera/galereya, fayl eksporti, Share, tarmoq holati | ✅ |
| **G** | 1 000 – 100 000 yozuvda o‘lchov; **O(n²) kamchilik topildi va tuzatildi** | ✅ |
| **H** | Barqarorlik testlari; **emulatorda sinash — pastga qarang** | ⚠️ qisman |
| **I** | Debug APK, release AAB, imzolash qo‘llanmasi, o‘lchamlar | ✅ |
| **J** | ROADMAP o‘zgarmadi — faqat hujjat | ✅ |
| **K** | Hujjatlar, testlar, CI | ✅ |

**Yangi testlar:** 4 ta to‘plam (61 → **65**), 95 ta yangi tekshiruv.
**Yakuniy yurgizish:** 65 to‘plam, **1 891 tekshiruv — hammasi o‘tdi**
(`tests/logs/phase04/00-xulosa.txt`).
**Topilgan va tuzatilgan kamchiliklar:** 6 ta (pastda).

---

## 1. A — delta sinxronning yakuniy himoyasi

| # | Muammo | Yechim | Test |
|---|---|---|---|
| 1 | o‘qilmagan qator (`BAD_ROWS`) yoki yetishmayotgan massiv **muvaffaqiyat deb** hisoblanardi va kursor surilardi | `deltaShapeOk()` — ikkala idish (`upd`/`del`) va yettita jadval **massiv** bo‘lishi shart; o‘qilmagan qatorda `applyDelta` `null` qaytaradi | `62` ▸ 1, 2 |
| 2 | to‘liqsiz to‘liq sinxronga ham reviziya bog‘lanardi | `deltaSeedFrom(..., cacheOk && !badNow && !syncStale)` | `62` ▸ 3 |
| 3 | delta va to‘liq sinxron uchun **ikki xil** single-flight | bitta `syncFlight()` / `flightFree()`; fallback `'needFull'` orqali, flight bo‘shagandan keyin | `62` ▸ 4 |
| 4 | A→B→A da **eski A** javobi qo‘llanardi | sessiya generatsiyasi `SB_GEN` + `sameSess(uid, gen)` | `62` ▸ 5, `61` ▸ 6 |
| 5 | kechikkan javob, parallel poll, Realtime | `GLOAD_SEQ`/`GLOAD_APPLIED` + generatsiya | `62` ▸ 4, 5 |
| 6 | `change_log_prune()` — o‘chirilgan qatorlar va watermark **bir xil to‘plam** emas edi | bitta CTE: `delete … returning` → `max(seq)` → `change_log_floor` | `60` ▸ 5, 9 |
| 7 | PostgREST qator chegarasi katta guruhni **jim qirqib** qo‘yardi | `BE.page()`, `PAGE_GUARD = 500`, `hitLimit()`, `pageTable()`, `fillPaged()` | `62` ▸ 6, 7 |

---

## 2. B — Capacitor Android loyihasi

To‘liq jadval: [`ANDROID-VERSIYALAR.md`](../../ANDROID-VERSIYALAR.md).

| Nima | Qiymat |
|---|---|
| Capacitor | 7.6.11 (core / cli / android) |
| compileSdk / targetSdk | 35 |
| minSdk | 23 (Android 6.0) |
| Gradle / AGP | 8.14.3 / 8.7.2 |
| JDK | 21.0.13 |
| Application ID | `uz.birga.hamyon` — **TAKLIF**, yakuniy Play identifikatori deb tasdiqlanmagan |
| Ilova nomi | Birga Hamyon |
| Origin | `https://localhost` |

- **Bitta manba**: `src/index.html` → `tools/build.py` → ildiz (PWA) va
  `dist/` (Android). `--dist` bilan 8 ta fayl ko‘chiriladi; `sw.js`
  **ataylab chiqarilmaydi** (native qobiqda kesh kerak emas va
  yangilanish Play orqali keladi).
- **Debug va release ajratilgan**: `applicationIdSuffix = ".debug"`,
  `config.debug.js` da backend **umuman sozlanmagan** — ya‘ni sinov
  APK production bazasiga **ulanolmaydi**.
- **Production buildda demo ma‘lumot yo‘q**: `isTestEnv()` native
  qobiqni (`window.Capacitor`) va `https:` ni birinchi tekshiradi
  (`38-production-himoya.mjs`).

---

## 3. C — Android interfeysi

**Dizayn o‘zgartirilmadi** — faqat qobiqqa moslashtirildi.

| Nima | Qanday |
|---|---|
| Status bar | `nativeBars(bg, dark)` — rang va uslub `applyTheme()` dan, ya‘ni mavzu almashganda darhol moslashadi |
| Edge-to-edge / safe area | `.topbar` da `env(safe-area-inset-top)`, `.sheet` da `env(safe-area-inset-bottom)` |
| Orqaga tugmasi | `App.backButton` → `popstate` bilan **aynan bir xil** tartib: chiqish so‘rovi → rasm → modal → qulf (hech narsa) → `goBack()` → asosiy ekran → `askExit()` |
| Fonga o‘tish/qaytish | `appStateChange` → `lockHiddenAt`, qaytganda `navEnsure` + qulf + `syncIfChanged` + `render` |
| Virtual klaviatura | `Keyboard.setResizeMode({mode:'native'})` + `keyboardDidShow` da `scrollIntoView` |
| Ekran aylanishi | `configChanges` da `orientation|screenSize` bor, ya‘ni Activity qayta yaratilmaydi va holat yo‘qolmaydi |
| Yorug‘/qorong‘i | `AppTheme.NoActionBar` → `DayNight`; `applyTheme()` ikkalasini ham boshqaradi |
| 320–460 px | o‘zgarmadi (PHASE 01.2 dagi `.tiles` to‘ri va `33-ixcham-ui.mjs`) |
| Tillar | `TR` lug‘ati (o‘zbek / rus / ingliz) o‘zgarmadi — qobiq tilga ta‘sir qilmaydi |
| Ikonka | `icon-512.png` dan 5 ta zichlikda `ic_launcher`, `ic_launcher_round` va adaptiv `ic_launcher_foreground` |
| Splash | brend foni + belgi, port/land × 5 zichlik; **Android 12+ uchun alohida** `values-v31/styles.xml` |

**Brend rangi `#0E7C6B` uchta joyda bir xil bo‘lishi shart:**
`manifest.webmanifest` ▸ `theme_color`, `values/colors.xml` ▸
`brandBg`, `values-v31/styles.xml` ▸ `windowSplashScreenBackground`.
Aks holda ochilish ekrani bilan ilova foni orasida oq chaqnash
ko‘rinadi.

---

## 4. D — `ST` Storage Adapter

To‘liq qoidalar: [`AGENTS.md`](../../AGENTS.md) ▸ 4.5.

**Diskka tegadigan YAGONA joy — `ST`.** `tests/boot-xavfsizligi.py`
har CI da `ST` dan tashqarida `localStorage` ishlatilmaganini
tekshiradi (39 ta chaqiruv ko‘chirildi).

| | **WebStorageAdapter** (PWA) | **SQLiteStorageAdapter** (Android) |
|---|---|---|
| Do‘kon | `localStorage` | `kv(k, v, n, at)` jadvali |
| O‘qish | to‘g‘ridan-to‘g‘ri | xotiradagi ko‘zgu (sinxron) |
| Yozish | sinxron | navbat + `executeSet(transaction: true)` |
| Hajm | ~5 MB | qurilma diskining o‘zi |

### Qat‘iy qoidalar va nega

1. **Boot gate.** SQLite **asinxron** ochiladi, ya‘ni holatni undan
   oldin tuzib bo‘lmaydi. Diskdan o‘qiydigan hamma ish `stateBoot()`
   ga yig‘ildi va `ST.hydrate()` dan keyin ishlaydi.
2. **`sbStart()` ham gate ichida.** `hasStoredSession()` diskni
   o‘qiydi: hydrate dan oldin chaqirilsa ko‘zgu bo‘sh bo‘lardi va
   **token yotganida ham yangi anonim hisob** ochilardi — ya‘ni
   foydalanuvchi guruhlarini yo‘qotardi.
3. **Sessiya tokeni `ST` ga yoziladi** (`createClient(..., {auth:
   {storage: …}})`). Web da kalit ham, qiymat ham avvalgidek —
   **mavjud sessiyalar saqlanadi**.
4. **Atomarlik.** `save()` ning butun tanasi `ST.tx()` ichida: holat
   (`birga_v1`), muhr (`birga_v1_w`) va jurnal (`birga_v1_j`) bitta
   `executeSet` ga tushadi. `63` ▸ 2 bitta amaliyot uchun
   `executeSet` **aynan bir marta** chaqirilishini talab qiladi.
   Delta sinxronda kesh va kursor ham bitta `ST.tx` da.
5. **Rollback.** Tranzaksiya yiqilsa SQLite ROLLBACK qiladi, adapter
   ko‘zguni **diskdan qayta o‘qiydi** (`resync`), keyin `onFail` →
   `lastSavedJson = null` → `saveFail()` holatni **diskdagi haqiqiy**
   nusxadan tiklaydi. Ya‘ni saqlanmagan amal ekranda qolmaydi.
6. **SQLite ochilmasa LocalStorage ga JIM QAYTILMAYDI** — u eskirgan
   bo‘lishi va eski balansni ko‘rsatishi mumkin. O‘rniga
   `bootIssue = 'read'`: **xavfsiz tiklash rejimi**, FAB yashirilgan,
   sabab ekranda yozilgan, foydalanuvchi zaxiradan tiklaydi.
7. **Pul aniqligi.** Butun holat bitta JSON hujjat bo‘lib saqlanadi,
   ya‘ni summalar **butun son** bo‘lib qoladi va hech qachon
   `REAL`/`double` ga aylanmaydi — **tiyin yo‘qolishi mumkin emas**.
   Sababi: ilova `state` ni yuzlab joyda **sinxron** o‘qiydi, SQLite
   esa asinxron; maydon-maydon jadvalga yoyish moliyaviy kodning har
   bir yo‘lini asinxronga aylantirishni talab qilardi. Maydonlar
   jadvaliga o‘tish rejasi — `ANDROID-CAPACITOR-REJA.md` ▸ 3.

### Nima qamralgan

Hamyon va hisoblar, kirim-chiqim, kategoriyalar, tovarlar, ombor
harakatlari, FIFO bog‘lanishlari (`txId`), byudjet, sozlamalar,
valyuta, mahalliy guruhlar, **guruh keshi** (`birga_groups_cache_<uid>`),
chek rasmlari, `entryTx` bog‘lanishlari, **delta kursori**
(`birga_delta`), sinxron vaqti, yozish muhri va jurnali, qulf
sozlamasi (`birga_lock`), Supabase sessiya tokeni — hammasi `ST`
orqali, ya‘ni Androidda hammasi SQLite da.

---

## 5. E — xavfsiz ma‘lumot ko‘chirish

PWA va Android WebView ning xotirasi **alohida** — avtomatik
ko‘chirish yo‘q. Yo‘l bitta: JSON zaxira.

```json
{ "birga": 1, "at": "<ISO>", "counts": {…}, "sha256": "<hex>", "data": {…} }
```

| Talab | Bajarilishi |
|---|---|
| JSON eksport/import | «Shaxsiy ma‘lumot» oynasi; **«Faylga saqlash»** — Androidda `Filesystem` + tizim «Ulashish», brauzerda yuklab olish |
| Barcha id, summa va bog‘lanishlar saqlansin | `64` ▸ 1: `amount`, `opening`, `entryTx`, `stock[].txId` bayt-baytigacha tekshiriladi |
| Import oldidan **kanonik SHA-256** tekshirilsin | `canonJson()` (kalitlar alifbo bo‘yicha, bo‘shliqsiz) + `crypto.subtle`. Fayl qayta formatlansa xesh **o‘zgarmaydi**, bitta raqam o‘zgarsa **import rad etiladi** (`64` ▸ 2) |
| Import **bitta tranzaksiyada** | `ST.tx()` ichida holat + muhr |
| So‘ngida xesh va balanslar solishtirilsin | yozuvlar soni fayldagi bilan solishtiriladi, pul qoldig‘i «oldin → keyin» ko‘rinishida aytiladi (`64` ▸ 3) |
| Bir xil fayl **takrorlanmasin** | import **almashtiradi**, qo‘shmaydi; `settings.lastImport` da xesh qoladi va ikkinchi marta ogohlantiriladi (`64` ▸ 4) |
| Android dagi ma‘lumot **jim almashtirilmasin** | ikki marta tasdiq + yozuvlar soni «hozir → bo‘ladi» ko‘rinishida; xeshsiz nusxada qo‘shimcha tasdiq |
| PWA dagi asl ma‘lumot **o‘chirilmasin** | eksport faqat o‘qiydi |
| Qulf, barmoq izi, sessiya tokeni faylga **tushmasin** | `SECRET_FIELDS`; qulf allaqachon `state` dan alohida kalitda (`64` ▸ 1: `MAXFIY`, `XESH`, `TUZ`, `CRED` faylda yo‘qligi tekshiriladi) |
| Eski zaxira nusxalari bilan moslik | konvertsiz satr ham joylanadi, lekin **xesh yo‘qligi ochiq aytiladi** (`64` ▸ 5) |
| SQLite buzilsa eskirgan LocalStorage ga **jim qaytilmasin** | `bootIssue = 'read'` → xavfsiz tiklash rejimi (`63` ▸ 4) |

---

## 6. F — native imkoniyatlar

| Imkoniyat | Holat | Izoh |
|---|---|---|
| Kamera / galereya | ✅ | `pickImage()` — `Camera` plagini (`source: 'PROMPT'`, o‘zbekcha tugmalar), plagin bo‘lmasa `<input type="file" capture>`. Rasm baribir `shrink()` dan o‘tadi |
| Fayl eksporti | ✅ | `Filesystem.writeFile` → `DOCUMENTS`, keyin `Share` |
| Fayl importi | ⚠️ | matn maydoniga joylash orqali (fayl tanlagich — PHASE 04.1) |
| Android Share | ✅ | `Share.share({url})` zaxira faylini ulashadi |
| Tarmoq holati | ✅ | `Network.addListener` → `NET_NATIVE`; `onlineNow()` native holatni **ustun** qo‘yadi (WebView da `navigator.onLine` Wi-Fi uzilganini sezmasligi mumkin) |
| Oflayn ishlash | ✅ | butun holat qurilmada; `65` ▸ 6 oflaynda yozishni tekshiradi |
| Qayta ishga tushgandan keyin holat | ✅ | SQLite dan tiklanadi; `65` ▸ 3 |
| Barmoq izi / Face ID | ⚠️ | **WebAuthn** orqali (PHASE 01). Android WebView da platforma autentifikatori **har doim mavjud emas** — shunda PIN/grafik kalit zaxira bo‘lib qoladi. Native plagin qo‘shilmadi (yangi ruxsat va bog‘liqlik talab qiladi) |
| Xavfsiz token saqlash | ⚠️ | token WebView ning `localStorage` idan **SQLite ga** ko‘chirildi (ilovaning shaxsiy papkasida, boshqa ilovalar o‘qiy olmaydi), lekin **shifrlanmagan**. Android Keystore bilan shifrlash — PHASE 04.1 |

**Ruxsatlar.** Manifestda hozircha faqat `INTERNET`. `Camera` plagini
yig‘ishda `CAMERA` va `READ_MEDIA_IMAGES` qo‘shadi — ikkisi ham chek
rasmini olish/tanlash uchun **haqiqatan kerak**. Boshqa ruxsat
so‘ralmaydi (joylashuv, kontaktlar, mikrofon — yo‘q).

---

## 7. G — unumdorlik

To‘liq jadval va tahlil: [`tests/logs/phase04/benchmark.md`](../../tests/logs/phase04/benchmark.md).

### Topilgan kamchilik: `markWrites()` O(n²) — TUZATILDI

`markWrites()` da xarita **sikl ichida** qurilardi:

```js
for(id in B) if(...){ if(!idMap(cur)[id]){ … } }   // ← har id uchun yangi xarita
```

| Hajm | Oldin | Keyin |
|---|---:|---:|
| 10 000 amaliyot + 20 000 ombor | **13 079 ms** | **384 ms** (34×) |
| 25 000 amaliyot + 20 000 ombor | **tugamadi** | **534 ms** |

JSON va storage narxi alohida o‘lchandi va ayb ularda emas edi
(3,5 MB hujjat: `JSON.parse` 9 ms, `stringify` 6 ms, `setItem` 14 ms).
Qo‘riqchi: `65` ▸ 8.

### Yakuniy o‘lchov (tuzatishdan keyin)

| Hajm | Ochilish | Amaliyotlar | Hisobotlar | Ombor (FIFO) | Saqlash | JS heap |
|---:|---:|---:|---:|---:|---:|---:|
| 1 000 | 498 ms | 116 ms | 62 ms | 69 ms | 278 ms | 9,5 MB |
| 10 000 | 338 ms | 97 ms | 120 ms | 167 ms | 340 ms | 17,4 MB |
| 25 000 | 506 ms | 94 ms | 241 ms | 301 ms | 534 ms | 28,0 MB |
| 50 000 | 825 ms | 135 ms | 171 ms | 297 ms | 546 ms | 57,5 MB |
| 100 000 | 1 045 ms | 147 ms | 134 ms | 240 ms | 612 ms | 104,0 MB |

- **LocalStorage chegarasi tasdiqlandi:** 25 000 yozuv (5,4 MB)
  **sig‘maydi** — ya‘ni SQLite ga o‘tishning asosiy sababi o‘z
  o‘rnida. PWA da chegara qoladi.
- **Ro‘yxat hajmga qarab sekinlashmaydi** (`LIST_STEP = 300`), hisob
  esa **to‘liq** ro‘yxatdan — aniqlik pasaymaydi.
- **Qolgan sekin joy:** eksport 100 000 yozuvda **18,7 s**
  (`canonJson` + SHA-256 + 15 MB ni matn maydoniga qo‘yish). Yechim —
  to‘g‘ridan-to‘g‘ri faylga yozish, PHASE 04.1.

---

## 8. H — Android testlari

### Bajarilgan (65 ta to‘plam, Chromium + plagin dublyori)

| Holat | Test |
|---|---|
| Birinchi o‘rnatish — bo‘sh bazaga hech narsa yozilmaydi, demo yo‘q | `65` ▸ 1, `63` ▸ 5 |
| Yangilanish — eski hujjat ustiga yozilmaydi, yetishmayotgan idishlar faqat amal paytida qo‘shiladi | `65` ▸ 2 |
| Majburan yopish va qayta ochish | `65` ▸ 3 |
| **Saqlash o‘rtasida jarayon o‘ldirildi** — diskda yarim holat qolmaydi | `65` ▸ 4 |
| SQLite rollback — saqlanmagan amal ekranda qolmaydi | `63` ▸ 3, `65` ▸ 5 |
| Xotira to‘ldi | `65` ▸ 5 |
| Tarmoq uzildi va qaytdi | `65` ▸ 6 |
| Kameraga ruxsat berilmadi | `65` ▸ 7 |
| Hisob almashishi, A→B→A | `36`, `54`, `61` ▸ 6, `62` ▸ 5 |
| PWA → Android ko‘chirish (zaxira) | `64` ▸ 1–4 |
| Eski zaxira nusxalari bilan moslik | `64` ▸ 5 |
| SQLite yagona do‘kon, LocalStorage ga yozilmaydi | `63` ▸ 1 |
| Bitta amal = bitta tranzaksiya | `63` ▸ 2 |

### BAJARILMAGAN — ochiq aytiladi

Emulator o‘rnatildi (`emulator` + `system-images;android-35;google_apis;x86_64`)
va **TCG (dasturiy) emulyatsiya** bilan ishga tushirildi, chunki
konteynerda `/dev/kvm` **yo‘q**, ya‘ni apparat tezlatuvchi mavjud
emas. To‘liq bayon: [`tests/logs/phase04/emulator.md`](../../tests/logs/phase04/emulator.md).

| Nima | Natija |
|---|---|
| Emulator yuklandi (981 s) | ✅ |
| **Debug APK o‘rnatildi** (`Success`), x86_64, imzo v2, `versionName=1.0-debug`, `applicationId=uz.birga.hamyon.debug` | ✅ |
| Launcher activity ro‘yxatdan o‘tdi (`dumpsys package` ko‘rsatadi) | ✅ |
| Ilovani **ishga tushirish** | ❌ |

Freymvork (`system_server`) TCG rejimida takroriy ravishda **o‘ldi**
(`DeadSystemException`), shuning uchun `am start` va `monkey`
«Failed talking with activity manager» berdi. Ya‘ni **yig‘ish
zanjiri isbotlandi** (APK haqiqiy Android 35 obraziga o‘rnatiladi,
manifest, imzo va ABI to‘g‘ri), lekin ilovaning **ishlashi**
tekshirilmadi.

Shuning uchun quyidagilar **tekshirilmagan** va bajarilgan deb
yozilmaydi:

| Nima | Nega kerak |
|---|---|
| `@capacitor-community/sqlite` ning **native** qismi | dublyor plagin API sini taqlid qiladi, SQLite ning o‘zini emas |
| Haqiqiy `.db` fayl hajmi | o‘lchash uchun qurilma kerak |
| Kamera va fayl ruxsatlarining **tizim oynalari** | Android dialoglari |
| WebAuthn (barmoq izi) WebView da ishlashi | qurilmaga bog‘liq |
| Play orqali o‘rnatish va yangilash | Play Console kerak |
| Haqiqiy telefonda tezlik va xotira | konteyner o‘lchovi faqat JS qismini beradi |
| `anon → email` bog‘lash | haqiqiy Supabase hisobini talab qiladi; production bazasida test **taqiqlangan** |

---

## 9. I — chiqarish

To‘liq qo‘llanma: [`ANDROID-IMZOLASH.md`](../../ANDROID-IMZOLASH.md).

| Artefakt | Hajm | Izoh |
|---|---:|---|
| `app-debug.apk` (universal) | **28,3 MB** | to‘rtta ABI birga, minify yo‘q |
| `app-release.aab` (imzosiz) | **14,9 MB** | Play uni ABI bo‘yicha bo‘lib beradi |
| bitta ABI ulushi (`arm64-v8a`) | ~4,9 MB | `libsqlcipher.so` |
| **Foydalanuvchi yuklaydigan hajm** | ≈ **6 MB** | hisoblangan baho (`bundletool` bilan tasdiqlanmagan) |

Hajmning asosiy qismi — `@capacitor-community/sqlite` ichidagi
**SQLCipher**. Biz shifrlashni ishlatmaymiz (`mode: 'no-encryption'`),
lekin plagin kutubxonani baribir bog‘laydi. R8/minify release da
hozircha o‘chiq (Capacitor sukuti) — yoqilsa `classes*.dex` (13,7 MB)
sezilarli kichrayadi, PHASE 04.1 da o‘lchanadi.

**Xavfsizlik:** repoda keystore, parol yoki kalit **yo‘q**;
`keystore.properties` va `*.jks` `.gitignore` da; CI da release build
va imzolash **yo‘q**; sinov APK production bazasiga **ulanolmaydi**
(`config.debug.js` da backend sozlanmagan).

---

## 10. J — monetizatsiya va AI

`ROADMAP.md` **o‘zgarmadi**: Free / Premium / Business, 30 kunlik
sinov, Play Billing, AdMob, admin panel, AI Smart Check / Voice /
Finance / Business, Smart Check uchun ikki xil xizmat haqi usuli.
**Narxlar TASDIQLANMAGAN** deb yozilgan holida qoldi.

**Kodda to‘lov, reklama va AI xizmatlari YO‘Q va faollashtirilmadi.**

---

## 11. Topilgan va tuzatilgan kamchiliklar

| # | Kamchilik | Oqibati | Qism |
|---|---|---|---|
| 1 | o‘qilmagan qator va yetishmayotgan massiv **muvaffaqiyat** deb hisoblanardi, kursor surilardi | o‘zgarish **abadiy o‘tkazib yuborilardi** | A |
| 2 | to‘liqsiz to‘liq sinxronga reviziya bog‘lanardi | keyingi delta yetishmagan ma‘lumotni keltirmasdi | A |
| 3 | PostgREST qator chegarasi | katta guruhning yozuvlari **jim qirqilardi** | A |
| 4 | **`markWrites()` O(n²)** | 10 000 yozuvda saqlash **13 sekund**, 25 000 da umuman tugamasdi | G |
| 5 | `hasStoredSession()` SQLite hydrate dan oldin | Androidda **yangi anonim hisob** ochilib, guruhlar ko‘rinmay qolardi | D |
| 6 | Android resurs XML ida izoh ichida `--` | butun build yiqilardi | C |
| 7 | `42-zaxira.mjs` eksportni «sirtdan» o‘qirdi | E dagi konvert qo‘shilgach to‘plam yiqildi — test konvertni ochadigan qilib tuzatildi va konvert shaklini ham tekshiradi | E |

---

## 12. Fayllar

| Fayl | Nima |
|---|---|
| `src/index.html` | `ST` adapteri, boot gate, zaxira konverti, native yo‘llar, `markWrites` tuzatishi |
| `capacitor.config.json`, `package.json` | Capacitor sozlamasi va qotirilgan versiyalar |
| `config.debug.js` | sinov build i uchun: backend sozlanmagan |
| `android/` | Android loyihasi, ikonka, splash, `signingConfigs` |
| `tools/build.py` | `--dist`, `--dist --debug` |
| `tools/bench-04.mjs` | unumdorlik o‘lchovi (sun‘iy ma‘lumot) |
| `ANDROID-VERSIYALAR.md` | versiyalar, build buyruqlari, debug/release ajratilishi |
| `ANDROID-IMZOLASH.md` | imzolash, chiqarish, o‘lchamlar, qilinmaydigan ishlar |
| `tests/62-delta-himoya.mjs` | A qismi regressiyasi (23 tekshiruv) |
| `tests/63-sqlite-adapter.mjs` | `ST` SQLite yo‘li (20 tekshiruv) |
| `tests/64-zaxira-kochirish.mjs` | konvert, xesh, takrorlanmaslik, maxfiy maydonlar (26 tekshiruv) |
| `tests/65-android-barqarorlik.mjs` | o‘rnatish, yangilanish, o‘ldirish, xotira, tarmoq, ruxsat, O(n²) (25 tekshiruv) |
| `tests/logs/phase04/benchmark.md` | o‘lchov jadvali va tahlil |
| `AGENTS.md` ▸ 4.5, 4.6 | `ST` va zaxira konvertining majburiy qoidalari |
| `docs/STATUS.md`, `docs/HANDOFF.md` | hozirgi holat va ishni davom ettirish (80/100 qator chegarasi) |
| `docs/TOKEN_RULES.md` | kontekstni tejash qoidalari |
| `docs/DATA_SAFETY.md` | ma‘lumot daxlsizligi — **yagona asosiy manba** |
| `docs/ARCHITECTURE.md` | qatlamlar va mavzu → manba xaritasi |
| `docs/CHANGELOG.md`, `docs/ROADMAP.md` | bosqichlar tarixi va keyingi vazifalar |
| `docs/MONETIZATION.md` | eski `ROADMAP.md` ko‘chirildi (ildizda havola uchun stub qoldi) |
| `CLAUDE.md` | yangi bo‘limlar va 37–42-tuzoqlar |

---

## 13. Skrinshotlar

Interfeys **o‘zgarmadi** (dizayn qayta ishlanmadi), shuning uchun
PHASE 03 skrinshotlari kuchda qoladi. Android qobig‘idagi
ko‘rinishlarni suratga olish uchun **emulator yoki qurilma kerak** —
8-bo‘limdagi «bajarilmagan» ro‘yxatga kiritilgan.

Yangi yasalgan ikonka va ochilish ekrani resurslari repoda:
`android/app/src/main/res/mipmap-*/` va `drawable-{port,land}-*/`.

**CSS o‘zgarishi ko‘rinishga ta‘sir qilmagani O‘LCHANDI** (48 ta
skrinshotni qayta yasash o‘rniga — `TOKEN_RULES.md` ▸ 1.7):
brauzerda `env(safe-area-inset-*)` nolga teng, ya‘ni
`.topbar` ning `padding` i avvalgidek `18px 0 12px`, `.sheet` ning
`padding-bottom` i `0px`. Ya‘ni PHASE 03 skrinshotlari kuchda.
