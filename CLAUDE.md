# Birga Hamyon — Claude uchun kontekst

## Hujjatlar xaritasi

| Fayl | Nima |
|---|---|
| [`docs/STATUS.md`](docs/STATUS.md) | hozirgi holat, ochiq ishlar |
| [`docs/TOKEN_RULES.md`](docs/TOKEN_RULES.md) | kontekstni tejash qoidalari |
| [`docs/DATA_SAFETY.md`](docs/DATA_SAFETY.md) | ma‘lumot daxlsizligi — **yagona asosiy manba** |
| [`docs/HANDOFF.md`](docs/HANDOFF.md) | muhit, buyruqlar, tuzoqlar |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | mavzu → manba xaritasi |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | bosqichlar tarixi |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | keyingi texnik vazifalar |
| [`docs/MONETIZATION.md`](docs/MONETIZATION.md) | tariflar va AI rejasi (faqat hujjat) |
| [`docs/AGENT_RULES.md`](docs/AGENT_RULES.md) | batafsil ish qoidalari (`AGENTS.md` ning davomi) |
| [`docs/ANDROID-SINOV.md`](docs/ANDROID-SINOV.md) | qurilmada sinov yo‘riqnomasi |
| [`docs/archive/`](docs/archive/README.md) | bosqich hisobotlari |

> **Avval [`AGENTS.md`](AGENTS.md) ni o‘qing.** U yerda ma‘lumot
> daxlsizligi qoidalari — ular shu fayldagi hamma narsadan ustun va
> barcha PHASE bosqichlarida kuchda.

## MAJBURIY QOIDA — FOYDALANUVCHI MA‘LUMOTLARINING DAXLSIZLIGI

Bu ro‘yxat — **doimiy, majburiy talab**. U `AGENTS.md` da ham turadi va
**barcha keyingi PHASE bosqichlariga tatbiq etiladi**:

1. Mavjud foydalanuvchi ma‘lumotlarini **o‘chirma, o‘zgartirma yoki
   almashtirma**.
2. **Balanslar, kirim-chiqimlar, tovarlar, ombor qoldiqlari, guruhlar,
   qarzlar, foydalanuvchilar va sozlamalar saqlansin.**
3. Dastur yangilanganda **yangi amaliyot, tovar, guruh, hisob yoki boshqa
   namunaviy ma‘lumot avtomatik qo‘shilmasin**.
4. **Bo‘sh hisobga demo ma‘lumotlar avtomatik yuklanmasin.**
5. **Supabase production bazasida test o‘tkazma.**
6. Test va skrinshotlar uchun **faqat alohida, izolyatsiyalangan test
   muhiti** ishlatilsin.
7. **LocalStorage, IndexedDB va Supabase ma‘lumotlarini tozalash
   taqiqlanadi.**
8. **Service Worker yangilanishi** foydalanuvchi ma‘lumotlariga ta‘sir
   qilmasin.
9. **Sinxronizatsiya vaqtida** mavjud yozuvlar takrorlanmasin yoki
   yo‘qolmasin.
10. Ma‘lumotlar bazasi strukturasini o‘zgartirish zarur bo‘lsa, **avval
    ruxsat ol va zaxira nusxasini yarat**.
11. Har bir yangilanishdan **oldin va keyin** test muhitidagi yozuvlar
    **soni, identifikatorlari, qiymatlari va qoldiqlarini solishtir**.
12. Foydalanuvchi ma‘lumotlarini **faqat uning bevosita amali orqali**
    o‘zgartirish mumkin.

> **Birorta talab buzilsa, yangilanishni `main` branchga birlashtirma va
> nashr qilma.**

Har bir band qayerda qo‘riqlanadi — `AGENTS.md` ▸ «0.0» dagi jadvalda.
Mexanik tekshiruv: `tests/boot-xavfsizligi.py` (CI da), ma‘lumot
daxlsizligi testlari: `35-data-integrity.mjs`,
`36-sinxron-daxlsizlik.mjs`, `37-sw-saqlash.mjs`.

---

Shaxsiy hamyon + guruh hisob-kitobi + ombor. Bitta HTML fayl, build yo‘q.
Jonli: https://shogoyos-dotcom.github.io/birga/

> Bu repoda `color_land/` va `color_land_3d/` papkalari ham bor — ular
> **boshqa loyiha** (Flutter o‘yini). Birga Hamyon faqat ildizdagi
> `index.html`, `config.js`, `schema.sql`, `sw.js` va ikonkalar.

## Tuzilish (PHASE 03 dan beri: MANBA va YIG‘ILGAN fayl ajralgan)

**Faqat `src/` tahrirlanadi.** Ildizdagi `index.html`, `app.<hash>.js`,
`app.<hash>.css` va `sw.js` — `tools/build.py` ning natijasi, ularni
qo‘lda tahrirlamang (CI `--check` bilan yiqitadi).

| Fayl | Nima |
|---|---|
| **`src/index.html`** | **MANBA** — HTML, CSS, JS bitta faylda (~7600 qator). Hamma o‘zgarish shu yerda |
| **`src/sw.js`** | service worker manbasi |
| **`tools/build.py`** | yig‘ish: inline `<style>`/`<script>` ni chiqaradi, hash hisoblaydi, CSP yozadi, `style="` → `data-sv="` |
| `index.html` | yig‘ilgan: qat‘iy CSP, inline skript yo‘q, `<link>` + `<script src>` |
| `app.<hash>.js` / `.css` | butun JS va CSS. Hash **ikkisidan birga** olinadi, ya‘ni HTML/CSS/JS doim bitta to‘plam |
| `sw.js` | yig‘ilgan: `CACHE = 'birga-<hash>'`, SHELL versiyalangan fayllar bilan |
| `config.js` | **backend sozlamasi**: `backend`, `apiUrl`, `anonKey` (markazlashgan) |
| `schema.sql` | Supabase jadvallari, RLS siyosatlari, taklif RPC lari |
| `capacitor.config.json` | Android qobig‘i (`uz.birga.hamyon`, `webDir: dist`) |
| `config.debug.js` | **sinov** build i uchun: backend umuman sozlanmagan |
| `android/` | Capacitor Android loyihasi (`ANDROID-VERSIYALAR.md`) |
| `tests/` | Brauzer testlari — `tests/README.md` ga qarang |

```bash
python3 tools/build.py            # src/ → ildiz
python3 tools/build.py --check    # yig‘ilgani manbaga mos keladimi (CI)
python3 tools/csp-hash.py         # CSP holati
node ../tools/perf.mjs            # tezlik o‘lchovi (tools/perf.mjs)
```

**Nega versiyali nom:** `index.html` «avval tarmoq», qolgani «avval
kesh» bilan beriladi. Nom hash bilan bo‘lgani uchun **eski JS yangi
HTML bilan juftlashib qolmaydi**. Qo‘shimcha qo‘riqchi ilovada:
`meta[name=birga-build]` ↔ `window.BIRGA_BUILD` mos kelmasa sahifa
**bir marta** qayta yuklanadi.

## Qat‘iy CSP (PHASE 03)

```
script-src 'self' https://cdn.jsdelivr.net
style-src  'self' https://fonts.googleapis.com
```

Ikkisida ham **`unsafe-inline` yo‘q**. Inline skript umuman qolmagan
(butun JS `app.<hash>.js` da). `style="…"` atributlari esa yig‘ishda
**`data-sv="…"`** ga aylanadi, ilovadagi `applyStyles(root)` ularni
**CSSOM orqali** qo‘yadi (`el.style.cssText`) — CSP CSSOM ni
to‘smaydi va natija inline style bilan **aynan bir xil** (kaskad va
specificity o‘zgarmaydi; 48 ta skrinshot bayt-baytigacha bir xil
chiqdi).

`applyStyles()` `render()`, `openModal()`, tabbar va rasm oynasida
**darhol** chaqiriladi — `wireScrollers()` va `scrollChartToDay()`
kabi o‘lchovlar to‘g‘ri ishlashi uchun. Qolgan joylarga
MutationObserver zaxira bo‘lib turadi.

**Testda `page.addStyleTag` ishlatmang** — u inline `<style>` qo‘yadi
va CSP to‘sadi. Element uslubini `el.style` orqali bering
(`shots.mjs` da shunday).

## Kod uslubi

- **ES5 uslubida**: `var`, `function`, `forEach` — arrow function va `let/const` ishlatilmagan
- Hamma kod bitta IIFE ichida: `(function(){ "use strict"; ... })()`
- Ekranlar — satr qaytaradigan `viewXxx()` funksiyalari, `render()` ularni
  `#screen` ga joylaydi
- Pastki menyuda **oltita** bo‘lim: Asosiy, Amaliyotlar, Ombor, Guruhlar,
  **Hisobotlar**, Profil (`navMap` da `settings` → `profil`)
- Bosishlar — bitta global `click` tinglovchisi, `data-act="..."` bo‘yicha
- Modallar — `openModal(title, bodyHtml, {onMount, onSubmit})`
- Saqlash — `save()` (localStorage), `commit()` = `save()` + `render()`
- Marshrut — `go(name, extra)`, holat `route` obyektida
- Barcha matn **o‘zbekcha**, tipografik apostrof bilan: `o‘`, `a‘zo` (ASCII `'` emas)

## Ma‘lumot

```
ST['birga_v1']                     butun holat (hamyon, ombor, sozlamalar)
ST['birga_groups_cache_<uid>']     guruhlarning zaxira nusxasi
Supabase                           guruhlar, a‘zolar, guruh amaliyotlari
```

**`ST` — diskka tegadigan YAGONA joy** (PHASE 04 D). PWA da u
`localStorage` ustidagi qobiq, Android da SQLite. Ilovaning qolgan
qismi `localStorage` ni **ko‘rmaydi** — pastdagi «Storage adapter»
bo‘limiga qarang.

Holat: `{version, currency, me, accounts, categories, transactions,
budget, groups, items, stock, settings}`

- `items` — tovar kartochkalari `{id, name, unit, min}`
- `stock` — harakatlar `{id, itemId, type:'in'|'out', qty, price, date, note, txId}`
- `txId` — «Kassaga ham yozilsin» orqali bog‘langan amaliyot; harakat
  tahrirlansa/o‘chsa u ham o‘zgaradi (`syncMoveTx`, `dropMove`)

## Storage adapter (`ST`) — diskka tegadigan YAGONA joy (PHASE 04 D)

| Amal | Nima |
|---|---|
| `ST.get(k)` | satr yoki `null`; o‘qilmasa **xato tashlaydi** |
| `ST.set(k, v)` | yozadi; yozilmasa **xato tashlaydi** |
| `ST.del(k)` | o‘chiradi |
| `ST.tx(fn)` | `fn` ichidagi hamma yozuv **bitta tranzaksiyada** |
| `ST.authKeys()` | `sb-*-auth-token` kaliti bormi |
| `ST.hydrate(cb)` | diskdan o‘qiydi (SQLite da **async**) |
| `ST.onFail(cb)` | kechikkan yozish xatosi (faqat SQLite) |

| | **WebStorageAdapter** (PWA) | **SQLiteStorageAdapter** (Android) |
|---|---|---|
| Do‘kon | `localStorage` | `kv(k, v, n, at)` jadvali |
| O‘qish | to‘g‘ridan-to‘g‘ri | xotiradagi **ko‘zgu** (sinxron) |
| Yozish | sinxron | navbat + `executeSet(transaction: true)` |
| Xato | `set()` xato tashlaydi → `saveFail()` | `onFail` → `saveFail()` (bir tik kechikadi) |
| Hajm | ~5 MB | qurilma diskining o‘zi |

**`BOOT GATE`.** `stateBoot()` diskdan o‘qiydigan hamma ishni bitta
joyga yig‘adi (`bootLoad`, `normalizeState`, `demoIfAsked`, muhr,
`SYNC.lastOk`) va faqat `ST.hydrate()` dan keyin ishlaydi. `sbStart()`
ham shu yerda: `hasStoredSession()` diskni o‘qiydi, hydrate dan oldin
chaqirilsa ko‘zgu bo‘sh bo‘lardi va **token yotganida ham yangi anonim
hisob ochilardi**. Yangi joyda diskni parse paytida o‘qimang.

**Sessiya tokeni ham `ST` da**: `createClient(..., {auth:{storage:…}})`.
Web da kalit va qiymat avvalgidek (mavjud sessiyalar saqlanadi).

**SQLite ochilmasa LocalStorage ga JIM QAYTILMAYDI** — `bootIssue='read'`,
ya‘ni xavfsiz tiklash rejimi. Yozish yiqilganda ko‘zgu **diskdan qayta
o‘qiladi** (`resync`), keyin `onFail` — shuning uchun `saveFail()`
diskdagi haqiqiy holatni tiklaydi, saqlanmagan amalni emas.

**Nega butun holat bitta hujjat:** ilova `state` ni yuzlab joyda
**sinxron** o‘qiydi, SQLite esa asinxron. Qo‘shimcha foydasi: summalar
JSON dagi **butun son** bo‘lib qoladi va hech qachon `REAL`/`double` ga
aylanmaydi — tiyin yo‘qolishi mumkin emas.

Testi: `63-sqlite-adapter.mjs`, `65-android-barqarorlik.mjs`.

## Zaxira konverti va SHA-256 (PHASE 04 E)

```json
{ "birga": 1, "at": "<ISO>", "counts": {…}, "sha256": "<hex>", "data": {…} }
```

- `canonJson(o)` — kalitlar alifbo bo‘yicha, bo‘shliqsiz; `sha256Hex()`
  → `crypto.subtle`. Fayl qayta formatlansa xesh **o‘zgarmaydi**, bitta
  raqam o‘zgarsa darhol mos kelmaydi va **import rad etiladi**
- `SECRET_FIELDS` — qulf, barmoq izi (`credId`), sessiya tokeni
  zaxiraga **tushmaydi**
- import **almashtiradi**, qo‘shmaydi → bir xil faylni ikki marta
  joylasa yozuv **takrorlanmaydi**; `settings.lastImport` da xesh
  qoladi va foydalanuvchiga aytiladi
- yozish bitta `ST.tx` ichida; so‘ngida **yozuvlar soni va pul qoldig‘i
  solishtiriladi**
- konvertsiz (eski) zaxira ham joylanadi, lekin xesh yo‘qligi **ochiq
  aytiladi**
- «Faylga saqlash» (`save-io`): Androidda `Filesystem` + `Share`,
  brauzerda yuklab olish

Testi: `64-zaxira-kochirish.mjs`.

## Android (Capacitor) — PHASE 04 B/C/F

To‘liq ro‘yxat `ANDROID-VERSIYALAR.md` va `ANDROID-IMZOLASH.md` da.
Koddagi joylari:

| Funksiya | Nima |
|---|---|
| `isNative()` | Capacitor qobig‘idamizmi |
| `nat(name)` | plaginni `window.Capacitor.Plugins` dan oladi (bundler yo‘q) |
| `nativeBars(bg, dark)` | StatusBar rangi va uslubi — `applyTheme()` dan |
| `nativeInit()` | orqaga tugmasi, `appStateChange`, klaviatura, splash, `Network` |
| `pickImage(input, cb)` | kamera/galereya (`Camera` plagini), bo‘lmasa `<input type=file>` |
| `NET_NATIVE` | `Network` plagini bergan holat; `onlineNow()` shuni ustun qo‘yadi |

- **Orqaga tugmasi** `popstate` bilan AYNAN bir xil tartibda:
  chiqish so‘rovi → rasm → modal → qulf (hech narsa) → `goBack()` →
  asosiy ekran → `askExit()`
- **Safe area**: `.topbar` da `env(safe-area-inset-top)`, `.sheet` da
  `env(safe-area-inset-bottom)`
- **Ikonka va splash**: `icon-512.png` dan yasaladi; brend rangi
  `#0E7C6B` uchta joyda bir xil bo‘lishi shart —
  `manifest.webmanifest` ▸ `theme_color`, `values/colors.xml` ▸
  `brandBg`, `values-v31/styles.xml` ▸ `windowSplashScreenBackground`
- **Android 12+ (API 31)** ochilish ekranini TIZIM chizadi:
  `@drawable/splash` e‘tiborga olinmaydi, shuning uchun
  `values-v31/styles.xml` kerak

## Backend adapter (`BE`) — serverga tegadigan YAGONA joy

Supabase ga (yoki ertaga boshqa PostgreSQL backendga) tegadigan
**hamma** chaqiruv `BE` obyektidan o‘tadi. Ilovaning qolgan qismi
`SB` (supabase-js mijozi) ni **ko‘rmaydi** —
`tests/boot-xavfsizligi.py` buni har CI da tekshiradi va regressiya
qo‘yib sinalgan.

| Guruh | Amallar |
|---|---|
| Ulanish | `init()`, `live()`, `configured()`, `kind()`, `url()`, `hasRpc()` |
| Hisob | `session()`, `signInAnon()`, `signIn()`, `linkEmail()`, `signOut()`, `resetPassword()`, `onAuth()` |
| Ma‘lumot | `list(jadval, select)`, `add(jadval, qator, 'row'\|'rows')`, `edit(jadval, patch, id)`, `drop(jadval, id)` |
| RPC | `rpc(nom, args)` |
| Jonli | `watch(jadvallar, cb)`, `unwatch()` |

**Yangi joyda `SB.from(...)` yozmang** — `BE.list/add/edit/drop` bor.
Adapter so‘rov quruvchini (`.eq()`, `.gte()`) tashqariga chiqarmaydi:
shu sababli ilova biror backend ning o‘ziga xos imkoniyatiga yopishib
qolmaydi. Har bir amal `{data, error}` qaytaradi — PostgREST shakli.

Sozlama `config.js` da markazlashgan: `backend`, `apiUrl`, `anonKey`
(eski `supabaseUrl` / `supabaseAnonKey` ham ishlaydi). Ko‘chirish
rejasi va zaxira zanjiri — [`BACKEND-KOCHIRISH.md`](BACKEND-KOCHIRISH.md),
batafsil ish tartibi (parol xeshlari, sessiyalar, cutover, rollback) —
[`BACKEND-MIGRATION.md`](BACKEND-MIGRATION.md), vositalar
`tools/backend/` da, sinovi `52-backend-kochirish.mjs`.

## Sinxron har 25 sekundda HAMMASINI yuklamaydi (PHASE 03.2)

Avval `setInterval(loadGroups, 25000)` turardi — holatdan qat‘i nazar
butun guruh ma‘lumoti qaytadan kelardi. O‘lchov
(`tests/logs/phase03.2/yuklama-oldin.md`): **~720 KB** bitta
foydalanuvchining javobida, soatiga **144 marta** ≈ **100 MB**. Deyarli
har safar hech narsa o‘zgarmagan bo‘lardi.

Endi zanjir shunday:

```
pollTick()  →  syncIfChanged()  →  sync_probe()  →  summa o‘zgardimi?
                                      │ yo‘q → HECH NARSA yuklanmaydi
                                      └ ha  → loadGroups(summa)
```

| Nima | Qiymat |
|---|---|
| `sync_probe()` | serverdagi funksiya (`schema-03-indekslar.sql`): foydalanuvchi **ko‘radigan** hamma qatorning MD5 i |
| `PROBE_LAST` | oxirgi **muvaffaqiyatli** sinxron paytidagi summa |
| `PROBE_PENDING` | sinxrondan **oldin** o‘qilgan summa; faqat sinxron o‘tsa `PROBE_LAST` ga ko‘chadi |
| `sbHasProbe` | eski serverda funksiya yo‘q → `false`, **avvalgidek** to‘liq sinxron |
| `FULL_EVERY` | 10 daqiqa — baribir bitta to‘liq sinxron (zaxira yo‘l) |
| `POLL_BASE/POLL_MAX` | 25 s → 400 s, xatoda **eksponenta + jitter** |
| `GLOAD_P` / `GLOAD_NEXT` | so‘rovlarni birlashtirish (pastga qarang) |

