# AGENTS.md — Birga Hamyon ustida ishlaydigan har qanday agent uchun

Bu fayl `CLAUDE.md` ga qo‘shimcha emas, **ustun**: quyidagi qoidalar
barcha PHASE bosqichlarida, har bir o‘zgarishda kuchda.

---

## 0.0 MAJBURIY QOIDA — FOYDALANUVCHI MA‘LUMOTLARINING DAXLSIZLIGI

Bu ro‘yxat — **doimiy va majburiy talab**. Har bir bandi har bir
o‘zgarishda tekshiriladi:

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

**Ushbu talablar barcha keyingi PHASE bosqichlariga ham tatbiq etiladi.
Birorta talab buzilsa, yangilanishni `main` branchga birlashtirma va
nashr qilma.**

### Qoida qayerda qo‘riqlanadi

| Band | Koddagi joyi | Testi |
|---|---|---|
| 1, 2, 12 | `bootLoad()`, `normalizeState()`, `save()`, `ownTx()` | `35-data-integrity.mjs` |
| 3, 4 | `demoIfAsked()` — faqat `?demo=1` va bo‘sh holatda | `tests/boot-xavfsizligi.py`, `35-data-integrity.mjs` |
| 5, 6 | testlarda Supabase bloklanadi yoki dublyor qo‘yiladi | `34-sinxron-xato.mjs`, `36-sinxron-daxlsizlik.mjs` |
| 7 | `localStorage.clear()` / `indexedDB` **yo‘q**; `removeItem` faqat foydalanuvchi amalida | `tests/boot-xavfsizligi.py`, `37-sw-saqlash.mjs` |
| 8 | `sw.js` — `CACHE_PREFIX = 'birga-'`, storage ga tegmaydi | `37-sw-saqlash.mjs` |
| 9 | `loadGroups()` — `reqUid` qo‘riqchisi, `gcacheKey(uid)` | `36-sinxron-daxlsizlik.mjs` |
| 10 | `schema.sql` — faqat ruxsat bilan, zaxira nusxasidan keyin | qo‘lda |
| 11 | yangilanishdan oldin/keyin kanonik JSON + SHA-256 solishtirish | `35-data-integrity.mjs`, `39-sw-yangilanish.mjs` (yarim yangilanish ham) |
| 1, 12 | `save()` yiqilsa amal **«saqlandi» deb ko‘rinmaydi**: holat diskdan qayta o‘qiladi (`saveFail`) | `48-barqarorlik.mjs` |
| 1, 9 | serverdan kelgan noto‘g‘ri summa **nolga almashtirilmaydi** — yozuv ko‘rsatilmaydi va sanaladi (`sMoney`, `BAD_ROWS`) | `46-qiymat-validatsiya.mjs` |
| 1, 9 | bir nechta oyna: yozuvlar **birlashtiriladi**, bosib ketilgani **qaytariladi** (`mergeStates`, `MY_WRITES`, `birga_v1_w` muhri, Web Locks) | `49-parallel-yozish.mjs`, `48-barqarorlik.mjs` |
| 1, 12 | `save()` yiqilganda holat **xotiradagi** oxirgi saqlangan nusxadan tiklanadi — birinchi amaliyotda ham, `getItem` ishlamaganda ham | `48-barqarorlik.mjs` |
| 1, 2 | egasi noma‘lum guruhlar **ko‘rsatilmaydi, lekin o‘chirilmaydi** (`GROUPS_KEPT` → `stateForDisk`) | `50-sinxron-qatiy.mjs`, `38-production-himoya.mjs` |
| 3, 4 | demo yo‘li native qobiqda (Capacitor) va `https:` da **umuman ochilmaydi** | `38-production-himoya.mjs` |
| 8 | SW: `config.js` xatosida HTML qaytmaydi, 404 keshlanmaydi, **ochiq oynalarning keshi o‘chirilmaydi** | `51-sw-tiklanish.mjs` |
| 1, 12 | saqlagandan keyin oyna **darhol yopilsa**, fonga o‘tsa yoki internet uzilsa — yozuv diskda qoladi | `54-uzilish-va-hisob.mjs` |
| 1, 7 | LocalStorage **o‘qilmasa**, diskdagi ma‘lumot ustiga **yozilmaydi** (faqat o‘qish rejimi) | `54-uzilish-va-hisob.mjs` |
| 1, 2, 9 | `mergeStates` **boshqa hisobning guruhini ekranga qaytarmaydi**, lekin diskdan ham o‘chirmaydi (`mergeGroups` → `GROUPS_KEPT`) | `54-uzilish-va-hisob.mjs` |
| 1, 9 | sinxronni tejash **moliyaviy aniqlikni pasaytirmaydi**: `sync_probe()` tahrir, o‘chirish va ruxsat o‘zgarishini ham sezadi | `55-sinxron-tejash.mjs` |
| 10 | `schema-03-indekslar.sql` — **taklif**, avtomatik ishlamaydi; ruxsatlarni o‘zgartirmaydi va ma‘lumotga tegmaydi | `53-indeks-taklifi.mjs` |
| 1, 7, 12 | diskka tegadigan **yagona joy** — `ST` adapteri; ilovaning qolgan qismi `localStorage` ni ko‘rmaydi | `tests/boot-xavfsizligi.py`, `63-sqlite-adapter.mjs` |
| 1, 12 | Android da holat, muhr va jurnal **BITTA SQLite tranzaksiyasida**; xatoda ROLLBACK va `saveFail()` | `63-sqlite-adapter.mjs`, `65-android-barqarorlik.mjs` |
| 1, 2, 7 | SQLite ochilmasa **eskirgan LocalStorage nusxasiga jim qaytilmaydi** — xavfsiz tiklash rejimi | `63-sqlite-adapter.mjs` |
| 1, 2, 11 | zaxira — kanonik **SHA-256** konverti; bir bayt o‘zgarsa import RAD etiladi, mavjud ma‘lumot joyida qoladi | `64-zaxira-kochirish.mjs` |
| 1, 2 | bir xil zaxirani ikki marta import qilsa yozuvlar **takrorlanmaydi** | `64-zaxira-kochirish.mjs` |
| 7 | qulf kodi, barmoq izi (`credId`) va sessiya tokeni **zaxira fayliga tushmaydi** (`SECRET_FIELDS`) | `64-zaxira-kochirish.mjs` |
| 1, 2 | jarayon **saqlash o‘rtasida o‘ldirilsa** diskda yarim holat qolmaydi | `65-android-barqarorlik.mjs` |

