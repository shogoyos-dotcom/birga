import { chromium } from './browser.mjs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';

/* ================= PHASE 01.4 — SERVICE WORKER BILAN HAQIQIY YANGILANISH =========
 * 35-test SW ni BLOKLAB sinaydi (yamoq yo'qolmasligi uchun). Bu test esa
 * teskarisini qiladi: service worker YOQILGAN holda, bitta originda
 * eski versiyadan yangisiga o'tiladi — telefonda qanday bo'lsa shunday.
 *
 * Tekshiriladi: mahalliy ma'lumot, ID lar, qiymatlar va sozlamalar
 * saqlanadi; boshqa ilovaning keshi o'chmaydi; eski Birga keshi esa
 * tozalanadi.
 */
const OLD_SHA = '752abf1a111637bfd52e21287eb61e4dde6f10ef';
const PORT = Number(process.env.SW_PORT || 8181);
const ORIGIN = 'http://127.0.0.1:' + PORT;
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
};
const hash = v => createHash('sha256').update(canon(v)).digest('hex').slice(0, 16);

/* ---- eski versiya (qotirilgan commit) ---- */
const gitShow = (sha, f) => execFileSync('git', ['show', sha + ':' + f],
                                         { cwd: '..', encoding: 'utf8', maxBuffer: 40 * 1024 * 1024 });
let OLD_HTML = null, OLD_SW = null;
try {
  try { OLD_HTML = gitShow(OLD_SHA, 'index.html'); }
  catch (e) {
    execFileSync('git', ['fetch', '--depth=1', 'origin', OLD_SHA], { cwd: '..', stdio: 'ignore' });
    OLD_HTML = gitShow(OLD_SHA, 'index.html');
  }
  OLD_SW = gitShow(OLD_SHA, 'sw.js');
} catch (e) { OLD_HTML = null; }
must(!!OLD_HTML && !!OLD_SW, 'Eski versiya (' + OLD_SHA.slice(0, 7) + ') olindi');
if (!OLD_HTML) { console.log('\n1 TA YIQILDI'); process.exit(1); }
must(/state = seed\(\); state\.groups=\[\]; save\(\);/.test(OLD_HTML),
     'Eski versiyaning boot kodi o‘z holida (avtomatik seed bor edi)');

/* ---- tashqi tarmoqqa bog'liq bo'lmasligi uchun: faqat MANZILLAR almashtiriladi.
       Boot va saqlash kodiga tegilmaydi (yuqoridagi tekshiruv shuni qo'riqlaydi). */
const offline = html => html
  .replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', './sb-stub.js')
  .replace('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', './rates-stub.json');

/* PHASE 03: yangi versiya UCH fayldan iborat — index.html,
   app.<hash>.js va app.<hash>.css. Hammasi birga ko'chiriladi,
   aks holda yangilanish yarim bo'lib qolardi. */
const APP_JS = readdirSync('..').find(f => /^app\.[0-9a-f]{10}\.js$/.test(f));
const APP_CSS = readdirSync('..').find(f => /^app\.[0-9a-f]{10}\.css$/.test(f));
must(!!APP_JS && !!APP_CSS, 'Yig‘ilgan fayllar topildi: ' + APP_JS + ', ' + APP_CSS);
const NEW_HTML = offline(readFileSync('../index.html', 'utf8'));
const NEW_JS = offline(readFileSync('../' + APP_JS, 'utf8'));
const NEW_CSS = readFileSync('../' + APP_CSS, 'utf8');
const NEW_SW = readFileSync('../sw.js', 'utf8');
const OLD_CACHE = (OLD_SW.match(/CACHE = '([^']+)'/) || [])[1];
const NEW_CACHE = (NEW_SW.match(/CACHE = '([^']+)'/) || [])[1];
must(!!OLD_CACHE && !!NEW_CACHE && OLD_CACHE !== NEW_CACHE,
     'Kesh nomi yangilandi: ' + OLD_CACHE + ' → ' + NEW_CACHE);