**Nega nazorat summasi, `max(updated_at)` emas:** `groups`, `members`,
`settlements`, `stock_items` da `updated_at` ustuni **yo‘q**;
o‘chirish hech qanday vaqt belgisini o‘zgartirmaydi; guruhdan
chiqarilganda esa ko‘rinadigan qatorlar kamayadi. Summa uchala
holatni ham ushlaydi — ya‘ni **moliyaviy aniqlik pasaymaydi**
(`55-sinxron-tejash.mjs` aynan shuni tekshiradi).

**Xato xavfsiz tomonga ketadi:** summa sinxrondan **oldin** o‘qiladi.
Ma‘lumot ikkisining orasida o‘zgarsa, saqlangan summa eski bo‘lib
qoladi va keyingi tekshiruv «o‘zgargan» deydi — ya‘ni **ortiqcha**
sinxron bo‘lishi mumkin, **o‘tkazib yuborilgan** o‘zgarish esa yo‘q.

### So‘rovlarni birlashtirish

`loadGroups()` 37 joydan chaqiriladi va ular bir vaqtda tushib
qolardi. Endi:

- so‘rov uchayotgan bo‘lsa — yangisi **yuborilmaydi**;
- lekin uchayotgan so‘rovning javobi **shunchaki qaytarilmaydi**: u
  bizdan oldin boshlangan, ya‘ni hozirgina yozilgan yozuv unda
  bo‘lmasligi mumkin. Shuning uchun u tugagach **yana bir marta**
  so‘raladi (`GLOAD_NEXT`) — nechta parallel chaqiruv bo‘lsa ham,
  ortiqcha so‘rov **aynan bitta**;
- **boshqa hisobning** so‘rovi uchayotgan bo‘lsa kutilmaydi
  (`GLOAD_UID`), chunki uning javobi bizga tegishli emas.

**Testda:** `34-sinxron-xato.mjs` endi `peak === 1` ni talab qiladi
(avval `peak >= 2` edi — parallel so‘rov ataylab yo‘qotilgan).
Davriy yo‘lni sinash uchun `visibilitychange` yuboriladi, va
`document.hidden` ni ham almashtirish kerak — faqat `visibilityState`
ni almashtirsa qo‘riqchi o‘tib ketadi va bitta «tick» ikki marta
hisoblanadi.

## Haqiqiy delta sinxron (PHASE 03.3)

PHASE 03.2 dagi `sync_probe()` «o‘zgardimi?» ni arzon aytardi, lekin
o‘zgargan bo‘lsa **butun** ma‘lumot qaytadan kelardi. Endi faqat
o‘zgargan qatorlar keladi.

```
pollTick() → syncIfChanged()
   ├─ delta bor + kursor bor → sync_rev()   ── rev o‘zgarmadi → HECH NARSA
   │                                        └─ o‘zgardi → sync_delta() × N
   ├─ delta yo‘q → sync_probe()             (PHASE 03.2 yo‘li)
   └─ ikkisi ham yo‘q → to‘liq sinxron      (eski server)
```

| Nima | Qiymat |
|---|---|
| `sbHasDelta` | serverda `sync_rev`/`sync_delta` bormi |
| `DELTA_CUR` | **`{gid: seq}`** — guruh bo‘yicha kursor (PHASE 03.4) |
| `birga_delta` | kursor diskda, **uid kesimida** |
| `DELTA_STEP` | 400 — bitta bo‘lakdagi o‘zgarish soni |
| `POLL_DELTA` | 60 s (delta ishlayotganda; probe da 25 s) |
| `FULL_SAFETY` | 6 soat — baribir bitta to‘liq sinxron |

**KURSOR NEGA GURUH BO‘YICHA (PHASE 03.4).** `change_log.seq` —
global `bigserial`, va uning qiymati **commit tartibiga teng emas**.
Bitta global kursor yozuvni butunlay yo‘qotardi:

```
A → G1 ga yozdi, seq 5 oldi, COMMIT qilmadi
B → G2 ga yozdi, seq 6 oldi va COMMIT qildi
mijoz sinxronladi → kursor = 6
A commit qildi    → seq 5 kursordan ORQADA, abadiy yo‘qoldi
```

Yechim **ikki qismdan** iborat va ikkisi ham kerak:

| Qism | Nima beradi |
|---|---|
| Kursor `{gid: seq}` | boshqa guruhdagi yozish bizning kursorni surmaydi |
| `log_change()` qulfni `seq` dan **OLDIN** oladi | bitta guruh ichida `seq` tartibi = commit tartibi |

Qulfni keyin olish — 03.3 dagi xato: ikkinchi yozuvchi kutardi,
lekin `seq` ni allaqachon olib qo‘ygan bo‘lardi. Tekshiruv:
kutayotgan yozuvchida `change_log_seq_seq.last_value` **o‘smaydi**
(`60-delta-izchillik.mjs` ▸ 2). Boshqa strategiyalar (snapshot
kursori, commit vaqti) va nega rad etilgani —
`tests/logs/phase03.4/kursor-strategiya.md`.

**URUG‘ SINXRONDAN OLDIN O‘QILADI (PHASE 03.4).** `seedAsk()`
`loadGroupsFull()` ning boshida, `BE.list()` dan **oldin**
chaqiriladi. 03.3 da teskari edi va oradagi o‘zgarish abadiy
o‘tkazib yuborilardi. Yangi joyda urug‘ni sinxrondan keyin
o‘qimang — `deltaSeedFrom(uid, seed, cacheOk)` faqat **oldin
o‘qilgan** qiymatni oladi.

**KESH KURSORDAN OLDIN.** `gcacheWrite()` endi `true`/`false`
qaytaradi; kesh yozilmasa kursor **surilmaydi** va `deltaSave()`
yiqilsa kursor orqaga qaytariladi. Tartibni almashtirmang.

**`applyDelta()` atomar:** holatning **chuqur nusxasi** ustida
ishlanadi, hammasi o‘tgandan keyingina haqiqiy holatga o‘tadi. O‘rtada
xato chiqsa — hech narsa o‘zgarmaydi va to‘liq sinxronga qaytiladi.

**Atomarlik HAR BO‘LAK darajasida.** `more: true` bo‘lsa keyingi
bo‘lak so‘raladi; har bo‘lak to‘liq qo‘llanadi, keyin `DELTA_CUR`
yangilanib diskka yoziladi. Butun zanjir bitta tranzaksiya **emas** —
lekin kursor faqat qo‘llangandan keyin siljiganidan, uzilish
o‘zgarishni **o‘tkazib yubormaydi**: keyingi sinxron o‘sha joydan
davom etadi (ko‘pi bilan bitta bo‘lak ortiqcha so‘raladi).

**Delta va to‘liq sinxron BITTA mapperdan o‘tadi.** `rowToGroup`,
`rowToMember`, `rowToEntry`, `rowToItem`, `rowToMove`, `rowToNote`,
`rowToSettlement` — ikkisi ham shulardan. Yangi maydon qo‘shsangiz
**mapperga** qo‘shing; ikki joyga yozsangiz delta bilan to‘liq sinxron
bir-biridan ajralib ketadi va bu eng yomon xato turi (ma‘lumot
«bir xil emas» bo‘lib qoladi).

**Nega timestamp emas** — `AGENTS.md` ▸ 4.3 dagi jadvalga qarang:
o‘chirish vaqt belgisini o‘zgartirmaydi, to‘rt jadvalda `updated_at`
umuman yo‘q, guruhdan chiqarilganda qator o‘chmaydi — shunchaki
ko‘rinmay qoladi. Shuning uchun jurnal (`change_log`) + reviziya
(`group_rev`) ishlatiladi.

**Mijoz tomonidagi uchta alohida holat:**

| Holat | Kod |
|---|---|
| Guruhdan chiqarildi | `dropGoneGroups(srv)` — `sync_rev()` da yo‘q guruh o‘chiriladi |
| Ombor huquqi bekor qilindi | `applyDelta` da `!canSeeStock(copy[i])` → keshdagi `items`/`stock` **tozalanadi** |
| Jurnal kesilgan | `too_old: true` → `deltaReset()` + to‘liq sinxron |
| **Ombor huquqi QAYTA berildi** | `applyDelta()` `{full:true}` qaytaradi → to‘liq sinxron. Ombor qatorlarining jurnal yozuvlari kursordan ESKI, ya‘ni delta ularni keltirmaydi |
| Kursor buzilgan / keshga mos emas | `deltaLoad()` kursorni bekor qiladi → to‘liq sinxron |
| Bo‘laklash uzildi | kamida bitta bo‘lak o‘tgan bo‘lsa kursor **saqlanadi**, natija «YAKUNIY emas» |

**JURNALNI TOZALASH — faqat `change_log_prune(interval)`.**
`delete from change_log ...` deb qo‘lda yozilsa `change_log_floor`
(watermark) yangilanmaydi va `too_old` ishlamay qoladi: eski
kursorli ilova o‘zgarishni **jim** o‘tkazib yuboradi. Funksiyaning
EXECUTE huquqi hech kimga berilmagan — faqat baza egasi chaqiradi.
Xavfni `56-delta-server.mjs` ▸ 11a ko‘rsatadi.

Server tomoni — `schema-03-delta.sql` (**taklif**, avtomatik
ishlamaydi), qaytarish — `schema-03-delta-rollback.sql`.

## Yozish jurnali `birga_v1_j` — tranzaksiya EMAS (PHASE 03.3)

`MY_WRITES` faqat xotirada edi: boshqa oyna uni ko‘rmasdi, qayta
yuklanishda yo‘qolardi. Endi yozuvlar diskka ham belgilanadi:

```
localStorage['birga_v1_j'] = { "<jadval>": { at: <ms>, rows: { "<id>": 1 } } }
```

`jrnMark` → yozishdan oldin, `jrnAck` → tasdiqlangach o‘chiradi,
`jrnPrune` → `JRN_TTL` (120 s) dan oshganini tashlaydi.
`isPendingWrite(id)` **hamma jadvalni** tekshiradi.

**Web da buni «tranzaksiya» deb yozmang.** LocalStorage da atomar
ko‘p-kalitli yozish yo‘q, **MAJBURIY QOIDA 7** esa IndexedDB ni
taqiqlaydi. Jurnal boshqa oynaning ko‘rishini va qayta yuklanishdan
keyin saqlanishini beradi — butun holatning atomarligini **bermaydi**.

**Android da esa tranzaksiya bor** (PHASE 04 D): `save()` butun tanasi
`ST.tx()` ichida, ya‘ni holat, muhr va jurnal bitta `executeSet` ga
tushadi va xatoda ROLLBACK bo‘ladi. `63-sqlite-adapter.mjs` ▸ 2
bitta amaliyot uchun `executeSet` **aynan bir marta** chaqirilishini
talab qiladi.

## Diskdan birlashtirishda guruhlar — alohida qoida (PHASE 03.2)

`stateForDisk()` `GROUPS_KEPT` ni **ataylab diskka yozadi** (egasi
noma‘lum guruh o‘chirilmasin). Lekin `mergeStates` ularni oddiy
ro‘yxat sifatida birlashtirsa, hisob almashgandan keyin **boshqa
odamning guruhlari ekranda paydo bo‘lardi** — `applySession()`
`state.groups` ni bo‘shatgani bekorga ketardi.

Shuning uchun `groups` uchun `mergeGroups()` bor:

| Diskdagi guruh | Nima bo‘ladi |
|---|---|
| bizda allaqachon bor | odatdagidek birlashtiriladi |
| `mineGroup(g)` — joriy `SB_UID` a‘zo | birlashtiriladi |
| qolgani (begona yoki egasi noma‘lum) | **`GROUPS_KEPT` ga** — diskda qoladi, ekranda yo‘q |

`54-uzilish-va-hisob.mjs` ▸ 5 shuni qo‘riqlaydi: begona guruh diskda
**qoladi**, ekranda **ko‘rinmaydi** va foydalanuvchiga «avvalgi
hisobning 1 ta guruhi saqlanib turibdi» deb aytiladi.

## Siyosat va indeks taklifi — `schema-03-indekslar.sql`

**Avtomatik ishlamaydi** (PHASE 02 dagi `schema-02-security.sql` kabi):
foydalanuvchi zaxira olib, SQL Editor da o‘zi run qiladi. Ilova usiz
ham ishlaydi.

Nima sekinlashtirardi va nima qilindi:

| Muammo | Yechim |
|---|---|
| `... for all using (member_role(...))` siyosati **SELECT ga ham** tegardi (siyosatlar OR bilan qo‘shiladi), ya‘ni har o‘qilgan qatorda funksiya chaqirilardi | yozish siyosatlari INSERT / UPDATE / DELETE ga **ajratildi** |
| `is_member(group_id)` — har qatorga bitta chaqiruv, indeks ishlatilmaydi | `group_id = any (my_groups())` — bir marta hisoblanadi, `*_group_idx` dan o‘tadi |
| `members` ning O‘Z siyosatida `select ... from members` yozib bo‘lmaydi («infinite recursion») | `my_groups()` / `my_stock_groups()` — **SECURITY DEFINER**, RLS ni chetlab o‘tadi va faqat `auth.uid()` ning guruhlarini qaytaradi |
| delta sinxron uchun indeks yo‘q | `entries_sync_idx`, `stock_moves_sync_idx`, … |
| «o‘zgardimi?» degan savol uchun yo‘l yo‘q | `sync_probe()` |

**Ruxsat o‘zgarmaydi** va buni test isbotlaydi: `53-indeks-taklifi.mjs`
101 ta tekshiruvdan iborat ruxsat matritsasini taklifdan **oldin**,
**keyin** va **qaytargandan keyin** yig‘adi va uchalasi aynan bir xil
bo‘lishini talab qiladi; ma‘lumot soni va yig‘indisi ham
solishtiriladi. Sabab oddiy: `owner` va `editor` baribir guruh
a‘zosi, ya‘ni `is_member()` ularni allaqachon kiritadi.

O‘lchov: `tests/logs/phase03.2/indekslar.md` (oldin/keyin EXPLAIN
ANALYZE). Qaytarish: `schema-03-rollback.sql`.

## Hisob (auth)

Ilova **anonim** kirish bilan boshlanadi (`signInAnonymously`), keyin
foydalanuvchi xohlasa emailga bog‘laydi:

- `applySession(s)` — `SB_UID` va `SB_EMAIL` ni bitta joydan yangilaydi.
  Boshqa hech qayerda qo‘lda yozilmaydi
- `openLinkEmail()` — `updateUser({email, password})`: anonim hisob
  **doimiy hisobga aylanadi**, guruhlar va ombor saqlanib qoladi
- `openSignIn()` — `signInWithPassword`; shu qurilmadagi eski anonim hisob
  guruhlari ko‘rinmay qolishi haqida oldindan ogohlantiradi
- `signOutCloud()` — chiqgandan keyin **yana anonim kiradi**, aks holda
  ilovaning bulut qismi butunlay o‘chib qolardi; guruh keshi ham tozalanadi
- `onAuthStateChange` — boshqa oynada kirish/chiqish bo‘lsa ham holat yangilanadi

Supabase tomonida: **Anonymous** va **Email** provayderlari yoqiq, Email
ichida «Confirm email» o‘chirilgan bo‘lishi kerak.

Hisob oynalarida `<form novalidate>` ishlatilgan — brauzerning o‘z tekshiruv
xabari o‘zbekcha bo‘lmasligi mumkin, shuning uchun xabarlarni o‘zimiz beramiz.

## Ombor bitta — qaysi profilda ishlasa, o‘shaniki

Ekranda **tanlagich yo‘q**. Ombor joriy **profil**ga tegishli, profil esa
**Profil ▸ «Profil»** kartasida tanlanadi (`profileCard()` → `data-act="oscope"`).

| Profil | Qayerda | Kim ko‘radi |
|---|---|---|
| **Shaxsiy profil** | `state.items` / `state.stock` (localStorage) | faqat shu qurilma |
| **Guruh profili** | Supabase `stock_items` / `stock_moves`, `g.items` / `g.stock` da keshlanadi | ruxsat berilgan a‘zolar |

Tanlov `state.settings.omborScope` da: `'local'` yoki guruh id si.

Ombor moduli **hech qachon to‘g‘ridan-to‘g‘ri `state.items`/`state.stock` ga
tegmaydi** — `curItems()` va `curStock()` orqali ishlaydi. Yozishda esa
`omborGroup()` tekshiriladi: guruh bo‘lsa `saveItemCloud` / `saveMoveCloud` /
`deleteItemCloud` / `deleteMoveCloud`, aks holda to‘g‘ridan-to‘g‘ri localStorage.

Guruh profiliga o‘tilganda telefonda eski tovarlar qolgan bo‘lsa, Ombor
ekranida `migrateCard()` chiqadi. `migrateStock()` ularni serverga ko‘chiradi
va **telefondagi nusxani tozalaydi** — shunda ombor haqiqatan bitta bo‘ladi.
Kassadagi pul amaliyotlariga tegilmaydi.

### Ikki xil ruxsat

| | Kim | Funksiya |
|---|---|---|
| **Yozish** | `owner`, `editor` | `omborCanEdit()` |
| **Ko‘rish** | `owner`, `editor`, va `can_stock = true` berilgan a‘zo | `canSeeStock(g)` / `omborCanSee()` |

Yangi a‘zo **sukut bo‘yicha `viewer` va `can_stock = false`** — ya‘ni guruh
xarajatlarini ko‘radi, omborni ko‘rmaydi. Guruh egasi a‘zolar ro‘yxatidagi
«Omborni ko‘rsin» tugmasi (`data-act="mstock"` → `setMemberStock`) bilan beradi.

Serverda `stock_visible(gid)` funksiyasi bor, `si_select` va `sm_select`
siyosatlari **shu funksiya orqali** ishlaydi (`is_member` emas!). Ruxsatsiz
a‘zoda so‘rov bo‘sh qaytadi, ilova esa qulf ekranini ko‘rsatadi va FAB ni
yashiradi.

`canSeeStock()` da **`myMember()` topilmasa `true` qaytadi**: bulut uzilgan
paytda SB_UID yo‘q, keshni bekorga to‘smaslik kerak. Asl himoya baribir RLS da.

«Kassaga ham yozilsin» faqat shaxsiy profil omborida bor; guruh omborida pul
harakati yozilmaydi (hali).

### Tovar turkumlari

Tovarda `cat` maydoni bor (`Tovar`, `Oziq-ovqat`, … — foydalanuvchi o‘zi yozadi;
`CAT_HINTS` faqat taklif). Bo‘sh bo‘lsa `NOCAT` = «Turkumsiz».

- `catOf(i)` / `allCats()` / `catTotals()` — turkum kesimidagi hisob
- Ombor ekranida «Turkumlar» kartasi: har turkum ustuni + **«Jami (hammasi
  birga)»**. Turkum bitta bo‘lsa karta chiqmaydi
- Tovarlar ekranida turkum chiplari (`data-act="icat"` → `route.cat`)

