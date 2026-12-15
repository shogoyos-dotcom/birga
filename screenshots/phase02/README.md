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

## Oldin / yangi — zaiflik ekranda qanday ko‘rinardi

«Suv va choy» amaliyotining chek rasmiga `x" onerror="…` yozilgan.

| | Rasm |
|---|---|
| **01.4 (oldin)** — satr `src` ga yetib bordi, buzilgan rasm belgisi turibdi. Aynan shu yo‘l bilan `onerror` ishga tushardi | [yorug‘](oldin-yangi/oldin-chek-zararli-yorug.png) · [qorong‘i](oldin-yangi/oldin-chek-zararli-qorongi.png) |
| **02 (yangi)** — satr `safeImgSrc()` dan o‘tmadi, oddiy harfli avatar | [yorug‘](oldin-yangi/yangi-chek-zararli-yorug.png) · [qorong‘i](oldin-yangi/yangi-chek-zararli-qorongi.png) |

## Odatdagi matritsa

- [`yorug/`](yorug) va [`qorongi/`](qorongi) — 6 ekran × 320/390/460 px
- [`viewport/`](viewport) — haqiqiy telefon ko‘rinishi, 390 px
- [`oldin-yangi/`](oldin-yangi) — 01.4 va 02 taqqoslamasi
