# Testlar

Haqiqiy brauzerda (Chromium, Playwright) ishlaydigan testlar. Build yoki
test freymvorki yo‘q — har bir fayl oddiy `node` skripti.

## Ishga tushirish

```bash
npx http-server -p 8099 -s ..   # boshqa terminalda
cd tests && ./run.sh
```

Boshqa manzilda turgan bo‘lsa: `BIRGA_URL=http://localhost:3000 ./run.sh`

Bitta faylni alohida: `node 02-fifo.mjs`

## Qaysi fayl nimani tekshiradi

| Fayl | Nima |
|---|---|
| `01-ombor.mjs` | Tovar qo‘shish, prihod/rasxod, kassaga bog‘lanish, o‘chirishda ikkalasi birga o‘chishi, qayta yuklangandan keyin saqlanishi |
| `02-fifo.mjs` | FIFO: tannarx, foyda va qoldiq — 4 ta holat (bir partiya, ikki partiya, qoldiqsiz sotuv, sana tartibi) |
| `03-azolar-summalar.mjs` | Guruh xarajat/tushumi, ombor summalari, a‘zolar ro‘yxati, noldan boshlash |
| `04-oy-sql-ornatish.mjs` | Oy tanlash, grafik davri, SQL oynasi, o‘rnatish kartasi |
| `05-tovarlar.mjs` | Ombor grafigi, Tovarlar ekrani, 9 xil saralash, filtrlar, qidiruv |
| `06-kunlik-grafik.mjs` | Kunlik grafik: har bir sana, surilishi, qiymat o‘qi |
| `07-kunlik-hisobot.mjs` | Kunlar ro‘yxati va kunlik otchot (kategoriyalar, ombor, foyda) |
| `08-guruh-ombori.mjs` | Guruh ombori: tanlagich, «faqat ko‘rish» cheklovi, guruh ma‘lumotida FIFO |
| `09-hisob.mjs` | Email/parol oynalari va tekshiruvlari (tarmoqqa chiqmasdan) |
| `10-tillar.mjs` | Uch til: menyu, ekranlar, modal, atribut qiymatlari buzilmasligi |
| `11-balans-grafigi.mjs` | Guruh a‘zolari balansi grafigi (nol chizig‘i, ikki tomon) |
| `12-turkum.mjs` | Tovar turkumlari: kesim, chiplar, eski serverga moslik |
| `13-birlashgan-hisobot.mjs` | Birlashgan hisobot: ombor + kassa + guruh, oy/yil/davr |
| `14-pulim.mjs` | «Pulim» kartasi: naqd, tovar, qarzlar, sof boylik |
| `15-kalkulyator-foiz.mjs` | Summa maydonidagi kalkulyator va foiz bo‘yicha bo‘lish |
| `16-narx-kim.mjs` | Narx taklifi va «kimdan/kimga» maydoni |
| `17-summa-azo.mjs` | Summa ↔ dona narxi, a‘zoning amaliyotlari oynasi |
| `18-shaxsiy-teng.mjs` | «Teng» rejimi + shaxsiy qo‘shimcha |
| `19-kimdan-kimga.mjs` | Ta‘minotchi/klient ro‘yxati va «Harakatlar» filtrlari |
| `20-huquq-zametka.mjs` | «Huquqlar» oynasi va guruh zametkalari |
| `21-chek.mjs` | Chek bo‘yicha bo‘lish (taomlar ro‘yxati, xizmat haqi) |
| `22-qulf.mjs` | PIN, grafik kalit, barmoq izi |
| `23-kurs.mjs` | Markaziy bank va o‘z bankining kursi |
| `24-orqaga.mjs` | Telefondagi «orqaga» tugmasi va chiqish so‘rovi |
| `25-guruh-kassa.mjs` | Guruh amaliyoti ↔ kassa bog‘lanishi, ikki marta sanalmasligi |
| `26-dashboard.mjs` | Dashboard: har bir ko‘rsatkichning summasi va qayerga olib borishi |
| `27-hisobotlar.mjs` | Hisobotlar: oltita davr filtri, oy/yil chegaralari, beshta kesim, ruxsat |
| `28-mavzu-ekran.mjs` | Mavzular va ranglar, 320–460 px ekranlar, navigatsiya, oflayn |
| `29-regressiya-oqim.mjs` | PHASE 01.1: guruh amaliyoti ikki marta sanalmasligi (400 000 / 100 000 / 300 000), kirim va chiqim, kartochka → to‘g‘ri oy, birlashgan hisobotda aylanma va qarz ajratilgani |
| `30-grafik-davr.mjs` | PHASE 01.1: grafik va karta bir manbadan, grafik davr filtriga mos, tarix grafigi mustaqil |
| `31-sinxron-oy.mjs` | PHASE 01.1: sinxronizatsiya holati (internet uzilsa «Sinxron» demaydi), tanlangan oy ekranlar orasida saqlanishi |
| `32-uzun-davr.mjs` | PHASE 01.2: 93/180/365 kunlik va bir necha yillik oraliqlarda grafik jami kartaga teng, chegaradagi oylar to‘liq sanalmaydi |
| `33-ixcham-ui.mjs` | PHASE 01.2: dashboard ixchamligi, kunlik hisobot kassa bilan mos, grafik surilishi, kategoriya ranglari (ΔE), tor ekranda filtrlar |
| `34-sinxron-xato.mjs` | PHASE 01.2: Supabase dublyori bilan — RLS xatosi, parallel so‘rovlar, foydalanuvchi almashishi, tarmoq uzilishi |
| `35-data-integrity.mjs` | PHASE 01.3: **haqiqiy yangilanish** — bir originda eski dasturdan yangisiga o‘tish, canonical hash bilan solishtirish, bo‘sh hisobga demo tushmasligi, buzilgan JSON, oflayn, productionга so‘rov ketmasligi |
| `36-sinxron-daxlsizlik.mjs` | PHASE 01.3: kechikkan javob, foydalanuvchi kesimidagi keshlar, xatoda kesh saqlanishi, yangi anonim hisob ochilmasligi |
| `37-sw-saqlash.mjs` | PHASE 01.3: service worker faqat `birga-` keshlarini tozalaydi, localStorage va IndexedDB ga tegmaydi |
| `38-production-himoya.mjs` | PHASE 03.1: jonli manzilda `?demo=1` hech narsa yozmaydi, Capacitor/`https://localhost` da ham; egasi noma‘lum kesh ko‘rsatilmaydi (lekin o‘chirilmaydi); so‘rovlar serializatsiyasi; faqat o‘qish rejimi |
| `39-sw-yangilanish.mjs` | PHASE 03: haqiqiy SW yangilanishi, yarim yangilanish bo‘lmasligi, ma‘lumot saqlanishi |
| `40-rls.mjs` | PHASE 02: RLS siyosatlari **mahalliy, vaqtincha** Postgres da — kim nimani ko‘radi va yozadi |
| `41-xavfsizlik.mjs` | PHASE 02: XSS (chek rasmi), CSP, SRI, import qo‘riqchilari, taklif tokeni |
| `42-zaxira.mjs` | PHASE 02: zaxira olish / tiklash, `__proto__` to‘silishi, «hozir / bo‘ladi» ogohlantirishi |
| `43-ombor-huquqi.mjs` | PHASE 02: ombor ko‘rish/yozish huquqi, qulf ekrani, `can_stock` |
| `44-migratsiya.mjs` | PHASE 02: `schema-02-security.sql` **vaqtincha** bazada — idempotent, rollback, zaifliklar yopilgani |
| `45-rpc-fallback.mjs` | PHASE 02: RPC bo‘lmasa eski yo‘lga qaytish, lekin ruxsat/tarmoq xatosida QAYTMASLIK |
| `46-qiymat-validatsiya.mjs` | PHASE 03.4: serverdan kelgan noto‘g‘ri summa nolga almashtirilmaydi (`sMoney`, `BAD_ROWS`) |
| `47-uzun-royxat.mjs` | PHASE 03.3: 25 000 amaliyotda ro‘yxat bo‘lib chiziladi, lekin jami va grafik TO‘LIQ hisoblanadi |
| `48-barqarorlik.mjs` | PHASE 03.1: `save()` yiqilsa amal «saqlandi» deb ko‘rinmaydi — hamma holatda |
| `49-parallel-yozish.mjs` | PHASE 03.1: bir nechta oyna — birlashtirish, muhr, `MY_WRITES`, Web Locks |
| `50-sinxron-qatiy.mjs` | PHASE 03.1: to‘liqsiz javob keshni almashtirmaydi, `staleNote()`, boshqa hisobning guruhi ko‘rinmaydi, `retrySession()` |
| `51-sw-tiklanish.mjs` | PHASE 03.1: `config.js` xatosida HTML qaytmaydi, 404 keshlanmaydi, ochiq oynaning keshi o‘chirilmaydi |
| `52-backend-kochirish.mjs` | Backend ko‘chirish: zaxira → tiklash zanjiri **vaqtincha** bazada; kanonik xesh, UID lar, RLS matni, RPC huquqlari |
| `53-indeks-taklifi.mjs` | PHASE 03.2: `schema-03-indekslar.sql` **ruxsatlarni o‘zgartirmaydi** (101 ta tekshiruv oldin/keyin/qaytargandan keyin bir xil), ma‘lumotga tegmaydi, o‘qish kamida 2× tezlashadi, rollback ishlaydi |
| `54-uzilish-va-hisob.mjs` | PHASE 03.2: saqlagandan keyin oyna yopilsa / fonga o‘tsa / internet uzilsa yozuv diskda qoladi; LocalStorage o‘qilmasa disk ustiga yozilmaydi; boshqa hisobning guruhi ekranga qaytmaydi (lekin diskda qoladi) |
| `55-sinxron-tejash.mjs` | PHASE 03.2: `sync_probe()` — o‘zgarmasa yuklanmaydi, o‘zgarsa darhol; o‘chirish va tekshirgich xatosi ham ushlanadi; eski serverda avvalgidek; internet yo‘q bo‘lsa so‘rov yuborilmaydi |
| `56-delta-server.mjs` | PHASE 03.3: `schema-03-delta.sql` **vaqtincha** bazada — o‘chirish, qo‘shib-o‘chirish, o‘chirib-qayta qo‘shish, a‘zolik va ombor huquqi bekor qilinishi, bo‘laklash, `too_old`, jurnalga yozishning taqiqlanishi |
| `57-delta-mijoz.mjs` | PHASE 03.3: mijoz tomoni — kursor saqlanishi, reviziya o‘zgarmasa so‘rov yo‘q, o‘zgarsa **aynan bitta** delta, bo‘laklash, `too_old`/xato → to‘liq sinxron, hisob almashganda kursor ishlatilmasligi |
| `58-sql-xavfsizligi.mjs` | PHASE 03.3: SQL takliflari **atomar** (ataylab buzilgan nusxa hech narsa qoldirmaydi), `EXECUTE` huquqlari auditi, hamma SECURITY DEFINER da `search_path`, idempotentlik, kanonik moliyaviy xesh o‘zgarmasligi |
| `59-barqarorlik-03-3.mjs` | PHASE 03.3: yozish jurnali oynalar orasida ko‘rinadi va cheklangan, majburiy massiv `undefined` bo‘lsa javob rad etiladi, buzilgan moliyaviy qator ishonchli keshni almashtirmaydi, hisob almashganda to‘liq sinxron, bekor qilingan guruh eski kesh orqali qaytmaydi |
| `60-delta-izchillik.mjs` | PHASE 03.4: **ikki mustaqil PostgreSQL ulanishi** — commit qilinmagan yozuv o‘tkazib yuborilmasligi, qulf `seq` dan oldin olinishi (`last_value` o‘smaydi), revisiya orqaga qaytmasligi, guruhlar bir-biriga ta‘sir qilmasligi, retention watermark, tozalash funksiyasining ruxsatlari |
| `61-delta-urug.mjs` | PHASE 03.4: urug‘ sinxrondan OLDIN o‘qilishi (oradagi yozuv yo‘qolmaydi), kesh yozilmasa kursor surilmasligi, buzilgan/mos kelmaydigan kursor, bo‘laklash uzilsa progress saqlanishi va «YAKUNIY emas», ombor huquqi qaytarilganda to‘liq sinxron, A→B→A hisob almashishi |

