# HISOBOT — BACKEND PORTABILITY va PHASE 03.2

> Bu fayl PR #47 ning tanasidan ko'chirildi: PR tanasi GitHub ning
> 65 536 belgilik chegarasiga sig'may qoldi. Oldingi bosqichlarning
> hisoboti PR da qoldi, bu ikkisi esa shu yerda.

## BACKEND PORTABILITY — serverga bog‘liqlikni kamaytirish

Supabase Free tarifida qolamiz, lekin **serverga tegadigan hamma
chaqiruv bitta qatlamdan** o‘tadi va ertaga boshqa PostgreSQL ga
ko‘chirish mumkin bo‘ladi.

### 1. Backend adapter (`BE`)

| Guruh | Amallar |
|---|---|
| Ulanish | `init()`, `live()`, `configured()`, `kind()`, `url()`, `hasRpc()` |
| Hisob | `session()`, `signInAnon()`, `signIn()`, `linkEmail()`, `signOut()`, `resetPassword()`, `onAuth()` |
| Ma‘lumot | `list()`, `add()`, `edit()`, `drop()` |
| RPC | `rpc(nom, args)` |
| Jonli | `watch()`, `unwatch()` |

Ilovaning qolgan qismi `SB` (supabase-js mijozi) ni **ko‘rmaydi**.
Buni [`tests/boot-xavfsizligi.py`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/boot-xavfsizligi.py)
har CI da tekshiradi: adapterdan tashqarida `SB.from`, `SB.rpc`,
`SB.auth`, `SB.channel` yoki `SB.storage` qolsa — **yiqitadi**.
Regressiya qo‘yib sinaldi.

Adapter so‘rov quruvchini (`.eq()`, `.gte()`) tashqariga
**chiqarmaydi** — shu sababli ilova biror backendning o‘ziga xos
imkoniyatiga yopishib qolmaydi. Har amal `{data, error}` qaytaradi.

### 2. Markazlashgan konfiguratsiya

[`config.js`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/config.js) da `backend`, `apiUrl`, `anonKey`
(eski `supabaseUrl` / `supabaseAnonKey` nomlari ham ishlaydi).
**Maxfiy server kaliti repoda ham, brauzerda ham yo‘q** —
`boot-xavfsizligi.py` buni ham tekshiradi.

### 3. Zaxira va tiklash

| Vosita | Nima qiladi |
|---|---|
| [`tools/backend/zaxira.sh`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/backend/zaxira.sh) | **faqat o‘qiydi**: `public` + `auth` dump, RLS siyosatlari matni, RPC ro‘yxati va huquqlari, hisob, Storage ro‘yxati |
| [`tools/backend/tiklash.sh`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/backend/tiklash.sh) | `--tasdiq` siz **quruq yurish**; `supabase.co` manziliga qo‘shimcha «HA» so‘raydi; nazorat summasi mos kelmasa `exit 1` |
| [`tools/backend/hisob.sh`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/backend/hisob.sh) | qator soni, moliyaviy yig‘indilar, **kanonik MD5**, UID ro‘yxati |
| [`tools/backend/huquqlar.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/backend/huquqlar.sql) | Supabase ning huquq modeli (`pg_dump` GRANT larni ko‘chirmaydi) |

**Ikkita sinalgan tuzoq yopildi:** `pg_dump --no-privileges` GRANT
larni tashlab ketadi (tiklangan bazada `authenticated` «jadval
yo‘q» xatosini olardi), va huquqlarni qaytarish PHASE 02 ning
`revoke` larini bo‘shashtiradi — shuning uchun `tiklash.sh`
`schema-02-security.sql` ni **o‘zi qayta yuritadi** va natijani
tekshiradi.

Reja: [`BACKEND-KOCHIRISH.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/BACKEND-KOCHIRISH.md).
Sinovi: [`52-backend-kochirish.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/52-backend-kochirish.mjs)
— **28 tekshiruv**, vaqtincha mahalliy bazada, production ga
ulanilmaydi.

---

## PHASE 03.2 — server sig‘imi va backend ko‘chiruvchanligi

## Eng muhim raqam

Ilova **har 25 sekundda hamma guruh ma‘lumotini qaytadan yuklardi**.
O‘lchov: bitta foydalanuvchining javobi **~720 KB**, soatiga
**144 marta** ≈ **101 MB**, oyiga **~24 GB**. Ya‘ni **bitta** faol
foydalanuvchi ham Supabase Free ning oylik trafik limitiga
(5 GB) **sig‘masdi**.

Endi avval `sync_probe()` so‘raladi — foydalanuvchi **ko‘radigan**
hamma qatorning nazorat summasi (32 belgi). Summa o‘zgarmagan bo‘lsa
to‘liq sinxron **qilinmaydi**.

| | Oldin | Keyin |
|---|---:|---:|
| Kunlik trafik / foydalanuvchi | ~810 MB | **~15 MB** |
| Oylik trafik / foydalanuvchi | ~24 GB | **~0,45 GB** |
| Free (5 GB/oy) ga sig‘adigan faol foydalanuvchi | **0** | **~11** |
| Pro (250 GB/oy) ga sig‘adigan faol foydalanuvchi | ~10 | **~550** |

> Narxlar va limitlar **taxminiy**; hech qanday pullik xizmat
> ulanmagan. Hisob [`solishtirish.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03.2/solishtirish.md) da.

