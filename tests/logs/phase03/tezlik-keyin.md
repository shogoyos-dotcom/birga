# Tezlik o‘lchovi — keyin (PHASE 03 — app.<hash>.js, qat'iy CSP, ro'yxat bo'lib chiziladi)

Har raqam — 3 ta yurgizishning **medianasi**, millisekundda.
Chromium, 390×844, service worker bloklangan, tarmoq mahalliy.
Xotira — GC dan **keyin** o‘lchangan `usedJSHeapSize`.

| Amaliyot soni | Birinchi ochilish | Dashboard | Hisobot ▸ Umumiy | Hisobot ▸ Kassa | Ombor (FIFO) | Guruhlar | Amaliyotlar | DOM elementlari | Qayta render | Xotira (MB) | Tarmoq so‘rovi |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 000 | 216 | 83 | 167 | 167 | 76 | 66 | 100 | 2546 | 8 | 4.7 | 9 |
| 10 000 | 474 | 178 | 367 | 300 | 244 | 66 | 100 | 2523 | 9 | 13.6 | 9 |
| 25 000 | 535 | 185 | 400 | 367 | 240 | 67 | 117 | 2522 | 9 | 22.8 | 9 |
| 50 000 | localStorage kvotasiga **sig‘madi** (≈5 MB chegara) ||||||||||
