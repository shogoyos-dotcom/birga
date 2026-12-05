# Server yuklamasi — mahalliy o'lchov (HOZIRGI sxema)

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
| full | 1 | 58 | 15.89 ms | 22.71 ms | 28.85 ms | 0 |
| full | 8 | 219 | 35.09 ms | 57.79 ms | 75.78 ms | 0 |
| full | 32 | 204 | 153.61 ms | 214.62 ms | 236.97 ms | 0 |
| full | 64 | 206 | 302.51 ms | 415.58 ms | 469.62 ms | 0 |
| delta | 1 | 4 | 249.65 ms | 338.47 ms | 359.94 ms | 0 |
| delta | 8 | 14 | 559.50 ms | 708.30 ms | 752.69 ms | 0 |
| delta | 32 | 14 | 2312.53 ms | 2648.70 ms | 2749.84 ms | 0 |
| delta | 64 | 13 | 4682.16 ms | 5249.00 ms | 5377.17 ms | 0 |
| yozish | 1 | 1000 | 0.90 ms | 1.70 ms | 2.75 ms | 0 |
| yozish | 8 | 3891 | 1.88 ms | 3.42 ms | 4.72 ms | 0 |
| yozish | 32 | 5340 | 5.21 ms | 10.70 ms | 15.71 ms | 0 |
| yozish | 64 | 5852 | 9.21 ms | 19.68 ms | 28.04 ms | 0 |

## N ta virtual foydalanuvchi — modellashtirilgan kelish tezligi

Ilova har **25 s** da bitta to'liq sinxron qiladi → **0,04 so'rov/s**
har bir faol foydalanuvchiga. N foydalanuvchi = N × 0,04 so'rov/s.
**Bu N ta haqiqiy brauzer emas**, faqat shu tezlikdagi yuklama;
va faqat baza qatlami (PostgREST va tarif limitlari yo'q).

| Foydalanuvchi | Kerakli tezlik | Haqiqiy TPS | p95 | Navbat kechikishi | Natija |
|---:|---:|---:|---:|---:|---|
| 100 | 4/s | 4 | 30.94 ms | 0.179 ms | ushlab turildi |
| 500 | 20/s | 21 | 27.50 ms | 0.159 ms | ushlab turildi |
| 1000 | 40/s | 44 | 28.55 ms | 0.167 ms | ushlab turildi |
| 5000 | 200/s | 196 | 264.70 ms | 44.185 ms | ushlab turildi |
| 10000 | 400/s | 206 | 6992.82 ms | 3697.624 ms | **ushlab turilmadi** |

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
| RLS siyosati bilan (ilovadagidek) | **211.584 ms** |
| RLS siz, bir xil `WHERE` bilan | 4.641 ms |

RLS ni butunlay o'chirib solishtirish **xato bo'lardi**: o'shanda
foydalanuvchi hamma guruhni ko'rar edi va o'lchov hajm farqini
RLS narxi deb ko'rsatardi.

## Postgres jarayonining xotirasi

O'lchovdan keyin: **116 MB** (hamma postgres jarayoni birga).
