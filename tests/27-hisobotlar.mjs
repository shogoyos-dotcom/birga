import { chromium } from './browser.mjs';

/* Hisobotlar: yagona davr filtri (Bugun/Kecha/Hafta/Oy/Yil/Davr), oy va yil
   chegaralari, kassa/ombor/guruh/kategoriya kesimlari va ruxsat tekshiruvi.
   Kutilayotgan summalar testning O‘ZIDA mustaqil hisoblanadi — ilovaning
   sana mantig‘i ikkinchi marta, boshqa kod bilan tekshiriladi. */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
// SW ni to'xtatamiz: aks holda u index.html ni keshdan beradi va
// SB_UID yamog'i ikkinchi reload da yo'qoladi (Playwright SW so'rovlarini tutmaydi)
const pg = await b.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block', timezoneId: 'UTC' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/app.*.js', async route => {
  const res = await route.fetch();
  const body = (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',");
  await route.fulfill({ response: res, body });
});
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());   // tashqi tarmoqqa bog‘liq bo‘lmasin

/* ---- sanalar ---- */
const z = n => String(n).padStart(2, '0');
const iso = dt => dt.getUTCFullYear() + '-' + z(dt.getUTCMonth() + 1) + '-' + z(dt.getUTCDate());
// Keep both month and year boundaries covered regardless of the CI calendar.
const now = new Date('2026-07-09T12:00:00Z');
await pg.clock.setFixedTime(now);
const base = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
const shift = n => { const d = new Date(base); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const T = iso(base), Y = shift(-1), W5 = shift(-5), W9 = shift(-9);
const YM = T.slice(0, 7), YR = T.slice(0, 4);
const firstOfMonth = YM + '-01';
const lastPrevMonth = iso(new Date(Date.UTC(+YR, +T.slice(5, 7) - 1, 0)));
const jan1 = YR + '-01-01';
const dec31Prev = (+YR - 1) + '-12-31';

/* xarajatlar: har biri alohida summa — qaysi davrda borligini aniq ko‘rsatadi */
const EXP = [
  { id: 'x1', date: T,             amount: 1000 },
  { id: 'x2', date: Y,             amount: 2000 },
  { id: 'x3', date: W5,            amount: 4000 },
  { id: 'x4', date: W9,            amount: 8000 },
  { id: 'x5', date: lastPrevMonth, amount: 100000 },
  { id: 'x6', date: firstOfMonth,  amount: 200000 },
  { id: 'x7', date: jan1,          amount: 800000 },
  { id: 'x8', date: dec31Prev,     amount: 400000 }
];
/* mustaqil hisob: davr ichidagi xarajatlar yig‘indisi */
const sum = (from, to) => EXP.filter(e => e.date >= from && e.date <= to)
                             .reduce((a, e) => a + e.amount, 0);
const sumPref = p => EXP.filter(e => e.date.slice(0, p.length) === p)
                        .reduce((a, e) => a + e.amount, 0);
const money = n => n.toLocaleString('en-US').replace(/,/g, ' ') + " so'm";

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(o => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 },
             { id: 'b', name: 'Karta', opening: 2000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'ce2', name: 'Transport', kind: 'expense' },
               { id: 'ci', name: 'Oylik', kind: 'income' }],
  transactions: o.exp.map((e, i) => ({
    id: e.id, accountId: 'a', categoryId: (i % 2 ? 'ce2' : 'ce'),
    amount: e.amount, type: 'expense', note: 'X' + e.id, date: e.date
  })).concat([{ id: 'in1', accountId: 'b', categoryId: 'ci', amount: 500000,
                type: 'income', note: 'Oylik', date: o.T }]),
  budget: { monthly: 0 },
  groups: [{
    id: 'g1', name: 'Ofis', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Aziz', role: 'viewer', user_id: 'u2', can_stock: false }],
    expenses: [{ id: 'e1', title: 'Suv', amount: 100000, date: o.T, paidBy: 'me',
                 splits: [{ memberId: 'me', share: 40000 }, { memberId: 'm2', share: 60000 }] }],
    settlements: [], items: [], stock: []
  }],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [
    { id: 's1', itemId: 'i1', type: 'in', qty: 100, price: 10000, date: o.W9, note: '', txId: null },
    { id: 's2', itemId: 'i1', type: 'out', qty: 60, price: 15000, date: o.T, note: '', txId: null }
  ]
})), { exp: EXP, T, W9 });
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(1000);

