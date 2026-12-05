# HISOBOT — PHASE 03.3: HAQIQIY DELTA SINXRON va SERVER TAYYORLIGI

> Boshlang‘ich commit: `de76b43`. Hamma o‘lchov **vaqtincha mahalliy
> PostgreSQL** va **izolyatsiyalangan brauzer muhitida** olingan —
> production bazasiga ulanilmagan, production SQL ishga
> tushirilmagan, pullik xizmat ulanmagan.

---

## 1. Trafik hisobidagi XATO tuzatildi

PHASE 03.2 ning `solishtirish.md` ▸ 4 da «oyiga ~0,45 GB» deb
yozilgan edi. **Bu xato:** hisobda `FULL_EVERY = 600000` (har 10
daqiqada majburiy to‘liq sinxron) **umuman qatnashmagan**.

Majburiy sinxron 8 soatlik kunda **48 marta** ishlaydi, har biri
~722 kB — ya‘ni yolg‘iz o‘zi kuniga **33,8 MB**, eski hisobdagi
butun kunlik raqamdan ko‘p.

| | Eski (xato) | To‘g‘ri |
|---|---:|---:|
| 8 soat / kun | ~15 MB/kun | **54,0 MB/kun** |
| Oyiga | **~0,45 GB** | **1,58 GB** |
| Free (5 GB) ga sig‘adigan foydalanuvchi | ~11 | **3** |

Hisob endi **takrorlanadigan**: [`tools/trafik.py`](../../tools/trafik.py)
har bir faraz nomi bilan yozilgan (so‘rov/javob sarlavhalari, Realtime
ulanishi va heartbeat, auth token yangilanishi, chek rasmlari, poll
oralig‘i, `FULL_EVERY`, `FULL_SAFETY`). Natija —
[`tests/logs/phase03.3/trafik.md`](../../tests/logs/phase03.3/trafik.md):
15 daqiqa / 30 daqiqa / 1 soat / 4 soat / 8 soat uchun alohida, va
100 / 500 / 1000 / 5000 / 10000 foydalanuvchi uchun senariylar.

Eski hujjat **o‘chirilmadi**: `solishtirish.md` ▸ 4 ustiga
«XATO» belgisi va tuzatish jadvali qo‘yildi, asl jadval
`<details>` ichida qoldi.

**Delta bilan (03.3 taklifi):** 8 soat/kun → **2,6 MB/kun**,
oyiga 78,3 MB, Free ga **65** faol foydalanuvchi, Pro ga **3268**.
Bu raqamlar endi taxmin emas: javob hajmlari o‘lchangan
([`delta.md`](../../tests/logs/phase03.3/delta.md)) — `sync_rev()` 58 B,
bitta o‘zgargan qator ~514 B.

---

## 2. Haqiqiy delta sinxron

### Server: `schema-03-delta.sql` (TAKLIF — avtomatik ishlamaydi)

| Nima | Vazifasi |
|---|---|
| `change_log` | qo‘shib boriladigan jurnal: `(seq, group_id, tbl, row_id, op, at, actor)` |
| `group_rev` | guruh reviziyasi — har o‘zgarishda oshadi |
| `log_change()` | AFTER trigger, SECURITY DEFINER, 7 jadvalda |
| `sync_rev()` | foydalanuvchi **ko‘radigan** guruhlarning `{id: rev}` ro‘yxati |
| `sync_delta(cursor, limit)` | `{cursor, more, too_old, rev, del, upd}` |

**Timestamp ga tayanilmadi** va buning sababi aniq:

| Holat | Nega timestamp yetmaydi | Qanday hal qilindi |
|---|---|---|
| Yozuv o‘chirildi | o‘chirish hech qanday vaqt belgisini o‘zgartirmaydi | `change_log.op='d'` |
| `groups`, `members`, `settlements`, `stock_items` | bu jadvallarda `updated_at` **umuman yo‘q** | jurnal har jadvalga qo‘yildi |
| A‘zolik bekor qilindi | qator o‘chmaydi — shunchaki **ko‘rinmay qoladi** | `sync_rev()` da guruh yo‘q → `dropGoneGroups()` |
| Omborni ko‘rish huquqi bekor qilindi | `members` qatori o‘zgaradi, `stock_*` esa o‘zgarmaydi | `can_stock=false` keladi, RLS qatorlarni bermaydi, mijoz keshni **tozalaydi** |
| Jurnal kesildi | — | `too_old: true` → **to‘liq sinxron** |

### Mijoz

```
pollTick() → syncIfChanged()
   ├─ delta bor + kursor bor → sync_rev()  ── rev o‘zgarmadi → HECH NARSA
   │                                       └─ o‘zgardi → sync_delta() × N
   ├─ delta yo‘q → sync_probe()            (PHASE 03.2 yo‘li)
   └─ ikkisi ham yo‘q → to‘liq sinxron     (eski server)
```

