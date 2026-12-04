import { chromium } from './browser.mjs';

/* PHASE 01.3 — SERVICE WORKER ma'lumotga tegmaydi.
 * Faqat `birga-` bilan boshlanadigan eski keshlar tozalanadi; bir
 * originda turgan boshqa ilovalarning keshlari, localStorage va
 * IndexedDB tegilmaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });   // SW YOQIQ
const pg = await ctx.newPage();
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) console.log('   (console) ' + m.text()); });
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());

/* ---- sw.js manbasini tekshiramiz ---- */
const sw = await (await fetch(BASE + '/sw.js')).text();
must(/CACHE_PREFIX\s*=\s*'birga-'/.test(sw), 'sw.js da kesh prefiksi belgilangan');
/* PHASE 03.1: tozalash `sweep()` ichida — faqat `birga-` prefiksli va
   OCHIQ OYNA ISHLATMAYOTGAN keshlar o‘chiriladi */
must(/k\.indexOf\(CACHE_PREFIX\) !== 0 \|\| k === CACHE\) return false;/.test(sw),
     'Faqat birga- keshlari o‘chiriladi');
must(/!IN_USE\[b\]/.test(sw), 'Ochiq oyna ishlatayotgan kesh saqlanadi');
// izohlarni olib tashlab, KODNING o'zini tekshiramiz
const swCode = sw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
must(!/localStorage|indexedDB|sessionStorage/i.test(swCode),
     'sw.js kodida localStorage, IndexedDB va sessionStorage umuman ishlatilmaydi');
must(!/\bclear\s*\(/.test(swCode), 'sw.js hech narsani tozalamaydi (clear yo‘q)');

/* ---- haqiqiy brauzerda ---- */
await pg.goto(BASE + '/index.html', { waitUntil: 'load' });
await pg.waitForTimeout(1500);
const ready = await pg.evaluate(() => navigator.serviceWorker
  ? navigator.serviceWorker.ready.then(() => true).catch(() => false) : false);
must(ready === true, 'Service worker ro‘yxatdan o‘tdi');

/* boshqa ilovaning keshi va ma'lumoti */
await pg.evaluate(async () => {
  const c = await caches.open('color-land-v3');
  await c.put(new Request('/ozga-ilova.txt'), new Response('boshqa ilova'));
  const old = await caches.open('birga-cloud-v1');
  await old.put(new Request('/eski.txt'), new Response('eski birga keshi'));
  localStorage.setItem('color_land_save', 'o‘yin holati');
  await new Promise(res => {
    const r = indexedDB.open('boshqa-baza', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => { r.result.close(); res(); };
    r.onerror = () => res();
  });
});
const keysBefore = await pg.evaluate(() => caches.keys());
must(keysBefore.indexOf('color-land-v3') >= 0 && keysBefore.indexOf('birga-cloud-v1') >= 0,
     'Sinov keshlari qo‘yildi: ' + keysBefore.join(', '));

/* SW ni qayta faollashtiramiz — activate hodisasi ishga tushsin */
await pg.evaluate(async () => {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.map(r => r.unregister()));
});
await pg.reload({ waitUntil: 'load' });
await pg.waitForTimeout(2500);
await pg.evaluate(() => navigator.serviceWorker.ready);
await pg.waitForTimeout(800);

const keysAfter = await pg.evaluate(() => caches.keys());
must(keysAfter.indexOf('color-land-v3') >= 0,
     'BOSHQA ilovaning keshi o‘chmadi: ' + keysAfter.join(', '));
must(keysAfter.indexOf('birga-cloud-v1') < 0,
     'Birga Hamyonning ESKI keshi tozalandi');
/* PHASE 03: kesh nomi endi `birga-<build hash>` (avval `birga-cloud-vN`) */
must(keysAfter.some(k => k.indexOf('birga-') === 0 && k !== 'birga-cloud-v1'),
     'Joriy birga keshi bor: ' + keysAfter.join(', '));
must(await pg.evaluate(() => localStorage.getItem('color_land_save')) === 'o‘yin holati',
     'Boshqa ilovaning localStorage ma‘lumoti tegilmadi');
must(await pg.evaluate(() => new Promise(res => {
  const r = indexedDB.open('boshqa-baza');
  r.onsuccess = () => { const ok = r.result.objectStoreNames.contains('s'); r.result.close(); res(ok); };
  r.onerror = () => res(false);
})) === true, 'IndexedDB bazasi joyida');

/* ilovaning o'z ma'lumoti ham joyida */
await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 777000 }], categories: [],
  transactions: [{ id: 't1', accountId: 'a', categoryId: 'c', amount: 55000, type: 'expense', date: '2026-12-01', note: 'x' }],
  budget: { monthly: 0 }, groups: [], items: [], stock: []
})));
const mine = await pg.evaluate(() => localStorage.getItem('birga_v1'));
await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(1500);
must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === mine,
     'SW qayta ishga tushsa ham ilovaning ma‘lumoti o‘zgarmadi');

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
