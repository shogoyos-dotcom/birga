import { chromium } from './browser.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';

/* ================= PHASE 03.1 — SERVICE WORKER TIKLANISHI ============
 * • `config.js` so'rovi yiqilsa HTML QAYTARILMAYDI;
 * • 404 va xato javob JS/CSS keshi sifatida saqlanmaydi;
 * • yangi SW faollashganda ESKI OCHIQ OYNA o'z fayllaridan
 *   foydalanishda davom etadi;
 * • yangilanishning har bosqichida tarmoq uzilishi sinovdan o'tadi.
 */
const PORT = Number(process.env.SW_PORT2 || 8182);
const ORIGIN = 'http://127.0.0.1:' + PORT;
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const APP_JS = readdirSync('..').find(f => /^app\.[0-9a-f]{10}\.js$/.test(f));
const APP_CSS = readdirSync('..').find(f => /^app\.[0-9a-f]{10}\.css$/.test(f));
const HASH = (APP_JS.match(/app\.([0-9a-f]{10})\.js/) || [])[1];
const offline = t => t
  .replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', './sb-stub.js')
  .replace('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', './rates-stub.json');
const HTML = offline(readFileSync('../index.html', 'utf8'));
const JS = offline(readFileSync('../' + APP_JS, 'utf8'));
const CSS = readFileSync('../' + APP_CSS, 'utf8');
const SW = readFileSync('../sw.js', 'utf8');
const B = 'bbbbbbbbbb';                        /* «yangi versiya» hash i */
const reb = t => t.split(HASH).join(B);

const DIR = join(tmpdir(), 'birga-sw2-' + process.pid);
rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });
[...readdirSync('..').filter(name=>/^locale-[A-Za-z-]+\.[a-f\d]{10}\.json$/.test(name)),
 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'allwallet-180.png', 'allwallet-192.png', 'allwallet-512.png', 'allwallet-maskable.png'].forEach(f => {
  if (existsSync('../' + f)) copyFileSync('../' + f, join(DIR, f));
});
writeFileSync(join(DIR, 'sb-stub.js'), 'window.supabase=undefined;');
writeFileSync(join(DIR, 'rates-stub.json'), '[]');
const putA = () => {
  writeFileSync(join(DIR, 'index.html'), HTML);
  writeFileSync(join(DIR, 'app.' + HASH + '.js'), JS);
  writeFileSync(join(DIR, 'app.' + HASH + '.css'), CSS);
  writeFileSync(join(DIR, 'sw.js'), SW);
  writeFileSync(join(DIR, 'config.js'), 'window.BIRGA_CONFIG={supabaseUrl:"",supabaseAnonKey:""};');
};
const putB = () => {
  writeFileSync(join(DIR, 'index.html'), reb(HTML));
  writeFileSync(join(DIR, 'app.' + B + '.js'), reb(JS));
  writeFileSync(join(DIR, 'app.' + B + '.css'), CSS);
  writeFileSync(join(DIR, 'sw.js'), reb(SW));
};
putA();

/* so'rovni ataylab yiqitish uchun */
const FAIL = {};          /* '/config.js' → 500 | 404 */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript',
               '.json': 'application/json', '.css': 'text/css',
               '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const hits = {};
const srv = createServer((req, res) => {
  let f = decodeURIComponent(req.url.split('?')[0]);
  if (f === '/' || f === '') f = '/index.html';
  hits[f] = (hits[f] || 0) + 1;
  if (FAIL[f]) { res.writeHead(FAIL[f]); return res.end(FAIL[f] === 404 ? 'yo‘q' : 'xato'); }
  const path = join(DIR, f.replace(/^\/+/, ''));
  if (f.indexOf('..') >= 0 || !existsSync(path)) { res.writeHead(404); return res.end(''); }
  res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'text/plain',
                       'Cache-Control': 'no-store', 'Service-Worker-Allowed': '/' });
  res.end(readFileSync(path));
});
await new Promise(r => srv.listen(PORT, '127.0.0.1', r));

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });   /* SW YOQILGAN */
const errs = [];
const A = await ctx.newPage();
A.on('pageerror', e => errs.push(String(e)));