Serverda `stock_items.cat`. Eski serverda bu ustun yo‘q, shuning uchun
`sbHasItemCat` bayrog‘i bor: xato chiqsa turkumsiz qayta yuboriladi va
foydalanuvchiga SQL ni yangilash kerakligi **bir marta** aytiladi
(`catSqlHint`). Tovarning o‘zi baribir saqlanadi. `itemRow()` shu bayroqni
hisobga oladi — bulutga tovar yozadigan hamma joy shundan o‘tadi.

**Diqqat:** `itemRow()` ni ishlatgan har bir so‘rovga `isMissingCat` qayta
urinishi ham kerak. `migrateStock` da u unutilib, eski serverda butun
ko‘chirish «Bulut xatosi» bilan yiqilardi. Hozir ikkala joyda ham bor,
`roleNote()` esa Ombor ekranida doimiy ogohlantirish ko‘rsatadi.

## Narx o‘zi turadi

Yangi prihod/rasxodda narx maydoni **oxirgi shunday harakatning narxi** bilan
to‘ldiriladi — `lastPriceOf(itemId, type)`. Prihod va rasxod narxi **alohida**
eslab qolinadi. Tovar yoki tur almashsa narx ham moslashadi, lekin
**foydalanuvchi o‘zi yozgan narxga tegilmaydi**: `suggestPrice()` faqat
maydon bo‘sh bo‘lsa yoki ichida o‘zimiz qo‘ygan taklif tursa yangilaydi.
Miqdor esa har safar bo‘sh qoladi.

## Summa ↔ dona narxi

Ombor oynasida **uchta** bog‘liq maydon: Miqdor, Narx (1 dona), Summa (jami).

- miqdor yoki narx yozilsa → `summa = miqdor × narx`
- **summa yozilsa** → `narx = summa ÷ miqdor` (miqdor 0 dan katta bo‘lsa)

`syncing` bayrog‘i aylanma chaqiriqni to‘xtatadi: boshqa maydonga qiymat
qo‘yilganda `input` hodisasi yuborilmaydi. Narx butun songa yaxlitlanadi —
`parseAmount` baribir shunday saqlaydi, shuning uchun ko‘rinib turgan son
saqlanadigan son bilan bir xil bo‘ladi.

## Kimdan / kimga — ta‘minotchi va klient

Harakatda `party` maydoni bor: **prihodda ta‘minotchi, rasxodda klient**.
Izoh bundan alohida — ikkisi aralashmaydi.

- `partyHints(type)` — shu ombordagi oldingi nomlar, **yangisidan eskisiga**,
  takrorsiz. Prihod va rasxod ro‘yxati **alohida**
- `partyLabel(type)` — «Kimdan (ta‘minotchi)» yoki «Kimga (klient)»
- Oynada `<select>` + **«+ Yangi…»**: tanlanadi yoki yangisi yoziladi
  (tovardagidek). Tur almashsa `fillParty('')` ro‘yxatni qayta quradi
- Yozishda: `form.party.value==='__new' ? form.partyNew.value : form.party.value`

Serverda `stock_moves.party`. Eski serverda bu ustun yo‘q — `sbHasParty`
bayrog‘i `sbHasItemCat` kabi ishlaydi. `isMissingParty()` **aniq `party`
so‘zini** qidiradi, chunki `isMissingAudit()` ning qolipi juda keng
(`column` ham mos keladi) va u birinchi tekshirilsa audit bekorga
o‘chib qolardi. `sendRetry(send)` ikkala qayta urinishni bitta joyda
qiladi — `saveMoveCloud` ham, `migrateStock` ham shuni ishlatadi.

## Ombor ▸ «Harakatlar» — filtrli hisobot

`viewMoves()` (marshrut `moves`, Ombor ekranidagi tugmadan). Filtrlar:

| Filtr | Qayerda | Nima qiladi |
|---|---|---|
| **Tovar** | `#mvitem` → `route.mi` | shu tovar harakatlari |
| **Ta‘minotchi** | `#mvsup` → `route.ms` | shu nom bilan **prihod**lar |
| **Klient** | `#mvcli` → `route.mc` | shu nom bilan **rasxod**lar |
| **Davr** | `data-act="repper"` | Oy / Yil / Davr — birlashgan hisobotdagidek |

Ta‘minotchi bilan klient **birga mantiqsiz** (harakat yo kirim, yo chiqim),
shuning uchun biri tanlansa ikkinchisi tozalanadi (`mountFns.moves`).

Nomi yozilmagan harakat bo‘lsa ro‘yxatga **«Tanlanmagan»** (`__none`) ham
qo‘shiladi — shunday harakatlarni topish uchun. Tanlagich esa faqat
hech bo‘lmasa bitta nom bo‘lganda chiqadi.

Filtr `route` da turadi — boshqa ekranga o‘tib qaytsa tozalanadi; davr esa
`state.settings.repPeriod` da, ya‘ni butun ilovada bitta.

Jami: harakatlar soni, jami prihod, sotuv, **Foyda (FIFO)** — oxirgisi
`fifo().perMove` dan, har tovar uchun bir marta hisoblanadi (`fc` keshi).

### Avval ma‘lumot, keyin tahrirlash

Harakat qatori bosilsa `openMoveView(m)` ochiladi — guruh amaliyotidagi
`openEntryView` kabi: turi, tovar, narx, summa, sana, kimdan/kimga, izoh,
rasxodda FIFO foyda, shaxsiy omborda «Kassada» qatori va `auditBlock`.
Pastida **«Tahrirlash»** (`edit-move-go`) va «O‘chirish».

Ro‘yxat qatorlari `data-act="move-view"` — **ruxsati yo‘q a‘zo ham**
ma‘lumotni ko‘radi, faqat tugmalar chiqmaydi (`omborCanEdit()`).
`edit-move` acti qoldi, lekin endi uni faqat `edit-move-go` ishlatadi.

**«Kassaga ham yozilsin» shu yo‘ldan yetiladi**: avval prihod yoziladi
(pul bermay), keyin to‘laganda harakat ochilib tahrirlanadi va katakcha
belgilanadi — `syncMoveTx` kassaga chiqim yozadi. Pul harakati
**harakatning sanasi** bilan yoziladi, to‘lov kuni bilan emas.

## «Nima uchun» majburiy emas

Guruh amaliyotida sarlavha bo‘sh qolishi mumkin. Ekranda bo‘shliq
qolmasligi uchun `entryTitle(e)` ishlatiladi: **sarlavha → kategoriya nomi →
turi** («Chiqim» / «Tushum»). Amaliyot qatori, avatar harflari va
`openEntryView` sarlavhasi — hammasi shundan o‘tadi, ya‘ni yangi joyda
`e.title` ni to‘g‘ridan-to‘g‘ri yozmang.

Tekshiruvda faqat summa qoldi: `if(amt<=0){ form.amount.focus(); return; }`.

## Guruh amaliyoti ↔ kassa («Kassaga ham yozilsin»)

Guruh amaliyoti **serverda**, hammaga umumiy; kassadagi pul harakati esa
**shaxsiy**, faqat shu telefonda. Shuning uchun bog‘lanish ham mahalliy:
`state.entryTx[entryId] = txId`. Boshqa a‘zoda bu bog‘lanish yo‘q — har
kim o‘z kassasini o‘zi hal qiladi.

- `syncEntryTx(g, entryId, data, want, accountId)` — yozadi, yangilaydi
  yoki o‘chiradi; `dropEntryTx(id)` amaliyot o‘chirilganda chaqiriladi
- Kassaga **o‘zim to‘lagan to‘liq summa** yoziladi, ulush emas: pul
  qo‘ldan shuncha chiqqan. Qolganini a‘zolar qaytaradi — buni «Menga
  qaytariladi» qatori ko‘rsatadi
- Katakcha faqat **to‘lovchi o‘zim** bo‘lganda ishlaydi
  (`data.paidBy === meId(g)`), aks holda o‘chiq va sababi yoziladi
- `saveExpenseTo` endi `insert(...).select().single()` qiladi va yangi
  qatorning id sini `done(savedId)` ga beradi — bog‘lanish shu id ga

**`cashOutside()` bu amaliyotlarni CHIQARIB TASHLAMAYDI** — ombor
harakatlaridan farqi shu. Sabab: jami = `sotuv + ombordan tashqari sof +
guruh QARZI`. Guruh qismi jamiga faqat qarz bo‘lib kiradi (ulush emas),
ya‘ni men to‘lagan pul boshqa hech qayerda hisoblanmaydi. Chiqarib
tashlasak, 69 000 to‘lab 51 750 qaytariladigan kechki ovqat jamida
**+51 750** bo‘lib ko‘rinardi — aslida **−17 250**. Omborda esa sotuvning
o‘zi jamiga kiradi, shuning uchun u chiqariladi.

Tekshirilgan zanjir (69 000 ni o‘zim to‘ladim, to‘rtga teng):

| | |
|---|---|
| Pulim — naqd | −69 000 |
| Menga qaytariladi | +51 750 |
| **Sof boylik** | **−17 250** |
| Ombordan tashqari sof | −69 000 |
| Guruh bo‘yicha sof | +51 750 |
| **Umumiy natija** | **−17 250** |

## Guruh zametkalari

Serverda alohida **`group_notes`** jadvali (`groups.note` ustuni emas:
`g_update` siyosati faqat egaga ruxsat beradi, zametkani esa tahrirlovchi
ham yozishi kerak). Siyosatlar: `gn_select` — `is_member`, `gn_write` —
`owner`/`editor`.

`notesCard(g)` guruh sarlavhasi bilan tablar orasida turadi, ya‘ni **ikkala
tabda ham** ko‘rinadi. Bo‘sh bo‘lsa va odam yoza olmasa — umuman chiqmaydi.
`openNoteModal` da `auditBlock` ham bor.

Eski serverda jadval yo‘q — **`sbHasNotes`** bayrog‘i. `loadGroups()` select
ni bo‘lak-bo‘lak yig‘adi va xatoda aybdorini aniqlaydi: avval `group_notes`,
keyin ombor jadvallari. Bu CLAUDE.md dagi 7-tuzoqning aynan o‘zi — yangi
jadval qo‘shilganda butun guruhlar ishlamay qolmasligi uchun.

## Kim nimani ko‘radi — bitta joydan

`setMemberFull(g, memberId)` — «To‘liq huquq»: bitta bosishda `role='editor'`
va `can_stock=true`. Eski serverda `can_stock` bo‘lmasa, **rol baribir
beriladi** va SQL yangilash kerakligi aytiladi.

A‘zolar ro‘yxatida ega va tahrirlovchida tugma emas, **«omborni ko‘radi»**
yozuvi turadi — `stock_visible()` ularni baribir kiritadi, shuning uchun
tugma yolg‘on tanlov bo‘lib qolardi.

**`groupOmborHint()`** — Ombor ekranida, `omborScope()==='local'` bo‘lganda.
Guruhga qo‘shilgan a‘zo Ombor ni ochsa o‘zining (bo‘sh) **shaxsiy**
omborini ko‘radi va guruhnikini topa olmaydi.

Karta **ikkala holatni ham** qamraydi:

- ruxsati bor guruhlar — bir bosishda o‘tkazadigan tugma
  (`data-act="oscope"`)
- **ruxsati yo‘q guruhlar** — «ombor bor, lekin sizga ko‘rsatilmagan»
  va egadan aynan qaysi tugmani so‘rash kerakligi

Ilgari karta faqat `canSeeStock(g)` o‘tganlarga chiqardi, ya‘ni ruxsati
yo‘q a‘zoga **hech narsa aytilmasdi** — u «guruhda ombor yo‘q» deb
o‘ylardi. Aynan shu «Ismoilga ombor ko‘rinmayapti» bo‘lib qaytib kelgan.

A‘zolar ro‘yxatida ham holat yoziladi: `canSeeStock2(g, m)` false bo‘lsa
rol yonida **«· ombor yopiq»**.

`signOutCloud()` **avval tasdiq so‘raydi** — chiqib ketish qaytarib
bo‘lmaydigan ish emas, lekin guruhlar ko‘rinmay qoladi.

### «Huquqlar» oynasi

A‘zolar ro‘yxatidagi tugmalar to‘dasi («Omborni ko‘rsin», «To‘liq huquq»,
rol tanlagichi) **bitta «Huquqlar» tugmasiga** yig‘ildi — `data-act="mperm"`
→ `openPermModal(g, m)`. Oynada galochkali ro‘yxat va «Saqlash»:

| Galochka | Nima beradi |
|---|---|
| **Guruhni ko‘radi** | har doim yoqiq va o‘chirib bo‘lmaydi — a‘zolikning o‘zi |
| **Yozadi va tahrirlaydi** | `role='editor'` |
| **Omborni ko‘radi** | `can_stock=true` |
| **Egalik** | `role='owner'` — tasdiq so‘raladi |

`sync()` bog‘liqlikni o‘zi hal qiladi: egalik belgilansa yozish ham, ombor
ham **yoqiladi va o‘chirib bo‘lmaydi** (ega baribir hammasini ko‘radi);
yozish belgilansa ombor shunday bo‘ladi. Oxirgi egadan egalikni olib
bo‘lmaydi (`lastOwner`).

Saqlash — `savePerm(g, memberId, role, stock)`. Eski serverda `can_stock`
ustuni bo‘lmasa, **rol baribir yoziladi** va SQL yangilash kerakligi
aytiladi (`sqlNeeded`) — `setMemberFull` dagidek.

## Tariflar va huquqlar (`ENT`) — PHASE 04.1

Tarifga tegadigan **hamma** joy `ENT` obyektidan o‘tadi — `BE`
serverga, `ST` diskka tegganidek. Ekranlarga `tier === 'premium'`
kabi shart **yozilmaydi**.

| Nima | Qayerda |
|---|---|
| Uchta tarif va ularning chegaralari | `TIERS` (markazlashgan obyekt) |
| Kelajakdagi admin panel | `ENT.applyConfig(cfg)` — serverdagi `tier_config` ni ustiga qo‘yadi |
| Joriy tarif | `ENT.tier()` — sinov faol bo‘lsa sinov tarifi, aks holda `tier` |
| Imkoniyat bormi | `ENT.can('exportReports')` |
| Chegara | `ENT.limit('groups')` — son yoki `null` |
| Foydalanish | `ENT.usage('groups')` → `{used, limit, pct}` |
| Sinov | `ENT.trial()` → `{active, tier, endsAt, daysLeft, used}` |
| Serverdan o‘qish | `ENT.refresh()` → `sub_state()` RPC |
| Sinovni boshlash | `ENT.startTrial(t)` → `trial_start()` RPC |

### Uchta qat‘iy qoida

**1. Chegaralar MAJBURLANMAYDI.** `TIERS_PENDING = true` turgan ekan
`ENT.enforced()` — `false`, `ENT.blocked()` esa **hech qachon**
`true` emas. Narx va limitlar `docs/MONETIZATION.md` ▸ 1 da
TASDIQLANMAGAN deb yozilgan; tasdiqlanmagan chegara bilan odamning
ishini to‘xtatish — ma‘lumot daxlsizligini buzish bilan teng. Shuning
uchun tarif pasayganda ham birorta yozuv o‘chirilmaydi,
**yashirilmaydi** va faqat o‘qishga o‘tkazilmaydi.

**2. Huquqni SERVER beradi.** Telefondagi qiymat faqat ko‘rsatish
uchun: `birga_ent_<uid>` keshi serverning **oldingi javobi**dan
iborat, egasi (`uid`) tekshiriladi va server javobi kelishi bilan
ustiga yoziladi. Haqiqiy himoya `schema-04-obuna.sql` da:
`subscriptions` da **yozish siyosati umuman yo‘q**, ya‘ni RLS
hamma INSERT/UPDATE/DELETE ni rad etadi; yozishni faqat SECURITY
DEFINER funksiyasi qiladi va muddatni funksiyaning **o‘zi** qo‘yadi
(`now() + 30 kun`), argumentdan olmaydi.

**3. Telefon vaqti huquq bermaydi.** `ENT.srvNow()` = serverning
oxirgi javobidagi vaqt + **o‘tgan** vaqt (`Date.now() - at`), manfiy
bo‘lsa **0**. Soatni orqaga surish sinovni **uzaytirmaydi**, oldinga
surish esa uni ertaroq tugatadi — xavfsiz tomon.

### 30 kunlik sinov

- faqat foydalanuvchi bosganda (`data-act="trial-start"` → `trialAsk`);
  **avtomatik chaqiruv yo‘q**, mavjud foydalanuvchiga ham berilmaydi;
- `subscriptions.user_id` — PRIMARY KEY, shuning uchun parallel
  so‘rovlardan faqat bittasi qator yaratadi (`on conflict do nothing`);
- `trial_used` bir marta `true` bo‘lgach qayta sinov yo‘q — ilovani
  qayta o‘rnatish ham yordam bermaydi (belgi **serverda**);
- Premium ↔ Business almashish `trial_switch()` orqali, muddat
  **o‘zgarmaydi**;
- karta so‘ralmaydi, sinov tugagach **avtomatik pul olinmaydi** —
  hisob o‘zi Free ga qaytadi.

### Ekran

`viewPlans()`, marshrut `plans`, Sozlamalardagi tugmadan. Ichida
`planHeadCard` (joriy tarif, qolgan kun, tugash sanasi),
`planTrialCard`, `planCompareCard` (`.ptab` jadvali) va
`planUsageCard`. **Narx ko‘rsatilmaydi** — tasdiqlanmagan son
ekranda sotuv narxi bo‘lib o‘qiladi.

Server tomoni — `schema-04-obuna.sql` (**taklif**, avtomatik
ishlamaydi), qaytarish — `schema-04-obuna-rollback.sql`. Testlari:
`66-obuna-server.mjs` (RLS, parallel sinov), `67-obuna.mjs` (mijoz,
telefon soati, oflayn, SHA-256 daxlsizligi).

**To‘lov (Play Billing), reklama (AdMob), AI va admin panel
ULANMAGAN** — tartib `docs/MONETIZATION.md` ▸ 6 da.

## Google Play Billing (`BILL`) — PHASE 04.2

Play ga tegadigan **hamma** chaqiruv `BILL` dan o‘tadi — `BE`
serverga, `ST` diskka, `ENT` tarifga tegganidek. Ilovaning qolgan
qismi plagin nomini ham, Product ID ni ham ko‘rmaydi.

**HOZIR O‘CHIQ:** `BILLING_ON = false` → Play ga so‘rov
yuborilmaydi, pul yechilmaydi, narx ko‘rsatilmaydi. Yoqish
qadamlari — [`docs/PLAY-BILLING-SETUP.md`](docs/PLAY-BILLING-SETUP.md) ▸ 6.

| Amal | Nima |
|---|---|
| `BILL.why()` | nega o‘chiq: `off` / `web` / `plugin` (yoki `null`) |
| `BILL.sku(t, per)` | `PLAY_PRODUCTS` dan Product ID + base plan |
| `BILL.prices(cb)` / `priceOf()` | narx **faqat Play ProductDetails dan** |
| `BILL.buy(t, per, cb)` | Play oynasi → token → **server tekshiradi** |
| `BILL.restore(cb)` | Play dagi faol xaridlarni serverga beradi |
| `BILL.change(t, per, cb)` | tarifni oshirish/pasaytirish (proratsiya — Play da) |
| `BILL.manageUrl(t)` | bekor qilish Play ning O‘Z ekranida |

### Huquq zanjiri — mijoz hech narsa ochmaydi

```
ilova → purchaseToken → purchase_submit()    state='pending', HUQUQ YO‘Q
                              ↓
                  verify-purchase (service_role)
                              ↓
                Google Play: subscriptionsv2.get
                              ↓
                    apply_sub_event()    HUQUQ OCHILADI
```