## Yozish qoidalari

- Ma‘lumot `localStorage` ga `pg.evaluate` bilan joylanadi, keyin `reload`
- Bulutni o‘chirish uchun: `await pg.route('**/supabase*.js', r => r.abort())` —
  aks holda ulanish uzilganda ilova guruhlarni tozalaydi va test beqaror bo‘ladi
- `.kv` qatorlarida yorliq bilan raqam orasida bo‘sh joy yo‘q —
  `/Foyda \(FIFO\)\s*\+300 000/` kabi `\s*` bilan yozing
- `placeholder` matni `textContent` ga kirmaydi — elementni selektor bilan tekshiring
- Bulutsiz muhitda `myRole()` hamisha `viewer` qaytaradi — guruh ombori ustidagi
  «faqat ko‘rish» holatini aynan shu bilan sinaymiz (`08-guruh-ombori.mjs`)
- **Grafiklar va birlashgan hisobot endi `Hisobotlar` ekranida.** Avval
  `[data-screen="reports"]`, keyin `[data-act="reptab"][data-t="cash"]`
  (yoki `all`/`stock`/`grp`/`cat`) ni bosing
- Dashboarddagi ko‘rsatkichlar `.kv` emas, `.tile`: yorliq `.tl span` da,
  qiymat `.tv` da. `25-guruh-kassa.mjs` dagi `kv()` ikkalasini ham o‘qiydi
