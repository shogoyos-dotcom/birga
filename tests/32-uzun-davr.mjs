import { chromium } from './browser.mjs';

/* PHASE 01.2 REGRESSIYA — uzun davrlar.
 * 92 kundan uzun oraliqda grafik OYLIK ustunlarga o'tadi. Avval chetdagi
 * oylar TO'LIQ sanalardi, shuning uchun grafik jami kartadagi jamidan
 * katta chiqardi. Endi birinchi va oxirgi oy faqat tanlangan kunlar
 * bo'yicha hisoblanadi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());

/* har oyning 5- va 25-kunida bittadan amaliyot: chegaralar aniq sinaladi */
const z = n => String(n).padStart(2, '0');
const TX = [];
let k = 0;
for (let y = 2024; y <= 2026; y++) {
  for (let m = 1; m <= 12; m++) {
    TX.push({ id: 'i' + (++k), accountId: 'a', categoryId: 'ci', amount: 10000,
              type: 'income', note: 'k', date: y + '-' + z(m) + '-05' });
    TX.push({ id: 'e' + (++k), accountId: 'a', categoryId: 'ce', amount: 3000,
              type: 'expense', note: 'c', date: y + '-' + z(m) + '-25' });
  }
}
const sumIn  = (f, t) => TX.filter(x => x.type === 'income'  && x.date >= f && x.date <= t).reduce((s, x) => s + x.amount, 0);
const sumOut = (f, t) => TX.filter(x => x.type === 'expense' && x.date >= f && x.date <= t).reduce((s, x) => s + x.amount, 0);
const days = (f, t) => Math.round((Date.parse(t) - Date.parse(f)) / 86400000) + 1;

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
const seed = async (from, to) => {
  await pg.evaluate(o => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
    accounts: [{ id: 'a', name: 'Naqd', opening: 0 }],
    categories: [{ id: 'ci', name: 'Oylik', kind: 'income' }, { id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
    transactions: o.tx, budget: { monthly: 0 }, groups: [], items: [], stock: [],
    settings: { repPeriod: 'range', repFrom: o.from, repTo: o.to, repTab: 'cash' }
  })), { tx: TX, from, to });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(500);
};
const kvNum = async label => {
  const rows = await pg.locator('.kv').evaluateAll(els => els.map(e => ({
    k: ((e.querySelector('span') || {}).textContent || '').trim(),
    v: (() => { const bs = e.querySelectorAll('b'); return bs.length ? bs[bs.length - 1].textContent : ''; })()
  })));
  const r = rows.filter(x => x.k === label)[0];
  return r ? +r.v.replace(/[^\d]/g, '') : -1;
};
const chartSum = async () => {
  const titles = await pg.locator('.pchart .chart svg title, .pchart .chscroll svg title')
                         .evaluateAll(e => e.map(x => x.textContent));
  let inc = 0, exp = 0;
  titles.forEach(s => {
    const a = s.match(/Kirim ([\d  ]+)/); if (a) inc += +a[1].replace(/\D/g, '');
    const c = s.match(/Chiqim ([\d  ]+)/); if (c) exp += +c[1].replace(/\D/g, '');
  });
  return { inc, exp };
};

const check = async (from, to, label) => {
  await seed(from, to);
  const n = days(from, to);
  const card = { inc: await kvNum('Kirim'), exp: await kvNum('Chiqim') };
  const want = { inc: sumIn(from, to), exp: sumOut(from, to) };
  const chart = await chartSum();
  must(card.inc === want.inc && card.exp === want.exp,
       label + ' (' + n + ' kun) — karta mustaqil hisob bilan bir xil: ' +
       JSON.stringify(card) + ' = ' + JSON.stringify(want));
  must(chart.inc === card.inc && chart.exp === card.exp,
       label + ' (' + n + ' kun) — GRAFIK jami kartaga teng: ' +
       JSON.stringify(chart) + ' vs ' + JSON.stringify(card));
  return n;
};

// 93 kun — kunlikdan oylikka o'tish chegarasidan bitta oshiq
let n = await check('2026-01-15', '2026-04-17', '93 kun');
must(n === 93, 'Aynan 93 kun: ' + n);
must(await pg.locator('.pchart #chscroll').count() === 0, '93 kunda grafik OYLIK bo‘ladi');
let t = await pg.locator('.pchart .chart svg title').evaluateAll(e => e.map(x => x.textContent));
must(t.some(x => /Yanvar 2026 \(to‘liq emas\)/.test(x)), 'Birinchi oy «to‘liq emas» deb belgilangan');
must(t.some(x => /Aprel 2026 \(to‘liq emas\)/.test(x)), 'Oxirgi oy ham belgilangan');
must(!t.some(x => /Fevral 2026 \(to‘liq emas\)/.test(x)), 'O‘rtadagi oy to‘liq — belgilanmaydi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/u-93kun.png', fullPage: true });

// 92 kun — hali kunlik
await seed('2026-01-15', '2026-04-16');
must(await pg.locator('.pchart #chscroll').count() === 1, '92 kunda grafik hali KUNLIK');
must(days('2026-01-15', '2026-04-16') === 92, 'Chegara aynan 92 kun');

await check('2026-01-10', '2026-07-08', '180 kun');
await check('2026-01-01', '2026-12-31', '365 kun');
await check('2025-02-20', '2026-11-09', 'ikki yildan ortiq');
await check('2024-06-15', '2026-09-20', 'uch yil');

// chegaradan tashqaridagi kun kirmasligi — aniq tekshiruv
await seed('2026-03-06', '2026-05-24');
must(await kvNum('Kirim') === 20000, 'Mart 5-i chegaradan tashqarida — qo‘shilmaydi (aprel+may = 20 000)');
must(await kvNum('Chiqim') === 6000, 'May 25-i ham tashqarida (mart+aprel = 6 000)');

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
