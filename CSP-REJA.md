# `unsafe-inline` dan voz kechish — baholash va PHASE 03 rejasi

> PHASE 02.1 auditining 5-bandi: «JavaScript kodini alohida `app.js`
> fayliga ko‘chirish va `script-src 'unsafe-inline'` talabini olib
> tashlash imkoniyatini tekshir».
>
> **Qisqa javob:** texnik jihatdan mumkin va foydali, lekin **hozirgi
> joylash usulida (GitHub Pages, build yo‘q) xavfli**. Quyida — nima
> o‘lchangani, qanday xavf borligi va PHASE 03 da qanday bajarilishi.

## Hozirgi holat — o‘lchangan raqamlar

`python3 tools/csp-hash.py`:

| | Soni |
|---|---|
| Inline `<script>` bloklari | **2** (biri — butun ilova, ~377 KB) |
| Inline `<style>` bloklari | **2** |
| `style="…"` atributlari | **200** |
| `on…=` atributlari (onclick va h.k.) | **0** |

`41-xavfsizlik.mjs` ning 6-bo‘limi ikkala inline skriptning sha256
hashini hisoblab, **qat‘iy CSP bilan ilova ishga tushishini
tekshiradi** — ya‘ni `script-src` dan `'unsafe-inline'` ni olib
tashlash **ishlaydi**. `style-src` esa ishlamaydi: 200 ta inline
atribut avval CSS sinflariga ko‘chirilishi kerak.

## Nega hozir yoqilmagan — xavf ochiq aytiladi

1. **Hash eskirsa, ilova BUTUNLAY ishlamaydi.** `index.html` ning bir
   harfi o‘zgarsa hash o‘zgaradi. CSP dagi eski hash qolsa, brauzer
   butun skriptni bloklaydi — oq ekran, hamma uchun.
2. **GitHub Pages CI ni kutmaydi.** `main` ga push bo‘lishi bilan
   joylaydi; CI xato bersa ham, jonli ilova allaqachon buzilgan
   bo‘ladi. Build qadami yo‘q, ya‘ni hashni avtomatik qo‘yadigan joy
   ham yo‘q.
3. **HTML va JS versiyalari mos kelmasligi.** `app.js` alohida fayl
   bo‘lsa, Service Worker uni «avval kesh» bilan beradi, `index.html`
   ni esa «avval tarmoq» bilan. Natijada **yangi HTML + eski JS**
   juftligi paydo bo‘lishi mumkin — bu ma‘lumot bilan ishlaydigan
   ilovada xavfli.
4. Loyihaning o‘z qoidasi: «Bitta HTML fayl, build yo‘q»
   (`CLAUDE.md` ▸ Tuzilish). Buni buzish — alohida qaror.

## PHASE 03 rejasi (bajarilsa, shu tartibda)

1. **Versiyali fayl nomi.** `app.<hash8>.js` — mazmuni o‘zgarsa nom
   ham o‘zgaradi. Shunda eski JS yangi HTML bilan **hech qachon**
   juftlashmaydi (3-xavf yopiladi).
2. **Kichik build qadami** (`tools/build.py`): JS ni `index.html` dan
   ajratadi, hashni hisoblaydi, `<script src>` ni va `sw.js` dagi
   `SHELL` ro‘yxatini yangilaydi. Natija repoga commit qilinadi —
   GitHub Pages hamon shunchaki statik fayllarni beradi.
3. **Service Worker:** `app.<hash>.js` uchun «avval kesh» (nomi
   noyob, eskirmaydi), `index.html` uchun avvalgidek «avval tarmoq».
   `CACHE` nomi oshiriladi; eski kesh faqat `birga-` prefiksi bilan
   tozalanadi (hozirgi qoida saqlanadi).
4. **CSP:** `script-src 'self'` — hash ham, `'unsafe-inline'` ham
   kerak emas. Bu 1-xavfni ham butunlay yo‘q qiladi.
5. **`style-src`:** 200 ta `style="…"` atributi sinflarga ko‘chiriladi
   (bosqichma-bosqich), shundan keyingina `'unsafe-inline'` olinadi.
6. **Testlar:** mavjudlari saqlanadi; qo‘shiladi —
   • oflayn rejim (SW keshidan ishga tushish),
   • eski versiyadan yangiga o‘tishda ma‘lumot o‘zgarmasligi
     (`39-sw-yangilanish.mjs` kengaytiriladi),
   • HTML va JS versiyalari mos kelishi,
   • CI da hash mosligi (`tools/csp-hash.py --check`).
7. **Testlarni moslash:** `15`, `35`, `39` testlari `index.html`
   matnini yamoqlaydi (`var SB=null, SB_UID=null,`). JS alohida
   faylga chiqsa, yamoq `app.js` ga ko‘chadi.

## Oraliq (hozir bajarilgan) choralar

- `tools/csp-hash.py` — hashlarni hisoblaydi, `--check` CI da eskirgan
  hashni ushlaydi, `--strict` esa sinab ko‘rish uchun qat‘iy variantni
  yasaydi.
- `41-xavfsizlik.mjs` — qat‘iy CSP bilan ilova ishlashini **har safar**
  tekshiradi, ya‘ni refaktor kuni kutilmagan to‘siq chiqmaydi.
- CSP ning qolgan qismi allaqachon qat‘iy: `connect-src` cheklangan,
  `object-src`/`frame-src` yopiq, `base-uri 'none'`, `unsafe-eval` yo‘q.

## Qolgan xavf (ochiq yozilgan)

`script-src 'unsafe-inline'` turgan ekan, agar biror joyda yangi XSS
teshigi paydo bo‘lsa, CSP uni to‘xtata olmaydi. Hozirgi himoya —
`esc()`, `safeImgSrc()` va serverdan kelgan ma‘lumotni tekshirish
(`41-xavfsizlik.mjs` qo‘riqlaydi). Google Play uchun chiqishdan oldin
yuqoridagi refaktor **bajarilishi tavsiya etiladi**.