---

## 0. Eng muhimi — foydalanuvchi ma‘lumoti muqaddas

Bu ilovada odamning **haqiqiy puli** hisoblanadi. Bitta yo‘qolgan yozuv —
bu bitta yo‘qolgan pul. Shuning uchun:

> **Dastur yangilanishi mavjud ma‘lumotni o‘chirmaydi, o‘zgartirmaydi,
> takrorlamaydi va yangi ma‘lumot qo‘shmaydi.**

Bu qoidaning istisnosi yo‘q. Foydalanuvchi **o‘zi** bosgan tugmagina
ma‘lumotni o‘zgartiradi.

---

## 1. Boot (ilova ochilishi) qoidalari

| Holat | Nima bo‘lishi SHART |
|---|---|
| Saqlangan ma‘lumot bor | o‘qiladi, faqat **yetishmayotgan idishlar** qo‘shiladi (`normalizeState`) |
| Ma‘lumot umuman yo‘q | bo‘sh holat (`emptyState`), **diskka hech narsa yozilmaydi** |
| JSON o‘qilmadi (buzilgan) | `bootIssue='parse'` — **asl satr joyida qoladi**, nusxasi `birga_v1_broken` ga olinadi, `save()` bloklanadi, ekranda tiklash yo‘li |
| JSON o‘qildi, **tuzilishi noto‘g‘ri** | `bootIssue='shape'` (`badShape()`) — yuqoridagi bilan bir xil: asl nusxa joyida, yozish yo‘q |
| **LocalStorage o‘qilmadi** (istisno) | `bootIssue='read'` — «ma‘lumot yo‘q» deb hisoblanMAYDI, bo‘sh holat ustiga **yozilmaydi** |
| `version` maydoni yo‘q | **migratsiya** (`version = 1`), almashtirish EMAS |

Boot paytida **`save()` chaqirilmaydi**. Diskka faqat foydalanuvchi biror
amal qilganda yoziladi.

### Faqat o‘qish (tiklash) rejimi

`bootIssue` qo‘yilgan bo‘lsa ilova **faqat o‘qish** rejimida ishlaydi:

- `save()` hech narsa yozmaydi (`return false`);
- global `click` qo‘riqchisi yozadigan amallarni **to‘xtatadi** —
  ruxsat etilganlar `RO_OK` ro‘yxatida (ko‘rish, filtr, zaxira olish,
  tiklash), qolganiga `roDenied()` sababini aytadi;
- «+» tugmasi (FAB) **ko‘rinmaydi**;
- ekran tepasida `brokenBanner()` — nusxa olish / qayta urinish /
  ataylab nolidan boshlash.

Rejimdan chiqish **faqat foydalanuvchining bevosita amali** bilan:
Sozlamalar ▸ «Shaxsiy ma‘lumot» da zaxirani joylash (tasdiq so‘raladi,
buzilgan aslning nusxasi baribir `birga_v1_broken` da qoladi) yoki
«Nolidan boshlash» (ikki marta tasdiq).

### Demo ma‘lumot — faqat izolyatsiyalangan muhitda

**`seed()` (namuna ma‘lumot) hech qachon avtomatik chaqirilmaydi.** Uning
yo‘li `demoIfAsked()` da va **to‘rtta** shart bir vaqtda kerak:

1. `isTestEnv()` — `localhost`, `127.*`, `*.local`, ichki tarmoq yoki
   `file://`. **Jonli ilova (`shogoyos-dotcom.github.io`) bu tekshiruvdan
   o‘tmaydi**, ya‘ni productionда `?demo=1` bilan ham hech narsa
   qo‘shilmaydi;
2. manzilda `?demo=1`;
3. saqlangan ma‘lumot **bo‘sh**;
4. `bootIssue` yo‘q.

---

## 2. Eski formatdagi yozuvlar

Eski nusxalarda guruh ulushi kassada `groupId` bilan alohida yozuv bo‘lib
yotgan bo‘lishi mumkin. Ular:

- **o‘chirilmaydi** — foydalanuvchining tarixi;
- **hisobga kirmaydi** — aks holda guruh ulushi ikki marta sanaladi.

Shuning uchun **hamma hisob-kitob `ownTx()` orqali o‘tadi**, yozish esa
`state.transactions` ga. Yangi joyda `state.transactions` ni to‘g‘ridan-
to‘g‘ri yig‘manG.

---

## 3. Nimalar saqlanishi shart

Amaliyotlar (ID, sana, summa, izoh) · hisoblar va boshlang‘ich qoldiqlar ·
tovarlar, narxlar, ombor harakatlari · guruhlar, a‘zolar, qarzlar,
hisob-kitoblar · cheklar va eslatmalar · kategoriyalar · `entryTx` va
boshqa bog‘lanishlar · PIN/qulf, til, mavzu, valyuta va qolgan sozlamalar.

Hisoblash algoritmi tuzatilgani sababli **hisobotdagi natija** o‘zgarishi
mumkin — lekin **asl yozuvlar** o‘zgarmaydi.

---

## 4. Sinxronizatsiya

- `loadGroups()` so‘rov ketayotgan `SB_UID` ni eslab qoladi; javob
  kelganda foydalanuvchi almashgan bo‘lsa — javob **tashlab yuboriladi**.
- Xato (RLS, tarmoq, to‘liqsiz javob) — **kesh va ekrandagi ma‘lumot
  joyida qoladi**. Bo‘sh ro‘yxat bilan almashtirilmaydi.
- **Eskirgan javob** (bitta foydalanuvchining ichida ham): har so‘rovga
  tartib raqami beriladi (`GLOAD_SEQ`), yangirog‘i qo‘llangandan keyin
  kelgan eski javob **tashlab yuboriladi** (`reqNo < GLOAD_APPLIED`).
- Javob **shakli** ham tekshiriladi: qator obyekt bo‘lmasa yoki `id`
  bo‘lmasa — to‘liqsiz javob, kesh joyida qoladi.
