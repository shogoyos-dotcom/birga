import { chromium } from './browser.mjs';

/* ================= PHASE 03.1 — PARALLEL YOZISH =======================
 * `storage` hodisasi atomarlikni kafolatlamaydi: ikki oyna bir vaqtda
 * o'qib, ketma-ket yozsa, keyingisi birinchisining amalini bosib
 * ketardi. Endi har yozishda birlashtiriladi, yozgandan keyin qayta
 * o'qib tekshiriladi, muhr (`birga_v1_w`) esa BIR VAQTDA qilingan
 * yozuvni ajratadi.
 *
 * Shu testda uchta holat ham bor: qo'shish, tahrirlash, o'chirish.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const d = n => ym + '-' + String(n).padStart(2, '0');
const tx = (id, amount, note) => ({ id, accountId: 'a', categoryId: 'ce', amount,
                                    type: 'expense', note, date: d(5) });
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [tx('t1', 11000, 'Birinchi')], budget: { monthly: 0 },
  groups: [], items: [], stock: [], entryTx: {}, settings: {}
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const errs = [];
const open = async () => {
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', dd => dd.accept().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(500);
  return pg;
};
const addTx = async (pg, amount, note) => {
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 5000 });
  await pg.fill('#modal input[name="amount"]', String(amount));
  await pg.fill('#modal input[name="note"]', note);
  await pg.click('#modal button[type="submit"]');
};
const disk = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
/* Ekran boshqa oynaning yozuvi sababli qayta chizilishi mumkin —
   shuning uchun qatorni ochishda bir necha marta urinamiz */
const openRow = async (pg, text) => {
  for (let i = 0; i < 5; i++) {
    const r = pg.locator('#screen .row').filter({ hasText: text }).first();
    if (await r.count()) { await r.click({ timeout: 3000 }).catch(() => {}); }
    if (await pg.locator('#modal .sheet').count()) return true;
    await pg.waitForTimeout(300);
  }
  return false;
};
const notes = s => (s.transactions || []).map(t => t.note).sort().join(',');

/* ---------- 0. uchta oyna ---------- */
const A = await open();
await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(500);
const B = await open();
const C = await open();
await A.waitForTimeout(300);

/* ---------- 1. UCHTA OYNA BIR VAQTDA QO'SHADI ---------- */
await Promise.all([
  addTx(A, 21000, 'A dan'),
  addTx(B, 22000, 'B dan'),
  addTx(C, 23000, 'C dan')
]);
await A.waitForTimeout(900);
let s1 = await disk(A);
must(notes(s1) === 'A dan,B dan,Birinchi,C dan',
     'Uchta oyna bir vaqtda yozdi — hammasi saqlandi: ' + notes(s1));
must((await A.locator('#screen').textContent()).length > 50, 'Birinchi oyna ishlayapti');

/* ekranda ham hammasi ko'rinadi */
await A.click('[data-act="nav"][data-screen="tx"]'); await A.waitForTimeout(400);
const seen = await A.locator('#screen').textContent();
must(/A dan/.test(seen) && /B dan/.test(seen) && /C dan/.test(seen),
     'Birinchi oynaning ekranida uchalasi ham bor');

/* ---------- 2. BOSIB KETILGAN YOZUV QAYTARILADI ---------- */
/* B oynasi ESKI holatni yozadi (muhrga tegmaydi) — ya'ni A ning
   yozuvini ko'rmagan. A buni sezib, o'z yozuvini qaytarishi kerak. */
const stale = JSON.parse(JSON.stringify(SEED));
stale.transactions = [tx('t1', 11000, 'Birinchi'), tx('tB', 44000, 'Faqat B')];
await B.evaluate(v => localStorage.setItem('birga_v1', JSON.stringify(v)), stale);
await A.waitForTimeout(900);
let s2 = await disk(A);
must(/Faqat B/.test(notes(s2)), 'Boshqa oynaning yangi yozuvi qoldi');
must(/A dan/.test(notes(s2)) && /B dan/.test(notes(s2)) && /C dan/.test(notes(s2)),
     'BOSIB KETILGAN yozuvlar qaytarildi: ' + notes(s2));

/* ---------- 3. ATAYLAB O'CHIRISH — QABUL QILINADI ---------- */
/* Bu safar muhr ham oshiriladi: ya'ni yozgan oyna bizning holatimizni
   KO'RGAN va ataylab o'chirgan. */
