import { chromium } from './browser.mjs';

/* PHASE 01.1 REGRESSIYA — grafiklar.
 * 1) Kassa grafigi kartadagi «Kirim va chiqim» bilan AYNAN bir manbadan:
 *    guruh ulushi grafikka qo'shilmaydi, bog'langan amaliyot ikki marta
 *    sanalmaydi.
 * 2) Grafik tanlangan davrga mos keladi (Bugun/Kecha/Hafta/Oy/Yil/Davr).
 * 3) Tarix grafigi o'z davriga ega va buni ekranda aniq yozadi.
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

const z = n => String(n).padStart(2, '0');
const iso = dt => dt.getUTCFullYear() + '-' + z(dt.getUTCMonth() + 1) + '-' + z(dt.getUTCDate());
const now = new Date();
const base = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
const shift = n => { const dt = new Date(base); dt.setUTCDate(dt.getUTCDate() + n); return iso(dt); };
const T = iso(base), Y = shift(-1), W3 = shift(-3);
const YM = T.slice(0, 7), YR = T.slice(0, 4);
const daysInM = new Date(+YR, +T.slice(5, 7), 0).getDate();
const money = n => n.toLocaleString('en-US').replace(/,/g, ' ') + " so'm";

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(o => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 0 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }, { id: 'ci', name: 'Oylik', kind: 'income' }],
  transactions: [
    { id: 't1', accountId: 'a', categoryId: 'ci', amount: 700000, type: 'income', note: 'Oylik', date: o.T },
    { id: 't2', accountId: 'a', categoryId: 'ce', amount: 200000, type: 'expense', note: 'Bozor', date: o.Y },
    { id: 't3', accountId: 'a', categoryId: 'ce', amount: 50000, type: 'expense', note: 'Taksi', date: o.W3 },
    // guruh amaliyotiga BOG'LANGAN amaliyot — grafikda bir marta ko‘rinishi kerak
    { id: 'tg', accountId: 'a', categoryId: 'ce', amount: 300000, type: 'expense', note: 'Guruh · Jamoa', date: o.T }
  ],
  entryTx: { e1: 'tg' },
  budget: { monthly: 0 },
  groups: [{
    id: 'g1', name: 'Jamoa', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Sherik', role: 'editor', user_id: 'u2', can_stock: true }],
    expenses: [{ id: 'e1', title: 'Umumiy', amount: 300000, date: o.T, paidBy: 'me',
                 splits: [{ memberId: 'me', share: 90000 }, { memberId: 'm2', share: 210000 }] }],
    settlements: [], items: [], stock: []
  }],
  items: [], stock: []
})), { T, Y, W3 });
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="reptab"][data-t="cash"]'); await pg.waitForTimeout(500);
const per = async p => { await pg.click('.perbar [data-act="repper"][data-p="' + p + '"]'); await pg.waitForTimeout(600); };
const kv = async label => {
  const rows = await pg.locator('.kv').evaluateAll(els => els.map(e => ({
    k: ((e.querySelector('span') || {}).textContent || '').trim(),
    v: (() => { const bs = e.querySelectorAll('b'); return bs.length ? bs[bs.length - 1].textContent : ''; })()
  })));
  const r = rows.filter(x => x.k === label)[0];
  return r ? r.v.replace(/\s+/g, ' ').trim() : '(yo‘q)';
};
/* grafikdagi raqamlarni izohlardan (title) yig'amiz */
const chartSum = async (sel) => {
  const titles = await pg.locator(sel + ' svg title').evaluateAll(e => e.map(x => x.textContent));
  let inc = 0, exp = 0;
  titles.forEach(s => {
    const mi = s.match(/Kirim ([\d  ]+)/); if (mi) inc += +mi[1].replace(/\D/g, '');
    const me = s.match(/Chiqim ([\d  ]+)/); if (me) exp += +me[1].replace(/\D/g, '');
  });
  return { inc, exp };
};

