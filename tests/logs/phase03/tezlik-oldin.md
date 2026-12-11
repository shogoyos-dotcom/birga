# Tezlik o‘lchovi — oldin (87c4545 — bitta fayl, inline JS, ro'yxat to'liq chiziladi)

Har raqam — 3 ta yurgizishning **medianasi**, millisekundda.
Chromium, 390×844, service worker bloklangan, tarmoq mahalliy.
Xotira — GC dan **keyin** o‘lchangan `usedJSHeapSize`.

| Amaliyot soni | Birinchi ochilish | Dashboard | Hisobot ▸ Umumiy | Hisobot ▸ Kassa | Ombor (FIFO) | Guruhlar | Amaliyotlar | DOM elementlari | Qayta render | Xotira (MB) | Tarmoq so‘rovi |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 000 | 224 | 103 | 183 | 167 | 80 | 67 | 183 | 8203 | 8 | 4.6 | 7 |
| 10 000 | 622 | 186 | 447 | 350 | 390 | 67 | 1066 | 80203 | 9 | 13.3 | 7 |
| 25 000 | 560 | 239 | 483 | 427 | 579 | 67 | 2500 | 200203 | 9 | 22.7 | 7 |
| 50 000 | localStorage kvotasiga **sig‘madi** (≈5 MB chegara) ||||||||||
