import { chromium } from './browser.mjs';

/* PHASE 01.1 REGRESSIYA — guruh amaliyoti ikki marta sanalmasin.
 *
 * Auditda topilgan xato: «Kassaga ham yozilsin» belgilansa kassaga TO'LIQ
 * summa (400 000) yoziladi, guruhda esa ULUSH (100 000) turadi. Dashboard
 * ikkalasini qo'shib 500 000 ko'rsatardi.
 *
 * To'g'risi:  kassadan chiqqan pul 400 000 · iqtisodiy xarajatim 100 000
 *             · menga qaytariladi 300 000.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/index.html*', async route => {
  const res = await route.fetch();
  const body = (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',");
  await route.fulfill({ response: res, body });
});
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());   // tashqi tarmoqqa bog‘liq bo‘lmasin

const ym = new Date().toISOString().slice(0, 7);
const d = n => ym + '-' + String(n).padStart(2, '0');
const money = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US').replace(/,/g, ' ') + " so'm";

const tile = async label => {
  const t = await pg.locator('.tile').evaluateAll(els => els.map(e => ({
    k: ((e.querySelector('.tl span') || {}).textContent || '').trim(),
    v: ((e.querySelector('.tv') || {}).textContent || '').replace(/\s+/g, ' ').trim()
  })));
  const r = t.filter(x => x.k === label)[0];
  return r ? r.v : '(yo‘q)';
};
const kv = async label => {
  const rows = await pg.locator('.kv').evaluateAll(els => els.map(e => ({
    k: ((e.querySelector('span') || {}).textContent || '').trim(),
    v: (() => { const bs = e.querySelectorAll('b'); return bs.length ? bs[bs.length - 1].textContent : ''; })()
  })));
  const r = rows.filter(x => x.k === label)[0];
  return r ? r.v.replace(/\s+/g, ' ').trim() : '(yo‘q)';
};
const load = async st => {
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), st);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
};
const toRep = async tab => {
  await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(400);
  await pg.click('[data-act="reptab"][data-t="' + tab + '"]'); await pg.waitForTimeout(500);
};

/* type: 'expense' yoki 'income' — guruh amaliyoti 400 000, ulushim 100 000 */
const scenario = (type) => ({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 1000000 }],
  categories: [{ id: 'cg', name: type === 'income' ? 'Guruhdan tushum' : 'Guruh xarajati', kind: type }],
  transactions: [{ id: 'tx1', accountId: 'a', categoryId: 'cg', amount: 400000,
                   type: type, note: 'Guruh amaliyoti · Jamoa', date: d(5) }],
  entryTx: { e1: 'tx1' },
  budget: { monthly: 0 },
  groups: [{
    id: 'g1', name: 'Jamoa', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Sherik', role: 'editor', user_id: 'u2', can_stock: true }],
    expenses: [{ id: 'e1', title: 'Umumiy xarid', amount: 400000, date: d(5),
                 type: type, paidBy: 'me',
                 splits: [{ memberId: 'me', share: 100000 }, { memberId: 'm2', share: 300000 }] }],
    settlements: [], items: [], stock: []
  }],
  items: [], stock: []
});

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });

// ================= 1. CHIQIM: 400 000 to'ladim, ulushim 100 000 =================
await load(scenario('expense'));

must(await tile('Bu oy chiqim') === money(100000),
     'Dashboard chiqimi = ULUSH 100 000 (400 000 + 100 000 = 500 000 EMAS): ' + await tile('Bu oy chiqim'));
must(await tile('Bu oy chiqim') !== money(500000), '500 000 — ikki marta sanash — yo‘q');
must(await tile('Bu oy chiqim') !== money(400000), '400 000 — to‘liq summa ham emas, u kassa harakati');
must(await tile('Bu oy sof natija') === money(-100000), 'Oylik sof natija −100 000');
must(await tile('Menga qaytariladi') === money(300000), 'Menga qaytariladi 300 000');
must(await tile('Men qaytaraman') === '(yo‘q)', 'Qarzim yo‘q');

const hero = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/Pulim — naqd\s*600 000 so'm/.test(hero),
     'Kassadan haqiqatan 400 000 chiqqan: 1 000 000 − 400 000 = 600 000 — ' + hero.slice(0, 40));
must(await kv('Sof boylik') === '+' + money(900000),
     'Sof boylik 900 000 = 600 000 naqd + 300 000 qarz: ' + await kv('Sof boylik'));
await pg.screenshot({ path: (process.argv[2] || '.') + '/o-chiqim.png', fullPage: true });

// kassa hisoboti — bu yerda AYNAN 400 000 bo'lishi kerak (haqiqiy pul)
await toRep('cash');
must(await kv('Chiqim') === money(400000), 'Kassa hisobotida 400 000 — haqiqiy pul harakati');
must(await kv('Kirim') === money(0), 'Kassada kirim yo‘q');
must(await kv('Sof pul harakati') === money(-400000), 'Sof pul harakati −400 000');

