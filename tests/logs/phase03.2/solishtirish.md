# PHASE 03.2 — oldin va keyin

> ⚠️ **Bu Supabase Free tarifining haqiqiy sig‘imi EMAS.** Hamma
> o‘lchov vaqtincha **mahalliy** PostgreSQL da (4 CPU, 16 GB RAM)
> bajarilgan; PostgREST, Kong, tarmoq va tarif limitlari hisobga
> OLINMAGAN. Production Supabase bazasiga **ulanilmagan**.
>
> Bajarilmagan o‘lchovlar «bajarilgan» deb yozilmagan — §5 ga qarang.

Manbalar: [`yuklama-oldin.md`](yuklama-oldin.md),
[`yuklama-keyin.md`](yuklama-keyin.md),
[`indekslar.md`](indekslar.md), [`chek-rasmlari.md`](chek-rasmlari.md).

Ma‘lumot: 50 guruh, 400 foydalanuvchi, 20 000 amaliyot, 10 000 ombor
harakati (sun‘iy). Bitta foydalanuvchi 400 amaliyot ko‘radi.

---

## 1. Ilovaning so‘rov oqimi

| | Oldin | Keyin |
|---|---|---|
| Davriy sinxron | har **25 s** — **to‘liq** yuklash | har 25 s — **tekshirgich** (32 bayt); o‘zgargan bo‘lsa to‘liq |
| Soatlik so‘rov (bitta faol foydalanuvchi) | **144 ta to‘liq** | 144 ta tekshirgich + **haqiqatan o‘zgargancha** to‘liq |
| Soatlik trafik (javob hajmi bo‘yicha) | **~101 MB** | **~4,6 kB** + o‘zgarishlar |
| Fonda | so‘rov yo‘q (avvaldan) | so‘rov yo‘q |
| Internet yo‘q | so‘rov **yuborilardi** va xato bilan qaytardi | **umuman yuborilmaydi** |
| Xatodan keyin | yana 25 s dan keyin | **eksponenta + jitter** (25 s → 400 s) |
| Parallel chaqiruvlar | bir vaqtda **bir nechta** bir xil so‘rov | **bitta**; kutganlar uchun aynan **bitta** qayta so‘rov |
| Zaxira to‘liq sinxron | — | har **10 daqiqada** bir marta |

**Moliyaviy aniqlik:** tekshirgich (`sync_probe()`) nazorat summasi
qator **ichidagi har bir maydondan** hisoblanadi, shuning uchun
tahrir, o‘chirish va guruhdan chiqarish ham seziladi.
`55-sinxron-tejash.mjs` uchala holatni ham tekshiradi.

---

## 2. Baza qatlamidagi so‘rov vaqtlari

`schema-03-indekslar.sql` **qo‘llangan** holat = «keyin».

| So‘rov | Mijoz | TPS oldin | TPS keyin | p95 oldin | p95 keyin |
|---|---:|---:|---:|---:|---:|
| to‘liq sinxron | 1 | 58 | **87** | 22,71 ms | **16,31 ms** |
| to‘liq sinxron | 8 | 219 | **303** | 57,79 ms | **45,74 ms** |
| to‘liq sinxron | 32 | 204 | **298** | 214,62 ms | **152,33 ms** |
| to‘liq sinxron | 64 | 206 | **278** | 415,58 ms | **329,44 ms** |
| delta sinxron | 1 | 4 | **670** | 338,47 ms | **2,19 ms** |
| delta sinxron | 8 | 14 | **2 942** | 708,30 ms | **5,02 ms** |
| delta sinxron | 32 | 14 | **2 988** | 2 648,70 ms | **21,98 ms** |
| delta sinxron | 64 | 13 | **2 924** | 5 249,00 ms | **49,16 ms** |
| yozish | 1 | 1 000 | 798 | 1,70 ms | 1,83 ms |
| yozish | 8 | 3 891 | 3 020 | 3,42 ms | 4,49 ms |
| yozish | 32 | 5 340 | 4 666 | 10,70 ms | 12,20 ms |
| yozish | 64 | 5 852 | 4 900 | 19,68 ms | 23,78 ms |

