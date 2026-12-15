# PHASE 01.1 — mustaqil audit natijalarini tuzatgandan keyin

> **Diqqat:** bu papkadagi rasmlar — ikkinchi AUDIT paytidagi holat.
> Yakuniy sayqaldan keyingi ko‘rinish
> [`screenshots/phase01.2/`](../phase01.2/README.md) da.

Hammasi **ishlayotgan ilovadan**, `tests/shots.mjs` orqali olingan.
Ma‘lumot — **faqat test ma‘lumoti**: «Demo foydalanuvchi», «Demo jamoa»,
«Hamkor A/B», shartli summalar. Haqiqiy shaxsiy yoki moliyaviy raqam yo‘q.

Har bir ekran **uchta kenglikda** (320, 390, 460 px) va **ikkala rejimda**
olingan: jami 36 ta rasm + 8 ta oldin/yangi.

## Yorug‘ rejim — [`yorug/`](yorug)

| Ekran | 320 px | 390 px | 460 px |
|---|---|---|---|
| Asosiy — dashboard | [320](yorug/320px-01-asosiy-dashboard.png) | [390](yorug/390px-01-asosiy-dashboard.png) | [460](yorug/460px-01-asosiy-dashboard.png) |
| Hisobot ▸ Umumiy | [320](yorug/320px-02-hisobot-umumiy.png) | [390](yorug/390px-02-hisobot-umumiy.png) | [460](yorug/460px-02-hisobot-umumiy.png) |
| Hisobot ▸ Kassa | [320](yorug/320px-03-hisobot-kassa.png) | [390](yorug/390px-03-hisobot-kassa.png) | [460](yorug/460px-03-hisobot-kassa.png) |
| Hisobot ▸ Ombor | [320](yorug/320px-04-hisobot-ombor.png) | [390](yorug/390px-04-hisobot-ombor.png) | [460](yorug/460px-04-hisobot-ombor.png) |
| Hisobot ▸ Guruhlar | [320](yorug/320px-05-hisobot-guruhlar.png) | [390](yorug/390px-05-hisobot-guruhlar.png) | [460](yorug/460px-05-hisobot-guruhlar.png) |
| Hisobot ▸ Kategoriyalar | [320](yorug/320px-06-hisobot-kategoriyalar.png) | [390](yorug/390px-06-hisobot-kategoriyalar.png) | [460](yorug/460px-06-hisobot-kategoriyalar.png) |

## Qorong‘i rejim — [`qorongi/`](qorongi)

O‘sha oltita ekran, o‘sha uchta kenglikda — fayl nomlari bir xil.

## Oldin / yangi — [`oldin-yangi/`](oldin-yangi)

Audit paytidagi holat (PHASE 01) va tuzatilgandan keyingisi (PHASE 01.1):

| | Oldin | Yangi |
|---|---|---|
| Asosiy · yorug‘ | [oldin](oldin-yangi/oldin-asosiy-yorug.png) | [yangi](oldin-yangi/yangi-asosiy-yorug.png) |
| Asosiy · qorong‘i | [oldin](oldin-yangi/oldin-asosiy-qorongi.png) | [yangi](oldin-yangi/yangi-asosiy-qorongi.png) |
| Kassa hisoboti · yorug‘ | [oldin](oldin-yangi/oldin-hisobot-kassa-yorug.png) | [yangi](oldin-yangi/yangi-hisobot-kassa-yorug.png) |
| Kassa hisoboti · qorong‘i | [oldin](oldin-yangi/oldin-hisobot-kassa-qorongi.png) | [yangi](oldin-yangi/yangi-hisobot-kassa-qorongi.png) |

Nimasi o‘zgargan:

- **Asosiy** — «Bu oy chiqim» endi guruh amaliyotini ikki marta sanamaydi
  (to‘liq summa + ulush o‘rniga faqat ulush)
- **Kassa hisoboti** — bitta grafik o‘rniga ikkita: tanlangan davrga **mos**
  «Davr grafigi» va o‘z davriga ega, shunday deb **yozib qo‘yilgan**
  «Tarix · Oxirgi N oy»
- Grafiklar endi kartadagi «Kirim va chiqim» bilan **bir manbadan** oziqlanadi