- Kesh **foydalanuvchi kesimida** va **egasi yozilgan holda**:
  `birga_groups_cache_<uid>` → `{v, uid, groups}`. `gcacheRead(uid)`
  egasini tekshiradi; **egasi noma‘lum** (eski uidsiz
  `birga_groups_cache`) yoki boshqa odamning keshi **ko‘rsatilmaydi** —
  lekin **o‘chirilmaydi ham**, diskda joyida qoladi.
- **Hisob almashganda** oldingi hisobning guruhlari ekranda **vaqtincha
  ham** turmaydi: `applySession()` uid o‘zgarishini sezib, `state.groups`
  ni darhol bo‘shatadi va yangi egasining keshini qo‘yadi — serverning
  javobini kutmasdan. **Birinchi kirishda** (oldingi uid yo‘q) mavjud
  ro‘yxatga tegilmaydi: eski nusxadagi mahalliy guruhlar bekorga
  yo‘qolmasin.
- Sessiya o‘qilmasa, lekin qurilmada Supabase tokeni bo‘lsa —
  **yangi anonim hisob ochilmaydi** (`hasStoredSession()`).
- **Javobning ICHKI MASSIVLARI ham tekshiriladi** (PHASE 03.1):
  `entries`, `settlements`, `members`, `stock_items`, `stock_moves`,
  `group_notes` — so‘ralgan bo‘lsa, massiv bo‘lishi SHART. Aks holda
  javob «to‘liqsiz» hisoblanadi va **ishonchli kesh joyida qoladi**;
  hisobot ustida «YAKUNIY emas» ogohlantirishi chiqadi (`staleNote`).
- **Birinchi autentifikatsiyada** egasi aniqlanmagan guruhlar
  **ko‘rsatilmaydi** (ular boshqa hisobniki bo‘lishi mumkin), lekin
  **diskdan o‘chirilmaydi**: `GROUPS_KEPT` ularni saqlaydi,
  `stateForDisk()` esa har yozishda qaytarib yozadi. Foydalanuvchiga
  Guruhlar ekranida aytiladi.
- **Sessiya vaqtincha o‘qilmasa** (`SESSION_PENDING`), internet
  tiklanganda va ilovaga qaytilganda **qayta urinib ko‘riladi**
  (`retrySession`) — yangi anonim hisob baribir ochilmaydi.
- **Noto‘g‘ri moliyaviy qiymat jim ravishda 0 ga aylanmaydi** (PHASE 03.4).
  Summa, ulush, miqdor va narx `sMoney()` dan o‘tadi: son bo‘lmasa
  (`null`, matn, obyekt, 10¹⁵ dan katta) `null` qaytadi va **butun
  yozuv ro‘yxatga kiritilmaydi**. Yozuvning o‘zi serverda joyida
  qoladi — biz tuzatmaymiz va o‘chirmaymiz. Nechta yozuv o‘qilmagani
  `badRowsNote()` bilan **ochiq aytiladi**. Amaliyotning birorta ulushi
  o‘qilmasa ham butun amaliyot chiqariladi: yarim ulush balansni
  battar buzardi.
- **Bo‘sh RPC javobi qayta yozishga sabab bo‘lmaydi** (PHASE 03.6).
  `add_member` muvaffaqiyatli ishlab, javobi bo‘sh qaytsa, ilova
  `insert` ni **takrorlamaydi** (a‘zo serverda bo‘lishi mumkin);
  ro‘yxat qaytadan o‘qiladi va holat aytiladi. `invite_link` bo‘sh
  javobda eski ustunga qaytmaydi.
- **Bir nechta oyna** (PHASE 03.1 da qayta ishlangan). `storage`
  hodisasi atomarlikni KAFOLATLAMAYDI, shuning uchun:
  har yozishda diskdagi nusxa **birlashtiriladi**, yozgandan keyin
  **qayta o‘qib tekshiriladi**, har yozuvga **muhr** qo‘yiladi
  (`birga_v1_w`: kim va nechanchi), har oyna **o‘zi yozgan**
  yozuvlarni 8 soniya qo‘riqlaydi (`MY_WRITES`), «tuzatish» esa
  **Web Locks** ichida bajariladi. Natija: qo‘shish, tahrirlash va
  o‘chirish bir vaqtda bo‘lsa ham hech narsa jim yo‘qolmaydi
  (`49-parallel-yozish.mjs`).

---

## 4.1 Backend adapter va ko‘chirish

- Serverga tegadigan **hamma** chaqiruv `BE` adapteridan o‘tadi; `SB`
  (supabase-js mijozi) ilovaning qolgan qismiga ko‘rinmaydi
  (`tests/boot-xavfsizligi.py` qo‘riqlaydi).
- API manzili va **ochiq** kalit faqat `config.js` da. Maxfiy kalit
  repoda ham, brauzerda ham bo‘lmaydi.
- Server almashtirilganda **foydalanuvchi ID lari, moliyaviy yozuvlar
  va bog‘lanishlar saqlanishi SHART**: `tools/backend/zaxira.sh` →
  `tiklash.sh` zanjiri canonical hash, sonlar va UID larni o‘zi
  solishtiradi, farq chiqsa `exit 1` qiladi.
- Ko‘chirish **izolyatsiyalangan** bazada sinaladi
  (`52-backend-kochirish.mjs`) — production ga ulanilmaydi.
- **Pullik xizmat foydalanuvchining ruxsatisiz ulanmaydi.**
- Serverni almashtirishning batafsil tartibi, parol xeshlari, sessiyalar
  va qaytish yo‘li — [`BACKEND-MIGRATION.md`](BACKEND-MIGRATION.md).
  **Sessiyalar ataylab ko‘chmaydi** (JWT secret boshqa), shuning uchun
  ko‘chirishdan oldin foydalanuvchiga «hisobni emailga bog‘lang»
  deyiladi — anonim hisobning paroli yo‘q.

---

## 4.2 Sinxronni tejash (PHASE 03.2)

- Avval har **25 s** da HAMMA guruh qaytadan yuklanardi: o‘lchovda bu
  bitta foydalanuvchiga ~720 KB javob, soatiga ~100 MB
  (`tests/logs/phase03.2/yuklama-oldin.md`).
- Endi avval **`sync_probe()`** so‘raladi — foydalanuvchi ko‘radigan
  hamma qatorning nazorat summasi (32 belgi). Summa o‘zgarmagan bo‘lsa
  to‘liq sinxron **qilinmaydi**.
