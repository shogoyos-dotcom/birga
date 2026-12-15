# PHASE 04 G — unumdorlik o‘lchovi

**Muhit:** Chromium (Playwright), konteyner, 390×900. O‘lchov vositasi
`tools/bench-04.mjs`. **Faqat SUN‘IY yozuvlar** (`Sinov …`, yumaloq
summalar) — haqiqiy shaxsiy yoki moliyaviy ma‘lumot ishlatilmagan.

Har hajmda: `N` ta amaliyot + `min(N, 20 000)` ta ombor harakati,
40 ta tovar, 12 ta kategoriya, 2 ta hisob, sanalar 2 yilga tarqalgan.

| Rejim | Nima |
|---|---|
| **web** | `localStorage` (PWA). ~5 MB chegara bor |
| **sqlite** | `ST` ning SQLite yo‘li, Capacitor plaginining **dublyori** bilan. Dublyorning «diski» sahifa xotirasida, ya‘ni hajm chegarasi yo‘q |

> **Native SQLite ning O‘ZI bu yerda ishlamaydi** (emulator yoki
> qurilma kerak — PHASE 04 H ga qarang). Ya‘ni `sqlite` ustuni
> ilovaning JS qismining tezligini ko‘rsatadi, native yozish narxini
> emas.

| Rejim | Amaliyot | Hujjat | Ochilish | Amaliyotlar | Qidiruv | Hisobotlar | Ombor (FIFO) | Saqlash | Eksport | Import | JS heap | Xato |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| web | 1 000 | 242 KB | 422 ms | 94 ms | 17 ms | 49 ms | 148 ms | 284 ms | 317 ms | 133 ms | 9.5 MB | 0 |
| web | 10 000 | 2.4 MB | 397 ms | 107 ms | 25 ms | 173 ms | 162 ms | 481 ms | 2744 ms | 834 ms | 17.4 MB | 0 |
| web | 25 000 | 5.4 MB | LocalStorage ga sig‘madi | | | | | | | | | |
| web | 50 000 | 8.5 MB | LocalStorage ga sig‘madi | | | | | | | | | |
| web | 100 000 | 14.7 MB | LocalStorage ga sig‘madi | | | | | | | | | |
| sqlite | 1 000 | 242 KB | 498 ms | 116 ms | 18 ms | 62 ms | 69 ms | 278 ms | 349 ms | 147 ms | 9.5 MB | 0 |
| sqlite | 10 000 | 2.4 MB | 338 ms | 97 ms | 22 ms | 120 ms | 167 ms | 340 ms | 2763 ms | 714 ms | 17.4 MB | 0 |
| sqlite | 25 000 | 5.4 MB | 506 ms | 94 ms | 32 ms | 241 ms | 301 ms | 534 ms | 6606 ms | 1796 ms | 28.0 MB | 0 |
| sqlite | 50 000 | 8.5 MB | 825 ms | 135 ms | 32 ms | 171 ms | 297 ms | 546 ms | 9131 ms | — ms | 57.5 MB | 0 |
| sqlite | 100 000 | 14.7 MB | 1045 ms | 147 ms | 86 ms | 134 ms | 240 ms | 612 ms | 18733 ms | — ms | 104.0 MB | 0 |

## Nima o‘lchandi

| Ustun | Nima sanaladi |
|---|---|
| **Ochilish** | navigatsiya boshidan `#screen` to‘lgan paytgacha (hydrate + boot + dashboard) |
| **Amaliyotlar** | tab bosilishidan ro‘yxat chizilgangacha (`LIST_STEP = 300`) |
| **Qidiruv** | maydonga yozilgandan filtrlangan ro‘yxat chizilgangacha |
| **Hisobotlar** | tab bosilishidan davr filtri va kartalar chizilgangacha |
| **Ombor (FIFO)** | tab bosilishidan «Ombor qiymati» chiqqangacha (FIFO to‘liq hisoblanadi) |
| **Saqlash** | «Saqlash» bosilishidan modal yopilgangacha (`save()` + `render()`) |
| **Eksport** | «Shaxsiy ma‘lumot» bosilishidan konvert maydonga tushgangacha (`canonJson` + SHA-256 + `stringify`) |
| **Import** | «Joylash» bosilishidan modal yopilgangacha (xesh tekshiruvi + `ST.tx` + solishtirish) |
| **JS heap** | `performance.memory.usedJSHeapSize`, eksport/import dan OLDIN |

