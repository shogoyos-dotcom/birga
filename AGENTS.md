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
| 11 | yangilanishdan oldin/keyin kanonik JSON + SHA-256 solishtirish | `35-data-integrity.mjs` |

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
| JSON o‘qilmadi (buzilgan) | **asl satr joyida qoladi**, nusxasi `birga_v1_broken` ga olinadi, `save()` bloklanadi, ekranda tiklash yo‘li |
| `version` maydoni yo‘q | **migratsiya** (`version = 1`), almashtirish EMAS |

Boot paytida **`save()` chaqirilmaydi**. Diskka faqat foydalanuvchi biror
amal qilganda yoziladi.

**`seed()` (namuna ma‘lumot) hech qachon avtomatik chaqirilmaydi.** U faqat
`?demo=1` bilan, saqlangan ma‘lumot bo‘sh bo‘lganda ishlaydi — ya‘ni
izolyatsiyalangan test va ko‘rgazma muhiti uchun.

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
- Kesh **foydalanuvchi kesimida**: `birga_groups_cache_<uid>`.
- Sessiya o‘qilmasa, lekin qurilmada Supabase tokeni bo‘lsa —
  **yangi anonim hisob ochilmaydi** (`hasStoredSession()`).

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

---

## 7. Test va muhit

- **Production Supabase bazasiga tegilmaydi.** Testlarda bulut yo bloklanadi,
  yo dublyor (`addInitScript`) qo‘yiladi.
- Har bir aniqlangan xatoga **regressiya testi** yoziladi, eski testlar
  o‘chirilmaydi va zaiflashtirilmaydi.
- Ma‘lumot daxlsizligini `35-data-integrity.mjs`, `36-sinxron-daxlsizlik.mjs`
  va `37-sw-saqlash.mjs` qo‘riqlaydi — ular **har PR da CI da** ishlaydi.

---

## 8. Qolgan qoidalar

Kod uslubi, i18n, skrinshot va hujjat talablari `CLAUDE.md` da.
