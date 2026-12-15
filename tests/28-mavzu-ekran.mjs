import { chromium } from './browser.mjs';

/* Mavzular, mobil ekranlar (320–460), navigatsiya va orqaga qaytish,
   oflayn rejim va ma‘lumot yo‘qolmasligi. */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 860 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());   // tashqi tarmoqqa bog‘liq bo‘lmasin
const ym = new Date().toISOString().slice(0, 7);
const d = n => ym + '-' + String(n).padStart(2, '0');

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(o => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 987654321098 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }, { id: 'ci', name: 'Oylik', kind: 'income' }],
  transactions: [
    { id: 't1', accountId: 'a', categoryId: 'ci', amount: 123456789, type: 'income', note: 'Katta kirim', date: o.d2 },
    { id: 't2', accountId: 'a', categoryId: 'ce', amount: 98765432, type: 'expense', note: 'Katta chiqim', date: o.d3 }
  ],
  budget: { monthly: 500000000 }, groups: [],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [
    { id: 's1', itemId: 'i1', type: 'in', qty: 1000, price: 250000, date: o.d2, note: '', txId: null },
    { id: 's2', itemId: 'i1', type: 'out', qty: 400, price: 390000, date: o.d3, note: '', txId: null }
  ]
})), { d2: d(2), d3: d(3) });
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

// ================= MAVZULAR =================
const toSettings = async () => {
  await pg.click('[data-screen="profil"]'); await pg.waitForTimeout(350);
  await pg.locator('[data-screen="settings"]').first().click(); await pg.waitForTimeout(450);
};
await toSettings();
must(await pg.locator('[data-act="set-theme"]').count() === 3, 'Uchta mavzu tugmasi (auto/yorug‘/qorong‘i)');
const accents = await pg.locator('[data-act="set-accent"]').evaluateAll(e => e.map(x => x.dataset.v));
must(accents.length === 6, 'Oltita rang mavzusi: ' + accents.length);

const bg = () => pg.evaluate(() => getComputedStyle(document.body).backgroundColor);
await pg.click('[data-act="set-theme"][data-v="light"]'); await pg.waitForTimeout(400);
const lightBg = await bg();
must(await pg.evaluate(() => document.documentElement.dataset.theme) === 'light', 'Yorug‘ rejim qo‘yildi');
await pg.click('[data-act="set-theme"][data-v="dark"]'); await pg.waitForTimeout(400);
const darkBg = await bg();
must(await pg.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'Qorong‘i rejim qo‘yildi');
must(lightBg !== darkBg, 'Yorug‘ va qorong‘i fon rangi har xil: ' + lightBg + ' / ' + darkBg);

const seen = {};
for (const a of accents) {
  await pg.click('[data-act="set-accent"][data-v="' + a + '"]'); await pg.waitForTimeout(260);
  const got = await pg.evaluate(() => ({
    attr: document.documentElement.getAttribute('data-accent') || '',
    col: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    meta: (document.querySelector('meta[name="theme-color"]') || {}).content
  }));
  must(got.attr === a, 'Rang «' + (a || 'yashil') + '» qo‘yildi');
  must(!!got.col && !seen[got.col], 'Rang qiymati takrorlanmaydi: ' + got.col);
  seen[got.col] = 1;
  must(!!got.meta, 'theme-color meta ham yangilanadi');
}
// har mavzuda hisobotlar ochiladimi
await pg.click('[data-screen="reports"]'); await pg.waitForTimeout(500);
must(/Hisobotlar/.test(await pg.locator('#screen').textContent()), 'Rang almashsa ham hisobotlar ochiladi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/m-qorongi.png', fullPage: true });
await toSettings();
await pg.click('[data-act="set-theme"][data-v="light"]'); await pg.waitForTimeout(350);
await pg.click('[data-act="set-accent"][data-v=""]'); await pg.waitForTimeout(350);