/* ---- o'z serverimiz: fayllarni yurish paytida almashtiramiz ---- */
const DIR = join(tmpdir(), 'birga-sw-' + process.pid);
rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });
[...readdirSync('..').filter(name=>/^locale-[A-Za-z-]+\.[a-f\d]{10}\.json$/.test(name)),
 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'allwallet-180.png', 'allwallet-192.png', 'allwallet-512.png', 'allwallet-maskable.png'].forEach(f => {
  if (existsSync('../' + f)) copyFileSync('../' + f, join(DIR, f));
});
writeFileSync(join(DIR, 'config.js'), 'window.BIRGA_CONFIG={supabaseUrl:"",supabaseAnonKey:""};');
writeFileSync(join(DIR, 'sb-stub.js'), 'window.supabase=undefined;');
writeFileSync(join(DIR, 'rates-stub.json'), '[]');
const serve = (html, sw, extra) => {
  writeFileSync(join(DIR, 'index.html'), html);
  writeFileSync(join(DIR, 'sw.js'), sw);
  Object.keys(extra || {}).forEach(f => writeFileSync(join(DIR, f), extra[f]));
};
/* eski versiya — bitta fayl, app.* yo'q */
serve(offline(OLD_HTML), OLD_SW);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript',
               '.json': 'application/json', '.webmanifest': 'application/manifest+json',
               '.png': 'image/png' };
const srv = createServer((req, res) => {
  let f = decodeURIComponent(req.url.split('?')[0]);
  if (f === '/' || f === '') f = '/index.html';
  const path = join(DIR, f.replace(/^\/+/, ''));
  if (f.indexOf('..') >= 0 || !existsSync(path)) { res.writeHead(404); return res.end(''); }
  res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'text/plain',
                       'Cache-Control': 'no-store, must-revalidate',
                       'Service-Worker-Allowed': '/' });
  res.end(readFileSync(path));
});
await new Promise(r => srv.listen(PORT, '127.0.0.1', r));

/* ---- ma'lumot: ID lar, qiymatlar va sozlamalar aniq ---- */
const DATA = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Dilshod' },
  accounts: [{ id: 'a-naqd', name: 'Naqd pul', opening: 1750000 },
             { id: 'a-karta', name: 'Plastik karta', opening: 3200000 }],
  categories: [{ id: 'c-oziq', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'c-oylik', name: 'Oylik', kind: 'income' }],
  transactions: [
    { id: 'tx-1', accountId: 'a-karta', categoryId: 'c-oylik', amount: 5400000, type: 'income', note: 'Oylik', date: '2026-11-03' },
    { id: 'tx-2', accountId: 'a-naqd', categoryId: 'c-oziq', amount: 238000, type: 'expense', note: 'Bozorlik', date: '2026-11-07' },
    { id: 'tx-3', accountId: 'a-naqd', categoryId: 'c-oziq', amount: 91500, type: 'expense', note: 'Non va sut', date: '2026-11-19' }
  ],
  budget: { monthly: 4000000 }, groups: [],
  items: [{ id: 'it-shakar', name: 'Shakar', unit: 'kg', min: 10, cat: 'Oziq-ovqat' }],
  stock: [{ id: 'sm-1', itemId: 'it-shakar', type: 'in', qty: 120, price: 11500, date: '2026-11-05', note: 'Birinchi partiya', party: 'Omad savdo', txId: null },
          { id: 'sm-2', itemId: 'it-shakar', type: 'out', qty: 45, price: 15000, date: '2026-11-12', note: '', party: 'Do‘kon', txId: null }],
  entryTx: { 'e-1': 'tx-2' },
  settings: { theme: 'dark', accent: 'indigo', lang: 'uz', repTab: 'cash', repPeriod: 'month', omborScope: 'local' }
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });   /* SW YOQILGAN */
const pg = await ctx.newPage();
const errs = [];
pg.on('pageerror', e => errs.push(String(e)));
/* Tashqi so'rovlar: shrift (fonts.googleapis) ilovada avvaldan bor va
   ma'lumot tashimaydi. Qolgan HAR QANDAY tashqi so'rov — xato. */
const FONTS = /^fonts\.(googleapis|gstatic)\.com$/;
const outside = [];
pg.on('request', r => {
  const h = new URL(r.url()).hostname;
  if (h !== '127.0.0.1' && h !== 'localhost' && !FONTS.test(h)) outside.push(r.url());
});

const dump = () => pg.evaluate(() => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
});
const caches = () => pg.evaluate(() => window.caches.keys());
const navTabs = () => pg.$$eval('.tab', e => e.map(x => x.textContent.trim()));

