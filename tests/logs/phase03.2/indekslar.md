# Indeks va siyosat auditi — `schema-03-indekslar.sql`

> Vaqtincha mahalliy PostgreSQL da, **production bazaga
> ulanmagan**. Sun'iy ma'lumot: 50 guruh, 400 foydalanuvchi,
> 20000 amaliyot, 10000 ombor harakati. Bitta foydalanuvchi
> **400 amaliyot** ko'radi.

Har o'lchov uch marta bajarilib, eng yaxshisi olingan.

## So'rov vaqtlari

| So'rov | Oldin | Keyin | Tezlanish |
|---|---:|---:|---:|
| To'liq sinxron (`loadGroups()`) | 14.446 ms | **9.152 ms** | 1.6× |
| Guruh amaliyotlari | 182.277 ms | **3.805 ms** | 47.9× |
| Ombor harakatlari | 77.569 ms | **1.753 ms** | 44.2× |
| Delta sinxron (oxirgi 60 s) | 151.606 ms | **0.986 ms** | 153.8× |
| Davr bo'yicha jami (bir oy) | 17.132 ms | **0.298 ms** | 57.5× |
| `sync_probe()` (yangi) | — | 7.991 ms | — |

## Reja (qanday o'qiladi)

| So'rov | Oldin | Keyin |
|---|---|---|
| To'liq sinxron (`loadGroups()`) | `Bitmap Index Scan on entries_group_idx; Bitmap Index Scan on members_group_idx; Bitmap Index Scan on stock_items_group_idx; Bitmap Index Scan on stock_moves_group_idx; Seq Scan on groups; Seq Scan on settlements` | `Bitmap Index Scan on entries_group_date_idx; Bitmap Index Scan on stock_moves_group_idx; Index Scan using groups_pkey; Index Scan using members_group_idx; Index Scan using stock_items_group_idx; Seq Scan on settlements` |
| Guruh amaliyotlari | `Seq Scan on entries` | `Bitmap Index Scan on entries_group_date_idx` |
| Ombor harakatlari | `Seq Scan on stock_moves` | `Bitmap Index Scan on stock_moves_group_idx` |
| Delta sinxron (oxirgi 60 s) | `Seq Scan on entries` | `Bitmap Index Scan on entries_group_date_idx` |
| Davr bo'yicha jami (bir oy) | `Seq Scan on entries` | `Bitmap Index Scan on entries_group_date_idx` |

## Indekslar

| | Oldin | Keyin |
|---|---:|---:|
| Indeks soni | 18 | 25 |
| Indekslar hajmi | 1576 kB | 2384 kB |

## Nima sekinlashtirardi

1. **`... for all using (member_role(...))`** siyosati SELECT ga
   HAM tegardi. PostgreSQL siyosatlarni OR bilan qo'shadi, ya'ni
   o'qilgan **har bir qatorda** `member_role()` chaqirilardi.
   Yozish siyosatlari INSERT / UPDATE / DELETE ga ajratildi.
2. **`is_member(group_id)`** — har qatorga bitta chaqiruv,
   indeks ishlatilmaydi. O'rniga `group_id = any (my_groups())`:
   bir marta hisoblanadi va `*_group_idx` dan o'tadi.
3. **Delta sinxron** uchun ifodali indeks yo'q edi.

## Ruxsatlar o'zgarmadi

`tests/53-indeks-taklifi.mjs` 101 ta tekshiruvdan iborat ruxsat
matritsasini taklifdan **oldin**, **keyin** va **qaytargandan**
keyin yig'adi va uchalasi AYNAN bir xil bo'lishini talab qiladi;
ma'lumot soni va yig'indisi ham solishtiriladi.

## Eski yozuvlarga tegilmadi

Taklifda `update`, `delete` yoki `insert` yo'q — faqat
`create policy`, `create index`, `create function` va
`analyze`. Qaytarish: `schema-03-rollback.sql`.
