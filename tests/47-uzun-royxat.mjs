import { chromium } from './browser.mjs';

/* PHASE 03.3 — UZUN RO'YXAT BO'LIB CHIZILADI, HISOB-KITOB TO'LIQ QOLADI.
 *
 * Avval Amaliyotlar ekrani hamma amaliyotni birdan chizardi: 25 000
 * yozuvda 200 000 DOM elementi va ~2,3 sekund. Endi bir qadamda 300
 * tasi chiziladi. MUHIM: jami, grafik va dashboard raqamlari TO'LIQ
 * ro'yxatdan hisoblanadi — tezlik uchun aniqlikdan voz kechilmaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const N_EXP = 600, N_INC = 400, AMT = 10000;
const ym = new Date().toISOString().slice(0, 7);
const tx = [];
for (let i = 0; i < N_EXP + N_INC; i++) {
  tx.push({ id: 't' + i, accountId: 'a', categoryId: i % 2 ? 'ce' : 'ce2',
            amount: AMT, type: i < N_EXP ? 'expense' : 'income',
            note: 'Yozuv ' + i, date: ym + '-' + String(1 + (i % 28)).padStart(2, '0') });
}
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 50000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'ce2', name: 'Transport', kind: 'expense' }],
  transactions: tx, budget: { monthly: 0 }, groups: [], items: [], stock: [], settings: {}
};

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

const nb = s => s.replace(/ /g, ' ');
const money = n => n.toLocaleString('ru-RU').replace(/ /g, ' ');

/* ---------- 1. DASHBOARD: raqamlar TO'LIQ ma'lumotdan ---------- */
const home = nb(await pg.locator('#screen').textContent());
must(home.indexOf(money(N_EXP * AMT)) >= 0,
     'Bu oy chiqim to‘liq: ' + money(N_EXP * AMT));
must(home.indexOf(money(N_INC * AMT)) >= 0,
     'Bu oy kirim to‘liq: ' + money(N_INC * AMT));

/* ---------- 2. AMALIYOTLAR: faqat 300 tasi chizildi ---------- */
const t0 = Date.now();
await pg.click('[data-act="nav"][data-screen="tx"]');
await pg.waitForSelector('#screen .row');
const open = Date.now() - t0;
const rows1 = await pg.locator('#screen .row').count();
must(rows1 === 300, 'Birinchi qadamda 300 qator chizildi: ' + rows1);
const txt1 = nb(await pg.locator('#screen').textContent());
must(/300 \/ 1000 ko‘rsatildi/.test(txt1), 'Nechtadan nechtasi ko‘rsatilgani yozilgan');
must(await pg.locator('[data-act="tx-more"]').count() === 1, '«Yana ko‘rsatish» tugmasi bor');
const dom1 = await pg.evaluate(() => document.getElementsByTagName('*').length);
must(dom1 < 12000, 'DOM elementlari soni jilovlangan: ' + dom1 + ' (ekran ' + open + ' ms)');

/* ---------- 3. JAMI VA GRAFIK — TO'LIQ RO'YXATDAN ---------- */
/* Grafik kategoriya kesimida: 600 chiqim ikki kategoriyaga teng
   bo‘lingan → har birida 300 × 10 000 = 3 000 000. Ya‘ni grafik
   ko‘rinmayotgan qatorlarni ham hisoblagan. */
must(txt1.indexOf(money(N_EXP / 2 * AMT)) >= 0,
     'Kategoriya grafigi KO‘RINMAYOTGAN qatorlarni ham hisobladi: '
     + money(N_EXP / 2 * AMT) + ' × 2');
const chartSum = await pg.evaluate(() => {
  const out = [];
  document.querySelectorAll('#screen .card').forEach(c => {
    if (/kategoriyalar/i.test(c.textContent)) out.push(c.textContent);
  });
  return out.join(' ');
});
must(/3 000 000/.test(nb(chartSum)) && !/1 500 000/.test(nb(chartSum)),
     'Grafik summasi 300 qatorga emas, 600 ga mos');

/* ---------- 4. «Yana ko'rsatish» ---------- */
await pg.click('[data-act="tx-more"]'); await pg.waitForTimeout(400);
const rows2 = await pg.locator('#screen .row').count();
must(rows2 === 600, 'Yana 300 ta qo‘shildi: ' + rows2);
must(/600 \/ 1000 ko‘rsatildi/.test(nb(await pg.locator('#screen').textContent())),
     'Hisoblagich yangilandi');
await pg.click('[data-act="tx-more"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="tx-more"]'); await pg.waitForTimeout(400);
const rows3 = await pg.locator('#screen .row').count();
must(rows3 === 1000, 'Oxirida hammasi ko‘rinadi: ' + rows3);
must(await pg.locator('[data-act="tx-more"]').count() === 0,
     'Hammasi chizilgach tugma yo‘qoladi');

/* ---------- 5. FILTR ALMASHSA — BOSHIDAN ---------- */
await pg.click('[data-act="filter"][data-f="income"]'); await pg.waitForTimeout(400);
const rows4 = await pg.locator('#screen .row').count();
must(rows4 === 300, 'Filtr almashgach yana 300 tadan: ' + rows4);
must(/300 \/ 400 ko‘rsatildi/.test(nb(await pg.locator('#screen').textContent())),
     'Kirimlar soni to‘g‘ri: 400');

/* qidiruv ham chegarani boshidan boshlaydi */
await pg.click('[data-act="filter"][data-f="all"]'); await pg.waitForTimeout(300);
await pg.click('[data-act="tx-more"]'); await pg.waitForTimeout(300);
await pg.fill('#txsearch', 'Yozuv 1'); await pg.waitForTimeout(500);
const after = nb(await pg.locator('#screen').textContent());
must(!/600 \//.test(after), 'Qidiruvdan keyin chegara boshidan');

/* ---------- 6. XATO YO'Q ---------- */
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 120) : ''));

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