- **Nazorat summasi `max(updated_at)` dan ko‘ra ishonchli:**
  `groups`, `members`, `settlements`, `stock_items` da `updated_at`
  ustuni yo‘q; o‘chirish hech qanday vaqt belgisini o‘zgartirmaydi;
  guruhdan chiqarilganda esa ko‘rinadigan qatorlar kamayadi. Summa
  uchala holatni ham ushlaydi.
- Eski serverda funksiya yo‘q (`sbHasProbe = false`) — o‘shanda
  **avvalgidek** to‘liq sinxron ishlaydi.
- Summa **to‘liq sinxrondan oldin** o‘qiladi va faqat sinxron
  muvaffaqiyatli bo‘lsa eslab qolinadi. Xato bu tomonga ketadi:
  **ortiqcha** sinxron bo‘lishi mumkin, o‘tkazib yuborilgan o‘zgarish
  esa — yo‘q.
- Har **10 daqiqada** baribir bitta to‘liq sinxron bo‘ladi (zaxira yo‘l).
- So‘rovlar **birlashtiriladi**: bir vaqtda bitta so‘rov ketadi. Lekin
  uchayotgan so‘rov javobi shunchaki qaytarilmaydi — u bizdan oldin
  boshlangan bo‘lishi mumkin, shuning uchun tugagach **yana bir marta**
  so‘raladi (nechta parallel chaqiruv bo‘lsa ham — ortiqcha so‘rov
  aynan bitta).
- Xatoda interval **eksponenta + jitter** bilan o‘sadi (25 s → 400 s);
  internet yo‘q bo‘lsa so‘rov **umuman yuborilmaydi**.
- **Yangi joyda `loadGroups()` ni to‘g‘ridan-to‘g‘ri chaqirish mumkin**
  (u baribir birlashtiriladi), lekin davriy tekshiruv uchun
  **`syncIfChanged()`** ishlatilsin.

---

## 4.3 Haqiqiy delta sinxron (PHASE 03.3)

PHASE 03.2 da `sync_probe()` «o‘zgardimi?» degan savolga javob berardi,
lekin o‘zgargan bo‘lsa **butun** ma‘lumot qaytadan kelardi. Endi faqat
**o‘zgargan qatorlar** keladi.

### Server tomoni — `schema-03-delta.sql` (TAKLIF, avtomatik ishlamaydi)

| Nima | Vazifasi |
|---|---|
| `change_log` | **qo‘shib boriladigan** jurnal: `(id, group_id, tbl, row_id, op, at)`. `op` — `'u'` (qo‘shildi/tahrirlandi) yoki `'d'` (o‘chirildi) |
| `group_rev` | guruhning **reviziyasi**: har o‘zgarishda `rev` bittaga oshadi |
| `log_change()` | AFTER trigger, **SECURITY DEFINER**, 7 jadvalda. `to_jsonb(new)`/`to_jsonb(old)` orqali ishlaydi |
| `sync_rev()` | foydalanuvchi **ko‘radigan** guruhlarning `{group_id: rev}` xaritasi |
| `sync_delta(cur, limit)` | kursordan keyingi o‘zgarishlar: `{cur, more, too_old, rev, del, upd}` |
| `change_log_floor` | tozalangan nuqta (**retention watermark**) |
| `change_log_prune(interval)` | jurnalni tozalashning **yagona** xavfsiz yo‘li |

**Nega timestamp emas:** o‘chirish hech qanday `updated_at` ni
o‘zgartirmaydi, `groups`/`members`/`settlements`/`stock_items` da u
ustun **umuman yo‘q**, guruhdan chiqarilganda esa qator o‘chmaydi —
shunchaki **ko‘rinmay qoladi**. Uchala holat ham jurnal va reviziya
orqali ushlanadi:

| Holat | Qanday yetib keladi |
|---|---|
| Yangi / tahrirlangan yozuv | `change_log.op='u'` → `upd` da to‘liq qator |
| O‘chirilgan yozuv | `change_log.op='d'` → `del` da `{tbl, id}` |
| Guruhdan chiqarildi | `sync_rev()` da **o‘sha guruh yo‘q** → mijoz uni o‘chiradi (`dropGoneGroups`) |
| Omborni ko‘rish huquqi bekor qilindi | `members` qatori `can_stock=false` bo‘lib keladi, RLS esa `stock_*` qatorlarini bermaydi → mijoz keshdagi omborni **tozalaydi** |
| Jurnal kesilgan (kursor juda eski) | `too_old: true` → **to‘liq sinxron** |

### KURSOR GURUH BO‘YICHA (PHASE 03.4) — eng muhim qoida

`change_log.seq` — **global** `bigserial`, va uning qiymati
**commit tartibiga teng emas**. 03.3 da kursor bitta global son edi
va bu yozuvni BUTUNLAY yo‘qotardi:

```
A tranzaksiyasi G1 ga yozdi → seq 5 oldi, COMMIT qilmadi
B tranzaksiyasi G2 ga yozdi → seq 6 oldi va COMMIT qildi
mijoz sinxronladi           → kursor = 6
A keyin commit qildi        → seq 5 kursordan ORQADA qoldi
```

Ikki o‘zgarish bu zanjirni uzadi va **ikkisi ham kerak**:

1. **Kursor `{guruh_id: seq}`** — boshqa guruhdagi yozish bizning
   guruhimizning kursorini surmaydi.
2. **`log_change()` guruh qulfini `seq` dan OLDIN oladi** — shunda
   bitta guruh ichida `seq` tartibi commit tartibiga **teng**
   bo‘ladi (ikkinchi yozuvchi `seq` ni umuman olmaydi).

> **Qulfni `seq` dan keyin olish — xato.** 03.3 da shunday edi:
> ikkinchi yozuvchi kutardi, lekin `seq` ni allaqachon olib
> qo‘ygan bo‘lardi. Mexanik tekshiruv — kutayotgan yozuvchida
> `change_log_seq_seq.last_value` **o‘smaydi**
> (`60-delta-izchillik.mjs` ▸ 2).

Strategiyalarni to‘liq baholash (snapshot kursori, commit vaqti va
nega ular rad etilgani) — `tests/logs/phase03.4/kursor-strategiya.md`.

