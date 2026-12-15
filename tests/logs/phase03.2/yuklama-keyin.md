# Server yuklamasi — `schema-03-indekslar.sql` QO'LLANGAN holda

> ⚠️ **Bu Supabase Free sig'imi EMAS.** O'lchov faqat PostgreSQL
> qatlamida (PostgREST, Kong, tarmoq va tarif limitlari yo'q),
> vaqtincha mahalliy bazada. Production ga ulanilmagan.

Muhit: `PostgreSQL 16.15 (Ubuntu 16.15-0ubuntu0.…`,
4 CPU, 16087 MB RAM, har o'lchov 15s.

Ma'lumot: **50 guruh**, **400 foydalanuvchi**, **20000 amaliyot**, **10000 ombor harakati** (sun'iy).

## Javob hajmi

| Nima | Hajm |
|---|---|
| `loadGroups()` to'liq javobi (hamma guruh) | **720 kB** |
| Shundan amaliyotlar qismi | 640 KB |

## So'rov vaqtlari (mijozlar soni bo'yicha)

| So'rov | Mijoz | TPS | p50 | p95 | p99 | Xato |
|---|---:|---:|---:|---:|---:|---:|
| full | 1 | 87 | 10.60 ms | 16.31 ms | 19.92 ms | 0 |
| full | 8 | 303 | 24.97 ms | 45.74 ms | 60.27 ms | 0 |
| full | 32 | 298 | 104.54 ms | 152.33 ms | 176.02 ms | 0 |
| full | 64 | 278 | 220.64 ms | 329.44 ms | 400.26 ms | 0 |
| delta | 1 | 670 | 1.42 ms | 2.19 ms | 3.38 ms | 0 |
| delta | 8 | 2942 | 2.39 ms | 5.02 ms | 8.11 ms | 0 |
| delta | 32 | 2988 | 9.03 ms | 21.98 ms | 37.72 ms | 0 |
| delta | 64 | 2924 | 16.53 ms | 49.16 ms | 76.62 ms | 0 |
| yozish | 1 | 798 | 1.16 ms | 1.83 ms | 3.02 ms | 0 |
| yozish | 8 | 3020 | 2.40 ms | 4.49 ms | 6.32 ms | 0 |
| yozish | 32 | 4666 | 6.10 ms | 12.20 ms | 17.26 ms | 0 |
| yozish | 64 | 4900 | 11.04 ms | 23.78 ms | 35.61 ms | 0 |

## N ta virtual foydalanuvchi — modellashtirilgan kelish tezligi

Ilova har **25 s** da bitta to'liq sinxron qiladi → **0,04 so'rov/s**
har bir faol foydalanuvchiga. N foydalanuvchi = N × 0,04 so'rov/s.
**Bu N ta haqiqiy brauzer emas**, faqat shu tezlikdagi yuklama;
va faqat baza qatlami (PostgREST va tarif limitlari yo'q).

| Foydalanuvchi | Kerakli tezlik | Haqiqiy TPS | p95 | Navbat kechikishi | Natija |
|---:|---:|---:|---:|---:|---|
| 100 | 4/s | 6 | 26.66 ms | 0.201 ms | ushlab turildi |
| 500 | 20/s | 19 | 22.45 ms | 0.180 ms | ushlab turildi |
| 1000 | 40/s | 39 | 20.98 ms | 0.165 ms | ushlab turildi |
| 5000 | 200/s | 199 | 40.03 ms | 0.802 ms | ushlab turildi |
| 10000 | 400/s | 320 | 2663.65 ms | 1375.597 ms | **ushlab turilmadi** |

## Chek rasmlari (base64, `entries.receipt`)

| Nima | Qiymat |
|---|---|
| Rasm qo'yilgan amaliyot | 200 ta (× ~120 KB) |
| Bitta foydalanuvchi ko'radigan rasm bayti | **480 kB** |

Rasm **javobning ichida** keladi, ya'ni har sinxronda qaytadan
uzatiladi. Alohida saqlash (Storage) rejasi — `ROADMAP.md`.

## RLS siyosatlarining tezlikka ta'siri

Ikkala qatorda ham **ayni o'sha 400 amaliyot** o'qiladi — farq
faqat filtrning manbasida (siyosat yoki qo'lda yozilgan `WHERE`).

| Qanday filtrlangan | Bajarilish vaqti |
|---|---:|
| RLS siyosati bilan (ilovadagidek) | **4.804 ms** |
| RLS siz, bir xil `WHERE` bilan | 4.008 ms |

RLS ni butunlay o'chirib solishtirish **xato bo'lardi**: o'shanda
foydalanuvchi hamma guruhni ko'rar edi va o'lchov hajm farqini
RLS narxi deb ko'rsatardi.

## Postgres jarayonining xotirasi

O'lchovdan keyin: **157 MB** (hamma postgres jarayoni birga).
