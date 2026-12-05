# Tekshirgich strategiyalari — `sync_probe` va `sync_rev`

> Vaqtincha mahalliy PostgreSQL da (production ga ulanilmagan).
> Har o'lchov uch marta bajarilib, eng yaxshisi olingan.

Savol: ilova har sinxron oldidan «o'zgardimi?» deb so'raydi.
Qaysi yo'l arzon?

| Amaliyot | Chek rasmi | `sync_probe()` (MD5) | `sync_rev()` (revisiya) | Nisbat |
|---:|---:|---:|---:|---:|
| 20000 (foydalanuvchi ko'radi: 400) | 480 kB | 9.986 ms | **1.718 ms** | 6× |
| 100000 (foydalanuvchi ko'radi: 400) | 0 bytes | 8.016 ms | **1.305 ms** | 6× |
| 1000000 (foydalanuvchi ko'radi: 400) | 0 bytes | 8.939 ms | **1.539 ms** | 6× |

## `sync_delta()` — o'zgarishni olish

Kursor oxirida turganda (ya'ni yangi o'zgarish yo'q) — bu
ilovada eng ko'p uchraydigan holat.

| Amaliyot | `sync_delta()` |
|---:|---:|
| 20000 | 5.912 ms |
| 100000 | 5.599 ms |
| 1000000 | 5.268 ms |

## Yuqoridagi jadval NIMANI ko'rsatmaydi

Bazaning umumiy hajmi 20 mingdan 1 millionga oshganda ikkala
funksiya ham deyarli o'zgarmadi. Sabab: **RLS**. `sync_probe()`
faqat FOYDALANUVCHI ko'radigan qatorlarni hash qiladi, shuning
uchun boshqa odamlarning million yozuvi unga ta'sir qilmaydi.

Ya'ni bu jadvaldan «probe arzon» degan xulosa chiqarib bo'lmaydi —
u faqat «baza hajmi muhim emas» deyapti. Haqiqiy savol pastda:
**bitta foydalanuvchining** o'zi nechta yozuvga ega.

## Foydalanuvchining O'ZI ko'radigan qatorlar bo'yicha

1-jadvaldagi natija chalg'itishi mumkin: `sync_probe()` RLS
tufayli faqat **foydalanuvchi ko'radigan** qatorlarni hash
qiladi, ya'ni bazaning umumiy hajmi muhim emas. Muhimi —
bitta odamning nechta yozuvi bor. Bu yerda aynan shu o'stirildi
(hamma amaliyot bitta guruhda), chek rasmlari ham qo'yildi.

| Foydalanuvchi ko'radi | Chek rasmi | `sync_probe()` | `sync_rev()` | Nisbat |
|---:|---:|---:|---:|---:|
| 400 | 23 MB | 78.223 ms | **1.337 ms** | 59× |
| 5000 | 23 MB | 125.587 ms | **1.432 ms** | 88× |
| 50000 | 23 MB | 512.535 ms | **1.265 ms** | 405× |

**Shu jadval asosiy xulosani beradi:** `sync_probe()` narxi
foydalanuvchining yozuvlari soni bilan **o'sadi** (chek
rasmlari ham hash ga kiradi), `sync_rev()` esa deyarli
o'zgarmaydi — u faqat guruhlar sonidan iborat kichik
jadvaldan o'qiydi.

25 sekundda bir marta chaqiriladigan funksiya uchun bu farq
serverning umumiy yuklamasida to'g'ridan-to'g'ri ko'rinadi:
N foydalanuvchi × (3600/oraliq) × bitta chaqiruv narxi.

## Xulosa

| Savol | Javob |
|---|---|
| Baza hajmi (20 ming → 1 mln) ta'sir qiladimi | **Yo'q** — RLS tufayli har kim faqat o'zinikini hash qiladi |
| Foydalanuvchining yozuvlari soni ta'sir qiladimi | **Ha, kuchli**: 400 → 50 000 qatorda 78 ms → 512 ms |
| Chek rasmlari ta'sir qiladimi | **Ha** — 23 MB base64 hash ga kiradi va eng katta qismni beradi |
| `sync_rev()` ta'sirlanadimi | **Deyarli yo'q** — 1,3 ms, hajmdan mustaqil |

Shuning uchun PHASE 03.3 da tekshirgich **`sync_rev()`** ga
o'tkazildi. `sync_probe()` olib tashlanmadi: `schema-03-delta.sql`
qo'llanmagan serverda u **zaxira** bo'lib qoladi (PHASE 03.2
holati), usiz esa ilova to'liq sinxronga tushadi.

Chek rasmlarini javobdan ajratish (`ROADMAP.md` ▸ 5 va
`tests/logs/phase03.3/chek-reja.md`) bu yerdagi 23 MB ni ham
hash dan, ham sinxron javobidan chiqaradi.