- Davr filtri sahifa tepasida: `.perbar [data-act="repper"][data-p="today|yesterday|week|month|year|range"]`
- **Hisobotlar ▸ Kassa da ikkita grafik bor**: davrga mos `.pchart` va
  mustaqil davrli `.hchart`. `#screen svg` bo‘yicha qidirmang — ikkalasini
  birga topadi; aniq kartani ko‘rsating
- Dashboarddagi raqamlar `myFlow()` dan (ulush bo‘yicha), Kassa hisoboti
  `cashAll()` dan (haqiqiy pul). Bitta stsenariyda ikkalasi **har xil**
  raqam berishi normal — test shuni tekshiradi, tenglashtirmang
- Loglar `tests/logs/<bosqich>/` da saqlanadi, `00-xulosa.txt` — jadval
- Grafikni aniq nishondan qidiring: `.pchart .chscroll svg` (kunlik),
  `.hchart .chart svg` (oylik). Kartalardagi (i) tugmasi ham SVG —
  `#screen svg path` uni ham sanaydi
- Bulut yo‘lini sinash uchun `addInitScript` bilan Supabase dublyorini
  qo‘ying (`34-sinxron-xato.mjs` ga qarang): `window.__SB.err`,
  `.delay`, `.uid` orqali boshqariladi, `config.js` esa `pg.route` bilan
  almashtiriladi