## Moliyaviy aniqlik PASAYMADI

Nazorat summasi qator **ichidagi har bir maydondan** hisoblanadi,
shuning uchun uchala holat ham seziladi:

| Nima o‘zgardi | `max(updated_at)` sezadimi | Nazorat summasi |
|---|---|---|
| Yangi yozuv | ha | **ha** |
| Tahrir (`groups`, `members`, `settlements`, `stock_items` da `updated_at` ustuni **yo‘q**) | **yo‘q** | **ha** |
| O‘chirish (hech qanday vaqt belgisini o‘zgartirmaydi) | **yo‘q** | **ha** |
| Guruhdan chiqarish (ko‘rinadigan qatorlar kamayadi) | **yo‘q** | **ha** |

**Xato xavfsiz tomonga ketadi:** summa to‘liq sinxrondan **oldin**
o‘qiladi va faqat sinxron muvaffaqiyatli bo‘lsa eslab qolinadi.
Ma‘lumot ikkisining orasida o‘zgarsa, saqlangan summa eski bo‘lib
qoladi → keyingi tekshiruv «o‘zgargan» deydi. Ya‘ni **ortiqcha**
sinxron bo‘lishi mumkin, **o‘tkazib yuborilgan** o‘zgarish esa — yo‘q.

**Eski serverda funksiya yo‘q** (`sbHasProbe = false`) — o‘shanda
avvalgidek to‘liq sinxron ishlaydi.

## Sinxronning qolgan tuzatishlari

| Nima | Oldin | Keyin |
|---|---|---|
| Parallel chaqiruvlar | bir vaqtda bir nechta bir xil so‘rov | **bitta**; kutganlar uchun aynan **bitta** qayta so‘rov (javob shunchaki qaytarilmaydi — u bizdan oldin boshlangan bo‘lishi mumkin) |
| Boshqa hisobning so‘rovi | kutilardi | **kutilmaydi** (`GLOAD_UID`) |
| Xatodan keyin | yana 25 s | **eksponenta + jitter** (25 s → 400 s) |
| Internet yo‘q | so‘rov yuborilardi | **umuman yuborilmaydi** |
| Zaxira to‘liq sinxron | — | har **10 daqiqada** |

## Diskdan birlashtirishda guruhlar

`stateForDisk()` `GROUPS_KEPT` ni **ataylab diskka yozadi** (egasi
noma‘lum guruh o‘chirilmasin). Lekin `mergeStates` ularni oddiy
ro‘yxat sifatida birlashtirsa, hisob almashgandan keyin **boshqa
odamning guruhlari ekranda paydo bo‘lardi**. Endi `mergeGroups()`:

| Diskdagi guruh | Nima bo‘ladi |
|---|---|
| bizda allaqachon bor, yoki `mineGroup(g)` | birlashtiriladi |
| begona / egasi noma‘lum | **`GROUPS_KEPT` ga** — diskda **qoladi**, ekranda yo‘q |

## Server taklifi — avtomatik ISHLAMAYDI

[`schema-03-indekslar.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/schema-03-indekslar.sql) —
`schema-02-security.sql` kabi **taklif**: foydalanuvchi zaxira olib,
SQL Editor da o‘zi run qiladi. Ilova usiz ham ishlaydi.

| Muammo | Yechim |
|---|---|
| `... for all using (member_role(...))` siyosati **SELECT ga ham** tegardi (siyosatlar OR bilan qo‘shiladi) — har o‘qilgan qatorda funksiya chaqirilardi | yozish siyosatlari INSERT / UPDATE / DELETE ga **ajratildi** |
| `is_member(group_id)` — har qatorga bitta chaqiruv, indeks ishlatilmaydi | `group_id = any (my_groups())` — bir marta hisoblanadi |
| `members` ning O‘Z siyosatida `select ... from members` → «infinite recursion» | `my_groups()` / `my_stock_groups()` — **SECURITY DEFINER** |
| delta sinxron uchun indeks yo‘q | `entries_sync_idx`, `stock_moves_sync_idx`, … (7 ta) |
| «o‘zgardimi?» degan savol uchun yo‘l yo‘q | `sync_probe()` |

**Natija** ([`indekslar.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03.2/indekslar.md)):