### Mijoz tomoni

```
pollTick() → syncIfChanged()
   ├─ sbHasDelta && kursor bor → sync_rev()  ── reviziya o‘zgarmadi → HECH NARSA
   │                                         └─ o‘zgardi → sync_delta() (bo‘lak-bo‘lak)
   ├─ sbHasDelta yo‘q → sync_probe() (PHASE 03.2 yo‘li)
   └─ ikkisi ham yo‘q → to‘liq sinxron (eski server)
```

- `DELTA_CUR` — `{gid: seq}`, `localStorage['birga_delta']` da
  **foydalanuvchi kesimida**. Alohida `DELTA_REV` kerak emas: kursor
  quvib olinganda reviziyaga teng bo‘ladi.
- **URUG‘ (kursorning boshlang‘ich qiymati) to‘liq sinxrondan OLDIN
  o‘qiladi** (PHASE 03.4). 03.3 da KEYIN o‘qilardi va oradagi
  o‘zgarish abadiy o‘tkazib yuborilardi: sinxron T1 dagi holatni
  olib kelgan, kursor esa T2 ga qo‘yilgan bo‘lardi. Endi kursor
  T0 ≤ T1 — ya‘ni ortiqcha qo‘llash bo‘lishi mumkin (zararsiz,
  `putRow()` id bo‘yicha almashtiradi), o‘tkazib yuborish esa
  **yo‘q**.
- **KESH KURSORDAN OLDIN yoziladi** (PHASE 03.4). Kesh yozilmasa
  (xotira to‘ldi) kursor oldinga **surilmaydi** — aks holda kursor
  «ko‘rdim» deb turib, kesh eski holatda qolardi.
- **Kursor va kesh bir-biriga mos bo‘lishi shart**: `birga_delta` da
  guruhlar ro‘yxati ham saqlanadi va keshdagi ro‘yxat bilan
  solishtiriladi. Mos kelmasa yoki qiymat son bo‘lmasa — kursor
  bekor qilinadi va to‘liq sinxron bo‘ladi.
- **Ombor huquqi QAYTA berilsa — to‘liq sinxron.** Huquq
  qaytarilganda serverda faqat `members` qatori o‘zgaradi; ombor
  qatorlarining jurnal yozuvlari esa kursordan ancha oldin, ya‘ni
  delta ularni **hech qachon** keltirmaydi va ombor bo‘sh bo‘lib
  ko‘rinardi.
- `applyDelta()` **atomar**: holatning chuqur nusxasi ustida ishlaydi va
  faqat hammasi muvaffaqiyatli bo‘lsa haqiqiy holatga o‘tadi. O‘rtada
  xato chiqsa — hech narsa o‘zgarmaydi va **to‘liq sinxronga** qaytiladi.
- **Bo‘laklash:** `more: true` bo‘lsa keyingi bo‘lak so‘raladi
  (`DELTA_STEP = 400`). Atomarlik **har bo‘lak** darajasida: bo‘lak
  to‘liq qo‘llanadi, kesh yoziladi, keyin kursor yangilanadi va
  diskka yoziladi. Zanjir o‘rtasida uzilsa **progress yo‘qolmaydi**:
  keyingi tekshiruv aynan o‘sha joydan davom etadi, natija esa
  o‘shangacha «YAKUNIY emas» deb belgilanadi (`syncStale`).
- **To‘liqsiz natija yakuniy deb ko‘rsatilmaydi:** bo‘laklash
  tugamagan bo‘lsa hisobot va dashboard ustida ogohlantirish turadi.
- **To‘liq sinxron zaxira yo‘l bo‘lib QOLADI:** `too_old`, delta xatosi,
  yangi guruh, hisob almashishi va har **6 soatda** bir marta
  (`FULL_SAFETY`) baribir to‘liq sinxron bo‘ladi.
- **Delta va to‘liq sinxron BITTA mapperdan o‘tadi** (`rowToGroup`,
  `rowToEntry`, `rowToMove`, …) — ikkisi bir-biridan ajralib
  ketmasligi uchun. Yangi maydon qo‘shsangiz mapperga qo‘shing,
  ikki joyga emas.
- Hisob almashganda `DELTA_CUR`, `DELTA_REV`, `PROBE_LAST`,
  `PROBE_PENDING`, `GLOAD_NEXT`, `GLOAD_P`, `GLOAD_UID`, `FULL_AT`
  **hammasi tozalanadi** — boshqa hisobning kursori ishlatilmaydi.

### Jurnalni tozalash — `change_log_prune()` dan boshqa yo‘l YO‘Q

Tozalangan nuqta `change_log_floor` ga yoziladi va `too_old` shunga
qaraydi. 03.3 da `min(seq)` bilan tekshirilardi — jurnal
**butunlay** tozalansa `NULL` bo‘lib tekshiruv o‘tkazib yuborilardi
va mijoz «hammasini ko‘rdim» deb o‘ylardi.

**`delete from change_log ...` deb qo‘lda yozish taqiqlanadi.**
Faqat `change_log_prune(interval)`: u watermark ni o‘chirishdan
**oldin**, bitta tranzaksiyada yozadi. EXECUTE huquqi hech kimga
berilmagan. Xavfni test ham ko‘rsatadi
(`56-delta-server.mjs` ▸ 11a).

Tozalashdan keyin kursorni **faqat `sync_rev()`** beradi.

Sinovlar: `56-delta-server.mjs` (server semantikasi),
`57-delta-mijoz.mjs` (mijoz), `58-sql-xavfsizligi.mjs` (SQL),
`59-barqarorlik-03-3.mjs` (barqarorlik),
`60-delta-izchillik.mjs` (**haqiqiy parallel tranzaksiyalar**),
`61-delta-urug.mjs` (urug‘, atomarlik, huquq qaytarilishi).

---

## 4.4 Yozish jurnali — `birga_v1_j` (PHASE 03.3)

PHASE 03.1 da `MY_WRITES` **faqat xotirada** turardi va 8 soniya
ishlardi. Ikki kamchiligi bor edi: boshqa oyna uni **ko‘rmasdi**, va
qayta yuklanishdan keyin **yo‘qolardi**.

Endi yozuvlar **diskka** ham belgilanadi:

```
localStorage['birga_v1_j'] = { "<jadval>": { at: <ms>, rows: { "<id>": 1 } } }
```

- `jrnMark(tbl, id)` — yozishdan oldin belgilaydi, `jrnAck` — tasdiqlab
  o‘chiradi, `jrnPrune` — `JRN_TTL` (120 s) dan oshganini tashlaydi.
- `isPendingWrite(id)` **hamma jadvalni** tekshiradi.
- Jurnal **cheklangan**: TTL bilan tozalanadi, ya‘ni cheksiz o‘smaydi.

**BU TRANZAKSIYA EMAS va shunday deb yozilmaydi.** LocalStorage da
atomar ko‘p-kalitli yozish **yo‘q**; haqiqiy tranzaksiya IndexedDB yoki
SQLite talab qiladi, **qoida 7** esa IndexedDB ni taqiqlaydi. Jurnal
nima beradi:

| Beradi | Bermaydi |
|---|---|
| boshqa oyna bizning yozuvimizni **ko‘radi** | bir vaqtda yozishda butun holatning atomarligi |
| qayta yuklanishdan keyin ham **saqlanadi** | yozish o‘rtasida uzilganda yarim holatdan qutqarish |
| soat sakrasa ham TTL bilan **tozalanadi** | — |

Android da (PHASE 04 D) jurnal **holat bilan birga**, bitta SQLite
tranzaksiyasiga tushadi — pastga qarang.

---

## 4.5 Storage adapter `ST` (PHASE 04 D)

**Diskka tegadigan YAGONA joy — `ST`.** `BE` serverga tegadigan yagona
joy bo‘lgani kabi: ilovaning qolgan qismi `localStorage` ni
**ko‘rmaydi**. `tests/boot-xavfsizligi.py` buni har CI da tekshiradi
(`ST` ichidan tashqarida `localStorage.` uchrasa — yiqitadi).

| Amal | Nima |
|---|---|
| `ST.get(k)` | satr yoki `null`; o‘qilmasa **xato tashlaydi** |
| `ST.set(k, v)` | yozadi; yozilmasa **xato tashlaydi** |
| `ST.del(k)` | o‘chiradi |
| `ST.tx(fn)` | `fn` ichidagi hamma yozuv **bitta tranzaksiyada** |
| `ST.authKeys()` | `sb-*-auth-token` kaliti bormi |
| `ST.hydrate(cb)` | boshlanishida diskdan o‘qiydi (SQLite da **async**) |
| `ST.onFail(cb)` | kechikkan yozish xatosi (faqat SQLite) |

### Ikki amalga oshirish

| | **WebStorageAdapter** (PWA) | **SQLiteStorageAdapter** (Android) |
|---|---|---|
| Do‘kon | `localStorage` | `kv(k, v, n, at)` jadvali |
| O‘qish | to‘g‘ridan-to‘g‘ri | xotiradagi **ko‘zgu** (sinxron) |
| Yozish | sinxron | **navbat** + `executeSet(transaction: true)` |
| Xato | `set()` xato tashlaydi → `saveFail()` | `onFail` → `saveFail()` (bir tik kechikadi) |
| Hajm chegarasi | ~5 MB | qurilma diskining o‘zi |

### Qat‘iy qoidalar

1. **Boot gate.** `stateBoot()` diskdan o‘qiydigan hamma ishni
   (`bootLoad`, `normalizeState`, `demoIfAsked`, muhr, `SYNC.lastOk`)
   bitta joyga yig‘adi va **faqat** `ST.hydrate()` dan keyin ishlaydi.
   SQLite asinxron ochilgani uchun undan oldin holat tuzib bo‘lmaydi.
   Yangi joyda diskni **parse paytida** o‘qimang.
2. **`sbStart()` ham gate ichida.** `hasStoredSession()` diskni
   o‘qiydi: hydrate dan oldin chaqirilsa ko‘zgu bo‘sh bo‘lardi va
   token YOTGANIDA ham **yangi anonim hisob** ochilardi — ya‘ni
   foydalanuvchi guruhlarini yo‘qotardi.
3. **Sessiya tokeni `ST` ga yoziladi.** `createClient(..., {auth:
   {storage: …}})` orqali. Web da kalit ham, qiymat ham avvalgidek
   (mavjud sessiyalar saqlanadi); Android da token SQLite ga tushadi.
4. **SQLite OCHILMASA — LocalStorage ga JIM QAYTILMAYDI.** U eskirgan
   bo‘lishi va eski balansni ko‘rsatishi mumkin. O‘rniga
   `bootIssue = 'read'` — **xavfsiz tiklash rejimi**: ilova faqat
   o‘qiydi, sababini yozadi, foydalanuvchi zaxiradan tiklaydi.
5. **Yozish yiqilsa ko‘zgu diskdan qayta o‘qiladi** (`resync`), keyin
   `onFail`. Shuning uchun `saveFail()` **diskdagi haqiqiy** holatni
   tiklaydi, saqlanmagan amalni emas.
6. **Nega butun holat bitta hujjat bo‘lib saqlanadi:** ilova `state`
   ni yuzlab joyda **sinxron** o‘qiydi, SQLite esa asinxron.
   Maydon-maydon jadvalga yoyish moliyaviy kodning har bir yo‘lini
   asinxronga aylantirishni talab qilardi. Hujjat ko‘rinishining
   qo‘shimcha foydasi: summalar JSON dagi **butun son** bo‘lib qoladi
   va hech qachon `REAL`/`double` ga aylanmaydi — **tiyin yo‘qolishi
   mumkin emas**. Maydonlar jadvaliga o‘tish —
   `ANDROID-CAPACITOR-REJA.md` ▸ 3.

Testi: `63-sqlite-adapter.mjs` (adapter), `65-android-barqarorlik.mjs`
(o‘rnatish, yangilanish, majburan yopilish, saqlash o‘rtasida
o‘ldirish, xotira to‘lishi, tarmoq, ruxsat).

---

## 4.6 Zaxira konverti va ko‘chirish (PHASE 04 E)

PWA va Android WebView ning xotirasi **alohida** — ma‘lumot
avtomatik ko‘chmaydi. Yo‘l bitta: JSON zaxira.

```json
{ "birga": 1, "at": "<ISO>", "counts": {…}, "sha256": "<hex>", "data": {…} }
```

