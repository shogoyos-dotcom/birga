/* ============ CHEK RASMLARI — HAJM VA TRAFIK O'LCHOVI ==============
 * Haqiqiy brauzerda (Chromium) o'lchanadi: telefon kamerasi
 * o'lchamidagi soxta chek rasmi yasaladi, keyin ilovada taklif
 * qilinayotgan siqish qo'llanib, base64 hajmi solishtiriladi.
 *
 * Hech qanday haqiqiy rasm ishlatilmaydi — hammasi canvas da chiziladi.
 *   node tools/chek-olchov.mjs > tests/logs/phase03.2/chek-rasmlari.md
 */
import { chromium } from '../tests/browser.mjs';

const b = await chromium.launch();
const pg = await b.newPage();
await pg.goto('about:blank');

const R = await pg.evaluate(async () => {
  /* --- soxta chek: oq fon, qora matn, bir oz shovqin (JPEG uchun
         real holatga yaqin bo'lsin) --- */
  function receipt(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#111'; x.font = Math.round(h / 52) + 'px monospace';
    x.fillText('RESTORAN «NAMUNA»', w * 0.12, h * 0.07);
    for (let i = 0; i < 26; i++) {
      const y = h * (0.12 + i * 0.03);
      x.fillText('Taom ' + (i + 1) + ' x' + (1 + i % 3), w * 0.1, y);
      x.fillText((10000 + i * 3700).toLocaleString('ru-RU'), w * 0.62, y);
    }
    x.fillText('JAMI  165 000', w * 0.1, h * 0.93);
    /* qog'oz donadorligi */
    const d = x.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (Math.random() * 18) | 0;
      d.data[i] -= n; d.data[i + 1] -= n; d.data[i + 2] -= n;
    }
    x.putImageData(d, 0, 0);
    return c;
  }
  function scale(src, maxEdge) {
    const k = Math.min(1, maxEdge / Math.max(src.width, src.height));
    const c = document.createElement('canvas');
    c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  const b64len = (c, q) => c.toDataURL('image/jpeg', q).length;

  const full = receipt(3024, 4032);                 /* telefon kamerasi */
  const rows = [];
  /* `edge` — SO'RALGAN uzun tomon. Rasm bo'yiga uzun bo'lgani uchun
     kengligi 1600 emas, 1200 chiqadi — qatorni kenglik bo'yicha
     qidirsa topilmaydi. */
  rows.push({ nom: 'Kameradan (3024×4032, q=0,92)', edge: 4032, b64: b64len(full, 0.92) });
  [[2048, 0.8], [1600, 0.7], [1280, 0.6], [1024, 0.5],
   /* THUMBNAIL variantlari — ro'yxatda ko'rsatish uchun (PHASE 03.3) */
   [480, 0.5], [320, 0.45], [200, 0.4]].forEach(([e, q]) => {
    const c = scale(full, e);
    rows.push({ nom: c.width + '×' + c.height + ', q=' + String(q).replace('.', ','),
                edge: e, b64: b64len(c, q) });
  });
  return rows;
});
await b.close();

const kb = n => (n / 1024).toFixed(0) + ' KB';
const mb = n => (n / 1048576).toFixed(1) + ' MB';
const raw = n => Math.round((n - 23) * 3 / 4);      /* base64 → xom bayt */

const base = R[0], pick = R.find(r => r.edge === 1600);
const O = [];
O.push('# Chek rasmlari — hajm va trafik');
O.push('');
O.push('> Haqiqiy brauzerda o‘lchandi (Chromium, canvas). Haqiqiy chek');
O.push('> rasmi ishlatilmagan — hammasi o‘ylab topilgan namuna.');
O.push('');
O.push('## Bitta rasm qancha joy oladi');
O.push('');
O.push('| Qanday saqlansa | base64 | xom bayt | base64 ortig‘i |');
O.push('|---|---:|---:|---:|');
R.forEach(r => {
  const x = raw(r.b64);
  O.push('| ' + r.nom + ' | **' + kb(r.b64) + '** | ' + kb(x) + ' | +'
    + (((r.b64 / x) - 1) * 100).toFixed(0) + ' % |');
});
O.push('');
O.push('`entries.receipt` ustunida rasm **base64** bo‘lib turadi, ya‘ni');
O.push('xom baytdan **~33 % katta**. Ilova uni **har sinxron javobida**');
O.push('qaytadan oladi.');
O.push('');
O.push('## Siqish nima beradi');
O.push('');
const k = base.b64 / pick.b64;
O.push('Taklif qilinayotgan siqish (**uzun tomoni 1600 px, JPEG q=0,7**) —');
O.push('`ROADMAP.md` ▸ 5 dagi 1-qadam:');
O.push('');
O.push('| | Hozir | Siqilgandan keyin |');
O.push('|---|---:|---:|');
O.push('| Bitta rasm | ' + kb(base.b64) + ' | **' + kb(pick.b64) + '** |');
O.push('| 100 ta rasm | ' + mb(base.b64 * 100) + ' | **' + mb(pick.b64 * 100) + '** |');
O.push('| Supabase Free bazasi (500 MB) ga sig‘adi | ~' + Math.floor(500 * 1048576 / base.b64)
  + ' ta rasm | ~' + Math.floor(500 * 1048576 / pick.b64) + ' ta rasm |');