// ---------- MANBA BIR XIL ----------
await per('month');
let C = { inc: +(await kv('Kirim')).replace(/\D/g, ''), exp: +(await kv('Chiqim')).replace(/\D/g, '') };
let G = await chartSum('.pchart');
must(C.inc === 700000, 'Kartada kirim 700 000: ' + C.inc);
// oy chegarasi: kechagi va 3 kun oldingi sana boshqa oyga tushishi mumkin
const inM = d => d.slice(0, 7) === YM;
const monthExp = 300000 + (inM(Y) ? 200000 : 0) + (inM(W3) ? 50000 : 0);
must(C.exp === monthExp, 'Kartadagi oylik chiqim mustaqil hisob bilan bir xil: ' + C.exp + ' = ' + monthExp);
must(C.exp !== monthExp + 90000, 'Oylik chiqimga guruh ulushi qo‘shilmagan (haqiqiy pul)');
must(G.inc === C.inc && G.exp === C.exp,
     'Grafik va karta bir xil manbadan: grafik ' + G.inc + '/' + G.exp + ' · karta ' + C.inc + '/' + C.exp);
must(G.exp !== monthExp + 90000, 'Grafikka guruh ulushi (90 000) QO‘SHILMAYDI — ikki marta sanalmaydi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/gr-oy.png', fullPage: true });

// ---------- DAVR FILTRLARI ----------
await per('today');
G = await chartSum('.pchart');
must(G.inc === 700000 && G.exp === 300000, 'Bugun: grafik faqat bugungi kun (700 000 / 300 000): ' + JSON.stringify(G));
must(await pg.locator('.pchart svg rect[data-act="open-day"]').count() === 1, 'Bugun uchun bitta ustun');
must(new RegExp('Bugun').test(await pg.locator('.pchart').textContent()), 'Sarlavhada davr yozilgan');

await per('yesterday');
G = await chartSum('.pchart');
must(G.inc === 0 && G.exp === 200000, 'Kecha: faqat kechagi 200 000: ' + JSON.stringify(G));
must(await pg.locator('.pchart svg rect[data-act="open-day"]').count() === 1, 'Kecha uchun ham bitta ustun');

await per('week');
must(await pg.locator('.pchart svg rect[data-act="open-day"]').count() === 7, 'Hafta: 7 ta kun ustuni');
G = await chartSum('.pchart');
must(G.exp === 550000, 'Hafta ichidagi chiqim 550 000: ' + G.exp);

await per('month');
must(await pg.locator('.pchart svg rect[data-act="open-day"]').count() === daysInM,
     'Oy: oyning hamma kuni (' + daysInM + ' ta)');

await per('year');
must(await pg.locator('.pchart #chscroll').count() === 0, 'Yil: kunlik emas, oylik grafik');
must(await pg.locator('.pchart svg path').count() >= 1, 'Yil grafigida ustun bor');
must(new RegExp('Yil ' + YR).test(await pg.locator('.pchart').textContent()), 'Sarlavhada yil yozilgan');
await pg.screenshot({ path: (process.argv[2] || '.') + '/gr-yil.png', fullPage: true });

// ixtiyoriy oraliq — 4 kun
await per('range');
await pg.fill('#modal input[name="from"]', W3);
await pg.fill('#modal input[name="to"]', T);
await pg.click('#modal button[type="submit"]'); await pg.waitForTimeout(700);
must(await pg.locator('.pchart svg rect[data-act="open-day"]').count() === 4, 'Oraliq: aynan 4 kun');
G = await chartSum('.pchart');
must(G.inc === 700000 && G.exp === 550000, 'Oraliqdagi summalar: ' + JSON.stringify(G));
must(G.inc === +(await kv('Kirim')).replace(/\D/g, ''), 'Oraliqda ham grafik karta bilan bir xil');
await pg.screenshot({ path: (process.argv[2] || '.') + '/gr-oraliq.png', fullPage: true });

// ---------- TARIX GRAFIGI MUSTAQIL ----------
await per('month');
const hist = pg.locator('.hchart');
must(await hist.count() === 1, 'Tarix grafigi alohida kartada');
must(/Tarix/.test(await hist.textContent()), 'Sarlavhasida «Tarix» so‘zi bor');
must(/o‘z davri bor/.test(await hist.textContent()), 'Mustaqil davrga egaligi ekranda aniq yozilgan');
must(await hist.locator('[data-act="chmon"]').count() === 3, 'Tarixda 3 ta oy tugmasi');
await per('today');
must(/Oxirgi 6 oy/.test(await hist.textContent()), 'Davr «Bugun» bo‘lsa ham tarix oxirgi 6 oyni ko‘rsatadi');

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
