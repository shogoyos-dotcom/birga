# PHASE 01.4 — yakuniy ma‘lumot himoyasi

Interfeys 01.3 dan o‘zgarmadi — bu bosqich **ma‘lumot daxlsizligining
qolgan teshiklarini** yopdi. Shuning uchun odatdagi matritsadan tashqari
**faqat o‘qish (tiklash) rejimining uchta holati** suratga olindi.

Ma‘lumot — **faqat test ma‘lumoti**. Qoidalar: [`AGENTS.md`](../../AGENTS.md).

## Yangi holatlar — [`holatlar/`](holatlar)

Uchala holatda ham ilova **yozmaydi va yozishga yo‘l bermaydi**: «+»
tugmasi yo‘q, qo‘shish amallari to‘xtatiladi, asl nusxa joyida qoladi.

| Holat | `bootIssue` | Yorug‘ | Qorong‘i |
|---|---|---|---|
| **Buzilgan JSON** — yarim yozilgan satr | `parse` | [rasm](holatlar/01-faqat-oqish-buzilgan-yorug.png) | [rasm](holatlar/01-faqat-oqish-buzilgan-qorongi.png) |
| **Tuzilishi noto‘g‘ri** — massiv o‘rnida son | `shape` | [rasm](holatlar/02-faqat-oqish-tuzilish-yorug.png) | [rasm](holatlar/02-faqat-oqish-tuzilish-qorongi.png) |
| **LocalStorage o‘qilmadi** — brauzer bloklagan | `read` | [rasm](holatlar/03-faqat-oqish-storage-yorug.png) | [rasm](holatlar/03-faqat-oqish-storage-qorongi.png) |

Haqiqiy telefon ko‘rinishi (menyu bilan, sahifa cho‘zilmagan) —
[`viewport/`](viewport) papkasida, xuddi shu nomlar bilan.

## Odatdagi matritsa

- [`yorug/`](yorug) va [`qorongi/`](qorongi) — 6 ekran × 320/390/460 px,
  to‘liq sahifa (fixed menyu vaqtincha yashirilgan)
- [`viewport/`](viewport) — haqiqiy telefon ko‘rinishi, 390 px
- [`oldin-yangi/`](oldin-yangi) — 01.3 va 01.4 taqqoslamasi

Oddiy (butun ma‘lumotli) ekranlarda **ko‘rinadigan farq yo‘q** — bu
ataylab: tuzatishlar boot, kesh va sinxronizatsiya qatlamida.
