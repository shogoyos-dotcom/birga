# PHASE 03.2 — server sig‘imi va backend ko‘chiruvchanligi

Bu bosqichda **birorta ekran o‘zgartirilmadi**. Hamma ish
ko‘rinmaydigan joyda: sinxronizatsiya (har 25 sekundda hammasini
yuklash o‘rniga «o‘zgardimi?» degan qisqa savol), server
siyosatlari va indekslar, hamda hujjatlar.

Shuning uchun bu papkaning vazifasi — **hech narsa o‘zgarmaganini
isbotlash**. Rasmlar `tests/shots.mjs` bilan, brauzerda ishlayotgan
ilovadan olingan; ma‘lumot — **o‘ylab topilgan test ma‘lumoti**
(hech qachon haqiqiy foydalanuvchi `localStorage` idan olinmaydi).

## Natija: 48 ta rasm, hammasi PHASE 03.1 bilan AYNAN BIR XIL

| | Natija |
|---|---|
| Solishtirilgan rasm | **48 ta** (36 ta to‘liq sahifa + 12 ta telefon ko‘rinishi) |
| O‘lchamlar (piksel × piksel) | hammasi bir xil |
| **Piksel-pikselgacha teng** | **48 / 48** |
| Farqli rasm | **0** |

Solishtirish `compare -metric AE` bilan, ikkala to‘plam ham bir xil
siqishdan (PNG8, 256 rang) o‘tgandan **keyin**:

```bash
find screenshots/phase03.2 -name '*.png' -print0 \
  | xargs -0 -I{} convert {} -strip -colors 256 -define png:compression-level=9 PNG8:{}
compare -metric AE screenshots/phase03.1/<yo'l> screenshots/phase03.2/<yo'l> null:
```

> **Diqqat:** siqishdan **oldin** solishtirmang. Yangi rasmlar
> 24 bitli (2 616 rang), repodagi eskilari esa PNG8 (212 rang) —
> kvantlash deyarli har bir pikselni bir pog‘ona siljitadi va
> `compare` 50–76 % «farq» ko‘rsatadi. Bu dizayn o‘zgarishi emas,
> faqat rang palitrasi farqi. Ikkalasini bir xil siqishdan
> o‘tkazgandan keyin farq **nol** chiqdi.

## Papkalar

| Papka | Nima |
|---|---|
| [`yorug/`](yorug) | yorug‘ mavzu, uch kenglik (320 / 390 / 460 px) × olti ekran |
| [`qorongi/`](qorongi) | qorong‘i mavzu, xuddi shunday |
| [`viewport/`](viewport) | haqiqiy telefon ko‘rinishi (390 px) — pastki menyu bilan, sahifa cho‘zilmagan |

To‘liq sahifa rasmlarida pastki menyu va «+» tugmasi vaqtincha
yashiriladi (aks holda ular sahifa o‘rtasida ma‘lumotni berkitadi);
menyuning o‘zi `viewport/` da ko‘rinadi.

## Yangi ekran holati yo‘q — nega

PHASE 03.2 ning foydalanuvchiga ko‘rinadigan yagona ta‘siri —
ilova **kamroq so‘rov yuboradi**. Holat chizig‘i avvalgidek
«Sinxron», «Sinxronlanmoqda», «Internet yo‘q» yoki «Sinxron xatosi»
deb turadi; yangi matn, yangi tugma yoki yangi karta qo‘shilmadi.

Shu bosqichda **ko‘rinadigan** holatlar PHASE 03.1 da allaqachon
suratga olingan va o‘zgarmagan:

- [egasi noma‘lum guruhlar](../phase03.1/holatlar/07-egasi-nomalum-yorug.png)
  — 03.2 da `mergeGroups()` shu holatni **yana bir yo‘ldan** (diskdan
  birlashtirishdan) ham qo‘riqlaydi, lekin karta matni o‘sha;
- [to‘liqsiz javob](../phase03.1/holatlar/08-toliqsiz-javob-yorug.png).

## O‘lchov natijalari qayerda

Rasm emas, raqam: [`tests/logs/phase03.2/`](../../tests/logs/phase03.2)

| Fayl | Nima |
|---|---|
| `solishtirish.md` | oldin/keyin jadvallari va **taxminiy** xarajat hisobi |
| `yuklama-oldin.md` / `yuklama-keyin.md` | pgbench yuklama o‘lchovi |
| `indekslar.md` | EXPLAIN ANALYZE auditi |
| `chek-rasmlari.md` | chek rasmlarining hajmi va trafigi |
| `00-xulosa.txt` | 55 to‘plam, 1 547 tekshiruv |
