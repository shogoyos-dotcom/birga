# PHASE 03 — unumdorlik, barqarorlik va production tayyorligi

Interfeysning **ko‘rinishi o‘zgarmadi** (qat‘iy CSP ga o‘tish
ko‘rinishni bir piksel ham o‘zgartirmaganining dalili quyida), lekin
uchta **yangi holat** paydo bo‘ldi — ular `holatlar/` va `viewport/`
papkalarida.

Hamma rasm **brauzerda ishlayotgan ilovadan** olingan
(`tests/shots.mjs`), ma‘lumot — **o‘ylab topilgan test ma‘lumoti**.

## Yangi holatlar

| Holat | Nima ko‘rinadi | Rasm |
|---|---|---|
| **Uzun ro‘yxat** | 1 000 amaliyotdan 300 tasi chizilgan: «300 / 1000 ko‘rsatildi» va «Yana 300 ta ko‘rsatish» | [yorug‘](viewport/04-uzun-royxat-yorug.png) · [qorong‘i](viewport/04-uzun-royxat-qorongi.png) |
| **Xotira to‘ldi** | «Oxirgi amal saqlanmadi» kartasi. Qo‘shilmoqchi bo‘lgan **450 000** lik amal ro‘yxatda **YO‘Q** — ya‘ni saqlanmagani ko‘rinib turibdi | [yorug‘](holatlar/05-xotira-toldi-yorug.png) · [qorong‘i](holatlar/05-xotira-toldi-qorongi.png) |
| **O‘qilmagan yozuv** | Serverdan 3 ta buzuq qiymat keldi: «3 ta yozuv o‘qilmadi», jami esa faqat to‘g‘ri yozuvdan (480 000). Hech qayerda «0 so‘m» yo‘q | [yorug‘](holatlar/06-oqilmagan-yozuv-yorug.png) · [qorong‘i](holatlar/06-oqilmagan-yozuv-qorongi.png) |

## Qat‘iy CSP ko‘rinishni o‘zgartirmadi — o‘lchangan dalil

`style="…"` atributlari yig‘ishda `data-sv="…"` ga aylanadi va
qiymat **CSSOM orqali** qo‘yiladi. Shundan keyin:

> CSP dan oldingi (`4c5c31c`) va keyingi build dan olingan
> **48 ta skrinshot bayt-baytigacha bir xil** (3 kenglik × 2 mavzu ×
> 6 ekran + viewport). `cmp` hammasida `SAME`.

Shuning uchun bu papkada «oldin/yangi» juftligi yo‘q — farq yo‘q.

## Oddiy ekranlar

Uch kenglik × ikki mavzu × olti ekran:
[`yorug/`](yorug) · [`qorongi/`](qorongi) · [`viewport/`](viewport).

| Kenglik | Nima uchun |
|---|---|
| 320 px | eng tor telefon |
| 390 px | odatiy |
| 460 px | eng keng (ilova shundan kengaymaydi) |

To‘liq sahifa rasmlarida pastki menyu va «+» tugmasi vaqtincha
yashiriladi (aks holda ular sahifa o‘rtasida ma‘lumotni berkitadi);
`viewport/` da esa haqiqiy telefon ko‘rinishi — menyu bilan.