| Qoida | Nega |
|---|---|
| `sha256` — `data` ning **kanonik** ko‘rinishi xeshi (`canonJson`: kalitlar alifbo bo‘yicha, bo‘shliqsiz) | fayl qayta formatlansa xesh o‘zgarmaydi, bitta raqam o‘zgarsa darhol mos kelmaydi |
| Xesh mos kelmasa — **import RAD etiladi** | buzilgan nusxa mavjud ma‘lumot ustiga tushmasin |
| Import **almashtiradi**, qo‘shmaydi | bir xil faylni ikki marta joylasa yozuv takrorlanmaydi |
| Yozish **bitta `ST.tx` ichida** | yarim almashgan holat bo‘lmaydi |
| Import so‘ngida **yozuvlar soni va pul qoldig‘i solishtiriladi** | farq bo‘lsa foydalanuvchiga aytiladi |
| `SECRET_FIELDS` — qulf, barmoq izi, token **eksport qilinmaydi** | zaxira oddiy fayl, u Telegramga ham ketishi mumkin |
| Konvertsiz (eski) zaxira ham joylanadi | lekin xesh yo‘qligi **ochiq aytiladi** |
| Asl PWA ma‘lumoti **o‘chirilmaydi** | eksport faqat o‘qiydi |

Testi: `64-zaxira-kochirish.mjs`.

---

## 5. O‘chirish amallari

- `zero-data` — faqat foydalanuvchi bosganda, tasdiq bilan.
- **Yangilanish hech qachon o‘chirish funksiyasini chaqirmaydi.**
- Demo ma‘lumotni «qaytaradigan» tugma yo‘q va bo‘lmaydi.

---

## 6. Service worker

- Faqat `birga-` prefiksli eski keshlar tozalanadi (bitta originda boshqa
  ilovalar ham bo‘lishi mumkin).
- `localStorage`, `sessionStorage`, IndexedDB ga **umuman tegmaydi**.
- Storage kalitlari va origin o‘zgarmaydi.
- **Install xatoni yutmaydi** (PHASE 03): `addAll` yarmida uzilsa install
  yiqiladi va eski, **ishlaydigan** SW joyida qoladi.
- **`config.js` alohida yo‘ldan o‘tadi** (PHASE 03.1): xatoda HTML
  qaytarilmaydi (brauzer uni JS deb o‘qib ilovani buzardi) — tarmoq →
  keshdagi config → bo‘sh JS.
- **Xato javob keshlanmaydi** (PHASE 03.1): faqat `resp.ok` javoblar
  keshga tushadi, ya‘ni bir martalik 404 abadiy qolib ketmaydi.
- **Ochiq oynalarning keshi o‘chirilmaydi** (PHASE 03.1): faollashuvda
  SW oynalardan qaysi versiyada ekanini so‘raydi
  (`birga-which-build`) va ular ishlatayotgan `birga-<build>` keshini
  saqlab qoladi.
- **600 ms da javob bermagan oynaning keshi DARHOL o‘chirilmaydi**
  (PHASE 03.3): fonda turgan yoki band oyna ulgurmasligi mumkin.
  Shuning uchun kesh avval «da‘vosiz» deb **belgilanadi**
  (`birga-keep` keshida, chunki SW global o‘zgaruvchilari uyqudan keyin
  yo‘qoladi) va faqat **3 kundan** keyin (`GRACE`) o‘chadi.
- **Zaxira qobiq `caches.match()` dan olinmaydi** (PHASE 03.3):
  u HAMMA keshni qarab, eski — hatto PHASE 03 dan oldingi —
  `index.html` ni qaytarib qo‘yishi mumkin (eski kesh endi
  «da‘vosiz» muddati ichida saqlanadi). `cachedShell()` joriy keshni
  birinchi qaraydi va keshni faqat **o‘z** `app.<hash>.js` / `.css`
  fayllari ham shu keshda bo‘lsa yaroqli deb hisoblaydi.
- **Yarim yangilanish berilmaydi** (PHASE 03.5): yangi `index.html`
  keldi, lekin uning `app.<hash>.js` / `.css` fayllari hali yo‘q bo‘lsa,
  SW avval juftlikni to‘liq olib keladi; kelmasa — **keshdagi eski,
  ishlaydigan HTML** beriladi. Sahifa JS siz bo‘m-bo‘sh ochilmaydi.
- Fayl nomi hash bilan (`app.<hash>.js`), ya‘ni **eski JS yangi HTML
  bilan juftlashib qolmaydi**; ilovada `meta[name=birga-build]` ↔
  `window.BIRGA_BUILD` qo‘riqchisi ham bor.

---

## 7. Test va muhit

- **Production Supabase bazasiga tegilmaydi.** Testlarda bulut yo bloklanadi,
  yo dublyor (`addInitScript`) qo‘yiladi.
- Har bir aniqlangan xatoga **regressiya testi** yoziladi, eski testlar
  o‘chirilmaydi va zaiflashtirilmaydi.
- Ma‘lumot daxlsizligini `35-data-integrity.mjs`,
  `36-sinxron-daxlsizlik.mjs`, `37-sw-saqlash.mjs`,
  `38-production-himoya.mjs` va `39-sw-yangilanish.mjs` qo‘riqlaydi —
  ular **har PR da CI da** ishlaydi.
- Xavfsizlikni `40-rls.mjs` (RLS, hamma RPC × har bir rol,
  `has_function_privilege` matritsasi, guruhlararo izolyatsiya),
  `41-xavfsizlik.mjs` (XSS, CSP, SRI, kalitlar, taklif havolasi),
  `42-zaxira.mjs` (import/eksport), `43-ombor-huquqi.mjs`
  (`can_stock` serverdan ekranga), `44-migratsiya.mjs` (idempotentlik,
  canonical hash, ikkala rollback, pgcrypto, **ilova ↔ SQL moslik
  matritsasi**) va `45-rpc-fallback.mjs` (RPC xatosida eski yo‘lga
  qaytmaslik, **bo‘sh javobda qayta insert qilmaslik**) qo‘riqlaydi.