O.push('');
O.push('Ya‘ni siqish bilan **' + k.toFixed(0) + ' barobar** ko‘p rasm sig‘adi.');
O.push('Chekni o‘qish uchun 1600 px yetarli — matn baribir o‘qiladi.');
O.push('');
O.push('## Trafik: sinxron bilan birga');
O.push('');
O.push('Yuklama o‘lchovida (`yuklama-oldin.md`) bazaga 200 ta rasm');
O.push('(~120 KB) qo‘yilgan edi; bitta foydalanuvchining javobiga');
O.push('ulardan **~480 kB** tushdi. Ilova avval har **25 s** da to‘liq');
O.push('sinxron qilardi — ya‘ni soatiga **144 marta**.');
O.push('');
O.push('| Holat | Bitta javob | Soatiga | Kuniga (8 soat faol) |');
O.push('|---|---:|---:|---:|');
O.push('| **Avval:** har 25 s da to‘liq sinxron | ~720 kB | ' + mb(720 * 1024 * 144) + ' | ' + (720 * 1024 * 144 * 8 / 1073741824).toFixed(1) + ' GB |');
O.push('| **Endi:** `sync_probe()` bilan (o‘zgarmasa yuklanmaydi) | 32 bayt | ~4,6 kB | ~37 kB |');
O.push('| **Endi:** kuniga 20 marta haqiqiy o‘zgarish bo‘lsa | ~720 kB × 20 | — | ' + mb(720 * 1024 * 20) + ' |');
O.push('');
O.push('Eng katta tejamkorlik **tekshirgichdan** keldi (o‘zgarmagan');
O.push('holatda umuman yuklanmaydi), rasmlarni Storage ga ajratish esa');
O.push('**o‘zgargan** holatdagi javobni kichraytiradi.');
O.push('');
O.push('## Saqlash joyi: Supabase Storage yoki S3 mos keluvchi');
O.push('');
O.push('| | Supabase Storage | S3 mos keluvchi (R2, B2, …) |');
O.push('|---|---|---|');
O.push('| RLS bilan bog‘lanish | **bor** (siyosat bilan) | o‘zimiz yozamiz (imzolangan havola) |');
O.push('| Backend ko‘chirishga ta‘sir | Supabase ga bog‘liqlik **ortadi** | **mustaqil** qoladi |');
O.push('| Bepul hajm | Free: 1 GB | R2: 10 GB |');
O.push('| Chiqish trafigi | tarifga kiradi | R2 da **bepul** |');
O.push('| Murakkablik | kam | ko‘p (imzo, CORS, muddat) |');
O.push('');
O.push('**Qaror:** birinchi qadam — Supabase Storage, chunki RLS tayyor.');
O.push('Chaqiruvlar **faqat `BE` adapteri orqali** bo‘ladi');
O.push('(`BACKEND-KOCHIRISH.md` ▸ 1), shuning uchun keyinroq S3 ga');
O.push('o‘tish ilovaning qolgan qismiga tegmaydi.');
O.push('');
O.push('## Maxfiylik va ruxsat');
O.push('');
O.push('| Qoida | Qanday |');
O.push('|---|---|');
O.push('| Rasmni faqat guruh a‘zosi ko‘radi | Storage siyosati: yo‘l `group_id/entry_id`, o‘qish — `is_member(group_id)` |');
O.push('| Yozish — faqat `owner`/`editor` | `member_role(group_id) in (owner, editor)` |');
O.push('| Havola taxmin qilinmasin | fayl nomi `entry_id` (UUID) — ketma-ket raqam emas |');
O.push('| Ommaviy havola berilmaydi | bucket **private**, faqat imzolangan (muddatli) havola |');
O.push('| Rasm manbasi tozalanadi | `safeImgSrc()` — faqat `data:image/<png\\|jpeg\\|gif\\|webp>;base64,…` yoki `https://…` |');
O.push('');
O.push('## Nima QILINMAYDI');
O.push('');
O.push('- mavjud base64 rasmlar **avtomatik ko‘chirilmaydi**;');
O.push('- mavjud rasmlar **o‘chirilmaydi** (`AGENTS.md` ▸ 1-qoida);');
O.push('- ko‘chirish faqat foydalanuvchi **o‘zi so‘raganda**, natijasi');
O.push('  oldindan ko‘rsatilib;');
O.push('- ilova **ikkala shaklni ham** o‘qiydi, ya‘ni eski rasm ishlashda');
O.push('  davom etadi.');
console.log(O.join('\n'));
