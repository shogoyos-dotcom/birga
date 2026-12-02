import { chromium } from './browser.mjs';

/* PHASE 01.1 REGRESSIYA — sinxronizatsiya holati va tanlangan oy.
 * 1) Holat chizig'i faqat avtorizatsiyaga qaramaydi: internet uzilsa
 *    «Sinxron» deb turmaydi.
 * 2) Tanlangan oy Asosiy → Ombor → Profil → Hisobotlar yo'lida saqlanadi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());   // tashqi tarmoqqa bog‘liq bo‘lmasin
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 500000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a', categoryId: 'ce', amount: 120000,
                   type: 'expense', note: 'Bozor', date: '2026-09-10' }],
  budget: { monthly: 0 }, groups: [],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [{ id: 's1', itemId: 'i1', type: 'in', qty: 10, price: 9000, date: '2026-09-10', note: '', txId: null }]
})));
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

// ================= 1. SINXRONIZATSIYA HOLATI =================
const chip = () => pg.locator('.synced').first();
must(await chip().count() === 1, 'Holat chizig‘i bor');
let txt = (await chip().textContent()).trim();
must(txt === 'Oflayn', 'Bulutga kirilmagan — «Oflayn»: ' + txt);
must(!/Sinxron/.test(txt), 'Avtorizatsiyasiz «Sinxron» deb yozmaydi');
let title = await chip().getAttribute('title');
must(!!title && /faqat shu qurilma/.test(title), 'Sababi tushuntirilgan: ' + title);

// internet uzildi
await pg.context().setOffline(true);
await pg.waitForTimeout(600);
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(400);
txt = (await chip().textContent()).trim();
must(/Internet yo‘q/.test(txt), 'Tarmoq uzilsa «Internet yo‘q»: ' + txt);
must(!/Sinxron/.test(txt), 'Tarmoqsiz «Sinxron» deb yozilmaydi — auditdagi asosiy xato');
title = await chip().getAttribute('title');
must(!!title && /tarmoqqa ulanmagan/.test(title), 'Oflayn sababi yozilgan: ' + title);
must(await pg.locator('.synced.bad').count() >= 1, 'Holat qizil rangda belgilanadi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/s-oflayn.png' });

// internet qaytdi
await pg.context().setOffline(false);
await pg.waitForTimeout(800);
txt = (await chip().textContent()).trim();
must(txt === 'Oflayn', 'Tarmoq qaytsa yana «Oflayn» (bulutga kirilmagan): ' + txt);

// hisobotlarda ham o'sha holat
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(500);
must(await pg.locator('.synced').count() >= 1, 'Hisobotlar ekranida ham holat ko‘rinadi');

// ================= 2. TANLANGAN OY SAQLANADI =================
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="pick-ym"]'); await pg.waitForTimeout(350);
const yr = (await pg.locator('.sheet-b b').first().textContent()).trim();
if (yr !== '2026') { await pg.click('[data-act="py"][data-y="2026"]'); await pg.waitForTimeout(300); }
await pg.click('[data-act="pick-month"][data-ym="2026-09"]'); await pg.waitForTimeout(500);
const lbl = async () => (await pg.locator('.month-label').first().textContent()).trim();
must(/Sentabr 2026/.test(await lbl()), 'Sentabr 2026 tanlandi: ' + await lbl());

// Asosiy → Ombor → Profil → Hisobotlar
await pg.click('[data-act="nav"][data-screen="ombor"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(500);
must(/Sentabr 2026/.test(await lbl()),
     'Ombor va Profildan o‘tgach ham oy saqlandi: ' + await lbl());
must(/Sentabr 2026/.test(await pg.locator('.rep-period').textContent()),
     'Hisobot davri ham o‘sha oy: ' + (await pg.locator('.rep-period').textContent()).trim());

// Hisobotlar → Amaliyotlar → Guruhlar → Asosiy
await pg.click('[data-act="nav"][data-screen="tx"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(400);
must(/Sentabr 2026/.test(await lbl()), 'Asosiyga qaytganda ham o‘sha oy: ' + await lbl());

// oy ichidagi raqam ham o'sha oyники
const tiles = await pg.locator('.tile').evaluateAll(els => els.map(e => ({
  k: ((e.querySelector('.tl span') || {}).textContent || '').trim(),
  v: ((e.querySelector('.tv') || {}).textContent || '').replace(/\s+/g, ' ').trim()
})));
const exp = (tiles.filter(x => x.k === 'Bu oy chiqim')[0] || {}).v;
must(exp === "120 000 so'm", 'Tanlangan oyning chiqimi ko‘rsatiladi: ' + exp);
await pg.screenshot({ path: (process.argv[2] || '.') + '/s-oy.png', fullPage: true });

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
