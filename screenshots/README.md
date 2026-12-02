# Skrinshotlar

Har bir PHASE bosqichi uchun alohida papka: `phase01/`, `phase02/`, …

Qoidalar `CLAUDE.md` ▸ «Skrinshotlar — har bosqichda majburiy» bo‘limida.
Qisqasi:

| Papka | Nima |
|---|---|
| `yorug/` | yorug‘ rejimdagi har bir o‘zgargan ekran |
| `qorongi/` | o‘sha ekranlar qorong‘i rejimda |
| `mobil/` | 320 px (eng tor) va 460 px (eng keng) ekranlar |
| `oldin-yangi/` | dizayn o‘zgargan ekranning eski va yangi varianti |

Rasmlar **ishlayotgan ilovadan** olinadi, maket emas. Ma‘lumot **faqat test
ma‘lumoti** — haqiqiy shaxsiy yoki moliyaviy raqamlar yo‘q.

Olish:

```bash
npx http-server -p 8099 -s .
cd tests && PHASE=phase01 node shots.mjs
# oldin/yangi juftligi uchun eski variantni ham bering:
# OLD_URL=http://127.0.0.1:8098 PHASE=phase01 node shots.mjs
```
