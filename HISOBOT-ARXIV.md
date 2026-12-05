# HISOBOT ARXIVI — PHASE 02, 02.1 va 03

> Bu bo‘limlar PR #47 ning tanasidan ko‘chirildi: PR tanasi GitHub ning
> 65 536 belgilik chegarasiga sig‘may qoldi. Matn **o‘zgartirilmagan** —
> aynan o‘sha paytda yozilgani.
>
> Keyingi bosqichlarning hisobotlari: [`HISOBOT-03.2.md`](HISOBOT-03.2.md),
> [`HISOBOT-03.3.md`](HISOBOT-03.3.md), [`HISOBOT-03.4.md`](HISOBOT-03.4.md).

---

## PHASE 02 — xavfsizlik (310ae7f)

**43 to'plam / 1224 tekshiruv.** Production Supabase bazasiga tegilmadi:
RLS testi har safar **vaqtincha mahalliy baza** yaratadi, brauzer
testlarida esa dublyor ishlatiladi.

### Aniqlangan va tuzatilgan zaifliklar

| Daraja | Zaiflik | Tuzatish | Testi |
|---|---|---|---|
| **Critical** | **Saqlanadigan XSS** — chek rasmi `src="'+e.receipt+'"` ga yopishtirilardi. Guruh tahrirlovchisi `x" onerror="…` yozsa, har bir a'zoning brauzerida kod ishlab, `birga_v1` (butun hamyon) va Supabase sessiya tokeni o'g'irlanardi | `safeImgSrc()` + `esc()` hamma joyda, `openImage()` DOM orqali; `esc()` apostrofni ham qochiradi | `41` (4 xil yuk) |
| **High** | **Huquq oshirish** — `members.claim_token` guruhdagi hammaga ko'rinardi; ko'ruvchi egallanmagan «tahrirlovchi» o'rnini egallab olardi | token `member_invites` ga ko'chdi (faqat ega ko'radi); mijoz `invite_link` RPC dan so'raydi | `40` (zaiflik ko'rsatiladi, keyin yopilgani isbotlanadi) |
| **High** | **Ruxsat tekshiruvini NULL bilan chetlab o'tish** — `member_role(g) not in (…)` a'zo bo'lmagan odamda `NULL` qaytaradi, `if NULL then` ishlamaydi: `add_member()` va `invite_link()` begonaga ham ochiq edi | `auth.uid() is null` + `coalesce(member_role(g),'')` | `40` |
| **High** | Taklif tokeni `Math.random()` dan — oldindan hisoblab topsa bo'lardi | `crypto.getRandomValues`, 32 belgi (~190 bit) | `41` (statik) |
| **Medium** | `claim_member()` da autentifikatsiya shart emasdi (anonim urinish taklifni «yoqib» yuborardi) va parallel so'rovlar atomar emasdi | `auth.uid()` majburiy, qator `for update` bilan qulflanadi, natija tekshiriladi | `40` |
| **Medium** | `SECURITY DEFINER` funksiyalar `PUBLIC` ga ochiq edi (Postgres standarti) | yettala funksiyadan `revoke`, keyin minimal `grant` | `40` |
| **Medium** | `member_role()` bir odamda ikki qator bo'lsa **tasodifiy** rol qaytarardi | eng yuqori rol | `40` |
| **Medium** | CSP yo'q edi; tashqi kutubxonada SRI yo'q edi | `meta` CSP (connect-src cheklangan, object/frame none, base-uri none) + `integrity="sha384-…"` | `41` |
| **Medium** | Server javobi tekshirilmay ishlatilardi | har maydon `sText`/`sNum`/`sId`/`sDate` dan, rasm `safeImgSrc()` dan | `41`, `43` |
| **Medium** | Import `__proto__` ni bloklamasdi, ogohlantirmasdi, xatoda holat yarim almashardi | tekshir → ikki bosqichli ogohlantirish → diskka yoz → keyin xotira | `42` |
| **Medium** | `can_stock` serverdan **umuman o'qilmasdi** — ilova uni doim «yo'q» deb bilardi | `loadGroups()` da o'qiladi va tekshiriladi | `43` |
| **Low** | Yaroqsiz `#invite=…` manzilda qolardi; ilova ochiq turganda havola ishlamasdi | tozalanadi + `hashchange` tinglanadi | `41` |

### Qolgan xavflar

| Daraja | Nima | Nega hozircha shunday |
|---|---|---|
| Medium | `script-src 'unsafe-inline'` | Inline skript ikkita, hash bilan ilova ishlashi **test bilan isbotlangan** (`41`). Lekin build yo'q: `index.html` har o'zgarganda hash o'zgaradi, eskirgani esa jonli ilovani butunlay o'chiradi (GitHub Pages CI ni kutmaydi). To'g'ri yechim — JS ni `app.js` ga chiqarish. Vosita: [`tools/csp-hash.py`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/csp-hash.py), CI da `--check` |
| Medium | `style-src 'unsafe-inline'` | 200 ta `style="…"` atributi — avval sinflarga ko'chirish kerak |
| Low | `frame-ancestors` | `meta` da ishlamaydi, server sarlavhasi kerak (GitHub Pages bermaydi) |
| Low | `invite_preview()` tezligi cheklanmagan | token 190 bit, taxmin qilish amalda imkonsiz; rate limit Supabase tomonida |
| — | PIN / grafik kalit | Bu **qurilma qulfi**, shifr emas — ma'lumot baribir brauzer xotirasida. Hujjatda shunday yozilgan, chalkashtirilmadi |

### Serverdagi o'zgarishlar — ALOHIDA TAKLIF, ishga tushirilmadi

| Fayl | Nima |
|---|---|
| [`schema-02-security.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/schema-02-security.sql) | migratsiya |
| [`schema-02-rollback.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/schema-02-rollback.sql) | ortga qaytarish (moliyaviy ma'lumotga tegmaydi) |
| [`MIGRATSIYA-REJA.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/MIGRATSIYA-REJA.md) | zaxira (`pg_dump` + sonlar) → bajarish → tekshiruv → rollback |

`40-rls.mjs` migratsiyadan **oldin va keyin** entries / settlements /
stock_moves / stock_items / members / groups bo'yicha ID, summa va
sonlarni bittama-bitta solishtiradi — rollbackdan keyin ham. Ilova
**ikkala sxemada ham** ishlaydi.

### O'zgartirilgan fayllar

`index.html`, `schema-02-security.sql` (yangi), `schema-02-rollback.sql`
(yangi), `MIGRATSIYA-REJA.md` (yangi), `MIGRATSIYA-ANDROID.md` (yangi),
`tools/csp-hash.py` (yangi), `tests/40-rls.mjs` · `41-xavfsizlik.mjs` ·
`42-zaxira.mjs` · `43-ombor-huquqi.mjs` (yangi), `tests/rls/` (yangi),
`tests/boot-xavfsizligi.py`, `tests/shots.mjs`, `.github/workflows/tests.yml`,
`AGENTS.md`, `CLAUDE.md`, `tests/README.md`.

### Skrinshotlar — [`screenshots/phase02/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/README.md)

Zaiflik ekranda: [01.4 — buzilgan rasm belgisi](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/oldin-yangi/oldin-chek-zararli-yorug.png)
· [02 — oddiy avatar](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/oldin-yangi/yangi-chek-zararli-yorug.png).
Holatlar: [xavfsiz chek](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/holatlar/01-chek-xavfsiz-yorug.png)
· [zararli chek](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/holatlar/02-chek-zararli-yorug.png).
Matritsa: [`yorug/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/yorug) · [`qorongi/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/qorongi)
· [`viewport/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02/viewport).
Loglar: [`tests/logs/phase02/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase02/00-xulosa.txt).

---

## PHASE 02.1 — production xavfsizlik tayyorligi (87c4545)

**45 to'plam / 1291 tekshiruv.** Production Supabase bazasiga tegilmadi;
migratsiya **ishga tushirilmadi**.

| # | Audit bandi | Topilgani va tuzatish |
|---|---|---|
| 1 | Taklif tokenlari | **Migratsiyadan keyin ham** eski ilova yoki API `members.claim_token` ga yangi token yoza olardi — zaiflik qaytardi. Endi ustun huquqi (`revoke insert/update (claim_token)`) **va** trigger. Mijozda `isMissingFn()`: faqat `PGRST202`/`42883` da eski yo'l; permission denied, timeout, tarmoqda — xato ko'rsatiladi. `ADDING` qo'riqchisi takroriy so'rovni to'sadi |
| 2 | RPC ruxsatlari | Supabase `alter default privileges` orqali **anon/authenticated** ga ham EXECUTE beradi — `revoke from public` yetmasdi. Uchalasidan revoke, keyin minimal grant. Test `has_function_privilege()` bilan har bir rolni tekshiradi; mahalliy muhit Supabase modelini takrorlaydi |
| 3 | Guruhlararo izolyatsiya | `entries.paid_by`, `entries.splits`, `settlements.from/to_member`, `stock_moves.item_id` — begona obyekt rad etiladi (uchta trigger, faqat yangi yozuvga). Eski yozuvlar **o'zgartirilmaydi**: [`tools/diagnostika.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/diagnostika.sql) faqat hisobot |
| 4 | PostgreSQL / Supabase | `gen_random_bytes` Supabase da **topilmasdi** (pgcrypto `extensions` sxemasida, `search_path` ga tushmaydi) → token `gen_random_uuid()` × 2 dan, 244 bit. Hamma SECURITY DEFINER da `search_path = public, pg_temp`. Parallel qabul: guruh qatori qulflanadi + `members(group_id,user_id)` noyob indeksi (mavjud takrorlar **o'chirilmaydi**, indeks yaratilmay ogohlantiriladi) |
| 5 | CSP `unsafe-inline` | [`CSP-REJA.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/CSP-REJA.md): 2 inline skript, 200 ta `style="…"`; qat'iy CSP bilan ilova ishlashi test bilan isbotlangan. **Yoqilmadi** — build yo'q, GitHub Pages CI ni kutmaydi, eskirgan hash ilovani butunlay o'chiradi, HTML/JS versiyalari mos kelmasligi mumkin. PHASE 03 rejasi: versiyali `app.<hash>.js` + SW + mos kelish testi. Xavf ochiq yozilgan |
| 6 | Migratsiya va rollback | Migratsiya **idempotent**. Ikki bosqichli rollback: [`schema-02-rollback-xavfsiz.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/schema-02-rollback-xavfsiz.sql) (cheklovlarni oladi, xavfsizlikni qoldiradi) va to'liq variant — **u zaifliklarni qaytaradi**, fayl boshida ham, rejada ham ogohlantirilgan |
| 7 | Yakuniy natija | 43 → **45 to'plam**, hammasi saqlandi; CI yashil; loglar, skrinshotlar va hujjatlar yuklandi |

### Yangi testlar

| Test | Nima |
|---|---|
| [`44-migratsiya.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/44-migratsiya.mjs) | canonical JSON hash **migratsiya → qayta migratsiya → xavfsiz rollback → to'liq rollback → yana migratsiya** zanjirida o'zgarmaydi; pgcrypto `extensions` da; eski va yangi ilova xulqi (31 tekshiruv) |
| [`45-rpc-fallback.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/45-rpc-fallback.mjs) | «funksiya yo'q» → eski yo'l; permission denied / tarmoq / timeout → **qaytmaydi**; uch marta bosish → bitta a'zo; taklif havolasi serverdan (17) |
| [`40-rls.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/40-rls.mjs) | 72 → **100 tekshiruv**: `claim_token` yozib bo'lmasligi, guruhlararo izolyatsiya, takroriy a'zolik, `has_function_privilege` matritsasi, PUBLIC ACL |

`tests/boot-xavfsizligi.py` ga olti statik qo'riqchi qo'shildi —
regressiya qo'yib sinaldi.

### Skrinshotlar — [`screenshots/phase02.1/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02.1/README.md)

Interfeys o'zgarmadi va buning **o'lchangan dalili** bor: oltala
oldin/yangi juftligining sha256 hashi aynan teng
([asosiy ekran](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02.1/oldin-yangi/yangi-asosiy-yorug.png)).
Matritsa: [`yorug/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02.1/yorug) ·
[`qorongi/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02.1/qorongi) ·
[`viewport/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase02.1/viewport).
Loglar: [`tests/logs/phase02.1/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase02.1/00-xulosa.txt).

Main ga merge qilinmadi. PHASE 02 ga o'tilmadi.

---

---

## PHASE 03 — unumdorlik, barqarorlik va production tayyorligi (3079684)

**48 to'plam / 1388 tekshiruv — hammasi o'tdi.** Production Supabase
bazasiga tegilmadi, SQL migratsiyasi ishga tushirilmadi, production
sozlamalari o'zgartirilmadi, `main` ga merge qilinmadi.

### 1. Arxitektura: manba va yig'ilgan fayl ajraldi

Ilova endi **`src/index.html`** da yoziladi, [`tools/build.py`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/build.py)
esa ildizga yig'adi: `index.html` + **`app.<hash>.js`** + **`app.<hash>.css`** + `sw.js`.
Hash **CSS va JS dan birga** olinadi, ya'ni HTML/CSS/JS **hech qachon**
aralashib ketmaydi. Qo'shimcha qo'riqchi ilovada:
`meta[name=birga-build]` ↔ `window.BIRGA_BUILD` mos kelmasa sahifa bir
marta qayta yuklanadi. CI da `build.py --check` yig'ilgani manbaga mos
kelishini tekshiradi.

localStorage kalitlari, origin va SW kesh prefiksi **o'zgarmadi**.

### 2. Qat'iy CSP — `unsafe-inline` ikkala direktivadan ham olindi

```
script-src 'self' https://cdn.jsdelivr.net
style-src  'self' https://fonts.googleapis.com
```

Inline skript **0 ta**, inline `<style>` **0 ta**, `style="…"`
atributi yig'ilgan faylda **0 ta**. 200 ta inline atributni sinflarga
ko'chirish yuzlab joyda ko'rinishni buzishi mumkin edi, shuning uchun
boshqa yo'l tanlandi: yig'ishda ` style="` → ` data-sv="`, ilovadagi
`applyStyles()` esa qiymatni **CSSOM orqali** qo'yadi — CSP CSSOM ni
to'smaydi va natija inline style bilan **aynan bir xil**.

> **O'lchangan dalil:** CSP dan oldingi va keyingi build dan olingan
> **48 ta skrinshot bayt-baytigacha bir xil**.

[`CSP-REJA.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/CSP-REJA.md) «bajarildi» holatiga o'tdi.

### 3. Unumdorlik — [to'liq jadval](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03/tezlik-solishtirish.md)

Amaliyotlar ekrani 25 000 yozuvda **200 203 DOM elementi** yasab
2,5 sekund chizilardi. Endi 300 tadan chiziladi («Yana ko'rsatish»):

| 25 000 amaliyot | oldin | keyin |
|---|---:|---:|
| Amaliyotlar ekrani | 2 500 ms | **117 ms** (−95 %) |
| DOM elementlari | 200 203 | **2 522** (−99 %) |
| Ombor (FIFO) | 579 ms | **240 ms** (−59 %) |
| Dashboard | 239 ms | **185 ms** |
| Birinchi ochilish | 560 ms | **535 ms** |
| Xotira (GC dan keyin) | 22,7 MB | 22,8 MB |

**Aniqlikdan voz kechilmadi:** jami, grafik va dashboard raqamlari
avvalgidek **to'liq** ro'yxatdan hisoblanadi —
[`47-uzun-royxat.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/47-uzun-royxat.mjs) buni har safar
tekshiradi.

**Topilgan cheklov:** `localStorage` ≈ 5 MB, ya'ni **50 000 amaliyot
sig'maydi** (amaliy chegara ≈ 25 000–30 000). Bu hal qilinmagan
muammo emas, **chegara**: unga yetganda ma'lumot jim yo'qolmaydi
(pastda, 5-band). Yechim — SQLite, u Android bosqichining ishi.

### 4. Noto'g'ri moliyaviy qiymat endi jim ravishda 0 ga aylanmaydi

`sNum()` serverdan kelgan o'qilmaydigan summani **0** qilardi: buzilgan
amaliyot ekranda «0 so'm» bo'lib ko'rinardi va guruh balansi sababsiz
boshqacha chiqardi. Endi `sMoney()` `null` qaytaradi, `mapRows()`
bunday yozuvni **ro'yxatga kiritmaydi** va **sanaydi**; `badRowsNote()`
nechtasi o'qilmaganini ochiq yozadi. Yozuvning o'zi **serverda joyida
qoladi** — biz tuzatmaymiz va o'chirmaymiz. Amaliyotning birorta ulushi
o'qilmasa butun amaliyot chiqariladi: yarim ulush balansni battar
buzardi. ([skrinshot](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/holatlar/06-oqilmagan-yozuv-yorug.png))

### 5. Saqlanmagan amal «saqlandi» deb KO'RINMAYDI

Xotira to'lganda `save()` jim o'tib ketardi (ogohlantirish ham faqat
bir marta chiqardi): ekranda yangi amaliyot turardi, diskda esa yo'q —
foydalanuvchi ishini bajarilgan deb o'ylab ketardi. Endi `saveFail()`
holatni **diskdagi nusxadan qayta o'qiydi**, `saveBanner()` sababini
yozib turadi. ([skrinshot](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/holatlar/05-xotira-toldi-yorug.png) —
450 000 lik amal ro'yxatda yo'q.)

### 6. Bir nechta oyna

Har oynaning o'z `state` i bor va har amal darhol diskka yoziladi —
ikkinchi oyna eski holatni ushlab turgan bo'lsa, keyingi yozishda
birinchisining amalini **bosib ketardi**. Endi `storage` hodisasi
tinglanadi. Test: ikki oynada ikki amal — **ikkisi ham saqlandi**.

### 7. Service worker: yarim yangilanish berilmaydi

Yangi `index.html` keldi, lekin `app.<hash>.js` hali kelmagan bo'lsa
(tarmoq yangilanish o'rtasida uzildi yoki joylash yarim bo'ldi),
sahifa JS siz **bo'm-bo'sh** ochilardi. Endi SW avval juftlikni to'liq
olib keladi; kelmasa — keshdagi **eski, ishlaydigan** HTML beriladi.
`install` ham xatoni yutmaydi.
[`39-sw-yangilanish.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/39-sw-yangilanish.mjs) shu holatni
sinaydi va canonical hash ni **yarim yangilanishdan keyin ham**
solishtiradi.

### 8. SQL — yakuniy tayyorlik

| | Natija |
|---|---|
| Eski ilova + yangi SQL | ✅ a'zo yaratiladi, faqat `claim_token` tozalanadi; eski havolalar ishlayveradi |
| Yangi ilova + eski SQL | ✅ server `42883` qaytaradi → ilova **faqat shunda** eski yo'lga qaytadi |
| Yangi ilova + yangi SQL | ✅ token serverda, `add_member` to'liq qator qaytaradi |

**Tuzatilgan xavf:** `add_member` muvaffaqiyatli ishlab, javobi bo'sh
qaytsa, kod `direct()` ga tushib a'zoni **ikkinchi marta** yozardi.
Endi qayta insert qilinmaydi. `invite_link` ham bo'sh javobda eski
(bo'sh) ustunga qaytmaydi.

**Diagnostika** endi [`MIGRATSIYA-REJA.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/MIGRATSIYA-REJA.md) da
**migratsiyadan oldingi majburiy qadam** (1.5), takroriy so'rov himoyasi
alohida jadval bo'lib yozildi.

### 9. Joylash qo'riqchisi — tayyor, lekin YOQILMAGAN

Hozir GitHub Pages test natijasini **kutmaydi**. Tayyor workflow
[`joylash.yml.namuna`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/.github/workflows/joylash.yml.namuna) da
turadi (`.yml` emas, ya'ni ishga tushmaydi); yoqish tartibi
[`JOYLASH-QORIQCHI.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/JOYLASH-QORIQCHI.md) da. Yoqish
**production sozlamasini** o'zgartirishni talab qiladi — qarorni
foydalanuvchi o'zi qabul qiladi.

### 10. Android — faqat REJA

[`ANDROID-CAPACITOR-REJA.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/ANDROID-CAPACITOR-REJA.md): origin
almashishi va shundan kelib chiqadigan bo'sh `localStorage`, WebView
saqlash farqlari, Supabase sessiyasi, oflayn, orqaga tugmasi, safe
area, native biometrika (WebAuthn WebView da ishlamaydi), fayl
eksport/import (`download` WebView da ishlamaydi), Android versiyalari
va `allowBackup=false`. **Loyiha yaratilmadi**, `npx cap add` ishga
tushirilmadi.

### Yangi testlar

| Test | Nima |
|---|---|
| [`46-qiymat-validatsiya.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/46-qiymat-validatsiya.mjs) | Supabase dublyori 7 ta buzuq yozuv qaytaradi; ilova faqat to'g'risini ko'rsatadi, hech qayerda «0 so'm» yo'q (21) |
| [`47-uzun-royxat.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/47-uzun-royxat.mjs) | 300 tadan chiziladi, grafik esa **600 qatorni** hisoblaydi; filtr almashsa chegara boshidan (16) |
| [`48-barqarorlik.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/48-barqarorlik.mjs) | xotira to'lishi, ikki oyna, 999 999 999 999 so'm, tarmoqning 12 marta uzilishi, 200 render (21) |
| `39`, `44`, `45` | yarim yangilanish; ilova ↔ SQL matritsasi; bo'sh RPC javobi |

### Skrinshotlar va loglar

[`screenshots/phase03/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/README.md) —
[uzun ro'yxat](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/viewport/04-uzun-royxat-yorug.png) ·
[xotira to'ldi](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/holatlar/05-xotira-toldi-yorug.png) ·
[o'qilmagan yozuv](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/holatlar/06-oqilmagan-yozuv-yorug.png) ·
[`yorug/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/yorug) ·
[`qorongi/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/qorongi) ·
[`viewport/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03/viewport).

Loglar: [`tests/logs/phase03/00-xulosa.txt`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03/00-xulosa.txt) ·
[tezlik oldin](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03/tezlik-oldin.md) ·
[tezlik keyin](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03/tezlik-keyin.md) ·
[solishtirish](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03/tezlik-solishtirish.md).

Main ga merge qilinmadi. Production bazasiga tegilmadi. PHASE 04 ga
o'tilmadi.

---