`ENT.paidTier()` pullik tarifni **faqat** shu to‘rt shart birga
bajarilganda beradi: `verified` (server tekshirgan), holat
`SUB_KEEP` da, `paidUntil > srvNow()`, va server javobi
`OFF_MAX` dan eski emas.

### Obuna holatlari

`SUB_STATES` — 11 ta: `free`, `trial`, `active`, `pending`,
`grace`, `hold`, `paused`, `cancelled`, `expired`, `refunded`,
`revoked`. Huquq beradiganlar — `SUB_KEEP = ['active','grace','cancelled']`.

**`cancelled` ham huquq beradi**: odam pulini to‘lagan va to‘langan
muddat tugaguncha xizmatni oladi. Google ham shunday ishlaydi.

### Teskari tartib va takrorlanish

RTDN «kamida bir marta» yetkaziladi va **tartib kafolatlanmaydi**.
Shuning uchun:

| Muammo | Qo‘riqchi |
|---|---|
| Bitta xabar ikki marta | `rtdn_events.message_id` — PRIMARY KEY |
| Eski hodisa yangisidan keyin | `apply_sub_event()` da `p_event_at < event_at` → **rad** |
| Token boshqa hisobga | `purchase_submit()` da egasi tekshiriladi |
| Mijoz holatni o‘zgartirishi | `apply_sub_event()` ga `authenticated` GRANT **yo‘q** |

### Sinov — tasdiqlangan hisob

Anonim hisobni qayta ochib cheksiz sinov olish mumkin edi. Endi
email bog‘langan bo‘lishi shart, serverda esa `trial_grants` da
emailning **xeshi** (`sha256(salt || email)`) bo‘yicha bir martalik
yozuv qoladi. **Qurilma kuzatilmaydi**, email ochiq saqlanmaydi.

Server: `schema-04-2-billing.sql` (**taklif**), qaytarish —
`schema-04-2-billing-rollback.sql`. Edge Function lar:
`supabase/functions/verify-purchase/` va `.../rtdn/`
(**joylashtirilmagan**). Testlar: `68-billing-server.mjs` (61),
`69-billing.mjs` (55). Haqiqiy Play sinovi —
[`docs/PLAY-BILLING-SINOV.md`](docs/PLAY-BILLING-SINOV.md),
**bajarilmagan**.

## Sozlamalar bitta ekranda

Avval sozlamalar Profil ekraniga sochilib ketgan edi. Endi ular
**`viewSettings()`** (marshrut `settings`) ichida: Mavzu, Til, Qulf,
Valyuta kursi, Ilovani o‘rnatish, Hisob, **Tariflar va obuna**
(`plans` ekraniga tugma), Ma‘lumot (zaxira / tiklash / SQL) va
«Ilovadan chiqish».

Profil ekranida faqat **profil**ning o‘zi qoladi (foydalanuvchi, profil
tanlash, hisoblar, kategoriyalar), tepasida esa **«Sozlamalar ›»** tugmasi
(`data-act="nav" data-screen="settings"`). Shu tugma pastda ham takrorlanadi.

`settings` ekrani tab emas — `navMap` da `settings:'profil'`, ya‘ni pastdagi
menyuda Profil yonib turadi; FAB ham chiqmaydi.

**Testda:** Profilga o‘tgandan keyin sozlamani qidirsangiz avval
`[data-screen="settings"]` ni bosing — aks holda karta topilmaydi.

## Mavzular (tema)

`THEMES` — `auto` / `light` / `dark`; `ACCENTS` — oltita rang (yashil,
ko‘k, siyoh, g‘ishtrang, oltin, olxo‘ri). Tanlov
`state.settings.theme` va `state.settings.accent` da.

`applyTheme()` `<html>` ga `data-theme` va `data-accent` qo‘yadi, CSS esa
shu atributlar bo‘yicha o‘zgaruvchilarni qayta e‘lon qiladi. U **ilova
boshlanishida ham** chaqiriladi (qulfdan oldin), shuning uchun qulf ekrani
ham to‘g‘ri rangda chiqadi.

`applyTheme()` yana `<meta name="theme-color">` ni ham yangilaydi —
telefondagi tizim paneli ilova foni bilan bir xil bo‘lsin. `media`
atributi olib tashlanadi, aks holda brauzer o‘zining yorug‘/qorong‘i
tanlovini ustun qo‘yardi.

`themeCard()` — Sozlamalardagi karta: `.thgrid` (mavzu tugmalari,
`data-act="set-theme"`) va `.acgrid` (rang doirachalari,
`data-act="set-accent"`).

## Service worker — nimaga tegmaslik kerak (PHASE 03.1)

| Qoida | Nega |
|---|---|
| `config.js` **alohida shoxda** | avval HTML bilan birga edi va xatoda `index.html` qaytarilardi — brauzer HTML ni JS deb o‘qib, ilova ishga tushmay qolardi |
| Faqat `resp.ok` javob keshlanadi | bir martalik 404 abadiy keshlanib qolardi |
| `sweep()` faqat `birga-` prefiksli **va ochiq oyna ishlatmayotgan** keshni o‘chiradi | `skipWaiting()` sababli yangi SW darhol boshqaruvni oladi, eski oynada esa ESKI JS ishlaydi. Keshi o‘chsa, u o‘z `app.<eskihash>.js` ini topa olmaydi (joylashdan keyin serverda ham yo‘q) |
| Oyna o‘z versiyasini **aytadi** | SW `birga-which-build` so‘rab, javobni `IN_USE` ga yozadi; ilova tomoni `window.BIRGA_BUILD` ni yuboradi |
| `withAssets()` — yarim yangilanish bermaydi | yangi HTML keldi-yu, `app.<hash>.js` kelmasa, keshdagi ISHLAYDIGAN HTML beriladi |
| **600 ms da javob bermagan oyna** (PHASE 03.3) | kesh darhol o‘chmaydi: avval `birga-keep` da «da‘vosiz» deb belgilanadi va faqat `GRACE` (3 kun) dan keyin o‘chadi. Fonda turgan yoki sekin telefondagi oyna ulgurmasligi mumkin |
| **`cachedShell()`** — zaxira qobiq (PHASE 03.3) | `caches.match(req)` hamma keshni qaraydi va BIRINCHI topilganini beradi, ya‘ni eski kesh saqlanib qolgach eski sahifa qaytarilardi. Endi joriy kesh birinchi, keyin teskari tartibda, va kesh faqat **o‘z** `app.<hash>` fayllari bilan birga yaroqli |

`51-sw-tiklanish.mjs` shu beshtasini ham tekshiradi.

## Pastga tortish (pull-to-refresh) o‘chirilgan

Androidda ro‘yxatni pastga tortsa brauzer sahifani qayta yuklardi —
ilova qaytadan ochilib **qulf kodini qayta so‘rardi**. Shuning uchun
`html` va `body` da **`overscroll-behavior-y: contain`**.

O‘rniga **tugma**: Guruhlar ekrani sarlavhasida «⟳ Yangilash»
(`data-act="cloud-refresh"` → `loadGroups().then(render)`), bulut ulangan
bo‘lsagina chiqadi.

## Chiqish tugmasi

Orqaga tugmasidan tashqari **ko‘rinadigan tugma** ham bor:
Profil va Sozlamalar ekranlarining pastida «Ilovadan chiqish»
(`data-act="app-exit"` → `askExit()`). Ya‘ni chiqish uchun telefonning
o‘z tugmasini qidirish shart emas, va baribir **avval so‘raydi**.

## Valyuta kursi

**Valyuta tanlagichi summani o‘girmaydi** — u faqat raqam yonidagi belgi
(`fmtMoney`). Buni tanlagich ostidagi izoh aytib turadi, aks holda USD ga
o‘tgan odam so‘mdagi raqamni dollar deb o‘qiydi.

Kurs ikki manbadan:

| Manba | Qayerdan | Nega shunday |
|---|---|---|
| **Markaziy bank** | `cbu.uz` dan **avtomatik** | CORS ochiq (`access-control-allow-origin: *`) |
| **O‘z banki** | foydalanuvchi **qo‘lda** yozadi | Ipak Yo‘li va boshqa tijorat banklarida ochiq JSON API yo‘q, CORS ham yopiq (Cloudflare) — brauzerdan o‘qib bo‘lmaydi |

- `ratesLoad(force, cb)` — 6 soatda bir marta so‘raydi, natija
  `localStorage['birga_rates']` da. Oflaynda oxirgisi qoladi
- `sw.js` boshqa domenlarni o‘ziga olmaydi, shuning uchun kurs eskirib
  qolmaydi
- `bankRate()` — `state.settings.bankRate` `{name, buy, sell}`
- `usdRate()` — avval bankning **sotish** kursi, bo‘lmasa MB. «Pulim»
  ostida `≈ $…` shu bilan chiqadi va **qaysi kurs ishlatilgani yoziladi**

## Telefondagi «orqaga» tugmasi

PWA da orqaga bosilsa ilova **shartta yopilardi**. Endi tarixda bitta
qo‘riqchi yozuv turadi (`navGuard()` → `history.pushState`), `popstate`
esa tartib bilan ishlaydi:

1. chiqish so‘rovi ochiq bo‘lsa — yopiladi
2. rasm ochiq bo‘lsa — yopiladi
3. modal ochiq bo‘lsa — yopiladi
4. qulf ochiq bo‘lsa — **hech narsa qilmaydi** (orqaga qulfdan chiqib
   bo‘lmasin)
5. `goBack()` — oldingi ekranga (`navStack`)
6. asosiy ekranda — `askExit()`

Har holatda `navGuard()` **aynan bir marta** chaqiriladi. Ikki marta
chaqirilsa `history.length` har orqaga bosishda o‘sib ketadi va
chiqishdagi `history.go(-2)` yetmay qoladi — shuning uchun `askExit()`
o‘zi qo‘riqchi qo‘shmaydi.

**Native `confirm()` ishlatilmaydi.** Androidda PWA ichida u chiqmay
qolgan va ilova so‘ramasdan yopilgan. O‘rniga `#exitask` — o‘z oynamiz
(«Yo‘q» / «Ha, chiqaman»), u doim chiziladi.

`navEnsure()` qo‘riqchi yo‘qolib qolmasligini tekshiradi
(`history.state.birga`): `handleInviteHash` dagi `replaceState` holatni
tozalaydi, bfcache dan qaytganda ham shunday bo‘ladi. Shuning uchun u
`go()` da, `visibilitychange` va `pageshow` da chaqiriladi.

`go(name, extra)` endi joriy ekranni `navStack` ga yozadi (20 tagacha),
`goBack()` esa uni qaytaradi — **navStack ga yozmasdan**, aks holda
aylanib qolardi. Tab tugmalari ham `go()` orqali o‘tadi, ya‘ni orqaga
tugmasi tablar bo‘ylab ham qaytaradi.

«Ha, chiqaman» deyilganda `history.go(-2)` — qo‘riqchi va sahifa
yozuvidan oldingisiga o‘tadi, shunda ilova yopiladi. Brauzerda (PWA emas) bu shunchaki oldingi sahifaga
olib boradi; zaxira sifatida `window.close()` ham urinib ko‘riladi.

## Demo ma‘lumot — qayerda ochiladi (PHASE 03.1)

`isTestEnv()` uchta shartni ketma-ket tekshiradi:

1. **native qobiq** (`window.Capacitor` / `cordova` / `Ionic`) → `false`;
2. protokol `https:` → `false`;
3. shundan keyingina hostname (`localhost`, `127.*`, ichki tarmoq, `file://`).

Sabab: **Capacitor Android ilovasi `https://localhost` originida
ishlaydi**. Faqat hostname ga qaralsa, production Android buildda
`?demo=1` bilan namuna yozuvlar yaratish mumkin bo‘lardi.
`38-production-himoya.mjs` ikkala holatni ham tekshiradi.

## Qulf (PIN / grafik kalit / barmoq izi)

**Bu qurilma qulfi, shifr emas.** Ma‘lumot baribir shu telefonning
xotirasida turadi — brauzer vositalaridan o‘qisa bo‘ladi. Maqsadi:
telefonni qo‘lga olgan odam ilovani ocholmasin.

Sozlama **`localStorage['birga_lock']`** da — `state` dan **alohida**,
shuning uchun «Ma‘lumotni ko‘chirish» bilan boshqa telefonga ko‘chmaydi:
`{kind:'pin'|'pattern', salt, hash, len, bio, credId}`.

- `lockHash(secret, salt, cb)` — SHA-256 (`crypto.subtle`), har kodga
  tasodifiy tuz. Eski brauzerda zaxira yo‘l bor, lekin u himoya emas
- PIN uzunligi `len` da saqlanadi: shuncha raqam yozilishi bilan
  **o‘zi tekshiradi**, OK bosish shart emas
- Grafik kalit — 3×3 SVG. **Chizib ham, nuqtalarni birma-bir bosib ham**
  kiritsa bo‘ladi: `pointerdown` da `startLen` eslanadi, `pointerup` da
  shu harakatda 2+ nuqta qo‘shilgan bo‘lsa «chizildi» deb yakunlanadi,
  bitta bo‘lsa «bosildi» deb yig‘ilaveradi va «Tayyor» yakunlaydi
- Barmoq izi / Face ID — **WebAuthn** platforma autentifikatori
  (`bioEnroll` / `bioCheck`). Server yo‘q, tekshiruv mahalliy. Qulf
  ochilishi bilan o‘zi so‘raydi; kod esa zaxira bo‘lib qoladi

Qulf ilova ochilganda va **fonda 60 soniyadan ko‘p turib qaytganda**
so‘raladi (`visibilitychange`).

## Izoh takliflari

`noteHints()` — joriy ombordagi oldingi izohlar, **yangisidan eskisiga**,
takrorsiz, 20 tagacha. Izoh maydoni `list="notehints"` orqali ularga ulangan,
ya‘ni bir marta yozilgan nom keyingi safar tanlanadi.

## A‘zoning amaliyotlari

Balanslar ro‘yxatidagi a‘zo qatori bosiladi (`data-act="member-view"` →
`openMemberView`). Oynada: balansi, nechta amaliyotda qatnashgani, u to‘lagan
va uning ulushi (xarajat va tushum alohida), pastida esa amaliyotlar ro‘yxati
— har birida uning ulushi yozilgan. Qator bosilsa o‘sha amaliyot ochiladi
(`data-act="entry-view"`).

Ro‘yxatga a‘zo **to‘lovchi** bo‘lgan yoki **ulushi bor** amaliyotlar kiradi.

## Kim va qachon (audit)

`entries` va `stock_moves` da `created_by`/`created_at` **avvaldan bor** edi;
tahrir uchun `updated_by`/`updated_at` qo‘shildi. `stampRow(row, existing)`
yozishda to‘ldiradi, `auditBlock(g, r)` esa ko‘rsatadi:

- guruh amaliyoti — `openEntryView` dagi ma‘lumot jadvalida
- ombor harakati — tahrirlash oynasining tepasida

`memNameByUid(g, uid)` auth id ni guruhdagi ismga aylantiradi, `fmtWhen(iso)`
«26-noy 14:30» qiladi. O‘zgartirilmagan yozuvda «O‘zgartirdi» qatori
chiqmaydi.

Eski serverda bu ustunlar yo‘q — `sbHasAudit` bayrog‘i `sbHasItemCat` kabi
ishlaydi: xato chiqsa usiz qayta yuboriladi va bir marta ogohlantiriladi.

## Kalkulyator (summa maydonlarida)

Har bir `inputmode="numeric"` / `"decimal"` maydoniga **ifoda** yozsa bo‘ladi:
`3*45000+500`, `(100+50)*2`, `12,5*4`, `50:2`. Yozayotganda tagida `= …`
ko‘rinadi, maydondan chiqqanda esa o‘rniga shu son yoziladi.

**Telefon klaviaturasida `+` va `×` tugmalari yo‘q!** `inputmode="numeric"`
Androidda faqat raqam, minus, probel va vergulni beradi — ya‘ni ifodani
*yozib bo‘lmaydi*. Shuning uchun maydon ostida o‘z tugmalarimiz turadi
(`.calcpad`: `+ − × ÷ ( )`), fokusda ko‘rinadi. Tugma `pointerdown` da
`preventDefault()` qiladi — fokus maydonda qoladi, klaviatura yopilmaydi.
`click` ham ulangan (klaviatura bilan ishlash uchun), 500 ms qo‘riqchi ikki
marta qo‘shib yuborishdan saqlaydi. **Buni sinaganda `hasTouch: true` bilan
sinang va amallarni faqat tugmadan kiriting** — aks holda test telefonda
mavjud bo‘lmagan klaviaturani taqlid qiladi va kamchilik ko‘rinmay qoladi.

- `calcEval(src)` — **`eval()` ishlatilmaydi**, o‘z tahlilchimiz: faqat raqam,
  `+ − * / ( )` va `× ÷ x :` belgilarini tushunadi, boshqasiga `null`
- `calcOf(v)` — oddiy son bo‘lsa `null`, ifoda bo‘lsa natija
- `parseAmount` va `parseQty` shu orqali o‘tadi, ya‘ni **hamma maydon** birdan
  kalkulyatorga aylandi
- `wireCalc(root)` ni `openModal` chaqiradi; hamma raqam maydoni modal ichida.
  `.split-line` ichidagilar **chiqarib tashlanadi** — ularda natija yon
  tomondagi `.calc` ustunida ko‘rinadi, qo‘shimcha qator flex qatorini buzardi

## Minglik ajratish (yozayotganda)

`2500000` yozilsa maydonda **«2 500 000»** turadi — `fmtGroups()` va
`wireGroup(inp)`.

- Faqat **pul** maydonlarida: `inputmode="numeric"`. Miqdor va foiz
  (`decimal`) tegilmaydi — `27,5` ni ajratib bo‘lmaydi
- `wireCalc` o‘zi ulaydi; `.split-line` va `.bill-line` ichidagilar
  wireCalc dan o‘tmaydi, shuning uchun `rebuild()` va `wireBill()` da
  qo‘lda ulanadi (aniq rejimdagi `.sinput`, `.xinput`, `.bamt`)
- **Ifodaga tegilmaydi**: `isPlainNum(v)` false bo‘lsa chetda turadi,
  ya‘ni `3×45000` buzilmaydi. Kalkulyator natijani qaytarganda esa
  `input` hodisasi yuboriladi va natija ajratilgan holda ko‘rinadi
- Kursor joyida qoladi: qayta chizishdan oldin kursorgacha **nechta
  raqam** borligi sanaladi, keyin yangi satrda o‘sha raqamdan keyinga
  qo‘yiladi
- Probel ustida **Backspace** bosilsa oldidagi **raqam** o‘chadi —
  aks holda probel qayta paydo bo‘lib, hech narsa o‘chmagandek tuyulardi
- O‘zimiz qo‘yadigan qiymatlar ham shu ko‘rinishda: `setAmt`,
  stock modalidagi `setVal`, `suggestPrice` — aks holda taqqoslash
  (`suggested`) mos kelmay qolardi
- `parseAmount`/`parseQty` probelni baribir tashlab yuboradi, ya‘ni
  **saqlanadigan son toza**

## Guruhda pulni bo‘lish — besh rejim

`buildSplitBody(mode, …)` va `recalc()` da: `equal` (teng), **`bill` (chek)**,
`exact` (aniq summa), `shares` (ulush nisbati), `pct` (foiz).

### «Chek» — taomlar ro‘yxati bo‘yicha

Restoran chekini qatorma-qator yozib, har qatorda **kim yeganini** belgilash.
`splitBill(lines, svc, allIds)`:

- qator summasi belgilanganlar orasida teng bo‘linadi; **hech kim
  belgilanmagan bo‘lsa — hammaga** (chalkashib qolmasin)
- `svc` — chekdagi «обслуживание» foizi, jamiga qo‘shiladi
- taqsimlashni `splitWeighted` qiladi, shuning uchun xizmat haqi ham
  nisbatda tarqaladi va **tiyin yo‘qolmaydi**

Qatorlar `billLines` massivida (modal ichida), serverga **saqlanmaydi** —
saqlanadigani faqat natija (`splits`). Shuning uchun tahrirlashda chek
rejimi bo‘sh boshlanadi.

Chizish `billHtml()` da, `rebuild()` esa `mode==='bill'` bo‘lsa aynan shuni
qo‘yadi. Matn maydonlari yozilganda **qayta chizilmaydi** (fokus yo‘qolardi):
`input` faqat modelni yangilaydi va `recalc()` chaqiradi. Qator qo‘shish va
o‘chirish esa to‘liq `rebuild()`.

Summa maydoni bo‘sh bo‘lsa chek jamisi o‘zi tushadi (`amtTouched`).
Qo‘lda boshqa summa yozilsa — **chek nisbati saqlanib**, o‘sha summa
bo‘linadi va holat qatorida shu aytiladi.

### «Teng» + shaxsiy qo‘shimcha

Teng rejimidagi har bir qatorda **«+ shaxsiy»** maydoni bor (`.xinput`).
Hisob `splitEqualPlus(amount, ids, extra, allIds)` da: avval kimning nimasi
o‘ziniki bo‘lsa ayriladi, **qolgani belgilanganlar orasida teng bo‘linadi**.
69 000 dan 7 000 Izzatniki bo‘lsa, qolgan 62 000 ikkiga bo‘linadi →
Izzat 38 000, SHO 31 000.

- shaxsiy summa **belgilanmagan** a‘zoda ham hisobga olinadi (u faqat o‘zinikini
  to‘laydi, qolganiga qo‘shilmaydi)
- hech kim belgilanmasa — faqat shaxsiylar yoziladi, qolgani to‘lovchida qoladi
- shaxsiylar yig‘indisi summadan oshsa `_readSplits()` `null` qaytaradi

**Summa yozilmagan bo‘lsa — shaxsiylardan hisoblanadi.** Chekdagi har kimning
summasini yozib chiqsa, jami o‘zi chiqadi. `amtTouched` bayrog‘i hal qiladi:
`#eamt` ga **odam** yozsa `true` bo‘ladi va avtomatik to‘ldirish o‘chadi;
tahrirlashda esa boshidanoq `true` (summa allaqachon bor). `setAmt()` qiymatni
qo‘yadi, lekin `input` hodisasini **yubormaydi** — shuning uchun tinglovchi
faqat odam yozganini ko‘radi va aylanma chaqiriq bo‘lmaydi.

Qator `<label>` bo‘lgani uchun ichidagi maydon bosilganda belgilash tugmasi
**almashmaydi** — HTML spetsifikatsiyasi bo‘yicha interaktiv element ichidagi
bosish `<label>` ga o‘tmaydi.

`splitPct(amount, pairs)` — har kimga `%`. Foizlar yig‘indisi 100 dan **kam
bo‘lsa, qolgani bo‘linmaydi** va to‘lovchida qoladi; 100 dan **oshsa**
`_readSplits()` `null` qaytaradi, ya‘ni saqlanmaydi. Taqsimlashni
`splitWeighted` qiladi: `amount × jamiFoiz / 100` ni foizlar nisbatida
bo‘ladi, shuning uchun tiyin-tiyingacha to‘g‘ri chiqadi.

Tahrirlashda hozirgi summalardan foiz tiklanadi (`share/amount*100`).

**Foiz — pul emas, shuning uchun `parseAmount` ishlatilmaydi.** U butun songa
yaxlitlaydi va `27,5` ni `28` qilib qo‘yardi: jami 100 o‘rniga 101% chiqib
«oshib ketdi» deyilardi, summa ham noto‘g‘ri edi (18 480 ≠ 18 150). Hozir
foiz va ulush maydonlari `inputNums()` (ya‘ni `parseQty`) orqali o‘qiladi,
maydon `inputmode="decimal"` (Androidda nuqta/vergul chiqishi uchun),
`splitPct` esa `tot` ni 3 kasrga yaxlitlab float qoldig‘ini olib tashlaydi.
Taqqoslash ham aniq son bilan emas, chegara bilan: `>100.001` — oshdi,
`>99.999` — aynan 100%. Foizni ko‘rsatish `fmtPct()` da (`27,5`, `30`).

## «Pulim» (Asosiy ekranning birinchi kartasi)

`pulimCard()` — foydalanuvchining asosiy savoliga javob: **naqd pulim qancha**.

```
Pulim — naqd        walletTotal()   = hamma hisoblar ochilish + amaliyotlar
Ombordagi tovar     stockTotal()    = FIFO qoldiq qiymati
Menga qaytariladi   owedToMe        } meNetForGroup bo‘yicha
Men qaytaraman      −iOwe           }
Sof boylik          cash + goods + owedToMe − iOwe
```

Kartada endi faqat **Sof boylik** qatori qoladi — ombor, qarz va oylik
raqamlar dashboard kartochkalarida (`.tiles`) ko‘rinadi, ya‘ni bir xil
son ikki joyda turmaydi. Ombor ham, qarz ham bo‘lmasa «Sof boylik»
qatori umuman chiqmaydi (u naqd pulning takrori bo‘lib qolardi).

**Guruh amaliyoti kassaga «Kassaga ham yozilsin» orqali tushadi** — pastga
qarang. Belgilanmagan amaliyot naqd pulga tegmaydi, shuning uchun guruh
bo‘lsa karta ostida shuni aytadigan eslatma turadi.

## Ma‘lumot daxlsizligi — boot va saqlash

To‘liq qoidalar [`AGENTS.md`](AGENTS.md) da. Koddagi joylari:

| Funksiya | Nima qiladi |
|---|---|
| `bootLoad()` | o‘qiydi; JSON buzilgan bo‘lsa **asl nusxaga tegmaydi**, `birga_v1_broken` ga nusxa oladi va `bootIssue='parse'` qo‘yadi. Tuzilishi noto‘g‘ri bo‘lsa — `'shape'`, LocalStorage o‘qilmasa — `'read'` |
| `badShape(o)` | JSON o‘qildi, lekin massiv o‘rnida son turibdimi? — shunda ham yozmaymiz |
| `keepBroken(raw)` | buzilgan satrning nusxasini bir marta oladi (asl joyida qoladi) |
| `isTestEnv()` | izolyatsiyalangan muhitmi (`localhost`, `127.*`, ichki tarmoq, `file://`). **Jonli ilovada `false`** — demo yo‘li shundan o‘tadi |
| `RO_OK` / `roDenied()` | faqat o‘qish rejimida ruxsat etilgan amallar ro‘yxati va sababni aytadigan xabar |
| `normalizeState()` | faqat **yetishmayotgan** idishlarni qo‘shadi — hech narsa olib tashlanmaydi |
| `emptyState()` | bo‘sh holat: hisob ham, amaliyot ham, guruh ham yo‘q |
| `save()` | `bootIssue` bo‘lsa **yozmaydi** (buzilgan ma‘lumot ustiga hech narsa tushmaydi) |
| `brokenBanner()` | tiklash yo‘li: nusxani yuklab olish / qayta urinish / ataylab nolidan boshlash |
| `ownTx()` | hisob-kitob uchun amaliyotlar — eski `groupId` li yozuvlar **chiqariladi, lekin o‘chirilmaydi** |
| `legacyGroupTx()` / `legacyNote()` | nechta eski yozuv saqlanib turganini aytadi |

**Boot paytida `save()` chaqirilmaydi** va **`seed()` avtomatik
ishlamaydi**. Namuna ma‘lumot uchun **to‘rtta shart** birga kerak:
`isTestEnv()` + `?demo=1` + saqlangan ma‘lumot bo‘sh + `bootIssue` yo‘q.
Ya‘ni **jonli ilovada `?demo=1` ham hech narsa qo‘shmaydi**
(`38-production-himoya.mjs` buni github.io manzilini taqlid qilib
tekshiradi).

### Faqat o‘qish (tiklash) rejimi

`bootIssue` qo‘yilgan bo‘lsa (`parse` / `shape` / `read`) ilova
**yozmaydi va yozishga yo‘l ham bermaydi**:

- `save()` → `false`;
- global `click` qo‘riqchisi: `if(bootIssue && !RO_OK[a]){ roDenied(); return; }`
  — `RO_OK` da faqat ko‘rish, filtr, zaxira olish va tiklash amallari;
- FAB ko‘rinmaydi (`fabWrap.hidden = !!bootIssue || …`);
- `brokenBanner()` sababini yozadi (`roKind()`: «Ma‘lumot o‘qilmadi» /
  «Ma‘lumot tuzilishi noto‘g‘ri» / «LocalStorage o‘qilmadi»).

Rejimdan chiqish — **faqat foydalanuvchi**: Sozlamalar ▸ «Shaxsiy
ma‘lumot» da zaxirani joylash (`openDataIO` tasdiq so‘raydi, buzilgan
aslning nusxasi `birga_v1_broken` da qoladi) yoki «Nolidan boshlash».
Shuning uchun `data-io` `RO_OK` da bor — aks holda tiklash yo‘li yopiq
bo‘lardi, `save()` esa jim muvaffaqiyatsiz bo‘lardi.

### Sinxronizatsiya daxlsizligi

`loadGroups()` so‘rov boshida `reqUid = SB_UID` ni eslaydi va javob
kelganda `reqUid !== SB_UID` bo‘lsa **hech narsaga tegmaydi** — eski
foydalanuvchining kechikkan javobi yangi holatni almashtirmaydi. Xato,
tarmoq uzilishi yoki to‘liqsiz javobda kesh **joyida qoladi**. Kesh
foydalanuvchi kesimida: `gcacheKey(uid)` → `birga_groups_cache_<uid>`
(eski uidsiz kalit faqat o‘qiladi, o‘chirilmaydi).

`hasStoredSession()` — qurilmada `sb-*-auth-token` bo‘lsa va sessiya
vaqtincha o‘qilmasa, **yangi anonim hisob ochilmaydi**.

**Eskirgan javob (bitta foydalanuvchi ichida ham).** `GLOAD_SEQ` har
so‘rovga raqam beradi, `GLOAD_APPLIED` — oxirgi qo‘llangani. Javob
kelganda `reqNo < GLOAD_APPLIED` bo‘lsa **tashlab yuboriladi**: ikki
«⟳ Yangilash» ketma-ket bosilsa, sekin javob tez javobni bosib
ketmaydi. Qatorlar shakli ham tekshiriladi (obyekt va `id` bo‘lishi
shart), aks holda «to‘liqsiz javob» — kesh joyida qoladi.

**Kesh egasi yozilgan holda saqlanadi**: `{v, uid, groups}`.
`gcacheRead(uid)` egasini tekshiradi va **egasi noma‘lum keshni
ko‘rsatmaydi** — eski uidsiz `birga_groups_cache` endi o‘qilmaydi,
lekin **o‘chirilmaydi ham**. Boshqa odamning uid i yozilgan kesh ham
ko‘rsatilmaydi.

**Hisob almashganda** `applySession()` uid o‘zgarishini sezadi,
`state.groups` ni **darhol** bo‘shatadi va yangi egasining keshini
qo‘yadi — serverning javobini kutmasdan. Shunda oldingi hisobning
guruhlari ekranda **vaqtincha ham** turmaydi. Diskdagi kesh o‘chmaydi.

## Pul oqimi — uchta alohida o‘lchov (ikki marta sanamaslik)

Guruh amaliyoti «Kassaga ham yozilsin» bilan belgilansa, kassaga **to‘liq
summa** yoziladi (400 000), guruhda esa **ulushim** (100 000) turadi.
Ikkalasini qo‘shgan joy darhol **500 000** chiqaradi — aslida men 400 000
to‘ladim, 300 000 qaytariladi, iqtisodiy xarajatim 100 000.

Shuning uchun uchta funksiya bor va ular **hech qachon aralashtirilmaydi**:

| Funksiya | Nima | Kim ishlatadi |
|---|---|---|
| `cashAll(p)` | **haqiqiy kassa harakati** — hamma shaxsiy amaliyot, to‘liq summa | Kassa hisoboti va uning grafiklari |
| `myFlow(p)` | **iqtisodiy natija** — bog‘langan amaliyot chiqarilib, o‘rniga ulush | dashboard kartochkalari, kategoriyalar, `dayTotals` |
| `debtNow()` | **qarzlar** — hozirgi holat, davrga bog‘liq emas | «Menga qaytariladi» / «Men qaytaraman» |

`entryLinkedTx()` — `state.entryTx` dagi bog‘lanishlar, `stockLinkedTx()` —
`state.stock[].txId`. `cashPure(p)` ikkalasini ham chiqarib tashlaydi va
faqat «Davr natijasi (foyda)» qatorida ishlatiladi.

**Yangi joyda `state.transactions` ni to‘g‘ridan-to‘g‘ri yig‘manG** —
yuqoridagi uchtadan birini tanlang. `29-regressiya-oqim.mjs` aynan shu
qoidani qo‘riqlaydi (400 000 / 100 000 / 300 000 zanjiri, kirim ham, chiqim ham).

## Asosiy ekran — dashboard

Asosiy ekranda endi faqat **qisqa moliyaviy xulosa** turadi; batafsil
hisobotlar `Hisobotlar` ekraniga ko‘chirilgan.

```
topbar      Asosiy · profil nomi · bulut holati · oy tanlagich
pulimCard() Pulim — naqd (katta) + Sof boylik qatori
.tiles      ikki ustunli ixcham kartochkalar
byudjet     progress bar
so‘nggi 5   activityList() dan
tugma       «Batafsil hisobotlar ›»
```

`tile(ic, label, value, cls, sub, act)` — bitta kartochka. `TILE_IC` da
SVG yo‘llari, `act` esa bosilganda qayerga olib borishi
(`data-act="nav"` yoki `data-act="reports-go" data-t="stock"`).

Kartochkalar: Bu oy kirim · Bu oy chiqim · Bu oy sof natija · Oylik byudjet ·
Ombordagi tovar · Bu oy sotuv · Foyda (FIFO) · Menga qaytariladi ·
Men qaytaraman. Nol yoki ruxsat yo‘q bo‘lsa kartochka **umuman chiqmaydi**
(`canStock = omborCanSee() && curItems().length`).

`syncChip()` — bulut holati, `profileChip()` — joriy profil nomi.
Ikkalasi Hisobotlar ekranida ham ishlatiladi.

**Ixchamlik qoidasi (PHASE 01.2):** bir xil ma‘lumot ikki joyda
turmaydi — byudjet faqat kartochkada (progress chizig‘i kartochka
ichida), pul qoldig‘i va sof boylik **bitta** `balance-hero` da.
Uzun izohlar ekranda emas, `infoBtn('kalit')` orqali oynada: matnlar
`INFO` lug‘atida. Ekranda bir-ikki satrdan ortiq izoh qoldirmang —
`.tiles` to‘ri birinchi ekranga sig‘ishi kerak (`33-ixcham-ui.mjs`
buni o‘lchaydi).

`infoBtn()` belgisi **harf emas, SVG**: harf bo‘lsa element matniga
qo‘shilib, «Pulim — naqd» «Pulim — naqdi» bo‘lib o‘qiladi.

**Testda:** dashboard raqamlari `.kv` emas, `.tile` ichida — yorliq
`.tl span` da, qiymat `.tv` da.

## Uzun ro‘yxat bo‘lib chiziladi (PHASE 03.3)

25 000 amaliyotda «Amaliyotlar» ekrani 200 203 DOM elementi yasab
2,3 sekund chizilardi. Endi bir qadamda **`LIST_STEP` (300)** tasi
chiziladi, qolganini `listMore()` tugmasi qo‘shadi
(`route.lim`, Ombor ▸ Harakatlar da `route.mlim`).

| | oldin | keyin |
|---|---:|---:|
| Amaliyotlar ekrani (25 000) | 2 500 ms | **117 ms** |
| DOM elementlari | 200 203 | **2 522** |

**Chegara faqat KO‘RSATISHGA tegishli.** Grafik, jami va dashboard
raqamlari avvalgidek **to‘liq** ro‘yxatdan hisoblanadi — tezlik uchun
aniqlikdan voz kechilmaydi (`47-uzun-royxat.mjs` buni aniq tekshiradi).
Filtr yoki qidiruv o‘zgarsa chegara **boshidan** boshlanadi.

**Chegara:** `localStorage` ≈ 5 MB, ya‘ni **50 000 amaliyot sig‘maydi**;
amaliy chegara ≈ 25 000–30 000. Shundan oshsa SQLite kerak
(`ANDROID-CAPACITOR-REJA.md` ▸ 3).

## Serverdan kelgan javob — nima «to‘liqsiz» (PHASE 03.1)

`loadGroups()` javobni uch bosqichda tekshiradi: xato bormi →
massivmi → **har qatorning ichki massivlari** (`entries`,
`settlements`, `members`, va so‘ralgan bo‘lsa `stock_items`,
`stock_moves`, `group_notes`) haqiqatan massivmi. Biri massiv
bo‘lmasa — javob **to‘liqsiz**: `syncStale = true`, ishonchli kesh
**joyida qoladi**, hisobot va dashboard ustida `staleNote()`
«YAKUNIY emas» deb ogohlantiradi.

Shu yerda **egasi noma‘lum guruhlar** qoidasi ham bor: birinchi
autentifikatsiyada `gcacheRead(uid)` bo‘sh bo‘lsa, ekrandagi ro‘yxat
**bo‘shatiladi** (u boshqa hisobniki bo‘lishi mumkin), lekin
`GROUPS_KEPT` ga olinadi va `stateForDisk()` har yozishda uni
**diskka qaytarib yozadi** — ya‘ni ma‘lumot o‘chmaydi. Server
ro‘yxati kelgach, unda bor guruhlar «noma‘lum» ro‘yxatidan chiqadi.

Sessiya vaqtincha o‘qilmasa (`SESSION_PENDING`), `retrySession()`
internet tiklanganda va ilovaga qaytilganda qayta urinib ko‘radi —
**yangi anonim hisob ochilmaydi**.

## Serverdan kelgan summa — `sMoney()` (PHASE 03.4)

`sNum()` o‘qilmagan qiymatni **0** qilardi: buzilgan summa ekranda
«0 so‘m» bo‘lib ko‘rinardi va balans jim ravishda buzilardi. Endi
moliyaviy maydonlar `sMoney()` dan o‘tadi — son bo‘lmasa `null`
qaytadi va `mapRows()` **butun yozuvni ro‘yxatga kiritmaydi**, lekin
**sanaydi** (`BAD_ROWS`). `badRowsNote()` Guruhlar va guruh ekranida
nechta yozuv o‘qilmaganini ochiq yozadi. Yozuvning o‘zi **serverda
joyida qoladi**.

`min_qty` — eslatma chegarasi, pul emas: o‘qilmasa 0 bo‘ladi va tovar
baribir ko‘rinadi.

## `save()` yiqilsa — amal «saqlandi» deb KO‘RINMAYDI (PHASE 03.1)