**Yozish ~15 % sekinlashdi** — bu **kutilgan narx**: ettita yangi
indeks har `insert` da yangilanadi. Yozish baribir 4 900 TPS, ya‘ni
ilova uchun mutlaqo yetarli (bitta foydalanuvchi sekundiga bitta
yozuv ham yozmaydi), o‘qish esa **ko‘p barobar** tezlashdi.

### RLS narxi

| | Oldin | Keyin |
|---|---:|---:|
| RLS siyosati bilan | **211,58 ms** | **4,80 ms** |
| RLS siz, bir xil `WHERE` bilan | 4,64 ms | 4,01 ms |
| **Ortiqcha narx** | **×45,6** | **×1,2** |

Ya‘ni RLS endi deyarli **bepul**. Sababi `indekslar.md` da: `for all`
siyosati SELECT ga ham tegib, har qatorda `member_role()` chaqirilardi.

### EXPLAIN (bitta foydalanuvchi, 20 000 amaliyot)

| So‘rov | Oldin | Keyin | Tezlanish |
|---|---:|---:|---:|
| to‘liq sinxron | 13,84 ms | 8,21 ms | 1,7× |
| guruh amaliyotlari | 165,71 ms | **3,46 ms** | **47,9×** |
| ombor harakatlari | 80,37 ms | **1,73 ms** | **46,4×** |
| delta sinxron | 148,78 ms | **0,79 ms** | **188,6×** |
| davr bo‘yicha jami | 17,21 ms | **0,27 ms** | **64,9×** |
| `sync_probe()` (yangi) | — | 7,34 ms | — |

---

## 3. N ta virtual foydalanuvchi (modellashtirilgan)

Ilova har 25 s da bitta sinxron qiladi → **0,04 so‘rov/s** har bir
faol foydalanuvchiga. N foydalanuvchi = N × 0,04 so‘rov/s. **Bu N ta
haqiqiy brauzer emas**, faqat shu tezlikdagi yuklama, va faqat baza
qatlami.

| Foydalanuvchi | Kerakli tezlik | p95 oldin | p95 keyin | Ushlab turildimi |
|---:|---:|---:|---:|---|
| 100 | 4/s | 33,58 ms | 26,66 ms | ha / ha |
| 500 | 20/s | 29,54 ms | 22,45 ms | ha / ha |
| 1 000 | 40/s | 28,42 ms | 20,98 ms | ha / ha |
| 5 000 | 200/s | 349,06 ms | **40,03 ms** | ha / ha |
| 10 000 | 400/s | 6 213,67 ms | 4 154,90 ms | **yo‘q / yo‘q** |

**10 000 foydalanuvchi mahalliy 4 CPU da ushlab turilmadi** — ikkala
holatda ham. Lekin **tekshirgich bilan** bu tezlik umuman kerak
bo‘lmaydi: 10 000 foydalanuvchi soatiga 1,44 mln **tekshirgich**
so‘rovi beradi, to‘liq sinxron esa faqat haqiqatan o‘zgarganda.
Tekshirgich so‘rovi 7,34 ms, ya‘ni 4 CPU da ~500/s — bu esa
**12 500 foydalanuvchi** degani. Buni **o‘lchamadik**, shuning uchun
raqam **hisob-kitob**, o‘lchov emas.

---

## 4. Taxminiy xarajat — Free va Pro