- **Atomar:** `applyDelta()` holatning **chuqur nusxasi** ustida
  ishlaydi; hammasi o‘tgandan keyingina haqiqiy holatga o‘tadi.
  O‘rtada xato → hech narsa o‘zgarmaydi va to‘liq sinxronga qaytiladi.
- **Bo‘laklash:** `more: true` bo‘lsa keyingi bo‘lak so‘raladi
  (`DELTA_STEP = 400`). Atomarlik **har bo‘lak** darajasida: bo‘lak
  to‘liq qo‘llanadi va shundan keyin kursor yangilanadi. Butun
  bo‘laklash zanjiri bitta tranzaksiya **emas** va bo‘lishi ham
  shart emas — pastdagi bandga qarang.
- **Uzilgan sinxron xavfsiz davom etadi:** kursor faqat bo‘lak
  muvaffaqiyatli qo‘llangandan **keyin** diskka yoziladi. Shuning
  uchun o‘rtada uzilsa, keyingi sinxron **aynan o‘sha joydan**
  davom etadi: o‘zgarish o‘tkazib yuborilmaydi, ko‘pi bilan bitta
  bo‘lak ortiqcha so‘raladi.
- **To‘liq sinxron zaxira yo‘l bo‘lib QOLDI:** `too_old`, delta
  xatosi, yangi guruh, hisob almashishi va har 6 soatda
  (`FULL_SAFETY`) baribir to‘liq sinxron.
- **Delta va to‘liq sinxron BITTA mapperdan o‘tadi** (`rowToGroup`,
  `rowToEntry`, `rowToMove`, …) — ikkisi ajralib ketmasligi uchun.

### O‘lchov — tezlik VA aniqlik

[`delta.md`](../../tests/logs/phase03.3/delta.md) (20 000 amaliyot,
50 guruh, 200 ta chek rasmi):

| O‘zgarish | Delta javobi | To‘liq sinxron javobi | Trafik tejami |
|---:|---:|---:|---:|
| 0 (eng ko‘p uchraydigan) | **58 bayt** | 722 197 bayt | **12 452×** |
| 1 (rasmsiz qator) | **784 bayt** | 722 197 bayt | ~920× |
| 10 (rasmsiz) | 4 466 bayt | 722 197 bayt | ~162× |
| 396 (rasmsiz) | 163 011 bayt | 722 197 bayt | ~4× |

**Halol xulosa (hisobotda yashirilmadi):**

1. **Tejam trafikda, server vaqtida emas.** Mahalliy bazada to‘liq
   sinxron 5,6 ms, `sync_delta()` esa ba‘zan **sekinroq** (jurnal +
   7 jadvalga so‘rov). Server vaqti bo‘yicha yutuq boshqa joyda —
   `sync_rev()` `sync_probe()` dan 59–405× arzon.
2. **Ko‘p o‘zgarishda afzallik yo‘qoladi** va bu to‘g‘ri: o‘sha
   qatorlarning o‘zi uzatiladi.
3. **Javob hajmini chek rasmlari belgilaydi**, delta emas: rasmsiz
   qator ~514 B, rasmli qator 120 kB dan oshadi. Shuning uchun §4
   dagi reja delta bilan **birga** kerak.

**Aniqlik:** `sync_delta()` qaytargan qiymat bazadagi qiymatga
aynan teng (tahrir, o‘chirish, qo‘shib-darhol-o‘chirish), va delta
**o‘qish** bazadagi kanonik xeshni o‘zgartirmaydi — to‘rtala
tekshiruv ham ✅.

Mexanik sinovlar: [`56-delta-server.mjs`](../../tests/56-delta-server.mjs),
[`57-delta-mijoz.mjs`](../../tests/57-delta-mijoz.mjs).

---

## 3. Tekshirgich: `sync_probe()` → `sync_rev()`

[`tekshirgich.md`](../../tests/logs/phase03.3/tekshirgich.md)

**Birinchi o‘lchov chalg‘itdi:** baza hajmini 20 000 → 1 000 000
qatorga oshirganda `sync_probe()` deyarli o‘zgarmadi. Sabab —
**RLS**: foydalanuvchi baribir faqat o‘z guruhlarini ko‘radi, ya‘ni
muhim o‘lchov **baza hajmi emas, FOYDALANUVCHINING qator soni**.

| Foydalanuvchi ko‘radi | Chek rasmi | `sync_probe()` | `sync_rev()` | Nisbat |
|---:|---:|---:|---:|---:|
| 400 | 23 MB | 78,2 ms | **1,34 ms** | **59×** |
| 5 000 | 23 MB | 125,6 ms | **1,43 ms** | **88×** |
| 50 000 | 23 MB | 512,5 ms | **1,27 ms** | **405×** |

