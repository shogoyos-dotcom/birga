# Test loglari

Har bosqichning oxirgi to‘liq yurgizilishi shu yerda saqlanadi.

| Papka | Nima |
|---|---|
| `phase01.1/00-xulosa.txt` | qisqacha jadval: qaysi to‘plam o‘tdi, nechta tekshiruv |
| `phase01.1/NN-*.mjs.log` | har bir to‘plamning to‘liq chiqishi |

Yangilash:

```bash
npx http-server -p 8099 -s .
cd tests && ./run.sh > logs/<bosqich>/run.log 2>&1
```

CI da ham shu testlar ishlaydi — `.github/workflows/tests.yml`,
natija `test-output` artefaktida.

## PHASE 03 — tezlik o‘lchovlari ham shu yerda

| Fayl | Nima |
|---|---|
| `phase03/tezlik-oldin.md` | `87c4545` (PHASE 02.1) — bitta fayl, ro‘yxat to‘liq chiziladi |
| `phase03/tezlik-keyin.md` | PHASE 03 — `app.<hash>.js`, ro‘yxat bo‘lib chiziladi |
| `phase03/tezlik-solishtirish.md` | ikkisining jadvali va nima uchun shunday chiqqani |

O‘lchagich: `tools/perf.mjs`. U **faqat o‘qiydi** — test ma‘lumoti
brauzer konteksti bilan birga yo‘qoladi, repodagi hech narsaga
tegmaydi.

```bash
cd tests
SIZES=1000,10000,25000 RUNS=3 LABEL=keyin OUT=logs/phase03/tezlik-keyin.md \
  node ../tools/perf.mjs
```
