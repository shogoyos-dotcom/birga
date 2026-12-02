import { chromium } from './browser.mjs';

/* Dashboard: ixcham ko‘rsatkichlar to‘g‘ri hisoblanadimi va to‘g‘ri joyga
   olib boradimi. Raqamlar qo‘lda sanab qo‘yilgan — formula o‘zgarsa test
   darrov yiqiladi. */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
// SW ni to'xtatamiz: aks holda u index.html ni keshdan beradi va
// SB_UID yamog'i ikkinchi reload da yo'qoladi (Playwright SW so'rovlarini tutmaydi)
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

/* Kassa:  ochilish 1 000 000 + kirim 3 000 000 − chiqim 800 000 = 3 200 000
   Ombor:  prihod 100×10 000, rasxod 60×15 000
           sotuv 900 000 · tannarx 600 000 · foyda 300 000 · qoldiq 40×10 000 = 400 000
   Guruh:  120 000 ni men to‘lagan, teng ikkiga → menga 60 000 qaytariladi
   Sof boylik = 3 200 000 + 400 000 + 60 000 = 3 660 000 */
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(dd => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 1000000 }],
  categories: [{ id: 'ci', name: 'Oylik', kind: 'income' }, { id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [
    { id: 't1', accountId: 'a', categoryId: 'ci', amount: 3000000, type: 'income', note: 'Oylik', date: dd.d5 },
    { id: 't2', accountId: 'a', categoryId: 'ce', amount: 500000, type: 'expense', note: 'Bozor', date: dd.d6 },
    { id: 't3', accountId: 'a', categoryId: 'ce', amount: 300000, type: 'expense', note: 'Kafe', date: dd.d7 }
  ],
  budget: { monthly: 2000000 },
  groups: [{
    id: 'g1', name: 'Ofis', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Aziz', role: 'viewer', user_id: 'u2', can_stock: false }],
    expenses: [{ id: 'e1', title: 'Suv', amount: 120000, date: dd.d5, paidBy: 'me',
                 splits: [{ memberId: 'me', share: 60000 }, { memberId: 'm2', share: 60000 }] }],
    settlements: [], items: [], stock: []
  }],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [
    { id: 's1', itemId: 'i1', type: 'in', qty: 100, price: 10000, date: dd.d3, note: '', txId: null },
    { id: 's2', itemId: 'i1', type: 'out', qty: 60, price: 15000, date: dd.d8, note: '', txId: null }
  ]
})), { d3: d(3), d5: d(5), d6: d(6), d7: d(7), d8: d(8) });
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(1000);

const tiles = async () => Object.fromEntries((await pg.locator('.tile').evaluateAll(els => els.map(e => [
  ((e.querySelector('.tl span') || {}).textContent || '').trim(),
  ((e.querySelector('.tv') || {}).textContent || '').replace(/\s+/g, ' ').trim()
]))));

// ---------- asosiy kartochka ----------
const hero = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/Pulim — naqd\s*3 200 000 so'm/.test(hero), 'Pul qoldig‘i 3 200 000: ' + hero.slice(0, 45));
const scr = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Sof boylik\s*\+3 660 000 so'm/.test(scr), 'Sof boylik 3 660 000 = 3 200 000 + 400 000 + 60 000');

// ---------- ko‘rsatkich kartochkalari ----------
const T = await tiles();
must(T['Bu oy kirim'] === "3 000 000 so'm", 'Oylik kirim 3 000 000: ' + T['Bu oy kirim']);
must(T['Bu oy chiqim'] === "860 000 so'm",
     'Oylik chiqim 860 000 = 800 000 kassa + 60 000 guruh ulushi: ' + T['Bu oy chiqim']);
must(T['Bu oy sof natija'] === "+2 140 000 so'm", 'Oylik sof natija +2 140 000: ' + T['Bu oy sof natija']);
must(T['Ombordagi tovar'] === "400 000 so'm", 'Ombordagi tovar 400 000 (40 × 10 000): ' + T['Ombordagi tovar']);
must(T['Bu oy sotuv'] === "900 000 so'm", 'Oylik sotuv 900 000 (60 × 15 000): ' + T['Bu oy sotuv']);
must(T['Foyda (FIFO)'] === "+300 000 so'm", 'FIFO foyda +300 000: ' + T['Foyda (FIFO)']);
must(T['Menga qaytariladi'] === "60 000 so'm", 'Menga qaytariladi 60 000: ' + T['Menga qaytariladi']);
must(T['Men qaytaraman'] === undefined, 'Qarzim yo‘q — kartochka ham yo‘q');
must(T['Oylik byudjet'] === "1 140 000 so'm", 'Byudjetdan qolgani 1 140 000 = 2 000 000 − 860 000');
must(T['Bu oy sotuv'] !== T['Foyda (FIFO)'], 'Sotuv aylanmasi foyda sifatida ko‘rsatilmaydi');

// ---------- holat va profil ----------
must(/Mening omborim/.test(scr), 'Joriy profil nomi ko‘rinadi');
must(/Oflayn/.test(await pg.locator('.synced').textContent()), 'Bulut uzilganda «Oflayn» yozadi');

// ---------- so‘nggi amaliyotlar ----------
const rows = await pg.locator('.card', { hasText: 'So‘nggi amaliyotlar' }).locator('.row').count();
must(rows > 0 && rows <= 5, 'So‘nggi amaliyotlar 5 tadan oshmaydi: ' + rows);

// ---------- batafsil hisobotlar dashboardda yo‘q ----------
must(!/Birlashgan hisobot/.test(scr), 'Batafsil hisobot asosiy ekrandan olib tashlangan');
must(!/Hisoblar kesimida/.test(scr), 'Hisoblar kesimi ham asosiyda emas');
await pg.screenshot({ path: (process.argv[2] || '.') + '/d-dashboard.png', fullPage: true });

// ---------- kartochkalar bosilganda tegishli bo‘lim ochiladi ----------
await pg.locator('.tile', { hasText: 'Ombordagi tovar' }).click(); await pg.waitForTimeout(500);
must(/Ombor qiymati/.test(await pg.locator('#screen').textContent()), '«Ombordagi tovar» → Ombor bo‘limi');
await pg.click('[data-screen="home"]'); await pg.waitForTimeout(400);
await pg.locator('.tile', { hasText: 'Bu oy sotuv' }).click(); await pg.waitForTimeout(600);
let t = await pg.locator('#screen').textContent();
must(/Hisobotlar/.test(t) && /Davr ichida/.test(t), '«Bu oy sotuv» → Hisobotlar ▸ Ombor');
must(await pg.locator('[data-act="reptab"][data-t="stock"][aria-pressed="true"]').count() === 1,
     'Ombor bo‘limi tanlangan holda ochiladi');

await pg.click('[data-screen="home"]'); await pg.waitForTimeout(400);
await pg.locator('.tile', { hasText: 'Menga qaytariladi' }).click(); await pg.waitForTimeout(500);
must(/Ofis/.test(await pg.locator('#screen').textContent()), '«Menga qaytariladi» → Guruhlar');

await pg.click('[data-screen="home"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(500);
must(/Hisobotlar/.test(await pg.locator('#screen').textContent()), '«Batafsil hisobotlar» tugmasi ishlaydi');

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
