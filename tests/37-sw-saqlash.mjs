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
must(/k\.indexOf\(CACHE_PREFIX\) !== 0 \|\| k === CACHE\) return;/.test(sw),
     'Faqat birga- keshlari o‘chiriladi');
must(/!IN_USE\[b\]/.test(sw), 'Ochiq oyna ishlatayotgan kesh saqlanadi');
/* PHASE 03.3: 600 ms da javob bermagan oynaning keshi DARHOL
   o‘chirilmaydi — avval «da‘vosiz» deb belgilanadi va faqat
   `GRACE` muddatidan keyin o‘chadi. */
must(/if \(!first\) \{ mark\[b\] = now; return; \}/.test(sw),
     'Birinchi javobsizlikda kesh O‘CHIRILMAYDI, faqat belgilanadi');
must(/GRACE\s*=\s*3 \* 24 \* 60 \* 60 \* 1000/.test(sw),
     'Kechikkan oyna uchun 3 kunlik muddat bor');
must(/now - first > GRACE/.test(sw), 'O‘chirish faqat muddat o‘tgach');
/* PHASE 03.3: eski kesh saqlanib qolgani uchun HTML zaxirasi
   `caches.match(req)` ga tashlab qo‘yilmaydi — u HAMMA keshni qarab,
   eski sahifani qaytarib qo‘yishi mumkin. Qobiq `cachedShell()`
   orqali tanlanadi. */
must(/function cachedShell/.test(sw) && /cachedShell\(req\)/.test(sw),
     'HTML zaxirasi cachedShell() orqali');
must(/hits\.every/.test(sw),
     'Kesh faqat O‘Z app.<hash> fayllari bilan birga yaroqli');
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
/* PHASE 03.3: eski `birga-` keshi BIRINCHI tozalashda O‘CHIRILMAYDI.
   Sabab: 600 ms da javob bermagan oyna (fonda, band yoki sekin
   telefon) o‘z `app.<hash>.js` ini keshdan oladi; darhol o‘chirsak
   u ishlamay qolardi. Shuning uchun kesh avval «da‘vosiz» deb
   belgilanadi (`birga-keep`) va faqat 3 kundan keyin o‘chadi. */
must(keysAfter.indexOf('birga-cloud-v1') >= 0,
     'Eski kesh birinchi tozalashda SAQLANDI (kechikkan oyna uchun)');
must(keysAfter.indexOf('birga-keep') >= 0,
     '«Da‘vosiz» belgilari keshi yaratildi: birga-keep');
const marks = await pg.evaluate(async () => {
  const c = await caches.open('birga-keep');
  const r = await c.match('https://birga.invalid/keep.json');
  return r ? await r.json() : null;
});
must(!!marks && typeof marks === 'object' && marks['cloud-v1'] > 0,
     'Eski kesh belgilandi: ' + JSON.stringify(marks));
/* Muddat o‘tgan holatni taqlid qilamiz: belgini 4 kun orqaga suramiz */
await pg.evaluate(async () => {
  const c = await caches.open('birga-keep');
  const o = { 'cloud-v1': Date.now() - 4 * 24 * 3600 * 1000 };
  await c.put('https://birga.invalid/keep.json',
              new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }));
});
await pg.evaluate(async () => {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.map(r => r.unregister()));
});
await pg.reload({ waitUntil: 'load' });
await pg.waitForTimeout(2500);
await pg.evaluate(() => navigator.serviceWorker.ready);
await pg.waitForTimeout(900);
const keys3 = await pg.evaluate(() => caches.keys());
must(keys3.indexOf('birga-cloud-v1') < 0,
     'Muddat o‘tgach eski kesh tozalandi: ' + keys3.join(', '));
must(keys3.indexOf('color-land-v3') >= 0,
     'Boshqa ilovaning keshi o‘shanda ham o‘chmadi');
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