## Topilgan kamchilik: `markWrites()` O(n²) — TUZATILDI

Birinchi o‘lchovda **saqlash 10 000 amaliyotda 13 079 ms** ketdi,
25 000 da esa umuman tugamadi. Sabab `markWrites()` da edi:

```js
for(id in B) if(...){
  if(!idMap(cur)[id]){ ... }     // ← har bir id uchun YANGI xarita
}
```

30 000 yozuvda bu 30 000 × 30 000 amal, ya‘ni ~9×10⁸. Xarita sikldan
tashqariga chiqarildi (`C = idMap(cur)` bir marta):

| Hajm | Oldin | Keyin |
|---|---:|---:|
| 10 000 amaliyot + 20 000 ombor | **13 079 ms** | **384 ms** (34×) |
| 25 000 amaliyot + 20 000 ombor | tugamadi | **534 ms** |

JSON va storage narxi o‘lchandi va **ayb ularda emas** edi (3,5 MB
hujjat): `JSON.parse` 9 ms, `JSON.stringify` 6 ms,
`localStorage.setItem` 14 ms, `getItem` 1 ms.

Qo‘riqchi: `65-android-barqarorlik.mjs` ▸ 8 (12 000 yozuvda saqlash
< 3 000 ms). Tuzoq ro‘yxatida: `CLAUDE.md` ▸ 37.

## Qolgan chegaralar

| Nima | Holat | Izoh |
|---|---|---|
| **LocalStorage ~5 MB** | 25 000 yozuv **sig‘maydi** (hujjat 5,4 MB) | Android da SQLite bu chegarani olib tashlaydi; PWA da chegara **qoladi** |
| **Eksport 100 000 da 18,7 s** | sekin | `canonJson` + SHA-256 + `stringify(…, null, 2)` + 15 MB ni `<textarea>` ga qo‘yish. Yechim: faylga to‘g‘ridan-to‘g‘ri yozish (matn maydonisiz) — PHASE 04.1 |
| **Import ≥ 50 000 da o‘lchanmadi** | — | 15 MB satrni maydonga qo‘yish va qayta tekshirish o‘lchov chegarasidan oshdi. Faylli yo‘l bilan birga qayta o‘lchanadi |
| **JS heap 100 000 da 104 MB** | qabul qilinadi | butun holat xotirada; telefonda WebView chegarasi odatda 256–512 MB |
| **Ochilish 100 000 da 1,0 s** | yaxshi | hujjatni o‘qish + `JSON.parse` + bitta `render()` |
| **Ombor (FIFO) 100 000 da 240 ms** | yaxshi | FIFO 20 000 harakat bo‘yicha to‘liq hisoblanadi |

## Nega «Amaliyotlar» hajmga qarab o‘smaydi

PHASE 03.3 da ro‘yxat **bo‘lib chiziladi** (`LIST_STEP = 300`), lekin
jami va grafiklar **to‘liq** ro‘yxatdan hisoblanadi. Shuning uchun
1 000 va 100 000 yozuvda chizish vaqti deyarli bir xil (94 ms ↔
147 ms), hisob-kitob aniqligi esa pasaymaydi.

## SQLite bazasining hajmi

Dublyor bilan o‘lchab bo‘lmaydi (haqiqiy `.db` fayl yo‘q). Hujjatning
o‘zi — jadvaldagi «Hujjat» ustuni (100 000 yozuvda **14,7 MB**).
Haqiqiy `.db` fayl undan kattaroq bo‘ladi (sahifa tuzilishi, WAL),
taxminan 1,2–1,5 barobar. **Bu son qurilmada o‘lchanishi kerak** —
PHASE 04 H dagi «bajarilmagan» ro‘yxatga kiritilgan.