`sync_probe()` **olib tashlanmadi** — eski serverda (delta SQL
ishga tushirilmagan) tekshirgich sifatida qoladi.

**Guruhlararo izolyatsiya saqlandi:** `change_log` va `group_rev`
da RLS, `select` siyosati `group_id = any (my_groups())`;
`sync_delta()` `security invoker`, ya‘ni qatorlar RLS orqali
filtrlanadi. Jurnalga **yozish** huquqi hech kimda yo‘q
(`revoke insert, update, delete`), yozishni faqat
`log_change()` (SECURITY DEFINER) qiladi —
[`56-delta-server.mjs`](../../tests/56-delta-server.mjs) buni tekshiradi.

---

## 4. Chek rasmlari — REJA, production da YOQILMAGAN

[`chek-hajm.md`](../../tests/logs/phase03.3/chek-hajm.md) · [`chek-reja.md`](../../tests/logs/phase03.3/chek-reja.md)

Haqiqiy brauzerda o‘lchandi (o‘ylab topilgan namuna rasm):

| Saqlanish | base64 |
|---|---:|
| Kameradan (3024×4032, q=0,92) | **4 491 kB** |
| 1600 px, q=0,7 (taklif) | **194 kB** |
| 320 px eskiz, q=0,45 (taklif) | **12 kB** |

Reja: eskiz ro‘yxatda, to‘liq rasm **alohida so‘rov** bilan
(lazy), saqlash — Supabase Storage **private** bucket, RLS +
qisqa muddatli imzolangan havola, siqish matn o‘qiladigan darajada
(1600 px kelajakdagi AI Smart Check uchun yetarli).

**Nima QILINMADI (ataylab):**

- Storage integratsiyasi **yoqilmadi** — faqat reja;
- mavjud base64 rasmlar **o‘chirilmadi va ko‘chirilmadi**;
- avtomatik migratsiya **yo‘q** — faqat foydalanuvchi o‘zi
  so‘raganda, natijasi oldindan ko‘rsatilib;
- ilova **ikkala shaklni ham** o‘qiydi.

---

## 5. SQL xavfsizligi auditi

[`58-sql-xavfsizligi.mjs`](../../tests/58-sql-xavfsizligi.mjs) —
izolyatsiyalangan **vaqtincha** bazada.

| Tekshiruv | Qanday isbotlandi |
|---|---|
| **Atomarlik** | SQL faylining nusxasiga `commit;` dan oldin `select 1/0;` qo‘yildi va qo‘llandi: jadval, funksiya, trigger, siyosatdan **hech narsa qolmadi**. «`begin` bor» deb ko‘z bilan tekshirish atomarlikni isbotlamaydi |
| **`EXECUTE` huquqlari** | hamma RPC uchun `public` / `anon` / `authenticated` auditi; `anon` ga delta funksiyalari **berilmagan** |
| **SECURITY DEFINER** | hamma shunday funksiyada `set search_path` bor |
| **RLS oldin/keyin bir xil** | ruxsat matritsasi taklifdan oldin, keyin va qaytargandan keyin — uchalasi aynan bir xil |
| **Moliyaviy daxlsizlik** | kanonik xesh butun zanjirda o‘zgarmadi |
| **Idempotentlik** | ikki marta qo‘llanganda xato ham, o‘zgarish ham yo‘q |
| **Rollback** | `schema-03-delta-rollback.sql` siyosatlarni tiklaydi va PHASE 02 zaifliklarini **qaytarmaydi** |

`schema-03-indekslar.sql` va `schema-03-rollback.sql` ham
`begin;`/`commit;` ichiga olindi.

---

## 6. Qolgan barqarorlik muammolari