- **Namuna ma‘lumot endi avtomatik qo‘yilmaydi** (PHASE 01.3) — har bir
  test o‘z ma‘lumotini `localStorage` ga o‘zi joylashi kerak. Namuna
  kerak bo‘lsa: `BASE + '/index.html?demo=1'`
- Yangilanish ssenariysini sinaganda **bir xil origin** shart: eski HTML ni
  `pg.route('**/index.html*', … route.fulfill(…))` bilan bering, boshqa
  portdan emas — aks holda localStorage bo‘linib ketadi
  (`35-data-integrity.mjs` ga qarang)
- **PHASE 03 dan beri JS alohida faylda.** Ilova kodini yamoqlaydigan
  test `'**/index.html*'` emas, **`'**/app.*.js'`** ni ushlashi kerak.
- **`page.addStyleTag` ishlatmang** — u inline `<style>` qo‘yadi, CSP
  esa (`style-src 'self'`) uni to‘sadi. Element uslubini `el.style`
  orqali bering (`shots.mjs` da shunday).
- **Testdan oldin yig‘ing:** `python3 tools/build.py`. Server ildizdan
  beradi, manba esa `src/index.html` da.
- `tests/boot-xavfsizligi.py` — CI da boot kodini tekshiradi: `seed()`
  faqat demo yo‘lida, `save()` da `bootIssue` qo‘riqchisi bor,
  `groupId` li yozuvlar o‘chirilmaydi,
  `index.html`/`sw.js` da `localStorage.clear()`, `sessionStorage.clear()`
  yoki `indexedDB` yo‘q, `sw.js` foydalanuvchi storage iga tegmaydi va
  keshni faqat `birga-` prefiksi bo‘yicha tozalaydi, boot yo‘lida
  `removeItem` ishlatilmaydi (`AGENTS.md` ▸ «0.0» ning 7–8-bandlari),
  `demoIfAsked()` da `isTestEnv()` bor, `gcacheRead()` uidsiz keshni
  to‘sadi, faqat o‘qish rejimining click qo‘riqchisi va `GLOAD_APPLIED`
  tekshiruvi joyida (PHASE 01.4), moliyaviy maydon `sMoney()` dan
  o‘tadi va `save()` yiqilganda holat tiklanadi (PHASE 03)

## Backend ko‘chirish testi (`52-backend-kochirish.mjs`)

`tools/backend/` dagi zaxira/tiklash zanjirini **vaqtincha mahalliy**
PostgreSQL da yuritadi: eski server → zaxira → yangi server → tiklash
→ solishtirish. Production ga ulanmaydi, Postgres topilmasa test
**o‘tkazib yuboriladi** (`exit 0`). Ishga tushirish `40-rls.mjs`
bilan bir xil (`tests/rls/README.md`).

