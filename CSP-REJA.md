# `unsafe-inline` dan voz kechish — BAJARILDI (PHASE 03)

> PHASE 02.1 auditining 5-bandi: «JavaScript kodini alohida `app.js`
> fayliga ko‘chirish va `script-src 'unsafe-inline'` talabini olib
> tashlash imkoniyatini tekshir».
>
> **Natija: bajarildi.** `script-src` dan ham, `style-src` dan ham
> `'unsafe-inline'` olib tashlandi. Quyida — qanday qilingani, qanday
> xavf bor edi va ular qanday yopilgani. Pastdagi «Dastlabki baholash»
> bo‘limi tarix uchun qoldirildi.

## Hozirgi CSP

```
default-src 'self';
script-src  'self' https://cdn.jsdelivr.net;     ← unsafe-inline YO‘Q
style-src   'self' https://fonts.googleapis.com; ← unsafe-inline YO‘Q
font-src    'self' data: https://fonts.gstatic.com;
img-src     'self' data: blob: https:;
connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cbu.uz;
media-src 'none'; object-src 'none'; frame-src 'none';
worker-src 'self'; manifest-src 'self';
base-uri 'none'; form-action 'self'
```

`python3 tools/csp-hash.py`:

| | PHASE 02.1 | PHASE 03 |
|---|---:|---:|
| Inline `<script>` (yig‘ilgan HTML da) | 2 | **0** |
| Inline `<style>` (yig‘ilgan HTML da) | 2 | **0** |
| `style="…"` atributi (yig‘ilgan HTML/JS da) | 200 | **0** |
| `on…=` atributlari | 0 | **0** |

## Qanday qilindi

1. **Manba va natija ajratildi.** Ilova endi `src/index.html` da
   yoziladi, `tools/build.py` esa ildizga `index.html` +
   `app.<hash>.js` + `app.<hash>.css` + `sw.js` yig‘adi.
2. **Hash o‘rniga versiyali fayl nomi.** Hash CSP da emas, **fayl
   nomida**: `app.<hash>.js`. Shuning uchun «hash eskirib qolib ilova
   butunlay ishlamay qolishi» xavfi (1-xavf) **umuman yo‘q** —
   `script-src 'self'` yetadi.
3. **HTML/JS juftligi** (3-xavf): nom hash bilan bo‘lgani uchun yangi
   HTML faqat o‘z JS ini so‘raydi. Qo‘shimcha qo‘riqchi:
   `meta[name=birga-build]` ↔ `window.BIRGA_BUILD` mos kelmasa sahifa
   bir marta qayta yuklanadi. SW esa **yarim yangilanishni bermaydi**:
   yangi HTML ning fayllari kelmaguncha keshdagi eski, ishlaydigan
   HTML beriladi.
4. **`style-src` uchun 200 ta atribut sinflarga KO‘CHIRILMADI** —
   ataylab. Yuzlab joyda sinf almashtirish ko‘rinishni sezdirmasdan
   buzishi mumkin edi. O‘rniga yig‘ishda har bir ` style="` →
   ` data-sv="` ga aylanadi, ilovadagi `applyStyles(root)` esa
   qiymatni **CSSOM orqali** qo‘yadi (`el.style.cssText`). CSP CSSOM
   ni to‘smaydi, natija inline style bilan **aynan bir xil**: kaskad
   ham, specificity ham o‘zgarmaydi.

   **Tasdiq:** yig‘ishdan oldingi va keyingi build dan olingan 48 ta
   skrinshot (3 kenglik × 2 mavzu × 6 ekran, va viewport) —
   **bayt-baytigacha bir xil**.
5. **CI qo‘riqlaydi:** `tools/build.py --check` (yig‘ilgani manbaga
   mos), `tools/csp-hash.py --check` (CSP bo‘shashmagan, inline
   qolmagan), `41-xavfsizlik.mjs` 6-bo‘limi (haqiqiy brauzerda CSP
   buzilishi yo‘q, ilova ishga tushadi, `data-sv` qolmaydi).

## Qolgan xavf

- `'unsafe-eval'` yo‘q va kerak emas: kalkulyator `eval()` ishlatmaydi
  (`calcEval()` — o‘z tahlilchimiz).
- **GitHub Pages hamon CI ni kutmaydi** (2-xavf): test yiqilsa ham
  push joylanadi. Yechim tayyor, lekin **yoqilmagan** —
  `JOYLASH-QORIQCHI.md` va `.github/workflows/joylash.yml.namuna`.
  Yoqish production sozlamasini o‘zgartirishni talab qiladi, shuning
  uchun qarorni foydalanuvchi o‘zi qabul qiladi.
- `frame-ancestors` meta da ishlamaydi — u server sarlavhasida kerak.
  GitHub Pages sarlavha qo‘sha olmaydi; Android (Capacitor) da esa
  sahifa WebView ichida bo‘ladi, ya‘ni clickjacking xavfi yo‘q.

---

# Dastlabki baholash (PHASE 02.1 — tarix uchun)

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