await pg.click('[data-screen="reports"]'); await pg.waitForTimeout(500);
const per = async p => { await pg.click('.perbar [data-act="repper"][data-p="' + p + '"]'); await pg.waitForTimeout(500); };
const tab = async t => { await pg.click('[data-act="reptab"][data-t="' + t + '"]'); await pg.waitForTimeout(500); };
const kv = async label => {
  const rows = await pg.locator('.kv').evaluateAll(els => els.map(e => ({
    k: (e.querySelector('span') || {}).textContent || '',
    v: (() => { const bs = e.querySelectorAll('b'); return bs.length ? bs[bs.length - 1].textContent : ''; })()
  })));
  const r = rows.filter(x => x.k.trim() === label)[0];
  return r ? r.v.replace(/\s+/g, ' ').trim() : '(yo‘q)';
};

// ---------- filtr tugmalari ----------
must(await pg.locator('.perbar [data-act="repper"]').count() === 6, 'Oltita davr tugmasi bor');
must(await pg.locator('.subtab').count() === 5, 'Beshta ichki bo‘lim bor');

// ---------- DAVR FILTRLARI (Kassa) ----------
await tab('cash');
await per('today');
must(await kv('Chiqim') === money(sum(T, T)), 'Bugun: ' + money(sum(T, T)) + ' — ' + await kv('Chiqim'));
must(await kv('Kirim') === money(500000), 'Bugungi kirim 500 000');

await per('yesterday');
must(await kv('Chiqim') === money(sum(Y, Y)), 'Kecha: ' + money(sum(Y, Y)));
must(await kv('Kirim') === money(0), 'Kecha kirim yo‘q');

await per('week');
must(await kv('Chiqim') === money(sum(shift(-6), T)), 'Hafta (oxirgi 7 kun): ' + money(sum(shift(-6), T)));

await per('month');
must(await kv('Chiqim') === money(sumPref(YM)), 'Oy: ' + money(sumPref(YM)) + ' — ' + await kv('Chiqim'));

await per('year');
must(await kv('Chiqim') === money(sumPref(YR)), 'Yil: ' + money(sumPref(YR)) + ' — ' + await kv('Chiqim'));

// ---------- CHEGARALAR ----------
await per('month');
let mTot = Number((await kv('Chiqim')).replace(/[^\d]/g, ''));
must(mTot >= 200000, 'Oyning 1-kuni hisobga kiradi (200 000)');
must(mTot < 100000 + sumPref(YM), 'O‘tgan oyning oxirgi kuni kirmaydi (100 000)');
await per('year');
let yTot = Number((await kv('Chiqim')).replace(/[^\d]/g, ''));
must(yTot >= 800000, 'Yilning 1-yanvari kiradi (800 000)');
must(yTot === sumPref(YR), 'O‘tgan yilning 31-dekabri kirmaydi (400 000)');

// ---------- IXTIYORIY SANA ORALIG‘I ----------
await per('range');
await pg.fill('#modal input[name="from"]', W9);
await pg.fill('#modal input[name="to"]', W5);
await pg.click('#modal button[type="submit"]'); await pg.waitForTimeout(600);
must(await kv('Chiqim') === money(sum(W9, W5)), 'Oraliq: chegara kunlari ham ichida — ' + money(sum(W9, W5)));
// teskari berilsa o'zi almashtiradi
await per('range');
await pg.fill('#modal input[name="from"]', W5);
await pg.fill('#modal input[name="to"]', W9);
await pg.click('#modal button[type="submit"]'); await pg.waitForTimeout(600);
must(await kv('Chiqim') === money(sum(W9, W5)), 'Teskari sana berilsa o‘rni almashadi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/r-kassa.png', fullPage: true });

// ---------- HISOBLAR KESIMI (hozirgi holat, davrdan qat'i nazar) ----------
const allExp = EXP.reduce((a, e) => a + e.amount, 0);
must(await kv('Naqd') === money(5000000 - allExp), 'Naqd hisob qoldig‘i: ' + money(5000000 - allExp));
must(await kv('Karta') === money(2500000), 'Karta qoldig‘i 2 500 000');
must(await kv('Jami') === money(5000000 - allExp + 2500000), 'Hisoblar jami — walletTotal bilan bir xil');

// ---------- OMBOR ----------
await per('month'); await tab('stock');
must(await kv('Tovar chiqimi (sotuv)') === money(900000), 'Sotuv 900 000 (60 × 15 000)');
must(await kv('Sotilganning tannarxi') === money(600000), 'Tannarx 600 000 (60 × 10 000)');
must(await kv('Foyda (FIFO)') === '+' + money(300000), 'FIFO foyda +300 000');
must(await kv('Ombordagi qoldiq qiymati') === money(400000), 'Qoldiq qiymati 400 000 (40 × 10 000)');
must(await kv('Tovar kirimi (prihod)') === money(0), 'Prihod o‘tgan oyda bo‘lgan — bu oyda 0');
await per('year');
must(await kv('Tovar kirimi (prihod)') === money(1000000), 'Yil kesimida prihod 1 000 000');
must(await kv('Ombordagi qoldiq qiymati') === money(400000), 'Qoldiq qiymati davrga bog‘liq emas');
await pg.screenshot({ path: (process.argv[2] || '.') + '/r-ombor.png', fullPage: true });