/* ================= 1. ESKI VERSIYA + SERVICE WORKER ================= */
await pg.goto(ORIGIN + '/index.html', { waitUntil: 'load' });
await pg.evaluate(() => navigator.serviceWorker.ready);
must(await pg.evaluate(() => !!navigator.serviceWorker.controller) ||
     (await pg.reload({ waitUntil: 'load' }), await pg.evaluate(() => !!navigator.serviceWorker.controller)),
     'Eski versiyada service worker ishga tushdi');
must((await navTabs()).length === 5, 'Eski versiya ishlayapti (5 bo‘limli menyu): ' + (await navTabs()).join(' '));

/* foydalanuvchi ma'lumoti + qulf + boshqa ilovaning keshi */
await pg.evaluate(async d => {
  localStorage.setItem('birga_v1', JSON.stringify(d));
  localStorage.setItem('birga_lock', JSON.stringify({ kind: 'pin', salt: 'xyz', hash: 'abc', len: 4 }));
  localStorage.setItem('birga_rates', JSON.stringify({ at: 1, usd: 12800 }));
  localStorage.setItem('birga_groups_cache_u1', JSON.stringify({ v: 1, uid: 'u1', groups: [] }));
  const c = await window.caches.open('boshqa-ilova-v1');       /* bir originda yashovchi BOSHQA ilova */
  await c.put('/begona.txt', new Response('tegilmasin'));
}, DATA);
/* qulf ilovani to'sib qo'ymasin — faqat saqlanishini tekshiramiz */
await pg.evaluate(() => localStorage.removeItem('birga_lock'));
await pg.evaluate(() => localStorage.setItem('birga_lock_saqlangan', '1'));
await pg.reload({ waitUntil: 'load' });
await pg.waitForTimeout(900);

const before = await dump();
const beforeHash = hash(JSON.parse(before['birga_v1']));
must(JSON.parse(before['birga_v1']).transactions.length === 3, 'Eski versiyada 3 ta amaliyot');
const cBefore = await caches();
must(cBefore.indexOf('boshqa-ilova-v1') >= 0, 'Boshqa ilovaning keshi yaratildi');
must(cBefore.indexOf(OLD_CACHE) >= 0, 'Eski Birga keshi bor: ' + OLD_CACHE);

/* ================= 2. HAQIQIY YANGILANISH (SW ORQALI) ================= */
const extra = {}; extra[APP_JS] = NEW_JS; extra[APP_CSS] = NEW_CSS;
serve(NEW_HTML, NEW_SW, extra);
await pg.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
await pg.waitForTimeout(600);
await pg.reload({ waitUntil: 'load' });
await pg.waitForTimeout(600);
await pg.reload({ waitUntil: 'load' });
await pg.waitForTimeout(1200);

const tabs = await navTabs();
must(tabs.length === 6 && /Hisobotlar/.test(tabs.join('|')),
     'Yangi versiya yuklandi (6 bo‘limli menyu): ' + tabs.join(' '));
must(await pg.evaluate(() => !!navigator.serviceWorker.controller),
     'Yangilanishdan keyin ham service worker boshqaruvda');

/* ---- ma'lumot bir baytga ham o'zgarmadi ---- */
const after = await dump();
must(after['birga_v1'] === before['birga_v1'], 'birga_v1 BAYT-BAYTIGACHA o‘zgarmadi');
must(hash(JSON.parse(after['birga_v1'])) === beforeHash, 'Canonical JSON hash bir xil: ' + beforeHash);
const A = JSON.parse(after['birga_v1']);
must(A.transactions.length === 3 && A.accounts.length === 2 && A.items.length === 1 && A.stock.length === 2,
     'Yozuvlar soni bir xil: ' + [A.transactions.length, A.accounts.length, A.items.length, A.stock.length].join('/'));
must(A.transactions.map(t => t.id).join(',') === 'tx-1,tx-2,tx-3', 'Amaliyot ID lari joyida');
must(A.transactions.map(t => t.amount).join(',') === '5400000,238000,91500', 'Summalar o‘zgarmadi');
must(A.accounts.map(a => a.id + ':' + a.opening).join(',') === 'a-naqd:1750000,a-karta:3200000',
     'Hisob qoldiqlari (ochilish) o‘zgarmadi');