- PHASE 03 dan beri: `46-qiymat-validatsiya.mjs` (noto‘g‘ri moliyaviy
  qiymat), `47-uzun-royxat.mjs` (uzun ro‘yxat bo‘lib chiziladi, jami
  esa to‘liq hisoblanadi) va `48-barqarorlik.mjs` (saqlash xatolarining
  to‘rt holati, bir nechta oyna, katta summa, tarmoq uzilishi, uzoq
  ishlash).
- PHASE 03.1 dan beri: `49-parallel-yozish.mjs` (uch oyna bir vaqtda
  qo‘shadi/tahrirlaydi/o‘chiradi — hech narsa yo‘qolmaydi),
  `50-sinxron-qatiy.mjs` (to‘liqsiz javob, egasi noma‘lum guruhlar,
  sessiyani qayta tekshirish) va `51-sw-tiklanish.mjs`
  (`config.js` xatosi, 404 keshlanmasligi, eski oynaning ishlashi).
- **Har bir to‘plam oxirida AYNAN `HAMMASI O‘TDI` yoziladi** — umumiy
  xulosa (`tools/test-log.py`) shu satrga qarab hisoblaydi.
- **Yig‘ilgan fayllar manbaga mos** bo‘lishi CI da tekshiriladi:
  `python3 tools/build.py --check` va `python3 tools/csp-hash.py --check`.
  Manba — `src/index.html` va `src/sw.js`; ildizdagi `index.html`,
  `app.<hash>.js`, `app.<hash>.css` va `sw.js` **qo‘lda
  tahrirlanmaydi**.
- **RLS testi production bazaga ULANMAYDI** — har safar vaqtincha
  mahalliy baza yaratadi (`tests/rls/README.md`).
- «Eski versiya» **qotirilgan commit** dan olinadi
  (`752abf1a111637bfd52e21287eb61e4dde6f10ef`), `origin/main` dan emas:
  aks holda `main` yangilangach test o‘z-o‘zini tekshirmay qo‘yardi.
- `35` service worker ni **bloklaydi** (yamoq yo‘qolmasin), `39` esa
  uni **yoqib** haqiqiy yangilanishni sinaydi — ikkisi birga telefondagi
  holatni qamrab oladi.

---

## 7.1 Xavfsizlik (PHASE 02 dan beri kuchda)

- **Maxfiy kalit repoda bo‘lmaydi.** `config.js` dagi `anon` kalit —
  ochiq kalit, u yerda bo‘lishi normal. `service_role` kaliti, SSH yoki
  API kalitlari esa **hech qachon**. `41-xavfsizlik.mjs` butun reponi
  tekshiradi.
- **Interfeysdagi cheklov himoya emas.** Har qanday odam to‘g‘ridan-
  to‘g‘ri API ga so‘rov yubora oladi, shuning uchun haqiqiy himoya —
  **RLS**. Yangi jadval yoki ustun qo‘shsangiz, siyosatini ham yozing va
  `40-rls.mjs` ga holat qo‘shing.
- **Serverdan kelgan hamma narsa — ishonchsiz ma‘lumot.** `loadGroups()`
  javobi `sText` / `sNum` / `sId` / `sDate` orqali o‘tadi, chek rasmi esa
  `safeImgSrc()` dan. Yangi maydon qo‘shsangiz shu yo‘ldan o‘tkazing.
- **Rasm manbasini hech qachon HTML ga yopishtirmang.** Faqat
  `esc(safeImgSrc(x))`, yoki DOM orqali `setAttribute`.
- **Taklif tokeni** `crypto.getRandomValues` bilan yaratiladi va
  serverda a‘zolarga ko‘rinmaydi (`member_invites` + `invite_link`).
- **SQL migratsiyasi — faqat ruxsat bilan.** Tayyor fayl
  `schema-02-security.sql` da, ortga qaytarish `schema-02-rollback.sql`
  da, qadamma-qadam yo‘riqnoma esa `MIGRATSIYA-REJA.md` da. Uni
  foydalanuvchi o‘zi, zaxira olgandan keyin run qiladi (0.0 ning
  10-bandi). **Production bazada sinab ko‘rilmaydi.**
- **PL/pgSQL da `NULL` — «ruxsat yo‘q» emas.** `if member_role(g) not in
  ('owner','editor')` a‘zo bo‘lmagan odamda `NULL` qaytaradi va `if`
  umuman ishlamaydi — tekshiruv chetlab o‘tiladi. Har doim
  `coalesce(member_role(g),'')` yozing va boshida `auth.uid() is null`
  ni tekshiring.
- **`create function` EXECUTE ni `PUBLIC` ga beradi.** Har bir yangi
  `security definer` funksiyadan keyin `revoke all … from public` va
  kerakli rolga aniq `grant`.
- **Taklifni egallash — qulf bilan.** `claim_member()` **guruh**
  qatorini ham, a‘zo qatorini ham `for update` bilan qulflaydi va
  natijani tekshiradi; ustiga `members(group_id, user_id)` noyob
  indeksi bor. Aks holda bitta odam bitta guruhdagi ikki xil taklifni
  parallel qabul qilib, ikki marta a‘zo bo‘lib qolardi.
- **`pgcrypto` ga tayanmang.** Supabase da u `extensions` sxemasida
  turadi, bizning funksiyalarimizda esa `search_path = public, pg_temp`
  — `gen_random_bytes()` **topilmaydi**. Token
  `gen_random_uuid()` × 2 dan yasaladi (yadroda, 244 bit).
- **Ustunni yopish — faqat RLS bilan bo‘lmaydi.** RLS qatorlarni
  filtrlaydi, ustunni emas. `claim_token` ga yozishni ustun huquqi
  (`revoke insert/update (claim_token)`) **va** trigger to‘sadi.
- **RPC xatosini farqlang.** «Funksiya yo‘q» (PGRST202 / 42883) —
  eski sxema, eski yo‘lga qaytsa bo‘ladi. «Permission denied»,
  timeout, tarmoq xatosi — **qaytmaslik kerak**, aks holda xavfsizlik
  chetlab o‘tiladi (`isMissingFn()`).
- **Zaxirani tiklash tartibi:** tekshir → ogohlantir → diskka yoz →
  endigina xotiradagi holatni almashtir. Yozish yiqilsa eski holat
  joyida qoladi (`42-zaxira.mjs`).

---

## 8. Qolgan qoidalar

Kod uslubi, i18n, skrinshot va hujjat talablari `CLAUDE.md` da.