// ---------- GURUHLAR ----------
await tab('grp'); await per('month');
must(await kv('Menga qaytariladi') === money(60000), 'Menga qaytariladi 60 000 (Aziz ulushi)');
must(await kv('Men qaytaraman') === money(0), 'Men hech kimga qarzdor emasman');
must(await kv('Guruh bo‘yicha sof') === '+' + money(60000), 'Guruh bo‘yicha sof +60 000');
must(await kv('Xarajat (ulushingiz)') === money(40000), 'Davr ichidagi ulushim 40 000');
must(await kv('Aziz') === '−' + money(60000), 'Aziz balansi −60 000');
await per('year');
must(await kv('Menga qaytariladi') === money(60000), 'Qarz butun tarix bo‘yicha — davr o‘zgarsa ham o‘zgarmaydi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/r-guruh.png', fullPage: true });

// ---------- KATEGORIYALAR ----------
await tab('cat'); await per('today');
let t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Oziq-ovqat/.test(t), 'Bugungi chiqim kategoriyasi ko‘rinadi');
must(/Jami xarajat\s*41 000 so'm/.test(t),
     'Jami xarajat 41 000 = 1 000 kassa + 40 000 guruh ulushi: ' + (t.match(/Jami xarajat[^·]{0,20}/) || [''])[0]);
must(/Oylik/.test(t), 'Kirim kategoriyasi ham bor');
await pg.screenshot({ path: (process.argv[2] || '.') + '/r-kategoriya.png', fullPage: true });

// ---------- UMUMIY: hozirgi holat davriy aylanmadan ajratilgan ----------
await tab('all'); await per('today');
const cashNow = 5000000 - allExp + 2500000;
must(await kv('Pul qoldig‘i') === money(cashNow), 'Umumiyda pul qoldig‘i — hozirgi holat');
await per('year');
must(await kv('Pul qoldig‘i') === money(cashNow), 'Davr o‘zgarsa ham pul qoldig‘i o‘zgarmaydi');
must(/Birlashgan hisobot/.test(await pg.locator('#screen').textContent()), 'Birlashgan hisobot shu yerda');
await pg.screenshot({ path: (process.argv[2] || '.') + '/r-umumiy.png', fullPage: true });

// ---------- RUXSAT: ombori yopiq a'zo ----------
await pg.evaluate(() => {
  const st = JSON.parse(localStorage.getItem('birga_v1'));
  st.groups[0].members = [
    { id: 'me', name: 'Men', role: 'viewer', user_id: 'u1', can_stock: false },
    { id: 'm2', name: 'Aziz', role: 'owner', user_id: 'u2', can_stock: true }
  ];
  st.groups[0].items = [{ id: 'gi1', name: 'Yopiq tovar', unit: 'kg', min: 0 }];
  st.groups[0].stock = [{ id: 'gs1', itemId: 'gi1', type: 'in', qty: 50, price: 70000, date: st.transactions[0].date, note: '', txId: null }];
  st.settings = Object.assign({}, st.settings, { omborScope: 'g1' });
  localStorage.setItem('birga_v1', JSON.stringify(st));
});
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(900);
t = await pg.locator('#screen').textContent();
must(!/Yopiq tovar/.test(t) && !/3 500 000/.test(t), 'Dashboardda yopiq ombor raqamlari yo‘q');
must(!/Ombordagi tovar/.test(t), 'Ruxsatsiz a‘zoda «Ombordagi tovar» kartochkasi chiqmaydi');
await pg.click('[data-screen="reports"]'); await pg.waitForTimeout(500);
await tab('stock');
t = await pg.locator('#screen').textContent();
must(/Ombor sizga ochilmagan/.test(t), 'Hisobotlarda qulf ekrani chiqadi');
must(!/Yopiq tovar/.test(t) && !/3 500 000/.test(t), 'Hisobot orqali ham ombor ma‘lumoti sizmaydi');
await tab('all');
must(!/Ombor qiymati/.test(await pg.locator('#screen').textContent()), 'Umumiy hisobotda ham ombor qatori yo‘q');
await pg.screenshot({ path: (process.argv[2] || '.') + '/r-qulf.png', fullPage: true });

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