Avval xotira to‘lganda `save()` jim o‘tib ketardi: ekranda yangi
amaliyot turardi, diskda esa yo‘q. Endi `saveFail()` holatni
**`lastSavedJson`** dan — ya‘ni XOTIRADAGI oxirgi saqlangan
nusxadan — tiklaydi. Shuning uchun u quyidagi hamma holatda ishlaydi:

| Holat | Nima bo‘ladi |
|---|---|
| Xotira to‘ldi | holat tiklanadi, `saveBanner()` sababini yozadi |
| **Birinchi amaliyot** saqlanmadi (diskda nusxa yo‘q) | `emptyState()` ga qaytiladi — saqlanmagan yozuv ekranda QOLMAYDI |
| `getItem` ham, `setItem` ham ishlamaydi | xotiradagi nusxa yetarli |
| `JSON.stringify` yiqildi | xuddi shunday |
| Import paytida yozish yiqildi | eski nusxa diskka QAYTARILADI (`openDataIO`) |

**Saqlanmagan amal keyingi amal bilan BIRGA saqlanib ketmaydi** — u
xotiradan ham olib tashlangan. `save()` `true`/`false` qaytaradi.

## Parallel yozish — bir nechta oyna (PHASE 03.1)

`storage` hodisasi **atomarlikni kafolatlamaydi**: uch oynada bir
vaqtda amaliyot qo‘shilganda biri jim yo‘qolardi. Hozirgi mexanizm —
to‘rt qatlam:

| Qatlam | Nima qiladi |
|---|---|
| **Birlashtirish** (`mergeStates`) | diskdagi nusxa ustiga yozilmaydi — qo‘shiladi. Ro‘yxatlar `id` bo‘yicha, skalyar maydonlar «men o‘zgartirdimmi» bo‘yicha |
| **Qayta tekshirish** | yozgandan keyin diskdan qayta o‘qiladi; kimdir oradan yozgan bo‘lsa — yana birlashtirib yoziladi (4 martagacha) |
| **Muhr** (`birga_v1_w`) | `{i: oyna, n: raqam}` — **disk bilan BIRGA o‘qiladi**. `n` biznikidan katta bo‘lsa, ular bizning yozuvimizni ko‘rgan: o‘chirish qabul qilinadi. Aks holda — bir vaqtda yozish, hech narsa o‘chirilmaydi |
| **`MY_WRITES`** | har oyna O‘ZI yozgan yozuvlarni 8 soniya qo‘riqlaydi: boshqa nusxada ular yo‘q bo‘lsa — qaytariladi, eski nusxasi bilan ham almashtirilmaydi |

«Tuzatish» (`adoptDisk`) **Web Locks** ichida bajariladi
(`navigator.locks.request('birga_v1', …)`) — ikki oyna bir vaqtda
tiklashga urinmasin.

**Nega Web Locks ning o‘zi yetmaydi:** u asinxron, `save()` esa
yuzlab joydan sinxron chaqiriladi. Qulfni `save()` ichiga qo‘yish
butun ilovani asinxronga aylantirardi, shuning uchun qulf +
birlashtirish + qayta tekshirish birga ishlatildi.

**Konflikt qoidalari** (`49-parallel-yozish.mjs` qo‘riqlaydi):

- ikki oyna **har xil yozuv** qo‘shdi → ikkalasi ham qoladi;
- bir oyna **tahrirladi**, ikkinchisi eski nusxani yozdi → tahrir
  qoladi;
- boshqa oyna bizning holatimizni **ko‘rib** o‘chirgan bo‘lsa (muhr
  kattaroq) → o‘chirish qabul qilinadi;
- **ko‘rmagan** bo‘lsa (bir vaqtda yozish) → yozuv qaytariladi.

## Hisobotlar ekrani

`viewReports()` (marshrut `reports`). Tepasida **yagona davr filtri**,
ostida beshta ichki bo‘lim (`route.rt`, `state.settings.repTab` da saqlanadi):

| Bo‘lim | Funksiya | Nima bor |
|---|---|---|
| Umumiy | `repAll` | `nowCard()` + `combinedCard()` |
| Kassa | `repCash` | kirim/chiqim/sof, hisoblar kesimi, kunlik va oylik grafik |
| Ombor | `repStock` | prihod/sotuv/tannarx/FIFO foyda, qoldiq, turkumlar |
| Guruhlar | `repGroups` | ulush bo‘yicha davr, qarzlar, har guruh balansi |
| Kategoriyalar | `repCats` | xarajat ulushi (segbar), chiqim va kirim reytingi |

### Davr: oltita tanlov

`REP_PERIODS` — `today`, `yesterday`, `week`, `month`, `year`, `range`.
`repSel(ym)` har biri uchun `{per, p, label}` qaytaradi: `p` **satr** bo‘lsa
prefiks (`'2026-11'`, `'2026'`), **obyekt** bo‘lsa `{from, to}` — ikkala
chegara ham ichiga kiradi. `periodBar(per)` tugmalarni chizadi,
`dateShift(d, n)` UTC bo‘yicha kun qo‘shadi/ayiradi.

`week` = **oxirgi 7 kun** (bugun ichida), oyning boshi emas.

### Hozirgi holat va davriy aylanma ajratilgan

Bu qoidani buzmang: **pul qoldig‘i, ombor qoldig‘i va qarzlar** muayyan
vaqtdagi ko‘rsatkich — ular `nowCard()` da, alohida kartada va har safar
«davr filtriga bog‘liq emas» izohi bilan turadi. Davr ichidagi aylanma
(kirim, chiqim, sotuv, tannarx, foyda) esa alohida kartalarda.

`cashAll(p)` — kassadagi **haqiqiy** pul harakati: `cashOutside(p)` dan
farqi shuki, ombor harakatiga bog‘langan amaliyotlar ham kiradi, chunki
pul kassadan haqiqatan chiqqan. Bu hisobot hech narsa bilan
**qo‘shilmaydi**, shuning uchun ikki marta sanash xavfi yo‘q;
`combinedCard()` esa baribir `cashOutside()` ni ishlatadi.

### Ruxsat

`repStock()` birinchi ish qilib `canSeeStock(g)` ni tekshiradi va ruxsat
bo‘lmasa qulf ekranini qaytaradi. Dashboard ham, `nowCard()` ham
`omborCanSee()` dan o‘tadi — ya‘ni **hisobot orqali ham yopiq ombor
raqamlari sizmaydi** (`27-hisobotlar.mjs` shuni tekshiradi).

### Grafiklar — ikkitasi, ikkalasi ham aniq belgilangan

Hisobotlar ▸ Kassa da **ikkita** grafik bor va ularning davri boshqa-boshqa:

| Karta | Sinf | Davri | Nima |
|---|---|---|---|
| **Davr grafigi** | `.pchart` | tepadagi **filtrga bo‘ysunadi** | `periodChart(R, ym)` — ≤ 92 kun bo‘lsa kunlar, aks holda oylar |
| **Tarix · Oxirgi N oy** | `.hchart` | **mustaqil** (3/6/12 oy) | `monthChart(ym, n)`; mustaqilligi karta ostida yozilgan |

Ikkala grafik ham `cashSeries()` orqali **faqat `state.transactions`** dan
oziqlanadi — ya‘ni `cashAll()` bilan aynan bir xil manba. Avval grafik
guruh ulushini ham qo‘shardi, kartadagi «Kirim va chiqim» esa qo‘shmasdi:
bitta ekranda ikki xil raqam chiqardi. **Grafikka guruh ulushini
qo‘shmang** — u Kassa hisoboti, iqtisodiy natija emas.

`dayChartRange(from, to)` istalgan sana oralig‘i uchun ishlaydi; kun kam
bo‘lsa ustunlar kengayadi. `dayChart(ym)` — shunchaki o‘rab qo‘yilgan
chaqiruv. Kunlik grafikdan kun ochilsa, `viewDay()` dagi orqaga tugmasi
`reports` ga qaytaradi.

**92 kundan uzun oraliqda oylik ustunlarga o‘tiladi va chegaradagi oylar
TO‘LIQ sanalmaydi**: `cashSeries(keyOf, slots, from, to)` ga oraliq
beriladi, `monthChartList(months, from, to)` uni uzatadi. Aks holda
93 kunlik oraliqda birinchi va oxirgi oy butunlay qo‘shilib, grafik jami
kartadagi jamidan katta chiqardi. To‘liq emas oy izohida «(to‘liq emas)»
deb yoziladi. `32-uzun-davr.mjs` 93 / 180 / 365 kun va bir necha yillik
oraliqlarni tekshiradi.

**Boshlang‘ich surilish** — `scrollChartToDay()`: bugungi kun davr ichida
bo‘lsa o‘shanga, bo‘lmasa oxirgi amaliyot bo‘lgan kunga suriladi. Avval
shunchaki oxiriga surilib, oy oxiridagi bo‘sh kunlar ko‘rinardi.

**Kunlik hisobot (`viewDay`)** bosh raqam sifatida `cashAll({from:d,to:d})`
ni ko‘rsatadi — grafikdagi ustun bilan bir xil. Iqtisodiy ulush
(`dayTotals`) farq qilsa, alohida «Iqtisodiy ulush» kartasida chiqadi.

**Testda:** grafikni `#screen svg` bo‘yicha emas, `.pchart .chscroll svg`
yoki `.hchart .chart svg` ichidan qidiring — ekranda ikkita grafik bor,
ustiga kartalardagi (i) tugmalari ham SVG.

### Tor ekranda filtrlar

Davr filtri va ichki bo‘limlar gorizontal suriladi. Tuzilishi **aniq
shunday** bo‘lishi kerak:

```html
<div class="subwrap"><div class="hscroll"><div class="perbar">…</div></div></div>
```

Soya (`.subwrap::before/::after`) **surilmaydigan** o‘ramda turadi — agar
u scroller ichida bo‘lsa, kontent bilan birga surilib ketadi va chetda
ko‘rinmaydi. `wireScrollers()` har `render()` da ishlaydi: tanlangan
tugmani ko‘rinadigan joyga suradi va `more-l` / `more-r` sinflarini
qo‘yadi.

### Sinxronizatsiya holati

`syncChip()` endi faqat `cloudOn()` ga qaramaydi (u shunchaki
«avtorizatsiya bormi» degani edi va internet uzilganda ham «Sinxron» deb
turardi). `syncState()` to‘rt narsani tekshiradi:

1. `navigator.onLine` — **Internet yo‘q** (qizil)
2. `SYNC.busy` — **Sinxronlanmoqda** (sariq, pulsatsiya)
3. `SYNC.lastErr` — **Sinxron xatosi** (qizil, sababi `title` da)
4. `SYNC.lastOk` — **Sinxron** (+ 5 daqiqadan oshsa «· N daqiqa oldin»)

`loadGroups()` `syncStart` / `syncOk` / `syncErr` ni chaqiradi, `sbFail()`
ham xatoni yozib qo‘yadi. Oxirgi muvaffaqiyatli vaqt
`localStorage['birga_sync']` da saqlanadi. `online` / `offline` hodisalari
`render()` chaqiradi, ya‘ni holat darhol yangilanadi.

`syncStart()` **darhol `render()` qiladi** — aks holda «Sinxronlanmoqda»
holati hech qachon ekranga chiqmasdi (javob kelgandan keyingina chizilardi).
Parallel so‘rovda ikki marta chizmaslik uchun `if(SYNC.busy) return`.

Holat chizig‘i Asosiy, Hisobotlar **va Guruhlar** ekranlarida bor —
«⟳ Yangilash» tugmasi o‘sha yerda, natijasi ham o‘sha yerda ko‘rinishi
kerak.

**Testda:** `34-sinxron-xato.mjs` `addInitScript` bilan Supabase mijozining
dublyorini qo‘yadi (`window.__SB` orqali boshqariladi: `err`, `delay`,
`uid`). Shunda `loadGroups()` ning haqiqiy kodi ishlaydi va RLS xatosi,
parallel so‘rov hamda foydalanuvchi almashishi tekshiriladi.

## Birlashgan hisobot (Hisobotlar ▸ Umumiy)

`combinedCard(ym)` — Hisobotlar ▸ Umumiy bo‘limida. Davr tugmalari
sahifa tepasidagi yagona filtrda. Karta **ikkita aniq bo‘limga** bo‘lingan,
chunki aylanma bilan qarzni bir joyda ko‘rsatish chalkashtirardi:

**Aylanma (davr ichida)** — ombor sotuv/tannarx/foyda, ombordan tashqari
kassa, guruh ulushi, «Sof pul harakati» va **«Davr natijasi (foyda)»**.

**Aktiv va majburiyat (hozirgi holat)** — ombordagi tovar va qarzlar;
ular davr filtriga bog‘liq emas va shu izoh bilan turadi.

**Ikkita jami bor va ikkalasi ham ataylab:**

| Qator | Formula | Nega |
|---|---|---|
| **Umumiy natija** | `sotuv + ombordan tashqari sof + guruh bo‘yicha sof` | Egasi aynan shuni so‘ragan. Ichida aylanma ham, hozirgi qarz ham bor — «qancha pul harakatlandi va qancha qarz qoldi» degan savolga javob. **O‘zgartirilmadi**: 13- va 25-testlar shu raqamni qo‘riqlaydi |
| **Davr natijasi (foyda)** | `FIFO foyda + cashPure sofi + guruh ulush sofi` | Toza iqtisodiy natija: aylanma ham, qarz ham kirmaydi, hech narsa ikki marta sanalmaydi |

Eski formulani o‘zgartirmoqchi bo‘lsangiz, avval shu jadvalni o‘qing —
ikkalasi har xil savolga javob beradi.

- **Ombor** (joriy profilniki): sotuv, tannarx, FIFO foyda — tanlangan davr
  uchun; va **«Hozir ombordagi tovar»** (`stockTotal()`, davrga bog‘liq emas)
- **Ombordan tashqari** (`cashOutside`): shaxsiy kassadagi tushum/xarajat va
  ularning sofi
- **Guruh**: ulushingiz bo‘yicha tushum/xarajat (`groupMonthShares`), qarzlar
  (`meNetForGroup`) va ularning sofi — qarzlar **butun davr** uchun
- **Umumiy natija** = `S.sale + C.net + gDebt` — foydalanuvchi aynan shunday
  so‘radi. Uchta manbadan kamida **ikkitasi** bo‘lganda chiqadi (bittada u
  yuqoridagi qatorning takrori bo‘lib qolardi). **Sotuv — aylanma, foyda
  emas** (ichida tannarx bor), shuning uchun «Foyda (FIFO)» alohida qator
  bo‘lib turadi. Jamiga **faqat «Hozir ombordagi tovar» qo‘shilmaydi**

**`cashOutside()` ikki marta sanashdan saqlaydi:** «Kassaga ham yozilsin»
orqali ombor harakatiga bog‘langan amaliyotlar (`state.stock[].txId`) chiqarib
tashlanadi — ular ombor qismida allaqachon hisoblangan. `curStock()` emas,
aynan `state.stock`: `txId` faqat telefondagi harakatlarda bo‘ladi.

**«Hozir ombordagi tovar» jamiga qo‘shilmaydi** — u pul emas, tovar. Nima
qo‘shilgani va nima qo‘shilmagani karta ostidagi izohda yozilgan — formula
o‘zgarsa **izohni ham yangilang** (u lug‘atda kalit sifatida ham bor,
ikkalasi aynan bir xil bo‘lishi shart, aks holda tarjima mos tushmaydi).

**Nega ulush emas, qarz?** «Qarz» turidagi yozuvlarda pulni egasi beradi,
ulush esa butunlay boshqa a‘zoga yoziladi — ya‘ni `myShareIn()` 0 qaytaradi.
Jami avval `inc − exp` dan hisoblanardi va guruhda 568 263 so‘m turgani holda
**0** chiqardi. Shuning uchun jamiga `owedToMe − iOwe` qo‘shiladi. Tushum va
xarajat qatorlari qoldi, lekin jamiga kirmaydi — buni karta ostidagi izoh
aytib turadi.

### Davr: oy, yil yoki tanlangan sanalar

`repPeriod()` → `state.settings.repPeriod` (`today` | `yesterday` | `week` |
`month` | `year` | `range`), `data-act="repper"` tugmalari bilan almashadi. `'range'` da `repFrom`/`repTo`
ham saqlanadi; ularsiz `repPeriod()` **oyga qaytadi**, shuning uchun yarim
saqlangan holat ilovani buzmaydi. `repSel(ym)` davr qiymati va yorlig‘ini
bitta joydan beradi.

`monthStock(p)` va `groupMonthShares(p)` davrni `inPeriod(d, p)` orqali
tekshiradi: `p` **satr** bo‘lsa prefiks (`'2026-11'`, `'2026'`), **obyekt**
bo‘lsa `{from, to}` — ikkala chegara ham **ichiga kiradi**. Shuning uchun
bitta kod uchala davrga ham yaraydi va eski chaqiruvlar (`viewHome`,
`monthChart`) oy prefiksini berib ishlayveradi.

`openRangeModal()` — teskari berilgan sanalarni o‘zi almashtiradi.

Oy kesimini `fifo().perMove` beradi: u har bir rasxodning tannarxini saqlaydi,
shuning uchun davrni ajratish uchun qayta hisoblash shart emas.
`omborCanSee()` false bo‘lsa ombor qismi umuman hisoblanmaydi.

## Ombor hisobi — FIFO

`fifo(itemId)` harakatlarni **sana bo‘yicha** (sana teng bo‘lsa — kiritilish
tartibida) yurib chiqadi, partiyalar navbatini saqlaydi va qaytaradi:
`{cogs, sale, profit, leftValue, leftQty, short, perMove}`.

Qoldiq qiymati — qolgan partiyalar o‘z narxida. O‘rtacha narx **ishlatilmaydi**
(`avgInPrice` faqat ma‘lumot uchun ko‘rsatiladi).

## Grafika

- Inline SVG, kutubxonasiz. Ranglar: `--ch-in` (kirim) va `--ch-out` (chiqim)
- Bu ranglar **rang ko‘rligi bo‘yicha tekshirilgan** (deutan/protan/tritan
  ajralishi ΔE ≥ 8), yorug‘ va qorong‘i rejim uchun alohida qadamlar.
  **O‘zgartirsangiz qaytadan tekshiring** — odatdagi yashil/qizil juftlik
  bu testdan o‘tmaydi
- `monthChart(ym, n)` — oylik ustunlar; `dayChart(ym)` — kunlik, yon tomonga
  suriladi (`.chscroll`), qiymat o‘qi alohida SVG da (`.chaxis`)
- `barList(rows, cssVar)` — nomlangan gorizontal ustunlar; `cssVar` berilmasa
  ishoraga qarab rang (foyda/zarar)
- **Kategoriya ranglari** `--cat-1 … --cat-6` (yorug‘ va qorong‘i uchun
  alohida). `catColor(i)` ularni **tartib bo‘yicha** beradi, hash bo‘yicha
  emas — shunda eng katta ikki kategoriya hech qachon o‘xshash rangga
  tushmaydi. Hue ham, yorqinlik ham farq qiladi; `33-ixcham-ui.mjs`
  eng yaqin juftlik uchun ΔE ≥ 25 ni talab qiladi
- `balanceChart(g, net)` — guruh ekranidagi a‘zolar balansi: nol chizig‘idan
  **yuqorida yashil** (puli bor), **pastda qizil** (qarzdor). Ikkala tomon
  **bitta o‘lchovda** (`maxAbs`). Pastga o‘sadigan ustun uchun `colPathDown()`
  bor — `colPath()` ning teskarisi. A‘zo 2 tadan kam yoki hamma teng bo‘lsa
  grafik umuman chiqmaydi