| Band | Holati | Qanday |
|---|---|---|
| `MY_WRITES` 8 soniya — atomarlik yo‘q | **tuzatildi (chegara bilan)** | diskdagi jurnal `birga_v1_j`: boshqa oyna **ko‘radi**, qayta yuklanishdan keyin **saqlanadi**, TTL bilan **cheklangan**. Hisobotda halol yozilgan: **bu tranzaksiya EMAS** — LocalStorage da atomar ko‘p-kalitli yozish yo‘q, IndexedDB esa **qoida 7** bilan taqiqlangan. To‘liq yechim — SQLite (`ANDROID-CAPACITOR-REJA.md` ▸ 3) |
| LocalStorage o‘qilmasa ustiga yozilmasin | **avvaldan bor** | `bootIssue='read'` → faqat o‘qish rejimi; `38-production-himoya.mjs` ▸ «O‘qish xatosida ham asl ma‘lumot joyida» va `54-uzilish-va-hisob.mjs` qo‘riqlaydi. PHASE 03.3 da **yangi tekshiruv qo‘shilmadi** — mavjudi yetarli |
| Majburiy massiv `undefined` → sinxron rad etilsin | **HAQIQIY XATO topildi va tuzatildi** | `if(rr[key] === undefined) continue;` turardi: server `entries` ni **umuman yubormasa** javob «to‘liq» hisoblanardi va guruh amaliyotlari ekrandan jim yo‘qolardi. Hozir `Array.isArray` bo‘lmasa — to‘liqsiz, kesh joyida qoladi |
| Buzilgan moliyaviy qator ishonchli keshni almashtirmasin | **tuzatildi** | `keepTrusted()`: `BAD_ROWS` oshgan va yangi ro‘yxat **qisqargan** bo‘lsa keshdagi guruh qoladi, `syncStale = true` |
| Hisob almashganda eski kursor/so‘rov ta‘sir qilmasin | **tuzatildi** | `applySession()` da `DELTA_CUR`, `DELTA_REV`, `PROBE_LAST`, `PROBE_PENDING`, `GLOAD_NEXT`, `GLOAD_P`, `GLOAD_UID`, `FULL_AT` — **hammasi** tozalanadi |
| Bekor qilingan guruh eski kesh orqali qaytmasin | **tekshirildi** | huquq bekor qilinganda kesh ham bo‘shatiladi; qayta yuklangandan keyin ham guruh qaytmaydi |
| SW: 600 ms da javob bermagan oyna | **tuzatildi** | kesh darhol o‘chmaydi: `birga-keep` da «da‘vosiz» deb belgilanadi va faqat `GRACE` (3 kun) dan keyin o‘chadi |
| Test 55 dagi `|| true` | **almashtirildi** | haqiqiy assertion bilan. Shu bilan birga `04-oy-sql-ornatish.mjs` dagi **yana bittasi** topildi va u ham almashtirildi |

### Shu bosqichda topilgan IKKINCHI haqiqiy xato

SW ga «da‘vosiz muddati» qo‘shilgandan keyin eski kesh joyida
qoladi. Zaxira yo‘l esa `caches.match(req)` edi — u **hamma**
keshni qaraydi va **birinchi topilganini** beradi. Natijada yarim
yangilanishda **PHASE 03 dan oldingi sahifa** qaytarilib qoldi
(inline JS, `meta[name=birga-build]` yo‘q) —
[`39-sw-yangilanish.mjs`](../../tests/39-sw-yangilanish.mjs) ushladi.

Tuzatish: `cachedShell()` — joriy kesh birinchi, keyin teskari
tartibda (yangisidan eskisiga), va kesh faqat **o‘z**
`app.<hash>.js` / `.css` fayllari ham shu keshda bo‘lsa yaroqli.
Regressiya testi — [`51-sw-tiklanish.mjs`](../../tests/51-sw-tiklanish.mjs) ▸ 4b.

---

## 7. Monetizatsiya — FAQAT HUJJAT

[`ROADMAP.md`](../../ROADMAP.md) ning boshida:

> ⚠️ **HAMMA NARX VA LIMIT — TASDIQLANMAGAN**

- **«Cheksiz» va‘dalari olib tashlandi** — o‘rniga server narxidan
  kelib chiqqan aniq sonlar (masalan Premium: 25 guruh, 50 a‘zo,
  2000 tovar, 25 000 amaliyot; AI yordamchi: oyiga 200 savol);
- **Supabase Free tarifida qolamiz**, pullik xizmat ulanmagan;
- 30 kunlik sinov, keyin obunani foydalanuvchi **o‘zi** oladi;
- **obuna tugaganda ma‘lumot o‘chirilmaydi** (faqat o‘qish);
- Play Billing, AdMob, admin panel, AI — **reja darajasida**, kodda yo‘q;
- Smart Check ning ikkala xizmat-haqi usuli ham saqlandi.

---

## 8. Yakuniy holat

- **Mavjud 55 ta to‘plam saqlandi**, ustiga **4 ta yangi** qo‘shildi:
  `56-delta-server`, `57-delta-mijoz`, `58-sql-xavfsizligi`,
  `59-barqarorlik-03-3` — jami **59 ta to‘plam, 1715 tekshiruv,
  hammasi o‘tdi** ([`00-xulosa.txt`](../../tests/logs/phase03.3/00-xulosa.txt));
- `36`, `38`, `39` to‘plamlari yangi, qat‘iyroq qoidalarga moslandi
  (dublyorlar PostgREST ning haqiqiy javob shaklini beradi; SW
  testi «da‘vosiz muddati» ni tekshiradi);
- **UI o‘zgarmadi**, shuning uchun yangi skrinshotlar to‘plami
  olinmadi (talab shunday edi);
- **production SQL ishga tushirilmadi**, **`main` ga merge
  qilinmadi**, **pullik xizmat ulanmadi**, **PHASE 04 ga
  o‘tilmadi**.
