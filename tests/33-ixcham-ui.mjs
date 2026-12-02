import { chromium } from './browser.mjs';

/* PHASE 01.2 REGRESSIYA — interfeys sayqali.
 * kunlik hisobot kassa bilan mos · grafik to'g'ri joyga suriladi ·
 * tor ekranda filtrlar ko'rinadi · dashboard ixcham · kategoriya ranglari
 * ajraladi · «Umumiy natija» alohida bo'limda.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/index.html*', async route => {
  const res = await route.fetch();
  const body = (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',");
  await route.fulfill({ response: res, body });
});
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());

const ym = new Date().toISOString().slice(0, 7);
const d = n => ym + '-' + String(n).padStart(2, '0');
const today = new Date().toISOString().slice(0, 10);
const money = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US').replace(/,/g, ' ') + " so'm";

const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 3000000 }],
  categories: [
    { id: 'c1', name: 'Oziq-ovqat', kind: 'expense' }, { id: 'c2', name: 'Transport', kind: 'expense' },
    { id: 'c3', name: 'Kommunal', kind: 'expense' }, { id: 'c4', name: 'Dori', kind: 'expense' },
    { id: 'c5', name: 'Kiyim', kind: 'expense' }, { id: 'c6', name: 'Aloqa', kind: 'expense' },
    { id: 'c7', name: 'Boshqa xarajat', kind: 'expense' }, { id: 'ci', name: 'Oylik', kind: 'income' }],
  transactions: [
    { id: 't0', accountId: 'a', categoryId: 'ci', amount: 5000000, type: 'income', note: 'Oylik', date: d(2) },
    { id: 't1', accountId: 'a', categoryId: 'c1', amount: 600000, type: 'expense', note: 'Bozor', date: d(2) },
    { id: 't2', accountId: 'a', categoryId: 'c2', amount: 500000, type: 'expense', note: 'Taksi', date: d(3) },
    { id: 't3', accountId: 'a', categoryId: 'c3', amount: 400000, type: 'expense', note: 'Svet', date: d(3) },
    { id: 't4', accountId: 'a', categoryId: 'c4', amount: 300000, type: 'expense', note: 'Dori', date: d(4) },
    { id: 't5', accountId: 'a', categoryId: 'c5', amount: 200000, type: 'expense', note: 'Kiyim', date: d(4) },
    { id: 't6', accountId: 'a', categoryId: 'c6', amount: 100000, type: 'expense', note: 'Aloqa', date: d(5) },
    { id: 't7', accountId: 'a', categoryId: 'c7', amount: 50000, type: 'expense', note: 'Boshqa', date: d(5) },
    // guruh amaliyotiga bog'langan: kassada 900 000, ulushim 300 000
    { id: 'tg', accountId: 'a', categoryId: 'c1', amount: 900000, type: 'expense', note: 'Guruh', date: d(6) }
  ],
  entryTx: { e1: 'tg' },
  budget: { monthly: 4000000 },
  groups: [{
    id: 'g1', name: 'Jamoa', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Sherik', role: 'editor', user_id: 'u2', can_stock: true }],
    expenses: [{ id: 'e1', title: 'Umumiy', amount: 900000, date: d(6), paidBy: 'me',
                 splits: [{ memberId: 'me', share: 300000 }, { memberId: 'm2', share: 600000 }] }],
    settlements: [], items: [], stock: []
  }],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [{ id: 's1', itemId: 'i1', type: 'in', qty: 100, price: 9000, date: d(2), note: '', txId: null },
          { id: 's2', itemId: 'i1', type: 'out', qty: 40, price: 14000, date: d(5), note: '', txId: null }]
};
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

const kv = async label => {
  const rows = await pg.locator('.kv').evaluateAll(els => els.map(e => ({
    k: ((e.querySelector('span') || {}).textContent || '').trim(),
    v: (() => { const bs = e.querySelectorAll('b'); return bs.length ? bs[bs.length - 1].textContent : ''; })()
  })));
  const r = rows.filter(x => x.k === label)[0];
  return r ? r.v.replace(/\s+/g, ' ').trim() : '(yo‘q)';
};

// ================= 5. DASHBOARD IXCHAM =================
let t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must((t.match(/Oylik byudjet/g) || []).length === 1, 'Byudjet ma‘lumoti bir marta: ' +
     (t.match(/Oylik byudjet/g) || []).length + ' ta');
must(!/Sarflandi/.test(t), 'Alohida byudjet kartasi olib tashlangan');
const heroTxt = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/Pulim — naqd/.test(heroTxt) && /Sof boylik/.test(heroTxt),
     'Pul qoldig‘i va sof boylik BITTA kartada: ' + heroTxt.slice(0, 60));
must(await pg.locator('.balance-hero').count() === 1, 'Asosiyda bitta katta karta');
must(!/katakchasini belgilasangiz ta‘sir qiladi/.test(t), 'Uzun izoh ekranda emas — (i) ortida');
must(await pg.locator('.tile .progress').count() === 1, 'Byudjet chizig‘i kartochka ichida');

const fit = await pg.evaluate(() => {
  const g = document.querySelector('.tiles');
  return g ? { bottom: Math.round(g.getBoundingClientRect().bottom), vh: window.innerHeight } : null;
});
must(fit && fit.bottom <= fit.vh,
     'Asosiy ko‘rsatkichlar birinchi ekranga sig‘adi: ' + fit.bottom + ' ≤ ' + fit.vh);
await pg.screenshot({ path: (process.argv[2] || '.') + '/p-dashboard.png' });

// (i) tugmasi matnni buzmaydi va oyna ochadi
must(await pg.locator('.infobtn').count() >= 1, 'Dashboardda (i) tugmasi bor');
await pg.locator('.infobtn').first().click(); await pg.waitForTimeout(400);
const mtxt = await pg.locator('#modal').textContent();
must(/Sof boylik = naqd pul/.test(mtxt), '(i) batafsil izohni ochadi');
await pg.click('.close-x'); await pg.waitForTimeout(300);

// ================= 2. KUNLIK HISOBOT = KASSA =================
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="reptab"][data-t="cash"]'); await pg.waitForTimeout(500);
await pg.click('.pchart svg rect[data-act="open-day"][data-d="' + d(6) + '"]'); await pg.waitForTimeout(600);
const dayHero = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/−900 000 so'm/.test(dayHero), 'Kunlik hisobot boshida KASSA harakati −900 000: ' + dayHero.slice(0, 70));
must(/Kassa harakati/.test(dayHero), 'Nima ko‘rsatilayotgani yozilgan');
must(await kv('Chiqim (ulush bo‘yicha)') === money(300000),
     'Iqtisodiy ulush alohida: 300 000 — ' + await kv('Chiqim (ulush bo‘yicha)'));
must(/Iqtisodiy ulush/.test(await pg.locator('#screen').textContent()), '«Iqtisodiy ulush» kartasi bor');
await pg.screenshot({ path: (process.argv[2] || '.') + '/p-kun.png', fullPage: true });

// ================= 3. GRAFIK QAYERGA SURILADI =================
await pg.click('.back-btn'); await pg.waitForTimeout(600);
const nowScroll = await pg.locator('.pchart #chscroll').evaluate(e => {
  const r = e.querySelector('rect[data-act="open-day"][data-d="' + document.body.dataset.today + '"]');
  return { left: e.scrollLeft, max: e.scrollWidth - e.clientWidth };
});
must(nowScroll.left < nowScroll.max, 'Oy oxiridagi bo‘sh kunlarga surilib ketmaydi: ' +
     nowScroll.left + ' < ' + nowScroll.max);
// bugungi kun ko'rinish ichida
const seen = await pg.locator('.pchart #chscroll').evaluate((e, td) => {
  const r = e.querySelector('rect[data-act="open-day"][data-d="' + td + '"]');
  if (!r) return 'yo‘q';
  const x = parseFloat(r.getAttribute('x')), w = parseFloat(r.getAttribute('width'));
  return (x >= e.scrollLeft - 1 && x + w <= e.scrollLeft + e.clientWidth + 1) ? 'ko‘rinadi' : 'tashqarida';
}, today);
must(seen === 'ko‘rinadi', 'Bugungi kun ochilishda ko‘rinib turadi: ' + seen);

// o'tgan oyda — oxirgi amaliyot kuni ko'rinsin
await pg.evaluate(() => {
  const st = JSON.parse(localStorage.getItem('birga_v1'));
  st.transactions = [{ id: 'p1', accountId: 'a', categoryId: 'c1', amount: 70000,
                       type: 'expense', note: 'Eski', date: '2026-09-03' }];
  st.entryTx = {}; st.groups = []; st.items = []; st.stock = [];
  st.settings = { repPeriod: 'month', repTab: 'cash' };
  localStorage.setItem('birga_v1', JSON.stringify(st));
});
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(800);
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(300);
await pg.click('[data-act="pick-ym"]'); await pg.waitForTimeout(350);
const yv = (await pg.locator('.sheet-b b').first().textContent()).trim();
if (yv !== '2026') { await pg.click('[data-act="py"][data-y="2026"]'); await pg.waitForTimeout(300); }
await pg.click('[data-act="pick-month"][data-ym="2026-09"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(600);
const old = await pg.locator('.pchart #chscroll').evaluate(e => {
  const r = e.querySelector('rect[data-act="open-day"][data-d="2026-09-03"]');
  const x = parseFloat(r.getAttribute('x')), w = parseFloat(r.getAttribute('width'));
  return { ok: (x >= e.scrollLeft - 1 && x + w <= e.scrollLeft + e.clientWidth + 1),
           left: e.scrollLeft, max: e.scrollWidth - e.clientWidth };
});
must(old.ok, '3-sentabr (oxirgi amaliyot kuni) ochilishda ko‘rinadi');
must(old.left < old.max, 'Oy oxiriga surilmagan: ' + old.left + ' < ' + old.max);

// ================= tiklaymiz =================
await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(800);

// ================= 6. KATEGORIYA RANGLARI =================
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="reptab"][data-t="cat"]'); await pg.waitForTimeout(500);
const dots = await pg.locator('.legend .dot').evaluateAll(e => e.map(x => getComputedStyle(x).backgroundColor));
must(dots.length >= 6, 'Kamida 6 ta kategoriya rangi: ' + dots.length);
must(new Set(dots).size === dots.length, 'Hamma rang har xil: ' + dots.join(' '));
const lab = c => {
  const [r, g, bl] = c.match(/\d+/g).map(Number).map(v => {
    v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047;
  const Y = (0.2126 * r + 0.7152 * g + 0.0722 * bl);
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883;
  const f = v => v > 0.008856 ? Math.cbrt(v) : (7.787 * v + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
};
let minDE = 999, pair = '';
for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
  const A = lab(dots[i]), B = lab(dots[j]);
  const de = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
  if (de < minDE) { minDE = de; pair = dots[i] + ' / ' + dots[j]; }
}
must(minDE >= 25, 'Eng yaqin ikki rang ham aniq farq qiladi: ΔE=' + minDE.toFixed(1) + ' (' + pair + ')');
await pg.screenshot({ path: (process.argv[2] || '.') + '/p-kategoriya.png', fullPage: true });

// ================= 7. «UMUMIY NATIJA» ALOHIDA =================
await pg.click('[data-act="reptab"][data-t="all"]'); await pg.waitForTimeout(500);
t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Qo‘shimcha hisob \(foyda emas\)/.test(t), '«Qo‘shimcha hisob (foyda emas)» sarlavhasi bor');
must(t.indexOf('Davr natijasi (foyda)') < t.indexOf('Qo‘shimcha hisob'),
     'Davriy foyda yuqorida, qo‘shimcha hisob pastda — chalkashmaydi');
must(await kv('Umumiy natija') !== '(yo‘q)', '«Umumiy natija» saqlangan');
must(await kv('Davr natijasi (foyda)') !== await kv('Umumiy natija'),
     'Ikkalasi har xil raqam — bir-biriga almashtirilmagan');

// ================= 4. TOR EKRANDA FILTRLAR =================
for (const w of [320, 360, 390]) {
  await pg.setViewportSize({ width: w, height: 844 });
  await pg.click('[data-act="reptab"][data-t="cat"]'); await pg.waitForTimeout(500);
  const vis = await pg.evaluate(() => {
    const out = {};
    document.querySelectorAll('.subwrap').forEach((box, i) => {
      const sc = box.querySelector('.hscroll');
      const on = sc.querySelector('[aria-pressed="true"]');
      const a = on.getBoundingClientRect(), c = sc.getBoundingClientRect();
      const st = getComputedStyle(box, '::before');
      out['t' + i] = { inside: a.left >= c.left - 1 && a.right <= c.right + 1,
                       more: box.className.indexOf('more-') >= 0,
                       fade: st.content !== 'none' };
    });
    return out;
  });
  must(vis.t0 && vis.t0.inside, w + 'px · tanlangan davr tugmasi to‘liq ko‘rinadi');
  must(vis.t1 && vis.t1.inside, w + 'px · tanlangan ichki bo‘lim to‘liq ko‘rinadi (eng oxirgisi ham)');
  must(vis.t1 && vis.t1.more, w + 'px · yashirin tanlov borligi soya bilan ko‘rsatilgan');
  must(vis.t1 && vis.t1.fade, w + 'px · soya surilmaydigan o‘ramda — chetda ko‘rinadi');
  if (w === 320) await pg.screenshot({ path: (process.argv[2] || '.') + '/p-320-filtr.png' });
}

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