/* ---------- 0. birinchi yuklanish ---------- */
await A.goto(ORIGIN + '/index.html', { waitUntil: 'load' });
await A.evaluate(() => navigator.serviceWorker.ready);
await A.reload({ waitUntil: 'load' });
await A.waitForTimeout(800);
must(await A.evaluate(() => !!navigator.serviceWorker.controller), 'Service worker boshqaruvda');
must(await A.evaluate(() => window.BIRGA_BUILD) === HASH, 'A versiyasi ishlayapti: ' + HASH);

/* ---------- 1. config.js YIQILSA — HTML QAYTARILMAYDI ---------- */
{
  FAIL['/config.js'] = 500;
  const got = await A.evaluate(o => fetch(o + '/config.js').then(r => r.text()), ORIGIN);
  must(!/<!doctype html|<html/i.test(got), 'config.js o‘rniga HTML QAYTARILMADI');
  must(/BIRGA_CONFIG|oflayn/.test(got), 'JavaScript qaytdi: ' + got.slice(0, 40).replace(/\s+/g, ' '));
  /* sahifa ham ochilaveradi */
  await A.reload({ waitUntil: 'load' });
  await A.waitForTimeout(900);
  must((await A.locator('#screen').textContent()).length > 50,
       'config.js yiqilganda ham ilova ochildi');
  must(await A.evaluate(() => typeof window.BIRGA_CONFIG) !== 'undefined',
       'Keshdagi config ishlatildi');
  delete FAIL['/config.js'];
}

/* ---------- 2. 404 JAVOB KESHLANMAYDI ---------- */
{
  FAIL['/app.' + B + '.css'] = 404;
  const first = await A.evaluate(a => fetch(a.o + '/app.' + a.n + '.css').then(r => r.status), { o: ORIGIN, n: B });
  must(first === 404, 'Birinchi so‘rov 404 qaytardi');
  putB();                                   /* endi fayl bor */
  delete FAIL['/app.' + B + '.css'];
  const second = await A.evaluate(a => fetch(a.o + '/app.' + a.n + '.css').then(r => r.status), { o: ORIGIN, n: B });
  must(second === 200, '404 KESHLANMADI — qayta so‘rovda haqiqiy fayl keldi');
  const body = await A.evaluate(a => fetch(a.o + '/app.' + a.n + '.css').then(r => r.text()), { o: ORIGIN, n: B });
  must(body.length > 500 && !/yo‘q/.test(body), 'Keshda xato javob emas, haqiqiy CSS turibdi');
}

/* ---------- 3. YANGI VERSIYA: ESKI OYNA ISHLASHDA DAVOM ETADI ---------- */
{
  putB();                                   /* B versiyasi joylandi */
  const C = await ctx.newPage();            /* yangi oyna — yangi SW ni faollashtiradi */
  C.on('pageerror', e => errs.push(String(e)));
  await C.goto(ORIGIN + '/index.html', { waitUntil: 'load' });
  await C.waitForTimeout(1200);
  await C.reload({ waitUntil: 'load' });
  await C.waitForTimeout(1200);
  must(await C.evaluate(() => window.BIRGA_BUILD) === B, 'Yangi oyna B versiyasida');

  /* eski oyna hamon A versiyasida va o'z fayllari KESHDA qoldi */
  must(await A.evaluate(() => window.BIRGA_BUILD) === HASH, 'Eski oyna hamon A versiyasida');
  const keys = await A.evaluate(() => caches.keys());
  must(keys.indexOf('birga-' + HASH) >= 0,
       'ESKI oynaning keshi O‘CHIRILMADI: ' + keys.join(', '));
  /* server endi eski faylni bermaydi — kesh yagona manba */
  FAIL['/app.' + HASH + '.js'] = 404;
  const st = await A.evaluate(a => fetch(a.o + '/app.' + a.h + '.js').then(r => r.status).catch(() => 0), { o: ORIGIN, h: HASH });
  must(st === 200, 'Eski oyna o‘z JS ini keshdan oldi (server 404 bo‘lsa ham)');
  delete FAIL['/app.' + HASH + '.js'];

  /* eski oyna ishlayveradi */
  await A.click('[data-act="nav"][data-screen="reports"]');
  await A.waitForTimeout(500);
  must((await A.locator('#screen').textContent()).length > 50, 'Eski oyna hamon ishlayapti');
  await C.close();
}

