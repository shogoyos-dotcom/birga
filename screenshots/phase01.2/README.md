# PHASE 01.2 — yakuniy sayqal

> **Diqqat:** keyingi bosqich — ma‘lumot daxlsizligi:
> [`screenshots/phase01.3/`](../phase01.3/README.md).

Hammasi **ishlayotgan ilovadan**, `tests/shots.mjs` orqali. Ma‘lumot —
**faqat test ma‘lumoti** («Demo foydalanuvchi», «Demo jamoa», «Hamkor A/B»,
shartli summalar).

| Papka | Nima | Nechta |
|---|---|---|
| [`yorug/`](yorug) | to‘liq sahifa, yorug‘ rejim | 18 (6 ekran × 320/390/460) |
| [`qorongi/`](qorongi) | to‘liq sahifa, qorong‘i rejim | 18 |
| [`viewport/`](viewport) | **haqiqiy telefon ko‘rinishi** — pastki menyu bilan, sahifa cho‘zilmagan | 20 |
| [`oldin-yangi/`](oldin-yangi) | PHASE 01.1 va 01.2 taqqoslamasi | 12 |

**To‘liq sahifa skrinshotlarida pastki menyu va + tugmasi vaqtincha
yashiriladi** — aks holda ular sahifaning o‘rtasida turib ma‘lumotni
berkitardi (01.1 da shunday bo‘lgan). Menyu qanday ko‘rinishi
`viewport/` papkasida.

## Yorug‘ / qorong‘i (to‘liq sahifa)

| Ekran | 320 | 390 | 460 |
|---|---|---|---|
| Asosiy — dashboard | [yorug‘](yorug/320px-01-asosiy-dashboard.png) · [qorong‘i](qorongi/320px-01-asosiy-dashboard.png) | [yorug‘](yorug/390px-01-asosiy-dashboard.png) · [qorong‘i](qorongi/390px-01-asosiy-dashboard.png) | [yorug‘](yorug/460px-01-asosiy-dashboard.png) · [qorong‘i](qorongi/460px-01-asosiy-dashboard.png) |
| Hisobot ▸ Umumiy | [yorug‘](yorug/320px-02-hisobot-umumiy.png) · [qorong‘i](qorongi/320px-02-hisobot-umumiy.png) | [yorug‘](yorug/390px-02-hisobot-umumiy.png) · [qorong‘i](qorongi/390px-02-hisobot-umumiy.png) | [yorug‘](yorug/460px-02-hisobot-umumiy.png) · [qorong‘i](qorongi/460px-02-hisobot-umumiy.png) |
| Hisobot ▸ Kassa | [yorug‘](yorug/320px-03-hisobot-kassa.png) · [qorong‘i](qorongi/320px-03-hisobot-kassa.png) | [yorug‘](yorug/390px-03-hisobot-kassa.png) · [qorong‘i](qorongi/390px-03-hisobot-kassa.png) | [yorug‘](yorug/460px-03-hisobot-kassa.png) · [qorong‘i](qorongi/460px-03-hisobot-kassa.png) |
| Hisobot ▸ Ombor | [yorug‘](yorug/320px-04-hisobot-ombor.png) · [qorong‘i](qorongi/320px-04-hisobot-ombor.png) | [yorug‘](yorug/390px-04-hisobot-ombor.png) · [qorong‘i](qorongi/390px-04-hisobot-ombor.png) | [yorug‘](yorug/460px-04-hisobot-ombor.png) · [qorong‘i](qorongi/460px-04-hisobot-ombor.png) |
| Hisobot ▸ Guruhlar | [yorug‘](yorug/320px-05-hisobot-guruhlar.png) · [qorong‘i](qorongi/320px-05-hisobot-guruhlar.png) | [yorug‘](yorug/390px-05-hisobot-guruhlar.png) · [qorong‘i](qorongi/390px-05-hisobot-guruhlar.png) | [yorug‘](yorug/460px-05-hisobot-guruhlar.png) · [qorong‘i](qorongi/460px-05-hisobot-guruhlar.png) |
| Hisobot ▸ Kategoriyalar | [yorug‘](yorug/320px-06-hisobot-kategoriyalar.png) · [qorong‘i](qorongi/320px-06-hisobot-kategoriyalar.png) | [yorug‘](yorug/390px-06-hisobot-kategoriyalar.png) · [qorong‘i](qorongi/390px-06-hisobot-kategoriyalar.png) | [yorug‘](yorug/460px-06-hisobot-kategoriyalar.png) · [qorong‘i](qorongi/460px-06-hisobot-kategoriyalar.png) |

## Telefon ko‘rinishi — [`viewport/`](viewport)

Sahifa cho‘zilmagan, pastki menyu va + tugmasi joyida: 390 px da oltala
ekran, 320 va 460 px da dashboard hamda Kassa hisoboti — ikkala rejimda.

## Oldin / yangi — [`oldin-yangi/`](oldin-yangi)

| Ekran | Oldin (01.1) | Yangi (01.2) |
|---|---|---|
| Asosiy · yorug‘ | [oldin](oldin-yangi/oldin-asosiy-yorug.png) | [yangi](oldin-yangi/yangi-asosiy-yorug.png) |
| Asosiy · qorong‘i | [oldin](oldin-yangi/oldin-asosiy-qorongi.png) | [yangi](oldin-yangi/yangi-asosiy-qorongi.png) |
| Kassa · yorug‘ | [oldin](oldin-yangi/oldin-hisobot-kassa-yorug.png) | [yangi](oldin-yangi/yangi-hisobot-kassa-yorug.png) |
| Kategoriyalar · yorug‘ | [oldin](oldin-yangi/oldin-hisobot-kategoriyalar-yorug.png) | [yangi](oldin-yangi/yangi-hisobot-kategoriyalar-yorug.png) |

Nimasi o‘zgargan:

- **Asosiy** — pul qoldig‘i va sof boylik bitta kartada; byudjet faqat
  kartochkada (progress chizig‘i ichida); uzun izohlar (i) tugmasi ortida;
  hamma asosiy ko‘rsatkich birinchi ekranga sig‘adi
- **Kassa** — grafik 92 kundan uzun davrda chegaradagi oylarni to‘liq
  sanamaydi; kunlik hisobot kassa harakati bilan mos
- **Kategoriyalar** — ranglar tartib bo‘yicha beriladi, eng yaqin ikki
  rang orasidagi farq ΔE ≥ 25