Tekshiradi: canonical hash, foydalanuvchi UID lari, FK bog‘lanishlari,
RLS siyosatlari, RPC funksiyalari va `anon`/`authenticated`
huquqlari — PHASE 02 migratsiyasi qo‘llangan baza uchun ham.

## PHASE 03.2 testlari — nimaga e‘tibor berish kerak

**`53-indeks-taklifi.mjs` Postgres talab qiladi** (`40-rls.mjs` va
`44-migratsiya.mjs` kabi) va topilmasa **o‘tkazib yuboriladi**.
Tartib muhim: `schema.sql` → `rls/grants.sql` → `schema-02-security.sql`.
Teskari qilsa Supabase ning huquqlari PHASE 02 ning `revoke` larining
**ustiga** tushadi va `anon` ga EXECUTE qaytib qoladi.

Ruxsat matritsasi yozish amallarini ham sinaydi, shuning uchun har
amaldan keyin holat **ID bo‘yicha** asliga qaytariladi va faqat
**o‘z guruhiga** tegiladi — aks holda sun‘iy ma‘lumot (seed) ham
o‘chib ketardi va «ma‘lumot o‘zgardi» degan yolg‘on xato chiqardi.

**`55-sinxron-tejash.mjs` da `tick()`** `visibilitychange` yuboradi.
`document.hidden` **ham** almashtirilishi shart: faqat
`visibilityState` ni almashtirsa, ilovadagi `if(document.hidden)`
qo‘riqchisi o‘tib ketadi va bitta «tick» ikki marta hisoblanadi —
so‘rov sonini o‘lchaydigan tekshiruv yolg‘on natija beradi.

**Sobit `waitForTimeout` — CI dagi beqarorlik manbasi.** Bitta
commit bir yurgizishda o‘tib, boshqasida yiqilgan edi
(`15-kalkulyator-foiz.mjs`): guruh ekrani hali chizilmaganda `#fab`
bosilib, boshqa oyna ochilardi. Ekran almashishini **sobit kutish
bilan emas**, o‘sha ekranga xos element bilan kutib oling —
masalan `[data-act="gtab"]` faqat guruh ekranida bor:

```js
await pg.click('[data-screen="groups"]');
await pg.locator('#screen .row.tap').first().waitFor({ state: 'visible', timeout: 15000 });
await pg.click('#screen .row.tap');
await pg.locator('#screen [data-act="gtab"]').first().waitFor({ state: 'visible', timeout: 15000 });
```

**So‘rovlar birlashtirilgani** 34- va 38-testlarga ta‘sir qildi:
avval ular «ikkita so‘rov parallel ketdi» ni talab qilardi, endi
aynan teskarisi — bir vaqtda **bitta** so‘rov va kutganlar uchun
**bitta** qayta so‘rov qo‘riqlanadi.

## Haqiqiy yangilanish testlari — qotirilgan commit

`35-data-integrity.mjs` va `39-sw-yangilanish.mjs` «eski versiya» ni
**`origin/main` dan emas**, aynan bir commitdan oladi:
`752abf1a111637bfd52e21287eb61e4dde6f10ef`. Sayoz klonda testlar uni
o‘zi `git fetch --depth=1 origin <sha>` bilan olib keladi.

| Test | Service worker | Nima sinaydi |
|---|---|---|
| `35` | **bloklangan** | `page.route` yamog‘i yo‘qolmasin; bir originda eski → yangi, canonical JSON hash |
| `39` | **yoqilgan** | telefondagi haqiqiy yangilanish: o‘z HTTP serveri (8181), fayllar yurish paytida almashtiriladi, keshlar va localStorage solishtiriladi |

`39` da tashqi manzillar faqat **almashtiriladi** (supabase CDN →
`./sb-stub.js`, cbu.uz → `./rates-stub.json`), boot va saqlash kodiga
tegilmaydi — testning o‘zi shuni tekshiradi.

## Guruhning «ega» oynalarini sinash

`canEdit()` `SB_UID` ga qarab ishlaydi, test esa bulutni bloklaydi — shuning
uchun guruhga xarajat qo'shish kabi oynalar normalda **umuman ochilmaydi**.
`15-kalkulyator-foiz.mjs` buni sahifani yo'lda ushlab hal qiladi:

```js
await pg.route('**/index.html*', async route => {
  const res = await route.fetch();
  const body = (await res.text())
    .replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',");
  await route.fulfill({ response: res, body });
});
```