> ⚠️ **BU BO‘LIM XATO BO‘LGAN va PHASE 03.3 da QAYTA HISOBLANDI.**
> To‘g‘ri hisob: [`tests/logs/phase03.3/trafik.md`](../phase03.3/trafik.md).
>
> Xatoning sababi: hisobda **`FULL_EVERY = 600000`** — har
> **10 daqiqada** bajariladigan **majburiy** to‘liq sinxron —
> hisobga olinmagan edi. U esa eng katta qism bo‘lib chiqdi
> (8 soatlik sessiyada 48 marta × 721 kB ≈ 34 MB, kunlik
> trafikning ~95 %).
>
> | 8 soat/kun foydalanuvchi | Shu yerda yozilgan edi | **To‘g‘ri** |
> |---|---:|---:|
> | Kunlik trafik | ~15 MB | **~54 MB** |
> | Oylik trafik | ~0,45 GB | **~1,58 GB** |
> | Free (5 GB/oy) ga sig‘adi | ~11 ta | **~3 ta** |
> | Pro (250 GB/oy) ga sig‘adi | ~550 ta | **~158 ta** |
>
> Pastdagi asl jadval **tarix uchun** qoldirildi — nima noto‘g‘ri
> hisoblangani ko‘rinib turishi uchun.

<details><summary>Asl (XATO) jadval</summary>

Taxmin: bitta faol foydalanuvchi kuniga **8 soat** ilovani ochiq
tutadi, kuniga **20 marta** haqiqiy o‘zgarish bo‘ladi, javob
**720 kB**, tekshirgich **32 bayt** (so‘rov sarlavhalari bilan ~1 kB).

| | **Oldin** (har 25 s to‘liq) | **Keyin** (tekshirgich) |
|---|---:|---:|
| Kunlik trafik / foydalanuvchi | **~810 MB** | **~15 MB** |
| Oylik trafik / foydalanuvchi | **~24 GB** | **~0,45 GB** |
| Free (5 GB/oy) ga sig‘adigan faol foydalanuvchi | **0** (bittasi ham sig‘maydi) | **~11** |
| Pro (250 GB/oy) ga sig‘adigan faol foydalanuvchi | ~10 | **~550** |

**Eng muhim xulosa:** o‘zgarishdan oldin **bitta** faol foydalanuvchi
ham Free tarifining oylik trafik limitiga sig‘masdi (24 GB > 5 GB).
Endi Free da ~11 ta, Pro da ~550 ta faol foydalanuvchi mumkin.

Chek rasmlarini siqish (`ROADMAP.md` ▸ 5) «o‘zgargan» holatdagi
javobni yana **~23 barobar** kichraytiradi (`chek-rasmlari.md`).

| Boshqa limit | Free | Pro | Hozirgi holat |
|---|---|---|---|
| Baza hajmi | 500 MB | 8 GB | base64 rasmlar bilan ~114 ta rasm; siqilgan holda ~2 640 ta |
| Oylik faol foydalanuvchi (MAU) | 50 000 | 100 000 | muammo emas |
| Realtime bir vaqtdagi ulanish | 200 | 500 | **e‘tibor bering**: 200 dan ko‘p ochiq ilova Free da ulanmaydi |
| Loyihaning to‘xtatilishi | 1 hafta faolsizlikda | yo‘q | Free da e‘tiborda tutish kerak |

---

</details>

## 5. Nima BAJARILMADI

Quyidagilar **o‘lchanmadi** va «bajarilgan» deb yozilmaydi:

- **Haqiqiy Supabase Free/Pro tarifida yuklama testi** — production
  bazaga tegish taqiqlangan, alohida sinov loyihasi esa yaratilmagan;
- **PostgREST va Kong qatlamining o‘z narxi** — o‘lchov faqat
  PostgreSQL da. Haqiqiy javob vaqti bundan **kattaroq** bo‘ladi;
- **10 000 brauzer bilan haqiqiy test** — modellashtirilgan kelish
  tezligi ishlatildi (§3);
- **Realtime kanallarining yuklamasi** — supabase-realtime mahalliy
  muhitda ko‘tarilmagan;
- **Tarmoq kechikishi va mobil internet** — mahalliy soket orqali
  o‘lchandi;
- **`sync_probe()` ning katta bazadagi narxi** (1 mln amaliyot) —
  20 000 da 7,34 ms, kattaroq hajm o‘lchanmagan;
- **Storage ga ko‘chirilgan rasmlar bilan trafik** — rasmlar hali
  base64 da, ko‘chirish faqat rejada.