must(A.stock.map(s => s.id + ':' + s.qty + '@' + s.price).join(',') === 'sm-1:120@11500,sm-2:45@15000',
     'Ombor harakatlari o‘zgarmadi');
must(A.budget.monthly === 4000000, 'Byudjet o‘zgarmadi');
must(A.settings.theme === 'dark' && A.settings.accent === 'indigo' && A.settings.repTab === 'cash',
     'Sozlamalar o‘zgarmadi');
must(A.entryTx && A.entryTx['e-1'] === 'tx-2', 'Guruh amaliyoti ↔ kassa bog‘lanishi joyida');
must(after['birga_rates'] === before['birga_rates'], 'Kurs keshi o‘zgarmadi');
must(after['birga_groups_cache_u1'] === before['birga_groups_cache_u1'], 'Guruh keshi o‘zgarmadi');
must(after['birga_lock_saqlangan'] === '1', 'Begona kalit ham joyida');
must(!after['birga_v1_broken'], 'Buzilgan nusxa yaratilmadi (ma‘lumot butun edi)');
must(Object.keys(after).length === Object.keys(before).length,
     'Yangi kalit QO‘SHILMADI: ' + Object.keys(before).length + ' → ' + Object.keys(after).length);

/* ---- keshlar: o'zining eskisini tozalaydi, begonasini saqlaydi ---- */
const cAfter = await caches();
must(cAfter.indexOf('boshqa-ilova-v1') >= 0,
     'BOSHQA ilovaning keshi o‘chmadi: ' + cAfter.join(', '));
must(await pg.evaluate(() => window.caches.open('boshqa-ilova-v1')
       .then(c => c.match('/begona.txt')).then(r => r ? r.text() : '')) === 'tegilmasin',
     'Begona keshdagi ma‘lumot ham joyida');
must(cAfter.indexOf(NEW_CACHE) >= 0, 'Yangi kesh yaratildi: ' + NEW_CACHE);
/* PHASE 03.3: eski `birga-` keshi BIRINCHI tozalashda O‘CHIRILMAYDI.
   600 ms da javob bermagan oyna (fonda, band yoki sekin telefon) o‘z
   `app.<hash>.js` ini keshdan oladi — darhol o‘chirsak u ishlamay
   qolardi. Kesh avval «da‘vosiz» deb belgilanadi (`birga-keep`) va
   faqat `GRACE` (3 kun) dan keyin o‘chadi. */
must(cAfter.indexOf(OLD_CACHE) >= 0,
     'Eski kesh «da‘vosiz» muddati ichida SAQLANDI: ' + OLD_CACHE);
must(cAfter.indexOf('birga-keep') >= 0, '«Da‘vosiz» belgilari keshi yaratildi');
const mark = await pg.evaluate(() => window.caches.open('birga-keep')
  .then(c => c.match('https://birga.invalid/keep.json'))
  .then(r => r ? r.json() : null));
must(!!mark && mark[OLD_CACHE.replace(/^birga-/, '')] > 0,
     'Eski kesh belgilandi: ' + JSON.stringify(mark));
/* Muddat o‘tgan holatni taqlid qilamiz — endi o‘chishi kerak */
await pg.evaluate(async o => {
  const c = await window.caches.open('birga-keep');
  const m = {}; m[o] = Date.now() - 4 * 24 * 3600 * 1000;
  await c.put('https://birga.invalid/keep.json',
              new Response(JSON.stringify(m), { headers: { 'content-type': 'application/json' } }));
}, OLD_CACHE.replace(/^birga-/, ''));
/* `update()` YETMAYDI: SW fayli bayt-baytigacha o‘sha bo‘lsa yangi
   SW o‘rnatilmaydi, `activate` ishlamaydi va `sweep()` chaqirilmaydi.
   Shuning uchun ro‘yxatdan chiqarib, qaytadan yuklaymiz. */
await pg.evaluate(async () => {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.map(r => r.unregister()));
});
await pg.reload({ waitUntil: 'load' });
await pg.waitForTimeout(1500);
await pg.evaluate(() => navigator.serviceWorker.ready);
await pg.waitForTimeout(900);
const cGrace = await caches();
must(cGrace.indexOf(OLD_CACHE) < 0,
     'Muddat o‘tgach eski kesh tozalandi: ' + cGrace.join(', '));
must(cGrace.indexOf('boshqa-ilova-v1') >= 0,
     'Boshqa ilovaning keshi o‘shanda ham o‘chmadi');