**Sahifani `serviceWorkers: 'block'` bilan oching** — aks holda ikkinchi
qayta yuklashdan keyin SW sahifani o'zi beradi, `page.route` esa umuman
chaqirilmaydi va patch yo'qoladi. Bu bir marta yarim soat vaqt oldi:
test «faqat ko'radi» holatiga tushib qolgan edi.

A'zoning `user_id` si `'u1'` bo'lsa, u endi «men» hisoblanadi va ega oynalari
ochiladi. **Saqlashni sinab bo'lmaydi** — `SB` baribir `null`, bulutga yozish
yiqiladi. Shuning uchun natijani `modalEl._readSplits()` orqali tekshiring.

## PHASE 03.4 testlari — nimaga e‘tibor berish kerak

**`60-delta-izchillik.mjs` UZOQ YASHAYDIGAN ulanish talab qiladi.**
`execFileSync('psql', …)` har chaqiruvda yangi ulanish ochadi, ya‘ni
tranzaksiyani OCHIQ ushlab tura olmaydi. Shuning uchun
[`pgconn.mjs`](pgconn.mjs) bor: `spawn('psql')` + stdin, va har
so‘rovdan keyin sentinel `select '__M…__'` yuboriladi — javob
shu belgigacha o‘qiladi. Ataylab bloklanadigan so‘rov uchun
`fire()` (javobni kutmaydi).

**Blokni tekshirish — `pg_stat_activity.wait_event_type = 'Lock'`.**
Sobit `sleep` bilan «bloklandi» deb taxmin qilmang.

**Ketma-ketlik raqamini `change_log_seq_seq.last_value` dan o‘qing.**
Commit qilinmagan qator KO‘RINMAYDI, shuning uchun «ikkinchi
yozuvchi raqam oldimi?» degan savolga faqat ketma-ketlikning o‘zi
javob beradi.

**Tozalashdan keyin kursorni `sync_delta()` dan olib bo‘lmaydi.**
Jurnal bo‘shagani uchun u baribir `too_old` deydi va KIRISH
kursorini qaytaradi. Kursorni `sync_rev()` beradi — mijozdagi
zanjir ham shunday. Birinchi urinishda bu testni yolg‘on
yiqitgan edi.

**`60` ▸ 8 — 03.3 USTIGA yangilanish.** 03.3 taklifini allaqachon
ishga tushirgan foydalanuvchi bor, shuning uchun 03.4 fayli uning
ustiga toza qo‘llanishi tekshiriladi (eski imzo yo‘qoladi, yangi
jadval qo‘shiladi, qulf tartibi yangilanadi). «Eski versiya»
`origin/main` dan emas, **qotirilgan commitdan** olinadi
(`8d9d56f…`) — 35- va 39-testlardagi qoida bilan bir xil. Sayoz
klonda test uni `git fetch --depth=1 origin <sha>` bilan o‘zi olib
keladi; topilmasa tekshiruv **o‘tkazib yuboriladi** va shu haqda
yoziladi.

**`owner` va `editor` omborni BARIBIR ko‘radi** (`canSeeStock`),
shuning uchun ombor huquqining o‘zgarishini faqat `viewer` da
sinash mumkin (`61-delta-urug.mjs` ▸ 5).

## PHASE 03.3 testlari — nimaga e‘tibor berish kerak

**`56-delta-server.mjs` va `58-sql-xavfsizligi.mjs` Postgres talab
qiladi** (`40`, `44`, `53` kabi) va topilmasa **o‘tkazib yuboriladi**.
Tartib: `schema.sql` → `rls/grants.sql` → `schema-02-security.sql` →
`schema-03-indekslar.sql` → `schema-03-delta.sql`.

**Jurnal faqat KEYIN yozilgan o‘zgarishlarni ko‘radi.** `change_log`
triggerlar qo‘yilgandan keyin to‘lib boradi, ya‘ni **migratsiyadan
oldin** mavjud bo‘lgan qatorda jurnal yozuvi yo‘q (va bo‘lmasligi
kerak — aks holda birinchi delta butun bazani qaytarardi). Shuning
uchun delta testlari o‘z qatorlarini **migratsiyadan keyin**
qo‘shadi. Avvalgi tovar (`I1`) bilan tekshirilganda test bekordan
yiqilgan edi.