| So‘rov | Oldin | Keyin | Tezlanish |
|---|---:|---:|---:|
| guruh amaliyotlari | 165,7 ms | **3,5 ms** | **47,9×** |
| ombor harakatlari | 80,4 ms | **1,7 ms** | **46,4×** |
| delta sinxron | 148,8 ms | **0,8 ms** | **188,6×** |
| davr bo‘yicha jami | 17,2 ms | **0,3 ms** | **64,9×** |
| RLS ortiqcha narxi | **×45,6** | **×1,2** | — |

**Ruxsatlar O‘ZGARMAYDI va buni test isbotlaydi:**
[`53-indeks-taklifi.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/53-indeks-taklifi.mjs) 101 ta
tekshiruvdan iborat ruxsat matritsasini taklifdan **oldin**,
**keyin** va **qaytargandan keyin** yig‘adi va uchalasi aynan bir
xil bo‘lishini talab qiladi; ma‘lumot soni va yig‘indisi ham
solishtiriladi. Sabab oddiy: `owner` va `editor` baribir guruh
a‘zosi, ya‘ni `is_member()` ularni allaqachon kiritadi.

Qaytarish: [`schema-03-rollback.sql`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/schema-03-rollback.sql).

## O‘lchov vositalari (hammasi vaqtincha MAHALLIY bazada)

| Vosita | Nima o‘lchaydi |
|---|---|
| [`tools/yuklama.sh`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/yuklama.sh) + [`tools/yuklama/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/yuklama) | pgbench: TPS, p50/p95/p99, javob hajmi, RLS narxi, N ta virtual foydalanuvchi |
| [`tools/indeks-audit.sh`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/indeks-audit.sh) | oldin/keyin EXPLAIN ANALYZE va reja |
| [`tools/chek-olchov.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tools/chek-olchov.mjs) | chek rasmlarining base64 hajmi va trafigi |

**Chek rasmlari** ([`chek-rasmlari.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03.2/chek-rasmlari.md)):
kameradan olingan rasm base64 da **4 490 KB**; taklif qilinayotgan
siqish (1600 px, q=0,7) bilan **194 KB** — ya‘ni Free bazasiga
~114 ta o‘rniga **~2 640 ta** rasm sig‘adi. **Mavjud rasmlar
avtomatik ko‘chirilmaydi va o‘chirilmaydi.**

## Nima BAJARILMADI (ochiq ro‘yxat)

Mahalliy natija **Supabase Free sig‘imi deb ko‘rsatilmadi**.
O‘lchanmagan narsalar [`solishtirish.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03.2/solishtirish.md) ▸ 5
da ro‘yxat qilib yozildi:

- haqiqiy Supabase tarifida yuklama testi (production ga tegilmaydi);
- PostgREST va Kong qatlamining o‘z narxi — o‘lchov faqat PostgreSQL da;
- 10 000 **haqiqiy brauzer** bilan test — kelish tezligi
  modellashtirildi, va u 4 CPU da **ushlab turilmadi**;
- Realtime kanallarining yuklamasi;
- tarmoq kechikishi va mobil internet;
- `sync_probe()` ning 1 mln amaliyotdagi narxi;
- Storage ga ko‘chirilgan rasmlar bilan trafik.

## Hujjatlar

| Fayl | Nima |
|---|---|
| [`ROADMAP.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/ROADMAP.md) | tariflar (Free / Premium / Business), 30 kunlik sinov va **avtomatik to‘lov yo‘qligi**, Play Billing, AdMob, admin panel, AI; **faqat hujjat — kodda yo‘q** |
| [`BACKEND-MIGRATION.md`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/BACKEND-MIGRATION.md) | parol xeshlari, **sessiyalar ataylab ko‘chmaydi**, triggerlar, 14 qadamli cutover va har bosqich uchun rollback |

**Smart Check uchun xizmat haqining IKKI usuli** ikkalasi ham
majburiy deb yozildi va misol bilan hisoblandi:

| | Izzat | SHO | Jami |
|---|---:|---:|---:|
| O‘z taomlari | 75 000 | 90 000 | 165 000 |
| **A:** xizmat **teng** bo‘linadi | 8 250 | 8 250 | 16 500 |
| **A: to‘laydi** (chegirma nisbatda) | **80 957** | **95 543** | **176 500** |
| **B:** xizmat **o‘z taomiga** nisbatan | 7 500 | 9 000 | 16 500 |
| **B: to‘laydi** | **80 227** | **96 273** | **176 500** |

Jami bir xil, taqsimot boshqa — shuning uchun usul **oynada
ko‘rsatib tanlatiladi**, jim tanlanmaydi. Umumiy taom, shaxsiy
porsiya, chegirma, bir necha to‘lovchi va yaxlitlash qoidalari ham
yozildi. **AI faqat aniqlaydi va taklif qiladi; hisob deterministik
algoritmda; foydalanuvchi tasdiqlamaguncha hech narsa saqlanmaydi.**

