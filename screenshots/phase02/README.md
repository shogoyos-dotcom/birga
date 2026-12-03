# PHASE 02 — xavfsizlik

Interfeys 01.4 dan o‘zgarmadi: tuzatishlar **ko‘rinmaydigan qatlamda**
(chek rasmini tozalash, CSP, SRI, server javobini tekshirish, taklif
tokeni, zaxirani tiklash tartibi).

Shuning uchun odatdagi matritsadan tashqari **chek rasmining ikki
holati** olindi — xavfsizlik tuzatishi ekranda qanday ko‘rinishini
ko‘rsatadi.

Ma‘lumot — **faqat test ma‘lumoti**. Qoidalar: [`AGENTS.md`](../../AGENTS.md).

## Chek rasmi — [`holatlar/`](holatlar)

| Holat | Yorug‘ | Qorong‘i |
|---|---|---|
| **To‘g‘ri rasm** — oldingidek ko‘rinadi | [rasm](holatlar/01-chek-xavfsiz-yorug.png) | [rasm](holatlar/01-chek-xavfsiz-qorongi.png) |
| **Zararli «rasm»** (`x" onerror=…`) — umuman chizilmaydi, kod ishlamaydi | [rasm](holatlar/02-chek-zararli-yorug.png) | [rasm](holatlar/02-chek-zararli-qorongi.png) |

Ikkinchi holatda ilova yiqilmaydi va ogohlantirish ham chiqarmaydi —
rasm shunchaki yo‘q, qolgan ma‘lumot joyida.

## Odatdagi matritsa

- [`yorug/`](yorug) va [`qorongi/`](qorongi) — 6 ekran × 320/390/460 px
- [`viewport/`](viewport) — haqiqiy telefon ko‘rinishi, 390 px
- [`oldin-yangi/`](oldin-yangi) — 01.4 va 02 taqqoslamasi