/* ---- ekranda ham o'sha raqamlar ---- */
await pg.click('[data-act="nav"][data-screen="tx"]'); await pg.waitForTimeout(400);
const txt = await pg.locator('#screen').textContent();
must(/Bozorlik/.test(txt) && /Non va sut/.test(txt), 'Amaliyotlar ekranda ko‘rinadi');
must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
must(outside.length === 0, 'Shriftdan boshqa tashqi so‘rov ketmadi'
     + (outside.length ? ': ' + outside[0] : ''));

/* ===== 3. YANGILANISH O'RTASIDA TARMOQ UZILSA (PHASE 03.5) ==========
 * Yangi HTML keldi, lekin uning `app.<hash>.js` fayli hali yo'q
 * (joylash yarim bo'ldi yoki tarmoq aynan shu payt uzildi). Bunda
 * ESKI, ISHLAYDIGAN versiya qolishi kerak — sahifa JS siz bo'm-bo'sh
 * ochilmasligi kerak.
 */
{
  const halfHtml = NEW_HTML
    .replace(/app\.[0-9a-f]{10}\.js/g, 'app.deadbeef00.js')
    .replace(/app\.[0-9a-f]{10}\.css/g, 'app.deadbeef00.css')
    .replace('birga-build" content="', 'birga-build" content="x');
  /* yangi SW ham O'Z (hali yo'q) fayllarini so'raydi — joylash yarim
     bo'lganda aynan shunday bo'ladi */
  const halfSw = NEW_SW
    .replace(/app\.[0-9a-f]{10}\.(js|css)/g, 'app.deadbeef00.$1')
    .replace(/const CACHE = '[^']*';/, "const CACHE = 'birga-deadbeef00';");
  serve(halfHtml, halfSw, {});                    /* app.deadbeef00.* YO'Q */
  await pg.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
  await pg.waitForTimeout(700);
  await pg.reload({ waitUntil: 'load' });
  await pg.waitForTimeout(1200);

  /* `.tabbar` HTML da statik turadi, ya'ni u JS ishlaganini KO'RSATMAYDI.
     Shuning uchun asosiy tekshiruv — ekran chizilganmi va build markeri
     qaysi versiyadan. */
  const screenLen = (await pg.locator('#screen').textContent()).length;
  must(screenLen > 100, 'Ekran bo‘sh qolmadi (' + screenLen + ' belgi) — '
       + 'ya‘ni ESKI, ISHLAYDIGAN versiya ochildi');
  must(await pg.evaluate(() => !!window.BIRGA_BUILD), 'Ilovaning JS i ishga tushdi');
  must(await pg.evaluate(() =>
         document.querySelector('meta[name="birga-build"]').content === window.BIRGA_BUILD),
       'HTML va JS bitta versiyadan (yarim yangilanish OCHILMADI)');
  must(await pg.evaluate(() => window.BIRGA_BUILD) !== 'deadbeef00',
       'Yarim versiya ishga tushmadi');
  const mid = await dump();
  must(mid['birga_v1'] === before['birga_v1'],
       'Yarim yangilanishda ham ma‘lumot BAYT-BAYTIGACHA o‘zgarmadi');
  must(hash(JSON.parse(mid['birga_v1'])) === beforeHash,
       'Canonical hash yarim yangilanishdan keyin ham bir xil: ' + beforeHash);

  /* tarmoq tuzaldi — fayllar keldi, endi yangilanish o'tadi */
  const full = {}; full['app.deadbeef00.js'] = NEW_JS; full['app.deadbeef00.css'] = NEW_CSS;
  serve(halfHtml, halfSw, full);
  await pg.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
  await pg.waitForTimeout(700);
  await pg.reload({ waitUntil: 'load' });
  await pg.waitForTimeout(1200);
  must((await navTabs()).length === 6, 'Fayllar kelgach yangilanish o‘tdi');
  const fin = await dump();
  must(fin['birga_v1'] === before['birga_v1'], 'Oxirida ham ma‘lumot o‘zgarmadi');
  must(hash(JSON.parse(fin['birga_v1'])) === beforeHash,
       'Yakuniy canonical hash ham bir xil: ' + beforeHash);
}

await ctx.close();
await b.close();
srv.close();
rmSync(DIR, { recursive: true, force: true });
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