/* ---------- 4. HTML YIQILSA — KESHDAGI ISHLAYDIGAN NUSXA ---------- */
{
  FAIL['/index.html'] = 500;
  await A.reload({ waitUntil: 'load' });
  await A.waitForTimeout(1000);
  must((await A.locator('#screen').textContent()).length > 50,
       'HTML yiqilganda keshdagi ishlaydigan nusxa ochildi');
  must(!!(await A.evaluate(() => window.BIRGA_BUILD)), 'JS ham yuklandi');
  delete FAIL['/index.html'];
}

/* ---------- 4b. ESKI KESHDAGI BOSHQA SAHIFA BERILMAYDI (03.3) ----------
 * `caches.match(req)` HAMMA keshni qaraydi va BIRINCHI topilganini
 * beradi. «Da'vosiz» muddati (GRACE) qo'shilgandan keyin eski kesh
 * joyida qoladi, ya'ni zaxira yo'l eski — hatto PHASE 03 dan oldingi
 * — sahifani qaytarib qo'yishi mumkin edi (`39-sw-yangilanish.mjs`
 * shuni ushladi). Endi qobiq `cachedShell()` orqali tanlanadi: joriy
 * kesh birinchi, va kesh faqat O'Z `app.<hash>.js` fayllari ham shu
 * keshda bo'lsa yaroqli.
 */
{
  /* Qo'shilish tartibida ENG BIRINCHI bo'ladigan keshka soxta sahifa
     qo'yamiz — eski `caches.match()` aynan shuni qaytarardi. */
  await A.evaluate(async o => {
    const c = await caches.open('birga-juda-eski');
    const html = '<!doctype html><html><head>'
      + '<meta name="birga-build" content="eskieskies">'
      + '</head><body><div id="screen">ESKI SAHIFA — BERILMASIN</div>'
      + '<script src="./app.yoqyoqyoq0.js"><\/script></body></html>';
    await c.put(o + '/index.html',
                new Response(html, { headers: { 'content-type': 'text/html' } }));
  }, ORIGIN);
  must((await A.evaluate(() => caches.keys())).indexOf('birga-juda-eski') >= 0,
       'Soxta eski kesh qo‘yildi');

  FAIL['/index.html'] = 500;
  await A.reload({ waitUntil: 'load' });
  await A.waitForTimeout(1200);
  must(!/ESKI SAHIFA/.test(await A.locator('#screen').textContent()),
       'Eski keshdagi (to‘liqsiz) sahifa BERILMADI');
  const bld = await A.evaluate(() => window.BIRGA_BUILD);
  must(!!bld && bld !== 'eskieskies', 'Ishlaydigan versiya ochildi: ' + bld);
  must(await A.evaluate(() => {
    const m = document.querySelector('meta[name="birga-build"]');
    return !!m && m.content === window.BIRGA_BUILD;
  }), 'HTML va JS bitta versiyadan');
  delete FAIL['/index.html'];
  await A.evaluate(() => caches.delete('birga-juda-eski'));
}

/* ---------- 5. SW FAYLINING O'ZI YIQILSA ---------- */
{
  FAIL['/sw.js'] = 500;
  await A.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}));
  await A.waitForTimeout(700);
  await A.reload({ waitUntil: 'load' });
  await A.waitForTimeout(900);
  must(await A.evaluate(() => !!navigator.serviceWorker.controller),
       'SW yangilanishi yiqilsa ham eskisi boshqaruvda qoldi');
  must((await A.locator('#screen').textContent()).length > 50, 'Ilova ishlayapti');
  delete FAIL['/sw.js'];
}

must(errs.filter(e => !/supabase|Failed to fetch/i.test(e)).length === 0,
     'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 120) : ''));

await ctx.close();
await b.close();
srv.close();
rmSync(DIR, { recursive: true, force: true });
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