**Server dublyorining holati qayta yuklanishda yo‘qoladi.**
`addInitScript` har navigatsiyada ASL konfiguratsiyani qaytaradi,
ya‘ni «a‘zolik bekor qilindi» holati yo‘qoladi va dublyor huquqni
**qaytarib beradi**. `59-barqarorlik-03-3.mjs` dublyor
konfiguratsiyasini `localStorage['__sbcfg']` dan **ustiga** o‘qiydi:

```js
try {
  const ov = JSON.parse(localStorage.getItem('__sbcfg') || 'null');
  if (ov && typeof ov === 'object') Object.assign(window.__SB, ov);
} catch (e) {}
```

**Atomarlikni ataylab buzilgan nusxa bilan sinang.**
`58-sql-xavfsizligi.mjs` SQL faylining nusxasiga `commit;` dan oldin
`select 1/0;` qo‘yadi va keyin **hech narsa qolmaganini** tekshiradi
(jadval, funksiya, trigger, siyosat). «`begin` bor» deb ko‘z bilan
tekshirish atomarlikni isbotlamaydi.

**`|| true` yozmang.** `04-oy-sql-ornatish.mjs` va
`55-sinxron-tejash.mjs` da shunday tekshiruvlar bor edi — ular
**doim o‘tardi** va hech narsani qo‘riqlamasdi. Tekshiruvni
yozishning iloji bo‘lmasa, uni **yozmang** (va nima
tekshirilmaganini izohda ayting), lekin o‘tib ketadigan qilib
qoldirmang.

---

## PHASE 04 — Android va `ST` adapteri

### Capacitor plaginlarining dublyori

`63-sqlite-adapter.mjs`, `64-zaxira-kochirish.mjs` va
`65-android-barqarorlik.mjs` Android yo‘lini Chromium da yurgizadi:
`addInitScript` da `window.Capacitor` va `CapacitorSQLite` dublyori
qo‘yiladi. Shunda `ST` ning **SQLite yo‘li** haqiqatan ishlaydi —
navbat, tranzaksiya, rollback, hydrate va xavfsiz tiklash rejimi
tekshiriladi.

**Dublyorning «diski» `localStorage['__sq']` da**, rejimi esa
`localStorage['__sqcfg']` da (`writeErr`, `hang`, `openErr`) — ya‘ni
qayta yuklanishdan keyin ham saqlanadi (tuzoq: `addInitScript` sahifa
xotirasini saqlamaydi). O‘lchov skripti `tools/bench-04.mjs` esa
«disk» ni **sahifa xotirasida** tutadi (5 MB chegarasi yo‘q) va urug‘ni
`addInitScript(fn, arg)` **argumenti** bilan beradi.

**Ilovaning O‘ZI `localStorage` ga tegmasligi ham tekshiriladi**
(`63` ▸ 1): SQLite rejimida `birga*` kalit umuman yozilmasligi kerak,
aks holda do‘kon ikkiga bo‘linib ketadi.

### Qulfni urug‘ bilan birga qo‘ymang

`birga_lock` ni `reload` dan OLDIN yozsangiz ilova qulf ekranini
ko‘rsatadi va test to‘xtab qoladi. `64-zaxira-kochirish.mjs` uni
**qayta yuklashdan keyin** qo‘yadi — eksport baribir `state` dan
oziqlanadi, ya‘ni «qulf faylga tushmaydi» tekshiruvi uchun shu
yetarli.

### O‘lchashdan oldin ilova TINCHLANISHINI kutib oling

Ochilgandan keyin `ratesLoad`, `sbReady` va `syncChip` ketma-ket
`render()` chaqiradi. Har `render()` DOM ni almashtirgani uchun
darhol `#fab` ni bossangiz Playwright «element was detached,
retrying» siklida 30 sekund kutib yiqiladi — ayniqsa katta
ma‘lumotda. `tools/bench-04.mjs` da `settle()` bor:
`#screen` 700 ms davomida o‘zgarmasa — tinch.

### Vaqt chegarasi bilan tekshiruv

`65-android-barqarorlik.mjs` ▸ 8 saqlash vaqtini o‘lchaydi
(O(n²) regressiyasi uchun). Chegara **3 000 ms**: tuzatilgan
holatdan ~8 barobar yuqori, buzilgan holatdan ~4 barobar past.
Vaqtga qarab tekshirish odatda beqaror, lekin bu yerda farq
**34 barobar** — ya‘ni chegara xavfsiz.

---

## PHASE 04.1 — tariflar, huquqlar va sinov

`66-obuna-server.mjs` — server tomoni (vaqtincha PostgreSQL da,
`56-delta-server.mjs` bilan bir xil tartibda): `schema-04-obuna.sql`
qo‘llanadi, keyin RLS, parallel sinov so‘rovlari va argument
tekshiruvlari sinaladi. **Production bazaga ulanmaydi.**

