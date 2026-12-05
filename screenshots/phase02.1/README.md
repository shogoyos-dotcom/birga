# PHASE 02.1 — production xavfsizlik tayyorligi

**Interfeysda ko‘rinadigan o‘zgarish yo‘q** — va bu ataylab. 02.1
tuzatishlari butunlay serverda va xato yo‘llarida:

- `claim_token` ga qayta yozishni to‘sish (ustun huquqi + trigger);
- RPC xatosini farqlash — ruxsat/timeout/tarmoqda eski yo‘lga
  qaytmaslik;
- EXECUTE huquqlari (`anon` / `authenticated` / `PUBLIC`);
- guruhlar o‘rtasida izolyatsiya (trigger);
- `pgcrypto` ga tayanmaydigan token;
- idempotent migratsiya va ikki bosqichli rollback.

Shuning uchun bu papkada **oldin/yangi juftligi** asosiy dalil: 02 va
02.1 ekranlari bir xil, ya‘ni xavfsizlik tuzatishlari foydalanuvchi
ko‘radigan hech narsani buzmadi.

| Ekran | 02 (oldin) | 02.1 (yangi) |
|---|---|---|
| Asosiy | [yorug‘](oldin-yangi/oldin-asosiy-yorug.png) · [qorong‘i](oldin-yangi/oldin-asosiy-qorongi.png) | [yorug‘](oldin-yangi/yangi-asosiy-yorug.png) · [qorong‘i](oldin-yangi/yangi-asosiy-qorongi.png) |
| Hisobot ▸ Kassa | [yorug‘](oldin-yangi/oldin-hisobot-kassa-yorug.png) | [yorug‘](oldin-yangi/yangi-hisobot-kassa-yorug.png) |
| Hisobot ▸ Kategoriyalar | [yorug‘](oldin-yangi/oldin-hisobot-kategoriyalar-yorug.png) | [yorug‘](oldin-yangi/yangi-hisobot-kategoriyalar-yorug.png) |

Oltala juftlikning **sha256 hashi aynan bir xil** — ya‘ni rasmlar
bayt-baytigacha teng. Bu «ko‘rinishda farq yo‘q» degan gapning
o‘lchangan dalili.

Xato yo‘llari (taklif havolasini olib bo‘lmaganda, ruxsat yo‘qligida)
tizimning o‘z oynasi (`alert`) bilan ko‘rsatiladi — uni skrinshotga
olib bo‘lmaydi, lekin matni `45-rpc-fallback.mjs` da tekshiriladi.

## Matritsa

- [`yorug/`](yorug) va [`qorongi/`](qorongi) — 6 ekran × 320/390/460 px
- [`viewport/`](viewport) — haqiqiy telefon ko‘rinishi, 390 px
- [`oldin-yangi/`](oldin-yangi) — 02 va 02.1 taqqoslamasi

Ma‘lumot — **faqat test ma‘lumoti**. Qoidalar: [`AGENTS.md`](../../AGENTS.md).

## Zaiflikning o‘zi qanday ko‘ringan edi

Chek rasmi orqali XSS ning ekrandagi ko‘rinishi
[`screenshots/phase02/`](../phase02/README.md) da — u PHASE 02 da
tuzatilgan.
