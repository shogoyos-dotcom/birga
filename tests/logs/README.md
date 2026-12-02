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