## Xavfsizlik (PHASE 02)

To‘liq qoidalar `AGENTS.md` ▸ «7.1» da. Koddagi joylari:

| Funksiya / joy | Nima qiladi |
|---|---|
| `safeImgSrc(v)` | chek rasmi manbasini tozalaydi: faqat `data:image/<png\|jpeg\|gif\|webp>;base64,…` yoki `https://…`. Mos kelmasa **bo‘sh satr** |
| `esc(s)` | `& < > " '` — apostrof ham qochadi |
| `sText` / `sNum` / `sId` / `sDate` | serverdan kelgan **har bir maydon** shu yo‘ldan o‘tadi; noto‘g‘ri qator umuman tashlanadi |
| `randToken()` | `crypto.getRandomValues`, 32 belgi (~190 bit) |
| `inviteToken(m, cb)` | tokenni `invite_link` RPC dan so‘raydi; eski serverda qatordagi qiymatga qaytadi |
| `insertMemberRow(gid, name)` | `add_member` RPC bo‘lsa — token serverda yaratiladi; bo‘lmasa eski yo‘l |
| `isMissingFn(err)` | RPC xatosi «funksiya yo‘q» mi? Faqat shunda eski yo‘lga qaytiladi — ruxsat/tarmoq/timeout da **qaytilmaydi** |
| `ADDING` | a‘zo qo‘shish ikki marta bosilsa ham bir marta yaratiladi |
| `hasBadKeys(o)` | import da `__proto__` / `constructor` / `prototype` ni to‘sadi |
| `stateCounts` / `countsText` | ustiga yozishdan oldin «hozir / bo‘ladi» ogohlantirishi |
| `handleInviteHash()` | qolipga tushmagan `#invite=…` ni manzildan **tozalaydi**; `hashchange` ham tinglanadi |

**Chek rasmi — eng xavfli maydon.** U guruh orqali **serverdan** keladi,
ya‘ni uni boshqa a‘zo yozishi mumkin. Avval `src="'+e.receipt+'"` deb
yopishtirilardi: `x" onerror="…` yozilsa boshqa a‘zoning telefonida kod
ishlab, butun hamyoni va sessiya tokeni o‘g‘irlanardi. Endi **hamma joyda**
`esc(safeImgSrc(...))`, `openImage()` esa DOM orqali qo‘yadi.

**CSP** `<meta http-equiv>` da (GitHub Pages sarlavha qo‘sha olmaydi):
`connect-src` faqat o‘zimiz + Supabase + `cbu.uz`, `object-src`/`frame-src`
yopiq, `base-uri 'none'`. Ilova bitta faylda bo‘lgani uchun
`'unsafe-inline'` hozircha qoladi. **`frame-ancestors` meta da
ishlamaydi** — u server sarlavhasida kerak.

**Tashqi kutubxona** aniq versiyaga qotirilgan va **SRI** bilan:
`supabase-js@2.45.4` + `integrity="sha384-…"`. Versiyani o‘zgartirsangiz
hashni ham qaytadan hisoblang:

```bash
curl -s https://cdn.jsdelivr.net/npm/@supabase/supabase-js@<ver>/dist/umd/supabase.min.js \
  | openssl dgst -sha384 -binary | openssl base64 -A
```

**Serverdagi tuzatishlar `schema-02-security.sql` da — TAKLIF sifatida.**
U avtomatik ishlamaydi: foydalanuvchi zaxira olib, SQL Editor da o‘zi run
qiladi. Ilova **ikkala sxemada ham** ishlaydi (`invite_link` / `add_member`
RPC lari bo‘lmasa eski yo‘lga qaytadi).

| Fayl | Nima |
|---|---|
| `schema-02-security.sql` | migratsiya (taklif), **idempotent** |
| `schema-02-rollback-xavfsiz.sql` | qisman qaytarish — xavfsizlik QOLADI, avval shuni |
| `schema-02-rollback.sql` | to‘liq qaytarish — **zaifliklarni ham qaytaradi** |
| `tools/diagnostika.sql` | faqat o‘qiydi: eski ma‘lumotdagi nomuvofiqliklar |
| `MIGRATSIYA-REJA.md` | zaxira → bajarish → tekshiruv → ikki bosqichli rollback |
| `tools/csp-hash.py` | inline skriptlarning sha256 hashi; `--check` CI da |
| `CSP-REJA.md` | `unsafe-inline` dan voz kechish: baholash va PHASE 03 rejasi |
| `MIGRATSIYA-ANDROID.md` | PWA → Android ma‘lumot ko‘chirish rejasi |
| `BACKEND-KOCHIRISH.md` | backend ko‘chirish rejasi (Cloud → self-hosted / boshqa PostgreSQL) |
| `BACKEND-MIGRATION.md` | serverni almashtirish qo‘llanmasi: parol xeshlari, sessiyalar, cutover, rollback |
| `schema-03-indekslar.sql` | siyosat + indeks + `sync_probe()` **taklifi**, idempotent |
| `schema-03-rollback.sql` | 03.2 taklifini qaytarish (xavfsizlikka ta‘siri yo‘q) |
| `schema-03-delta.sql` | `change_log` + `group_rev` + `sync_rev()` + `sync_delta()` **taklifi**, `begin/commit` ichida, idempotent |
| `schema-03-delta-rollback.sql` | delta taklifini qaytarish — foydalanuvchi ma‘lumotiga **tegmaydi** |
| `schema-04-obuna.sql` | obuna, sinov, limit va AI hisoblagichlari **taklifi**, `begin/commit` ichida, idempotent |
| `schema-04-obuna-rollback.sql` | obuna taklifini qaytarish — hamyon/guruh/ombor ma‘lumotiga **tegmaydi** |
| `schema-04-2-billing.sql` | xarid tokenlari, obuna holatlari, RTDN navbati va `apply_sub_event()` **taklifi** |
| `schema-04-2-billing-rollback.sql` | billing taklifini qaytarish; `schema-04-obuna.sql` ni qayta run qilish kerak |
| `supabase/functions/verify-purchase/` | xaridni Google Play API orqali tekshirish (**joylashtirilmagan**) |
| `supabase/functions/rtdn/` | Play bildirishnomalari (**joylashtirilmagan**) |
| `tools/trafik.py` | trafik hisobi (takrorlanadigan; `FULL_EVERY` hisobga olingan) |
| `tools/probe-olchov.sh` | `sync_probe()` ↔ `sync_rev()` o‘lchovi (20k / 100k / 1M) |
| `tools/delta-olchov.sh` | delta tezligi va ANIQLIGI (20k qator, chek rasmi bilan) |
| `docs/MONETIZATION.md` | monetizatsiya va AI rejasi (**faqat hujjat**, kodda yo‘q) |
| `tools/backend/` | `zaxira.sh`, `tiklash.sh`, `hisob.sh`, `huquqlar.sql` |
| `tools/yuklama.sh`, `tools/yuklama/` | server yuklamasini o‘lchash (vaqtincha mahalliy bazada) |
| `tools/indeks-audit.sh` | `schema-03` ning oldin/keyin EXPLAIN ANALYZE auditi |
| `tools/chek-olchov.mjs` | chek rasmlari hajmi va trafigi (brauzerda o‘lchanadi) |

**Serverda nima qo‘riqlaydi (02.1):** `claim_token` ga qayta yozishni
ustun huquqi **va** trigger to‘sadi; `add_member()` / `invite_link()`
da `auth.uid()` va `coalesce(member_role(...),'')` tekshiriladi
(`NULL` bilan chetlab o‘tib bo‘lmaydi); `claim_member()` guruh
qatorini qulflaydi va `members(group_id,user_id)` noyob indeksi bor;
guruhlararo bog‘lanishni uchta trigger rad etadi; token
`gen_random_uuid()` × 2 dan (pgcrypto kerak emas — Supabase da u
`extensions` sxemasida turadi va `search_path` ga tushmaydi).

**`unsafe-inline` ni olib tashlash mumkinmi?** `script-src` uchun —
**ha**: inline skript atigi ikkita, `41-xavfsizlik.mjs` ularning
hashi bilan ilova ishga tushishini tekshiradi. Lekin ilova bitta
faylda va build yo‘q: `index.html` har o‘zgarganda hash o‘zgaradi,
eskirgan hash esa jonli ilovani **butunlay** ishlamay qo‘yadi
(GitHub Pages CI ni kutmay joylaydi). Shuning uchun u hozircha
yoqilmagan; to‘g‘ri yechim — Android/Play chiqishidan oldin JS ni
alohida `app.js` ga chiqarish, shunda `script-src 'self'` yetadi.
`style-src` uchun esa 200 ta `style="…"` atributi bor — ular avval
sinflarga ko‘chirilishi kerak.

## Oldin uchragan tuzoqlar

1. **`supabaseUrl` ga `/rest/v1/` qo‘shmaslik** — supabase-js yo‘lni o‘zi
   qo‘shadi. Baribir xato yozilsa, ilova `createClient` oldidan tozalaydi
2. **RLS jim to‘xtatadi** — ruxsat bo‘lmasa server xato qaytarmaydi, qatorni
   shunchaki o‘chirmaydi. Shuning uchun `deleteGroupCloud` va `removeMember`
   o‘chirgandan keyin **natijani tekshiradi** va aniq xabar beradi
3. **`navigator.clipboard.writeText` promise qaytaradi** — `try/catch` uni
   ushlamaydi. `copyText()` yordamchisidan foydalaning
4. **Bulut uzilganda `state.groups` tozalanadi** — testlarda Supabase CDN sini
   bloklang, aks holda natija beqaror bo‘ladi
5. **`.kv` qatorida yorliq bilan qiymat orasida bo‘sh joy yo‘q** — testda
   `\s*` bilan yozing. Shuningdek, karta ostidagi **izoh matni** ham ekranda
   bor: «Umumiy natija yo‘q» kabi tekshiruvni `#screen` matni bo‘yicha emas,
   aynan `.kv` qatori bo‘yicha qiling
6. Xato xabarlari foydalanuvchini **aniq ishga** yo‘naltirsin (masalan
   «Profil ▸ Serverni yangilash (SQL)»), fayl nomiga emas
7. **`loadGroups()` so‘roviga yangi jadval qo‘shsangiz, eski sxemani ham
   o‘ylang.** `stock_items` qo‘shilganda, SQL ni hali ishga tushirmagan
   foydalanuvchilarda butun guruhlar ishlamay qolgan edi (PGRST200). Hozir
   `sbHasStock` bayrog‘i bor: bunday xatoda so‘rov omborsiz qayta yuboriladi,
   foydalanuvchiga esa SQL ni yangilash kerakligi aytiladi

8. **`main` ni shoxga qo‘shishda `-X ours` emas, `-s ours` ishlating.**
   Bu repoda har PR `main` ga **squash** bilan qo‘shiladi, shuning uchun shox
   tarixi `main` niki bilan ajralib qoladi. `-X ours` faqat *to‘qnashgan*
   bo‘laklarni bizniki bilan hal qiladi — qolganini `main` dan oladi va
   sinalgan kodni eski holiga qaytarib qo‘yishi mumkin. Shunday bo‘lib, bir
   marta shart, bir marta esa hujjatdagi band qaytib kelgan (ikki nusxa
   bo‘lib qolgan). `-s ours` esa butun daraxtni bizniki qoldiradi — bu
   to‘g‘ri, chunki shoxda `main` da yo‘q narsa bo‘lmaydi.

   **Har safar ikkala tekshiruvni bajaring:**

   ```bash
   BEFORE=$(git rev-parse HEAD)
   git merge --no-edit -s ours origin/main
   git diff --stat $BEFORE HEAD        # BO'SH bo'lishi shart
   git diff --stat origin/main HEAD    # faqat o'zingiz qilgan o'zgarish
   ```

9. **Yangi ekran qo‘shsangiz, `go()` dagi `ym` ni unutmang.** `go()` marshrut
   obyektini butunlay almashtiradi, shuning uchun tanlangan oy yo‘qolardi:
   Asosiydan Hisobotlarga o‘tganda yana bugungi oy ochilardi. Hozir `go()`
   oldingi `route.ym` ni olib qoladi.

10. **Playwright `page.route` service worker so‘rovlarini tutmaydi.** SB_UID
    yamog‘ini qo‘llaydigan testda sahifani `serviceWorkers: 'block'` bilan
    oching — aks holda ikkinchi `reload` dan keyin SW index.html ni keshdan
    beradi, yamoq yo‘qoladi va test «ruxsat bor» holatiga tushib qoladi.

11. **Bitta raqamni ikki manbadan yig‘manG.** Guruh amaliyoti kassaga
    to‘liq summa bo‘lib tushadi, guruhda esa ulush bo‘lib qoladi. Ikkalasini
    qo‘shgan joy (dashboard, kategoriyalar, grafiklar, `dayTotals`) 400 000
    o‘rniga 500 000 ko‘rsatardi. «Pul oqimi — uchta alohida o‘lchov»
    bo‘limiga qarang.

12. **Grafik va uning ustidagi karta bitta funksiyadan oziqlansin.**
    Grafik guruh ulushini qo‘shib, karta qo‘shmay qolgan edi — bitta
    ekranda ikki xil raqam turardi. Endi ikkalasi ham `cashAll` /
    `cashSeries` dan.

13. **To‘liq sahifa skrinshotida fixed pastki menyu ma‘lumotni berkitadi.**
    `shots.mjs` suratga olishdan oldin `.tabbar` va `.fab-wrap` ni
    vaqtincha yashiradi, menyuning o‘zi esa `viewport/` papkasidagi
    haqiqiy telefon ko‘rinishida qoladi.

14. **Scroller ichidagi `::before/::after` kontent bilan suriladi.**
    Chetdagi soya surilmaydigan o‘ramga qo‘yiladi.

15. **Boot — eng xavfli joy.** Avval u yerda `seed()` chaqirilib `save()`
    qilinardi: yangi foydalanuvchida soxta pul paydo bo‘lardi, buzilgan
    JSON esa namuna bilan ALMASHTIRILARDI, `groupId` li tarixiy yozuvlar
    esa jim o‘chirilardi. Boot kodiga tegishdan oldin `AGENTS.md` ni
    o‘qing va `35-data-integrity.mjs` ni yuriting.

16. **`caches.keys()` ni filtrsiz tozalamang.** `github.io` da bir nechta
    ilova bitta originda yashaydi — prefikssiz tozalash boshqa ilovaning
    keshini o‘chiradi.

17. **`#modal` o‘zi 0 o‘lchamli o‘ram.** Ichidagi `.scrim` va `.sheet`
    `position:fixed`, shuning uchun Playwright da
    `locator('#modal').isHidden()` modal OCHIQ bo‘lganda ham `true`
    qaytaradi — ya‘ni «oyna ochilmadi» tekshiruvi yolg‘on o‘tib ketadi.
    `#modal .sheet` ni **sanang**: 0 — yopiq, 1 — ochiq.

18. **«Eski versiya» ni `origin/main` dan olmang.** 35- va 39-testlar
    haqiqiy yangilanishni sinaydi; `main` yangilangach «eski versiya»
    yangisiga aylanib, test o‘z-o‘zini tekshirib qolardi. SHA
    qotirilgan: `752abf1a111637bfd52e21287eb61e4dde6f10ef`. Testlar
    sayoz klonda uni `git fetch --depth=1 origin <sha>` bilan o‘zi
    olib keladi, workflow ham shuni oldindan qiladi.

19. **Serverdan kelgan satrni atributga yopishtirmang.** Chek rasmi —
    boshqa odam yozadigan maydon. `src="'+x+'"` → saqlanadigan XSS.
    `esc(safeImgSrc(x))` yoki DOM orqali.

20. **`document.hidden` va `document.visibilityState` — IKKI xossa.**
    Testda faqat `visibilityState` ni almashtirsangiz, ilovadagi
    `if(document.hidden) return` qo‘riqchisi o‘tib ketadi va bitta
    «tick» ikki marta hisoblanadi — so‘rov sonini o‘lchaydigan test
    yolg‘on natija beradi (`55-sinxron-tejash.mjs` dagi `tick()` ga
    qarang).

21. **`members` ning O‘Z RLS siyosatida `select ... from members`
    yozmang** — PostgreSQL «infinite recursion detected in policy»
    beradi. Ro‘yxat SECURITY DEFINER funksiyadan olinadi
    (`my_groups()`), u RLS ni chetlab o‘tadi va faqat `auth.uid()`
    ning guruhlarini qaytaradi.

22. **`... for all using (...)` siyosati SELECT ga HAM tegadi.**
    PostgreSQL siyosatlarni OR bilan qo‘shadi, ya‘ni yozish
    siyosatidagi `member_role()` har o‘qilgan qatorda chaqirilardi:
    20 000 amaliyotda to‘liq sinxron 158 ms dan 5,7 ms ga tushdi
    (`53-indeks-taklifi.mjs`). Yozish uchun INSERT / UPDATE / DELETE
    siyosatlarini alohida yozing.

23. **RLS narxini «RLS ni o‘chirib» o‘lchamang.** O‘chirilganda
    foydalanuvchi HAMMA guruhni ko‘radi va natija hajmi o‘zgaradi —
    o‘lchov hajm farqini «RLS narxi» deb ko‘rsatadi (bir marta
    4 052 ms va 139 ms chiqib, teskari xulosa bergan). Ikkala
    o‘lchovda ham **ayni o‘sha qatorlar** olinishi kerak: siyosat
    bilan va qo‘lda yozilgan bir xil `WHERE` bilan.

24. **`GROUPS` — bash ning O‘ZINING o‘zgaruvchisi** (guruh id lari),
    unga yozib bo‘lmaydi: `GROUPS=20` jim e‘tiborsiz qoldiriladi va
    `${GROUPS:-20}` `0` beradi (`tools/yuklama.sh` da «division by
    zero» shundan chiqqan). Skriptlarda boshqa nom ishlating.

25. **Yozish o‘lchovi jadvalni O‘STIRADI.** `pgbench` sekundiga
    minglab qator qo‘shadi, keyingi o‘lchovlar esa butunlay boshqa
    hajmda ishlab qoladi (delta so‘rovi 1,4 ms dan 243 ms ga
    «sekinlashgan» ko‘rinardi). Sinov qatorlari har o‘lchovdan keyin
    darhol olib tashlanadi.

26. **Sobit `waitForTimeout` bilan ekran almashishini kutmang.**
    `15-kalkulyator-foiz.mjs` da guruh ekrani hali chizilmaganda
    `#fab` bosilardi: bitta commit CI ning bir yurgizishida o‘tib,
    ikkinchisida yiqilgan. O‘sha ekranga XOS elementni kutib oling
    (guruh ekrani uchun `[data-act="gtab"]`).

    **Ekranni kutish ham YETMADI** (CI da yana ikki marta yiqildi):
    ilova boot dan keyin bir necha marta qayta chiziladi va
    `.fab-wrap` qisqa vaqt `hidden` bo‘lib turadi — Playwright esa
    ko‘rinishni KUTADI va 30 s dan keyin yiqiladi. Shunday
    beqaror joyda bosishni **DOM orqali** bering:
    `locator('#fab').evaluate(e => e.click())`. Tugmaning
    BORLIGINI alohida tekshiring, aks holda regressiya jim
    o‘tadi.

27. **Bitta hujjatda hash ni almashtirsangiz sahifa QAYTA
    YUKLANMAYDI.** `pg.goto(BASE+'/index.html#invite=…')` ikkinchi marta
    chaqirilsa brauzer faqat fragmentni almashtiradi va boot kodi
    ishlamaydi — test yolg‘on o‘tib ketadi. Har holatga boshqa manzil
    bering (`?x=1`, `?x=2`). Ilovada esa `hashchange` tinglanadi.