// kategoriyalar — ulush bo'yicha, 500 000 emas
await pg.click('[data-act="reptab"][data-t="cat"]'); await pg.waitForTimeout(500);
let t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Jami xarajat\s*100 000 so'm/.test(t),
     'Kategoriyalarda jami xarajat 100 000: ' + (t.match(/Jami xarajat[^·]{0,18}/) || [''])[0]);
must(!/500 000/.test(t), 'Kategoriyalarda 500 000 yo‘q');

// birlashgan hisobot — aylanma va qarz aralashmagan
await pg.click('[data-act="reptab"][data-t="all"]'); await pg.waitForTimeout(500);
t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Aylanma \(davr ichida\)/.test(t), 'Birlashgan hisobotda «Aylanma (davr ichida)» bo‘limi bor');
must(/Aktiv va majburiyat \(hozirgi holat\)/.test(t), '«Aktiv va majburiyat» bo‘limi alohida');
must(t.indexOf('Aylanma (davr ichida)') < t.indexOf('Aktiv va majburiyat'), 'Aylanma qarzlardan oldin turadi');
must(await kv('Xarajat (ulushingiz)') === money(100000), 'Guruh ulushi 100 000');
must(await kv('Menga qaytariladi') === money(300000), 'Qarz aktiv bo‘limida 300 000');
must(await kv('Davr natijasi (foyda)') === money(-100000),
     'Davr natijasi (foyda) = −100 000 — faqat ulush, qarz ham, aylanma ham kirmaydi: ' + await kv('Davr natijasi (foyda)'));
must(await kv('Sof pul harakati') === money(-400000), 'Sof pul harakati alohida qator: −400 000');
await pg.screenshot({ path: (process.argv[2] || '.') + '/o-birlashgan.png', fullPage: true });

// ================= 2. KIRIM: 400 000 oldim, ulushim 100 000 =================
await load(scenario('income'));
must(await tile('Bu oy kirim') === money(100000),
     'Kirimda ham ulush: 100 000 (500 000 emas): ' + await tile('Bu oy kirim'));
must(await tile('Bu oy kirim') !== money(500000), 'Kirimda 500 000 — ikki marta sanash — yo‘q');
must(await tile('Men qaytaraman') === money(-300000), 'Pulni men oldim — 300 000 qaytaraman');
const hero2 = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/Pulim — naqd\s*1 400 000 so'm/.test(hero2), 'Kassaga 400 000 kirdi: ' + hero2.slice(0, 40));
must(await kv('Sof boylik') === '+' + money(1100000),
     'Sof boylik 1 100 000 = 1 400 000 − 300 000 qarz: ' + await kv('Sof boylik'));
await toRep('cash');
must(await kv('Kirim') === money(400000), 'Kassa hisobotida kirim 400 000');

// ================= 3. KATAKCHA BELGILANMAGAN HOLAT =================
const st3 = scenario('expense');
st3.transactions = []; st3.entryTx = {};
await load(st3);
must(await tile('Bu oy chiqim') === money(100000), 'Bog‘lanmagan holatda ham ulush 100 000');
const hero3 = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/Pulim — naqd\s*1 000 000 so'm/.test(hero3), 'Kassaga tegilmagan: 1 000 000');
await toRep('cash');
const cashTxt = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Bu davrda amaliyot yo‘q/.test(cashTxt), 'Kassada amaliyot yo‘q — bo‘sh holat chiqadi');
must(!/400 000/.test(cashTxt), 'Kassa hisobotida 400 000 yo‘q — pul harakatlanmagan');

// ================= 4. KARTOCHKA BOSILGANDA TO'G'RI OY OCHILADI =================
const st4 = scenario('expense');
st4.items = [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }];
st4.stock = [{ id: 's1', itemId: 'i1', type: 'in', qty: 100, price: 10000, date: d(2), note: '', txId: null },
             { id: 's2', itemId: 'i1', type: 'out', qty: 50, price: 16000, date: d(6), note: '', txId: null }];
st4.settings = { repPeriod: 'year' };     // eski tanlov — xalaqit bermasligi kerak
await load(st4);
must(await tile('Bu oy sotuv') === money(800000), 'Dashboardda oylik sotuv 800 000');
await pg.locator('.tile', { hasText: 'Bu oy sotuv' }).click(); await pg.waitForTimeout(700);
must(await pg.locator('.perbar [data-act="repper"][data-p="month"][aria-pressed="true"]').count() === 1,
     'Kartochka bosilganda davr OYga o‘tadi — eski «Yil» tanlovi xalaqit bermaydi');
must(await kv('Tovar chiqimi (sotuv)') === money(800000),
     'Hisobotdagi sotuv dashboarddagi raqam bilan bir xil: ' + await kv('Tovar chiqimi (sotuv)'));

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
