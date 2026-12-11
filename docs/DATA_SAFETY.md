# DATA SAFETY — ma‘lumot daxlsizligi (YAGONA ASOSIY MANBA)

Bu hujjat — foydalanuvchi ma‘lumotlari daxlsizligi bo‘yicha **yagona
asosiy manba**. U `AGENTS.md` va `CLAUDE.md` dagi hamma narsadan,
shuningdek [`TOKEN_RULES.md`](TOKEN_RULES.md) dagi tejash
qoidalaridan ham **ustun** turadi va **barcha PHASE bosqichlariga**
tatbiq etiladi.

> **Birorta talab buzilsa, yangilanishni `main` branchga birlashtirma
> va nashr qilma.**

## 12 majburiy qoida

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

## Koddagi joylari

| Funksiya / joy | Nima qiladi |
|---|---|
| `ST` adapteri | diskka tegadigan **yagona** joy; `ST` dan tashqarida `localStorage` ishlatilsa CI yiqitadi |
| `stateBoot()` + `ST.hydrate()` | diskdan o‘qish faqat shu yerda; SQLite asinxron |
| `bootLoad()` / `badShape()` / `keepBroken()` | buzilgan ma‘lumot **ustiga yozilmaydi**, nusxasi olinadi |
| `save()` / `saveFail()` | yozilmasa amal «saqlandi» deb **ko‘rinmaydi**; Androidda `ST.tx()` → ROLLBACK |
| `normalizeState()` | faqat **yetishmayotgan** idishlarni qo‘shadi |
| `demoIfAsked()` | demo faqat `isTestEnv()` + `?demo=1` + bo‘sh holatda |
| `mergeStates()` / `MY_WRITES` / `birga_v1_w` | parallel yozishda hech narsa jim yo‘qolmaydi |
| `loadGroups()` — `reqUid`, `GLOAD_APPLIED`, `sMoney()` | eskirgan yoki buzilgan javob keshni almashtirmaydi |
| `SECRET_FIELDS` / `canonJson()` / `sha256Hex()` | zaxirada qulf va token yo‘q; xesh mos kelmasa import rad etiladi |

Batafsil izohlar: [`AGENT_RULES.md`](AGENT_RULES.md) (bo‘limlar 0–8) va
[`../CLAUDE.md`](../CLAUDE.md).

## Mexanik tekshiruvlar

```bash
python3 tests/boot-xavfsizligi.py   # boot, ST va SW qoidalari (CI da)
python3 tools/build.py --check      # yig'ilgan fayllar manbaga mos
python3 tools/csp-hash.py --check   # CSP qat'iy
```

Daxlsizlik testlari: `35-data-integrity.mjs`,
`36-sinxron-daxlsizlik.mjs`, `37-sw-saqlash.mjs`,
`38-production-himoya.mjs`, `49-parallel-yozish.mjs`,
`63-sqlite-adapter.mjs`, `64-zaxira-kochirish.mjs`,
`65-android-barqarorlik.mjs`.