## Testlar: 52 → 55 to‘plam, 1 547 tekshiruv

| Test | Nima qo‘riqlaydi |
|---|---|
| [`53-indeks-taklifi.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/53-indeks-taklifi.mjs) | taklif **ruxsatlarni o‘zgartirmaydi** (101 ta tekshiruv × 3 holat), ma‘lumotga tegmaydi, o‘qish ≥ 2× tezlashadi, rollback ishlaydi, PHASE 02 himoyasi joyida |
| [`54-uzilish-va-hisob.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/54-uzilish-va-hisob.mjs) | saqlagandan keyin oyna **darhol yopilsa** / fonga o‘tsa / internet uzilsa yozuv diskda qoladi; LocalStorage **o‘qilmasa** disk ustiga yozilmaydi; begona guruh ekranga qaytmaydi |
| [`55-sinxron-tejash.mjs`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/55-sinxron-tejash.mjs) | o‘zgarmasa yuklanmaydi, o‘zgarsa **aynan bir marta**; o‘chirish ham, tekshirgich xatosi ham ushlanadi; eski serverda avvalgidek; oflaynda so‘rov yo‘q |

**Ikki test ataylab o‘zgartirildi:** 34 va 38 avval «ikkita so‘rov
parallel ketdi» ni talab qilardi. So‘rovlar birlashtirilgani uchun
endi aynan teskarisi qo‘riqlanadi — bir vaqtda **bitta** so‘rov va
kutganlar uchun **bitta** qayta so‘rov.

**CI dagi haqiqiy xato tuzatildi:** yangi `pg_dump` (17) bilan
olingan zaxira eski serverga (16) tiklanganda dump ichidagi
`SET transaction_timeout = 0` «unrecognized configuration
parameter» beradi va `pg_restore` nolga teng bo‘lmagan kod
qaytaradi — butun `52-backend-kochirish.mjs` shundan yiqilardi.
Endi hukmni **nazorat summasi** chiqaradi, boshqa xatolar esa
yashirilmaydi.

Loglar: [`tests/logs/phase03.2/00-xulosa.txt`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/tests/logs/phase03.2/00-xulosa.txt)
— **55 to‘plam, 1 547 tekshiruv**, birortasi o‘tkazib yuborilmadi
(Postgres talab qiladigan 40 / 44 / 52 / 53 ham haqiqatan yurdi).

## Skrinshotlar — hech narsa o‘zgarmagani ISBOTLANDI

[`screenshots/phase03.2/`](https://github.com/shogoyos-dotcom/birga/blob/claude/phase-01-dashboard-hisobotlar/screenshots/phase03.2/README.md) —
**48 ta rasm** (36 to‘liq sahifa + 12 telefon ko‘rinishi), uch
kenglik × ikki mavzu × olti ekran. Ikkala to‘plam bir xil siqishdan
(PNG8) o‘tgandan keyin **48 / 48 piksel-pikselgacha TENG**.

> Tuzoq CLAUDE.md ga yozildi: siqishdan **oldin** solishtirmang.
> Yangi rasmlar 24 bitli, repodagilar PNG8 (212 rang) — kvantlash
> `compare` da 50–76 % «farq» ko‘rsatadi, holbuki dizayn
> o‘zgarmagan.

## Majburiy qoidalar

| Talab | Holat |
|---|---|
| Production Supabase bazasiga tegilmadi | ✅ hamma o‘lchov va test vaqtincha mahalliy bazada |
| SQL migratsiyasi production da ishga tushirilmadi | ✅ `schema-03-*` — **taklif**, avtomatik ishlamaydi |
| Mavjud ma‘lumot o‘chirilmadi / o‘zgartirilmadi | ✅ taklifda `insert`/`update`/`delete` yo‘q; 53-test nazorat summasini solishtiradi |
| Avtomatik yangi moliyaviy yozuv yaratilmadi | ✅ |
| Supabase Free tarifida qolindi, pullik xizmat ulanmadi | ✅ |
| Maxfiy server kalitlari frontendga tushmadi | ✅ `boot-xavfsizligi.py` tekshiradi |
| Moliyaviy aniqlik optimizatsiya evaziga pasaymadi | ✅ `55-sinxron-tejash.mjs` |
| Mahalliy natija Free sig‘imi deb ko‘rsatilmadi | ✅ har hujjatda ogohlantirish + bajarilmaganlar ro‘yxati |
| AI funksiyalari muddatidan oldin kodga qo‘shilmadi | ✅ faqat `ROADMAP.md` |
| Main ga merge qilinmadi | ✅ |
| PHASE 04 ga o‘tilmadi | ✅ |