const del = JSON.parse(JSON.stringify(s2));
del.transactions = del.transactions.filter(t => t.note !== 'Faqat B');
await B.evaluate(v => {
  const st = JSON.parse(localStorage.getItem('birga_v1_w') || '{"n":0}');
  localStorage.setItem('birga_v1', JSON.stringify(v));
  localStorage.setItem('birga_v1_w', JSON.stringify({ i: 'boshqa', n: (st.n || 0) + 50 }));
}, del);
await A.waitForTimeout(900);
let s3 = await disk(A);
must(!/Faqat B/.test(notes(s3)), 'Ataylab o‘chirilgan yozuv QAYTMADI: ' + notes(s3));
must(/A dan/.test(notes(s3)), 'Qolganlari joyida');

/* ---------- 4. BIR VAQTDA TAHRIRLASH ---------- */
/* A «A dan» summasini o'zgartiradi; B esa (eski holatdan) boshqa
   yozuvni qo'shadi. Ikkalasi ham qolishi kerak. */
await A.click('[data-act="nav"][data-screen="tx"]'); await A.waitForTimeout(400);
must(await openRow(A, 'A dan'), 'Amaliyot oynasi ochildi');
await A.click('#modal [data-act="edit-tx-go"]');
await A.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 5000 });
await A.fill('#modal input[name="amount"]', '99000');
const before4 = await disk(A);
const stale4 = JSON.parse(JSON.stringify(before4));
stale4.transactions = stale4.transactions.concat([tx('tC', 7000, 'Kech qolgan')]);
await A.click('#modal button[type="submit"]');
await B.evaluate(v => localStorage.setItem('birga_v1', JSON.stringify(v)), stale4);
await A.waitForTimeout(1000);
const s4 = await disk(A);
const edited = (s4.transactions || []).filter(t => t.note === 'A dan')[0];
must(edited && edited.amount === 99000, 'Tahrir saqlandi: ' + (edited && edited.amount));
must(/Kech qolgan/.test(notes(s4)), 'Boshqa oynaning yozuvi ham qoldi: ' + notes(s4));

/* ---------- 5. HAQIQIY PARALLEL O'CHIRISH ---------- */
/* A o'chiradi, B o'sha paytda yangi yozuv qo'shadi (jonli oyna — u
   A ning o'chirishini `storage` orqali ko'radi). */
await A.click('[data-act="nav"][data-screen="tx"]'); await A.waitForTimeout(400);
must(await openRow(A, 'Kech qolgan'), 'O‘chirish uchun oyna ochildi');
await A.click('#modal [data-act="edit-tx-go"]');
await A.locator('#modal [data-act="del-tx"]').waitFor({ state: 'visible', timeout: 5000 });
await Promise.all([
  A.click('#modal [data-act="del-tx"]'),
  addTx(C, 5500, 'C yana')
]);
await A.waitForTimeout(1000);
const s5 = await disk(A);
must(!/Kech qolgan/.test(notes(s5)), 'O‘chirilgan yozuv qaytmadi: ' + notes(s5));
must(/C yana/.test(notes(s5)), 'Parallel qo‘shilgan yozuv saqlandi');

/* ---------- 6. HECH NARSA YO'QOLMADI ---------- */
const all = notes(s5).split(',');
must(all.indexOf('Birinchi') >= 0 && all.indexOf('A dan') >= 0
     && all.indexOf('B dan') >= 0 && all.indexOf('C dan') >= 0,
     'Boshidagi va uchala oynaning yozuvlari joyida: ' + notes(s5));
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 140) : ''));

/* ---------- 7. IKKALA OYNA HAM BO'SH HOLATDAN BOSHLASA ----------
   Hech biri hali yozmagan (`lastSavedJson` yo'q): bazaviy nusxa
   bo'lmasa ham birlashtirish ishlashi kerak. */
{
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const open2 = async () => {
    const pg = await ctx2.newPage();
    pg.on('pageerror', e => errs.push(String(e)));
    pg.on('dialog', dd => dd.accept().catch(() => {}));
    await pg.route('**/supabase*.js', r => r.abort());
    await pg.route('**/cbu.uz/**', r => r.abort());
    await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(600);
    return pg;
  };
  const P = await open2();
  /* hisob kerak — ikkala oyna ham ochilishidan OLDIN qo'yamiz, lekin
     `birga_v1` ni o'qigan holda emas: shuning uchun qayta yuklaymiz */
  await P.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
    accounts: [{ id: 'a', name: 'Naqd', opening: 0 }],
    categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
    transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [],
    entryTx: {}, settings: {}
  })));
  await P.reload({ waitUntil: 'domcontentloaded' }); await P.waitForTimeout(500);
  const Q = await open2();
  await Q.waitForTimeout(300);
  await Promise.all([addTx(P, 31000, 'P dan'), addTx(Q, 32000, 'Q dan')]);
  await P.waitForTimeout(900);
  const s7 = await disk(P);
  must(notes(s7) === 'P dan,Q dan', 'Bo‘sh holatdan boshlagan ikki oyna: ' + notes(s7));
  await ctx2.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
