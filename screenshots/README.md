# Skrinshotlar

Har bir PHASE bosqichi uchun alohida papka: `phase01/`, `phase01.1/`, `phase02/`, …

Qoidalar `CLAUDE.md` ▸ «Skrinshotlar — har bosqichda majburiy» bo‘limida.
Qisqasi:

| Papka | Nima |
|---|---|
| `yorug/` | yorug‘ rejimdagi har bir o‘zgargan ekran |
| `qorongi/` | o‘sha ekranlar qorong‘i rejimda |
| `oldin-yangi/` | dizayn o‘zgargan ekranning eski va yangi varianti |

Fayl nomi `<kenglik>px-<raqam>-<ekran>.png` ko‘rinishida: har ekran
**320, 390 va 460 px** da olinadi (eng tor, odatiy va eng keng holat).

Rasmlar **ishlayotgan ilovadan** olinadi, maket emas. Ma‘lumot **faqat test
ma‘lumoti** — haqiqiy shaxsiy yoki moliyaviy raqamlar yo‘q.

Olish:

```bash
npx http-server -p 8099 -s .
cd tests && PHASE=phase01.1 node shots.mjs
# oldin/yangi juftligi uchun eski variantni ham bering:
# OLD_URL=http://127.0.0.1:8097 PHASE=phase01.1 node shots.mjs
# boshqa kengliklar:  WIDTHS=360,414 PHASE=... node shots.mjs
```

Rasmlarni repoga qo‘shishdan oldin siqing (PNG8, 256 rang):

```bash
find screenshots/phaseNN -name '*.png' -print0 \
  | xargs -0 -I{} convert {} -strip -colors 256 -define png:compression-level=9 PNG8:{}
```