// ================= MOBIL EKRANLAR =================
const screens = ['home', 'tx', 'ombor', 'groups', 'reports', 'profil'];
for (const w of [320, 360, 390, 460]) {
  await pg.setViewportSize({ width: w, height: 820 });
  for (const s of screens) {
    await pg.click('[data-act="nav"][data-screen="' + s + '"]'); await pg.waitForTimeout(350);
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    must(over <= 1, w + 'px · ' + s + ': gorizontal surilish yo‘q (' + over + ')');
  }
  // pastki menyu: oltita yozuv, hech biri kesilmagan
  const tabs = await pg.locator('.tab').evaluateAll(els => els.map(e => ({
    txt: e.textContent.trim(), clipped: e.scrollWidth > e.clientWidth + 1
  })));
  must(tabs.length === 6 && tabs.every(t => t.txt.length > 0), w + 'px · oltita yozuv bor');
  must(tabs.every(t => !t.clipped), w + 'px · menyu yozuvlari kesilmagan: ' +
       tabs.filter(t => t.clipped).map(t => t.txt).join(','));
  // katta summalar kartochkadan chiqib ketmasin
  await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(350);
  const spill = await pg.locator('.tile .tv').evaluateAll(els =>
    els.filter(e => e.scrollWidth > e.clientWidth + 1).length);
  must(spill === 0, w + 'px · katta summalar kartochkaga sig‘adi');
  if (w === 320 || w === 460) {
    await pg.screenshot({ path: (process.argv[2] || '.') + '/m-' + w + '.png', fullPage: true });
  }
}
await pg.setViewportSize({ width: 390, height: 860 });

// ================= NAVIGATSIYA VA ORQAGA =================
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(350);
await pg.click('[data-act="nav"][data-screen="tx"]'); await pg.waitForTimeout(350);
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(400);
must(/Hisobotlar/.test(await pg.locator('#screen h1').textContent()), 'Hisobotlar ekraniga o‘tdik');
await pg.goBack(); await pg.waitForTimeout(450);
must(/Amaliyotlar/.test(await pg.locator('#screen h1').textContent()), 'Orqaga — Amaliyotlar');
await pg.goBack(); await pg.waitForTimeout(450);
must(/Asosiy/.test(await pg.locator('#screen h1').textContent()), 'Yana orqaga — Asosiy');
await pg.goBack(); await pg.waitForTimeout(450);
must(await pg.locator('#exitask').count() === 1 ||
     await pg.evaluate(() => !document.getElementById('exitask').hidden),
     'Asosiyda orqaga bosilsa chiqish so‘raladi');
await pg.click('[data-act="exit-no"]').catch(() => {});
await pg.waitForTimeout(300);

// ================= MA'LUMOT YO'QOLMAYDI =================
const after = await pg.evaluate(() => {
  const st = JSON.parse(localStorage.getItem('birga_v1'));
  return { tx: st.transactions.length, items: st.items.length, stock: st.stock.length,
           theme: st.settings.theme, open: st.accounts[0].opening };
});
must(after.tx === 2 && after.items === 1 && after.stock === 2,
     'Mavzu va navigatsiyadan keyin ma‘lumot joyida: ' + JSON.stringify(after));
must(after.open === 987654321098, 'Hisob ochilish qoldig‘i o‘zgarmagan');
must(after.theme === 'light', 'Mavzu tanlovi saqlanadi');

// ================= OFLAYN =================
const pg2 = await b.newPage({ viewport: { width: 390, height: 860 } });
const errs2 = []; pg2.on('pageerror', e => errs2.push(String(e)));
await pg2.goto(BASE + '/index.html', { waitUntil: 'load' });
await pg2.waitForTimeout(1500);
const swReady = await pg2.evaluate(() => navigator.serviceWorker
  ? navigator.serviceWorker.ready.then(() => true).catch(() => false) : false);
must(swReady === true, 'Service worker ro‘yxatdan o‘tdi');
await pg2.context().setOffline(true);
await pg2.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
await pg2.waitForTimeout(1500);
must(await pg2.locator('.tab').count() === 6, 'Oflayn rejimda ilova ochiladi');
const offText = await pg2.locator('#screen').textContent();
must(/Pulim/.test(offText), 'Oflayn rejimda asosiy ekran chiziladi');
await pg2.click('[data-screen="reports"]'); await pg2.waitForTimeout(500);
must(/Hisobotlar/.test(await pg2.locator('#screen').textContent()), 'Oflayn rejimda hisobotlar ham ishlaydi');
await pg2.screenshot({ path: (process.argv[2] || '.') + '/m-oflayn.png' });
await pg2.context().setOffline(false);
must(errs2.filter(e => !/supabase|NetworkError|Failed to fetch/i.test(e)).length === 0,
     'Oflaynda JS xatosi yo‘q' + (errs2.length ? ': ' + errs2[0] : ''));

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
