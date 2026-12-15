# Tezlik — OLDIN va KEYIN (PHASE 03)

| | |
|---|---|
| **oldin** | `87c4545` (PHASE 02.1) — bitta `index.html`, inline JS, ro‘yxat to‘liq chiziladi |
| **keyin** | PHASE 03 — `app.<hash>.js` + `.css`, qat‘iy CSP, ro‘yxat bo‘lib chiziladi |

O‘lchov: `tools/perf.mjs`, Chromium 390×844, service worker bloklangan,
tarmoq mahalliy, har raqam **3 yurgizishning medianasi** (ms).
Xotira — **GC dan keyin** o‘lchangan `usedJSHeapSize` (MB).
Ikkala o‘lchov ham **bitta mashinada, ketma-ket** olindi.

## 1 000 amaliyot

| Ko‘rsatkich | oldin | keyin | o‘zgarish |
|---|---:|---:|---:|
| Birinchi ochilish | 224 | 216 | −4 % |
| Dashboard | 103 | 83 | −19 % |
| Hisobot ▸ Umumiy | 183 | 167 | −9 % |
| Hisobot ▸ Kassa | 167 | 167 | 0 |
| Ombor (FIFO) | 80 | 76 | −5 % |
| Guruhlar | 67 | 66 | 0 |
| **Amaliyotlar** | 183 | **100** | **−45 %** |
| **DOM elementlari** | 8 203 | **2 546** | **−69 %** |
| Qayta render | 8 | 8 | 0 |
| Xotira (MB) | 4,6 | 4,7 | +0,1 |
| Tarmoq so‘rovi | 7 | 9 | +2 (app.js, app.css) |

## 10 000 amaliyot

| Ko‘rsatkich | oldin | keyin | o‘zgarish |
|---|---:|---:|---:|
| Birinchi ochilish | 622 | 474 | **−24 %** |
| Dashboard | 186 | 178 | −4 % |
| Hisobot ▸ Umumiy | 447 | 367 | −18 % |
| Hisobot ▸ Kassa | 350 | 300 | −14 % |
| Ombor (FIFO) | 390 | 244 | **−37 %** |
| Guruhlar | 67 | 66 | 0 |
| **Amaliyotlar** | 1 066 | **100** | **−91 %** |
| **DOM elementlari** | 80 203 | **2 523** | **−97 %** |
| Xotira (MB) | 13,3 | 13,6 | +0,3 |

## 25 000 amaliyot

| Ko‘rsatkich | oldin | keyin | o‘zgarish |
|---|---:|---:|---:|
| Birinchi ochilish | 560 | 535 | −4 % |
| Dashboard | 239 | 185 | −23 % |
| Hisobot ▸ Umumiy | 483 | 400 | −17 % |
| Hisobot ▸ Kassa | 427 | 367 | −14 % |
| Ombor (FIFO) | 579 | 240 | **−59 %** |
| Guruhlar | 67 | 67 | 0 |
| **Amaliyotlar** | 2 500 | **117** | **−95 %** |
| **DOM elementlari** | 200 203 | **2 522** | **−99 %** |
| Xotira (MB) | 22,7 | 22,8 | +0,1 |

## 50 000 amaliyot — SIG‘MADI

`localStorage` ≈ 5 MB bilan cheklangan (brauzer qoidasi, ilovaga
bog‘liq emas). 50 000 amaliyot ≈ 9 MB bo‘ladi va `setItem`
`QuotaExceededError` beradi. **Amaliy chegara ≈ 25 000–30 000
amaliyot** (25 000 da saqlangan ma‘lumot ≈ 4,6 MB).

Bu PHASE 03 ning **topilgan cheklovi**, hal qilingan muammo emas.
Yechim — `localStorage` dan SQLite ga o‘tish, u esa Android
bosqichining ishi (`ANDROID-CAPACITOR-REJA.md` ▸ 3). **Shu
chegaraga yetganda ma‘lumot jim yo‘qolmaydi:** `save()` yiqilganda
amal «saqlandi» deb ko‘rinmaydi va foydalanuvchiga ochiq aytiladi
(PHASE 03.7, `48-barqarorlik.mjs`).

## Nega shunday chiqdi

| Nima qilindi | Qaysi raqamga ta‘sir qildi |
|---|---|
| Ro‘yxat bo‘lib chiziladi (300 tadan) | Amaliyotlar ekrani −95 %, DOM −99 % |
| DOM kichik bo‘lgani uchun keyingi renderlar ham tez | Dashboard, hisobotlar −14…−23 % |
| FIFO keshi o‘zgarmadi, lekin chizish yengillashdi | Ombor −37…−59 % |
| JS alohida faylda, «avval kesh» | Birinchi ochilish −4…−24 % |
| Ikki qo‘shimcha fayl | Tarmoq so‘rovi +2 (keshdan keyin 0) |

**Aniqlik o‘zgarmadi:** jami, grafik va dashboard raqamlari to‘liq
ro‘yxatdan hisoblanadi — `47-uzun-royxat.mjs` buni har safar
tekshiradi (600 chiqimning kategoriya grafigi ko‘rinmayotgan
qatorlarni ham sanaydi).
