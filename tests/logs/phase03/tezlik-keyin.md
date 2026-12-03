# Tezlik o‘lchovi — keyin (PHASE 03 — app.<hash>.js, qat'iy CSP, bo'lib chizish)

Har raqam — 3 ta yurgizishning **medianasi**, millisekundda.
Chromium, 390×844, service worker bloklangan, tarmoq mahalliy.

| Amaliyot soni | Birinchi ochilish | Dashboard | Hisobot ▸ Umumiy | Hisobot ▸ Kassa | Ombor (FIFO) | Guruhlar | Amaliyotlar | DOM elementlari | Qayta render | Xotira (MB) | Tarmoq so‘rovi |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 000 | 206 | 83 | 165 | 167 | 79 | 66 | 100 | 2546 | 8 | 9.5 | 9 |
| 10 000 | 483 | 163 | 400 | 300 | 280 | 67 | 100 | 2523 | 9 | 31.6 | 9 |
| 25 000 | 563 | 221 | 450 | 366 | 247 | 66 | 117 | 2522 | 9 | 28 | 9 |
| 50 000 | localStorage kvotasiga **sig‘madi** (≈5 MB chegara) ||||||||||