28. **PL/pgSQL `case` ning TANLANMAGAN shoxi ham tekshiriladi.**
    Triggerda `case tg_table_name when 'groups' then new.id
    else new.group_id end` yozilgan edi — `groups` jadvalida
    «record new has no field group_id» xatosi chiqdi, chunki
    PL/pgSQL maydonni **ishga tushirish paytida** hal qiladi.
    Yechim: `to_jsonb(new) ->> 'group_id'` — jsonb da yo‘q kalit
    shunchaki `null` beradi.

29. **`STABLE` funksiyada `create temp table` qilib bo‘lmaydi.**
    «CREATE TABLE is not allowed in a non-volatile function».
    `sync_delta()` da vaqtincha jadval o‘rniga **jsonb o‘zgaruvchi**
    va jadval nomi bo‘yicha `execute format('... %I ...', t)`
    ishlatilgan (jadval nomlari qotirilgan ro‘yxatdan — SQL
    inyeksiya yo‘q).

30. **Delta va to‘liq sinxron uchun IKKI xil mapper yozmang.**
    Shunday bo‘lsa bir xil qator ikki yo‘ldan har xil o‘qiladi va
    ma‘lumot jim «ajralib» ketadi. `rowToGroup`, `rowToEntry`,
    `rowToMove`, … — ikkisi ham shulardan o‘tadi.

31. **Testdagi server dublyori QAYTA YUKLANGANDA asl holatiga
    qaytadi.** `addInitScript` har navigatsiyada qayta ishlaydi,
    ya‘ni «a‘zolik bekor qilindi» holati yo‘qoladi va dublyor
    huquqni **qaytarib beradi** — test yolg‘on yiqiladi.
    `59-barqarorlik-03-3.mjs` dublyor konfiguratsiyasini
    `localStorage['__sbcfg']` dan ustiga o‘qiydi, shuning uchun
    holat qayta yuklanishdan keyin ham qoladi.

32. **Massiv `undefined` bo‘lsa ham javob TO‘LIQSIZ.** Qator
    tekshiruvida `if(rr[key] === undefined) continue;` turardi:
    server `entries` ni **umuman yubormasa** javob «to‘liq» deb
    qabul qilinardi va guruh amaliyotlari ekrandan yo‘qolardi
    (jim, xatosiz). Hozir `Array.isArray(rr[key])` bo‘lmasa —
    to‘liqsiz, kesh joyida qoladi (`59-barqarorlik-03-3.mjs` ▸ 3).

33. **`caches.match(req)` — HAMMA keshdan, BIRINCHI topilganini
    beradi.** Eski keshlar darhol o‘chirilgani uchun bu ko‘rinmasdi;
    «da‘vosiz» muddati (PHASE 03.3) qo‘shilgach yarim yangilanishda
    **PHASE 03 dan oldingi sahifa** qaytarilib qoldi (inline JS,
    `meta[name=birga-build]` yo‘q). Zaxira qobiq uchun
    `cachedShell()` ishlatiladi: joriy kesh birinchi, keyin teskari
    tartibda, va kesh faqat o‘z `app.<hash>.js`/`.css` fayllari ham
    shu keshda bo‘lsa yaroqli (`51-sw-tiklanish.mjs` ▸ 4b).

34. **`bigserial` qiymati COMMIT TARTIBIGA TENG EMAS.** Ikki
    tranzaksiya raqamni oladi, lekin teskari tartibda commit
    qilishi mumkin. Bitta global kursor bilan sinxronlashda bu
    yozuvni **butunlay yo‘qotadi** — reproduksiya
    `60-delta-izchillik.mjs` ▸ 1 da. Yechim: kursor guruh bo‘yicha
    + qulf `seq` dan oldin. «Jurnalga yozdim, demak tartib
    to‘g‘ri» degan taxminni hech qachon qilmang.

35. **Qulfni `seq` dan KEYIN olish yetmaydi.** 03.3 da
    `log_change()` avval `change_log` ga yozardi, keyin
    `group_rev` qulfini olardi. Ikkinchi yozuvchi kutardi —
    lekin `seq` ni **allaqachon olib qo‘ygan** bo‘lardi. Qulf
    har doim raqam olishdan **oldin**. Tekshirish yo‘li:
    kutayotgan yozuvchida `<jadval>_<ustun>_seq.last_value`
    o‘smasligi kerak.

36. **Kursorni ma‘lumotdan KEYIN o‘qimang.** Urug‘ to‘liq
    sinxrondan keyin o‘qilsa, oradagi o‘zgarish kursordan orqada
    qolib abadiy o‘tkazib yuboriladi. Har doim **oldin** o‘qing:
    ortiqcha qo‘llash zararsiz (`putRow()` id bo‘yicha
    almashtiradi), o‘tkazib yuborish esa tuzatib bo‘lmaydigan
    xato (`61-delta-urug.mjs` ▸ 1).

37. **Sikl ichida `idMap()` qurmang.** `markWrites()` da
    `for(id in B) if(!idMap(cur)[id])` yozilgan edi: har bir id
    uchun butun ro‘yxat bo‘yicha YANGI xarita qurilardi — O(n²).
    10 000 amaliyot + 20 000 ombor harakatida bitta `save()`
    **13 079 ms** ketardi; xarita sikldan tashqariga chiqarilgandan
    keyin **384 ms** (34 barobar). 25 000 yozuvda esa saqlash
    umuman tugamasdi. O‘lchov: `tests/logs/phase04/benchmark.md`,
    qo‘riqchi: `65-android-barqarorlik.mjs` ▸ 8.

38. **Diskni PARSE PAYTIDA o‘qimang.** Android da do‘kon SQLite,
    u esa ASINXRON ochiladi. Shuning uchun diskdan o‘qiydigan hamma
    ish `stateBoot()` ga yig‘ilgan va `ST.hydrate()` dan keyin
    ishlaydi (`appStart()`). Yangi modul darajasidagi
    `ST.get(...)` qo‘shsangiz, Android da u BO‘SH qiymat oladi.

39. **`hasStoredSession()` hydrate dan OLDIN chaqirilsa —
    foydalanuvchi guruhlarini yo‘qotadi.** Ko‘zgu hali bo‘sh,
    ya‘ni token YOTGANIDA ham «sessiya yo‘q» deb hisoblanadi va
    `signInAnon()` YANGI anonim hisob ochadi. Shuning uchun
    `sbReady` parse paytida emas, `appStart()` da (`sbStart()`)
    yaratiladi.

40. **Ilova ochilgandan keyin bir necha marta qayta chiziladi.**
    `ratesLoad`, `sbReady` va `syncChip` ketma-ket `render()`
    chaqiradi, har `render()` esa DOM ni almashtiradi. Playwright da
    darhol `#fab` ni bossangiz «element was detached, retrying»
    siklida 30 sekund kutib yiqiladi — ayniqsa katta ma‘lumotda.
    O‘lchashdan oldin TINCHLANISHINI kutib oling
    (`tools/bench-04.mjs` ▸ `settle()`).

41. **Android resurs XML ida izoh ichida `--` bo‘lmaydi.** aapt
    `The string "--" is not permitted within comments` deb butun
    build ni yiqitadi. `values/colors.xml` da `--brand` deb yozib
    shunday bo‘lgan.

42. **`addInitScript` xotiradagi holatni SAQLAMAYDI.** U har
    navigatsiyada QAYTA ishlaydi, lekin sahifa xotirasi yangi:
    `window.__D = window.__D || {}` qayta yuklangandan keyin
    **bo‘sh** bo‘ladi. Dublyorning «diski» qayta yuklanishdan
    keyin ham kerak bo‘lsa, urug‘ni `addInitScript(fn, arg)`
    ARGUMENTI bilan bering (`tools/bench-04.mjs`) yoki
    `localStorage` da saqlang (`63-sqlite-adapter.mjs`).

43. **Ekranga `tier === 'premium'` kabi shart YOZMANG.** Huquqqa
    tegadigan hamma joy `ENT.can()` / `ENT.limit()` dan o‘tadi —
    `BE` serverga, `ST` diskka tegganidek. Aks holda yangi tarif
    qo‘shilganda o‘ntalab joyni qidirish kerak bo‘ladi va bittasi
    unutilsa huquq sizib ketadi.

44. **TASDIQLANMAGAN chegara bilan amalni TO‘SMANG.** `TIERS_PENDING`
    turgan ekan `ENT.enforced()` — `false`, `ENT.blocked()` esa
    hech qachon `true` emas: raqamlar faqat KO‘RSATILADI. Tarif
    pasayganda ham birorta yozuv o‘chirilmaydi, yashirilmaydi va
    faqat o‘qishga o‘tkazilmaydi (`67-obuna.mjs` ▸ 5b va 12).

45. **Sinov muddatini TELEFON SOATIDAN hisoblamang.** `ENT.srvNow()`
    serverning oxirgi javobidagi vaqtga faqat O‘TGAN vaqtni
    qo‘shadi va manfiy qiymatni nolga tenglashtiradi. Shuning
    uchun soatni orqaga surish sinovni UZAYTIRMAYDI, oldinga
    surish esa uni ertaroq tugatadi — xavfsiz tomon
    (`67-obuna.mjs` ▸ 5).

46. **Yangi RPC qo‘shsangiz `BE.hasRpc()` ni tekshiring.**
    `ENT.refresh()` `sbStart()` dan chaqiriladi; backendda `rpc`
    bo‘lmasa (boshqa drayver, eski dublyor) chaqiruv **xato
    tashlaydi** va u `sbStart().catch()` ga tushib BUTUN
    autentifikatsiyani yiqitadi — guruhlar yuklanmay qoladi.
    Mahalliy yurgizishda 7 ta to‘plam shundan yiqilgan
    (`SB.rpc is not a function`). `probeAsk()` va `revAsk()` da bu
    tekshiruv avvaldan bor; yangi joyda ham qo‘ying va chaqiruvni
    `try/catch` bilan o‘rang.

47. **Mijozning javobiga ishonib tarif ochmang.** Play Billing
    ning `purchase()` javobi telefonda soxtalashtiriladi. Huquqni
    FAQAT server beradi: token `purchase_submit()` ga boradi,
    holat `pending` bo‘lib yoziladi, `verified` esa Edge Function
    Google Play Developer API dan javob olgandan keyingina
    `true` bo‘ladi. `ENT.paidTier()` to‘rtta shartni birga
    tekshiradi (`69-billing.mjs` ▸ 3).

48. **Muddatni faqat `Date.now()` dan hisoblamang.** Telefon
    soatini orqaga surish muddatni **to‘xtatib** turardi: o‘tgan
    vaqt doim 0 bo‘lardi. Endi `performance.now()` (monoton) ham
    o‘lchanadi va **kattarog‘i** olinadi. Monoton soat qurilma
    uyquda to‘xtashi mumkin, devor soati esa o‘zgartiriladi —
    ikkalasi birga ishonchli (`69-billing.mjs` ▸ 7).

49. **Xaridni ILOVADA acknowledge qilmang.** Play qoidasi:
    tasdiqlanmagan xarid uch kundan keyin avtomatik qaytariladi.
    Mijozda acknowledge qilinsa, TEKSHIRILMAGAN xarid «qabul
    qilingan» bo‘lib qolardi va pul qaytmasdi. Acknowledge faqat
    `verify-purchase` da, holat `active`/`grace` bo‘lganda.

50. **`[data-act="close-modal"]` IKKI elementga mos keladi.**
    `.scrim` (orqa fon) va `.close-x` (tugma) ikkalasida ham shu
    atribut bor. Playwright birinchisini — scrim ni — tanlaydi,
    uni esa `.sheet` to‘sib turadi, ya‘ni bosish 30 sekund kutib
    yiqiladi («subtree intercepts pointer events»). Modalni
    yopishda `#modal .close-x` ni ko‘rsating.

## Skrinshotlar — har bosqichda majburiy

Har bir PHASE bosqichida quyidagilar **shart**:

- O‘zgartirilgan **har bir ekrandan haqiqiy skrinshot** olinadi (qo‘lda
  chizilgan maket emas — brauzerda ishlayotgan ilovadan)
- Rasmlar **PNG** formatida, repoga qo‘shiladi va GitHub ga push qilinadi
- Joyi: `screenshots/phase01/`, `screenshots/phase02/` — har bosqich
  **o‘z papkasida**
- **Yorug‘ va qorong‘i rejim alohida** saqlanadi
  (`yorug/` va `qorongi/` ichki papkalari)
- **Uchta kenglikda**: 320 px (eng tor), 390 px (odatiy) va 460 px (eng keng).
  Fayl nomi `<kenglik>px-<raqam>-<ekran>.png`
- **To‘liq sahifa** skrinshotida fixed pastki menyu va + tugmasi vaqtincha
  yashiriladi (aks holda ular sahifa o‘rtasida ma‘lumotni berkitadi), va
  **alohida `viewport/` papkasida** haqiqiy telefon ko‘rinishi — menyu
  bilan, sahifa cho‘zilmagan holda — saqlanadi
- Dizayn tuzatilganda **oldingi va yangi variant ikkalasi ham** saqlanadi
  (`oldin-yangi/` — `oldin-*.png` va `yangi-*.png` juftligi)
- Skrinshotlarda **haqiqiy shaxsiy yoki moliyaviy ma‘lumot bo‘lmasin**:
  faqat o‘ylab topilgan test ma‘lumotlari (ismlar, summalar, guruh nomlari
  — hammasi shartli). Foydalanuvchining o‘z `localStorage` idan olingan
  nusxa **yaramaydi**
- Har bosqich yakunida **skrinshotlar, test natijalari va kod** birga
  push qilinadi
- Yakuniy hisobotda skrinshotlarning **GitHub havolalari** ham beriladi

Skrinshotlar `tests/shots.mjs` bilan olinadi — u test ma‘lumotini
`localStorage` ga joylaydi, mavzularni almashtirib har ekranni suratga oladi.
Ishga tushirish:

```bash
npx http-server -p 8099 -s .
cd tests && PHASE=phase01.1 node shots.mjs
# oldin/yangi juftligi uchun eski variantni alohida portda bering:
# OLD_URL=http://127.0.0.1:8097 PHASE=phase01.1 node shots.mjs
```

**Ikki bosqichni solishtirganda avval IKKALASINI ham siqing.** Yangi
rasmlar 24 bitli (~2 600 rang), repodagi eskilari esa PNG8 (~212
rang): kvantlash deyarli har bir pikselni bir pog‘ona siljitadi va
`compare -metric AE` **50–76 % «farq»** ko‘rsatadi. Bu dizayn
o‘zgarishi emas. Bir xil siqishdan o‘tkazgandan keyin PHASE 03.2 da
48 ta rasmning hammasi piksel-pikselgacha **teng** chiqdi.

Rasmlarni repoga qo‘shishdan oldin **siqing** (PNG8, 256 rang — uch barobar
kichrayadi, ko‘z bilan farqi bilinmaydi):

```bash
find screenshots/phaseNN -name '*.png' -print0 \
  | xargs -0 -I{} convert {} -strip -colors 256 -define png:compression-level=9 PNG8:{}
```

## Avtomatik testlar (CI)

`.github/workflows/tests.yml` — har push va har PR da ishlaydi:

1. `src/index.html` ichidagi JS sintaksisi
2. **`tests/boot-xavfsizligi.py`** — boot kodi qoidalari (`seed()` faqat
   demo yo‘lida va `isTestEnv()` ostida, `save()` da `bootIssue`
   qo‘riqchisi, `groupId` li yozuvlar o‘chirilmasligi, «namunaga
   qaytish» tugmasi qaytmasligi, `gcacheRead()` uidsiz keshni
   to‘sishi, faqat o‘qish rejimidagi click qo‘riqchisi va
   `GLOAD_APPLIED` tekshiruvi;
   shuningdek **MAJBURIY QOIDA 7–8**: `src/index.html` va `src/sw.js` da
   `localStorage.clear()`, `sessionStorage.clear()` va `indexedDB`
   bo‘lmasligi, `sw.js` foydalanuvchi storage iga tegmasligi va kesh
   tozalash `CACHE_PREFIX` bilan cheklanishi)
3. lug‘atda takroriy kalit bor-yo‘qligi
4. **`python3 tools/build.py --check`** — ildizdagi yig‘ilgan fayllar
   manbaga mos keladimi (qo‘lda tahrirlanmaganmi)
5. **`python3 tools/csp-hash.py --check`** — CSP qat‘iy, inline skript
   yoki `style="` qolmagan
6. Chromium da **69 ta** to‘plam (shundan `40-rls.mjs`,
   `44-migratsiya.mjs`, `52-backend-kochirish.mjs`,
   `53-indeks-taklifi.mjs`, `56-delta-server.mjs`,
   `58-sql-xavfsizligi.mjs`, `60-delta-izchillik.mjs` va
   `66-obuna-server.mjs` va `68-billing-server.mjs` —
   `services: postgres` dagi **vaqtincha** bazada; production ga
   ulanmaydi. `60` ikkita PARALLEL ulanish ochadi — `pgconn.mjs`)

Natija `test-output` artefaktida. 35-test eski versiyani `origin/main`
dan oladi, shuning uchun workflow avval `git fetch --depth=1 origin main`
qiladi.

**Joylash qo‘riqchisi** — `JOYLASH-QORIQCHI.md`. Hozir GitHub Pages
klassik rejimda, ya‘ni test natijasini **kutmaydi**. Tayyor workflow
`.github/workflows/joylash.yml.namuna` da turadi (`.yml` emas, ya‘ni
ishga tushmaydi); yoqish uchun foydalanuvchi faylni qayta nomlaydi va
Settings ▸ Pages ▸ Source ni «GitHub Actions» ga o‘tkazadi. Biz
production sozlamalariga **tegmaymiz**.

Oxirgi mahalliy yurgizish loglari `tests/logs/` da saqlanadi
(`00-xulosa.txt` — qisqacha jadval). Xulosani `tools/test-log.py`
yasaydi: u `run.sh` chiqishini to‘plamlarga bo‘ladi va **aynan
`HAMMASI O‘TDI`** satriga qarab hisoblaydi — shuning uchun har bir
to‘plam oxirida shu satr bo‘lishi shart (`01-ombor.mjs` avval
boshqacha yozardi va xulosada «yiqilgan» ko‘rinardi).

## Ishni tekshirish

```bash
python3 tools/build.py          # avval YIG'ING — server ildizdan beradi
npx http-server -p 8099 -s .
cd tests && npm install && ./run.sh
```

Kod o‘zgarganda **testni ham yangilang**. Yangi imkoniyat qo‘shilsa — unga
test yozing; `tests/README.md` da qoidalar bor.

Sintaksisni tez tekshirish (manbada HTML ichida JS bo‘lgani uchun):

```bash
python3 - <<'PY'
import io,re
s=io.open('src/index.html',encoding='utf-8').read()
p=re.findall(r'<script(?![^>]*src=)[^>]*>(.*?)</script>', s, re.S)
io.open('/tmp/app.js','w',encoding='utf-8').write('\n;\n'.join(p))
PY
node --check /tmp/app.js
```

## Joylash

`main` ga push → GitHub Pages bir-ikki daqiqada yangilaydi.
`schema.sql` o‘zgarsa, foydalanuvchi uni Supabase ▸ SQL Editor da qo‘lda
run qilishi kerak — ilovada shu uchun **Profil ▸ «Serverni yangilash (SQL)»**
tugmasi bor.