`67-obuna.mjs` — mijoz tomoni. Supabase dublyori `sub_state()`,
`trial_start()` va `trial_switch()` ni beradi; **dublyorning holati
`localStorage['__subcfg']` da**, hisoblagichi esa `['__subcnt']` da —
shuning uchun «ilovani qayta o‘rnatish» ssenariysida sahifa qayta
yuklangandan keyin ham saqlanadi (▸ 42-tuzoq).

**Ilovaga test eshigi qo‘shilmagan.** `ENT` IIFE ichida qoladi:
holat **ekrandan** (`planKv()` — «Joriy tarif» kartasining `.kv`
qatorlari) va `birga_ent_<uid>` keshidan o‘qiladi.

**Kanonik SHA-256 testning O‘ZIDA hisoblanadi** (`canon()` +
`node:crypto`), ilovaning `canonJson`/`sha256Hex` funksiyalari bilan
emas — aks holda ilovadagi xato xeshni ham «tuzatib» qo‘yardi.

Uchta tuzoq:

1. **Haqiqiy `supabase-js` ni blokla** (`pg.route('**/supabase*.js',
   r => r.abort())`) — aks holda u dublyorni ustiga yozadi va
   `cloudOn()` hech qachon rost bo‘lmaydi.
2. **Guruh ro‘yxati serverdan keladi**: dublyor bo‘sh javob
   qaytarsa guruh ekrandan olinadi va «tarif yashirdimi?» degan
   savolni sinab bo‘lmaydi. Shuning uchun dublyor bitta guruh
   qatorini PostgREST shaklida beradi.
3. **Tarif o‘zgarishini hisob almashishidan ajrating**: hisob
   almashganda guruhlar baribir ekrandan olinadi (PHASE 03.1
   qoidasi). Tarifning o‘zi hech narsani yashirmasligi `5b`
   bo‘limida, uid o‘zgarmagan holda tekshiriladi.

---

## PHASE 04.2 — Google Play Billing

`68-billing-server.mjs` — server tomoni (vaqtincha PostgreSQL da).
`schema-04-obuna.sql` → `schema-04-2-billing.sql` qo‘llanadi, keyin
token o‘g‘irlash, soxta token, parallel xarid, teskari tartibdagi
RTDN, refund/revoke va email xeshi sinaladi. **Production bazaga
ulanmaydi.**

`69-billing.mjs` — mijoz tomoni. 11 ta obuna holati, server
tekshiruvi, oflayn chegarasi, telefon soati, keshni qo‘lda
buzish, eski javob va maxfiy ma‘lumotning ilovada yo‘qligi.

### MOCK ↔ HAQIQIY SINOV

**Ikkala to‘plam ham Google Play ning javobini TAQLID qiladi.**
Ular «bizning kod to‘g‘ri ishlaydimi?» degan savolga javob beradi,
«Google haqiqatan shunday javob beradimi?» degan savolga emas.
Haqiqiy license tester sinovi
[`../docs/PLAY-BILLING-SINOV.md`](../docs/PLAY-BILLING-SINOV.md)
da va u **BAJARILMAGAN**. Bajarilmagan sinovni «o‘tdi» deb
yozmang.

### Edge Function ning o‘rniga

`68` da Edge Function chaqirilmaydi — uning o‘rniga
`apply_sub_event()` to‘g‘ridan-to‘g‘ri chaqiriladi (funksiya aynan
shuni qiladi). Shunday qilib **server mantig‘i** sinaladi, Google
API esa umuman chaqirilmaydi.

### Uchta tuzoq

1. **`auth.users` stubida `email` ustuni kerak.** PHASE 04.2 dan
   beri `trial_start()` uni o‘qiydi; `rls/supabase-stub.sql` ga
   `email` va `email_confirmed_at` qo‘shilgan.
2. **`sub_state()` ning qaytargan ustunlari o‘zgardi**, shuning
   uchun `create or replace` YETMAYDI — PostgreSQL «cannot change
   return type» deydi. Migratsiya avval `drop function` qiladi.
3. **Dublyorda `email: null` qo‘ymang.** PHASE 04.2 dan beri
   sinov email bog‘langan hisobni talab qiladi, ya‘ni eski
   dublyor sinov tugmasini umuman ko‘rsatmaydi. Anonim holatni
   ataylab sinash uchun `__subcfg.anon = true`.
