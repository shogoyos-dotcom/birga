import { chromium } from './browser.mjs';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/* ================= PHASE 02 — ILOVA XAVFSIZLIGI (OWASP) =================
 * Saqlanadigan XSS (chek rasmi serverdan keladi), zararli taklif
 * havolasi, zararli JSON, CSP/SRI, maxfiy kalitlar, tokenlar.
 * Hammasi izolyatsiyalangan muhitda — production ga so'rov ketmaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
/* PHASE 03: ilova yig'iladi. Kod MANBADA, CSP va SRI esa yig'ilgan
   HTML da. Ikkalasini ham o'qiymiz. */
const SRC = readFileSync('../src/index.html', 'utf8');
const HTML = readFileSync('../index.html', 'utf8');
const APPJS = readFileSync(
  '../' + (readdirSync('..').find(f => /^app\.[0-9a-f]{10}\.js$/.test(f)) || 'yo-q'), 'utf8');

/* ================= 1. STATIK: kalitlar, CSP, SRI, token ================= */
{
  /* maxfiy kalit repoda bo'lmasin */
  /* So'zning o'zi emas, KALITNING O'ZI qidiriladi: hujjatda
     «service_role» deb yozish mumkin, kalitni qo'yish — yo'q. */
  const SECRET = [
    [/SUPABASE_SERVICE_ROLE[A-Z_]*\s*[=:]\s*['"`]?ey[A-Za-z0-9_-]{20,}/i, 'service_role kaliti'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'maxfiy kalit fayli'],
    [/\bsk-[A-Za-z0-9]{20,}/, 'API kaliti (sk-…)'],
    [/\bghp_[A-Za-z0-9]{20,}/, 'GitHub tokeni'],
    [/\bAKIA[0-9A-Z]{16}\b/, 'AWS kaliti']
  ];
  /* Har qanday JWT ni ochib, roli service_role emasligini tekshiramiz */
  const jwtRole = t => {
    const out = [];
    const re = /eyJ[A-Za-z0-9_-]{10,}\.([A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g;
    let m;
    while ((m = re.exec(t))) {
      try {
        const pl = JSON.parse(Buffer.from(m[1], 'base64').toString());
        if (pl && pl.role && pl.role !== 'anon') out.push(String(pl.role));
      } catch (e) {}
    }
    return out;
  };
  const skipDir = new Set(['.git', 'node_modules', 'screenshots', 'color_land', 'color_land_3d', 'logs', 'test-output']);
  const files = [];
  (function walk(d) {
    for (const f of readdirSync(d)) {
      if (skipDir.has(f)) continue;
      const p = join(d, f);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (f === '41-xavfsizlik.mjs') continue;                 /* qidiruv qolipining o'zi shu yerda */
      else if (st.size < 2 * 1024 * 1024 && /\.(html|js|mjs|json|sql|md|yml|yaml|webmanifest|sh|py)$/.test(f)) files.push(p);
    }
  })('..');
  const hits = [];
  for (const p of files) {
    const t = readFileSync(p, 'utf8');
    for (const [re, name] of SECRET) if (re.test(t)) hits.push(p + ' → ' + name);
    const roles = jwtRole(t);
    if (roles.length) hits.push(p + ' → JWT roli: ' + roles.join(','));
  }
  must(hits.length === 0, 'Repoda maxfiy kalit yo‘q (' + files.length + ' fayl tekshirildi)'
       + (hits.length ? ': ' + hits[0] : ''));

  /* anon kalit — bu OCHIQ kalit, bo'lishi normal; lekin roli anon bo'lsin */
  const cfg = readFileSync('../config.js', 'utf8');
  const jwt = (cfg.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/) || [])[0];
  let role = '';
  if (jwt) { try { role = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64').toString()).role; } catch (e) {} }
  must(role === 'anon', 'config.js dagi kalit roli «anon» (service_role emas): ' + role);

  /* CSP */
  const csp = (HTML.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  must(!!csp, 'Content-Security-Policy meta bor');
  must(/object-src 'none'/.test(csp), 'CSP: object-src none');
  must(/base-uri 'none'/.test(csp), 'CSP: base-uri none');
  must(/connect-src [^;]*supabase\.co/.test(csp) && !/connect-src [^;]*\*[^.]/.test(csp),
       'CSP: connect-src faqat kerakli manzillar');
  must(!/script-src[^;]*'unsafe-eval'/.test(csp), 'CSP: unsafe-eval YO‘Q');
  must(/frame-src 'none'/.test(csp), 'CSP: frame-src none');

  /* SRI */
  const sri = HTML.match(/cdn\.jsdelivr\.net[^>]*integrity="sha384-[A-Za-z0-9+/=]+"/s);
  must(!!sri, 'Tashqi kutubxonada SRI (integrity) bor');
  must(/supabase-js@2\.45\.4/.test(HTML), 'Kutubxona aniq versiyaga qotirilgan');

  /* token */
  const rt = APPJS.slice(APPJS.indexOf('function randToken()'), APPJS.indexOf('function randToken()') + 700);
  must(/getRandomValues/.test(rt), 'Taklif tokeni crypto.getRandomValues dan');

  /* eval yo'q */
  must(!/[^.\w]eval\s*\(/.test(APPJS.replace(/eval\(\) ishlatilmaydi/g, '')), 'Kodda eval() yo‘q');

  /* PHASE 03: yig'ilgan HTML da inline skript UMUMAN yo'q */
  const inlineScripts = (HTML.match(/<script(?![^>]*\bsrc=)[^>]*>\s*\S/g) || []).length;
  must(inlineScripts === 0, 'Yig‘ilgan HTML da inline skript yo‘q: ' + inlineScripts);
  must(/<script src="app\.[0-9a-f]{10}\.js"><\/script>/.test(HTML), 'JS versiyalangan faylda');
  must(/<link rel="stylesheet" href="app\.[0-9a-f]{10}\.css">/.test(HTML), 'CSS versiyalangan faylda');
  const hMeta = (HTML.match(/name="birga-build" content="([0-9a-f]{10})"/) || [])[1];
  const hJs = (APPJS.match(/window\.BIRGA_BUILD = '([0-9a-f]{10})'/) || [])[1];
  must(!!hMeta && hMeta === hJs, 'HTML va JS bitta versiyadan: ' + hMeta + ' / ' + hJs);
  must(!/script-src[^;]*'unsafe-inline'/.test(csp), "CSP script-src da 'unsafe-inline' YO‘Q");
  must(!/style-src[^;]*'unsafe-inline'/.test(csp), "CSP style-src da 'unsafe-inline' YO‘Q");
  must(!/\sstyle="/.test(HTML), 'Yig‘ilgan HTML da style="…" atributi yo‘q');
  must(!/\sstyle="/.test(APPJS), 'Yig‘ilgan JS da ham style="…" yo‘q (data-sv ga aylangan)');
  must(/function applyStyles\(/.test(SRC) && /style\.cssText/.test(SRC),
       'applyStyles() qiymatni CSSOM orqali qo‘yadi');
}

/* ================= 2. BRAUZER: saqlanadigan XSS ================= */
const ym = new Date().toISOString().slice(0, 7);
const EVIL = [
  ['atribut', 'x" onerror="window.__pwned=1" data-x="'],
  ['javascript', 'javascript:window.__pwned=1'],
  ['data-html', 'data:text/html;base64,PHNjcmlwdD53aW5kb3cuX19wd25lZD0xPC9zY3JpcHQ+'],
  ['svg', 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIG9ubG9hZD0id2luZG93Ll9fcHduZWQ9MSIvPg==']
];
const GOOD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const st = (receipt, gname, mname) => ({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd pul', opening: 1000000 }],
  categories: [{ id: 'c1', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a', categoryId: 'c1', amount: 50000, type: 'expense', note: '', date: ym + '-05' }],
  budget: { monthly: 0 },
  groups: [{
    id: 'g1', name: gname || 'Guruh', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: mname || 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Hamkor', role: 'editor', user_id: 'u2', can_stock: true }],
    expenses: [{ id: 'e1', title: 'Kechki ovqat', amount: 90000, date: ym + '-06', paidBy: 'me',
                 receipt: receipt,
                 splits: [{ memberId: 'me', share: 45000 }, { memberId: 'm2', share: 45000 }] }],
    settlements: [], items: [], stock: [], notes: []
  }],
  items: [], stock: [], entryTx: {}, settings: {}
});

const b = await chromium.launch();
const open = async (state) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), state);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(800);
  return { ctx, pg };
};

for (const [name, payload] of EVIL) {
  const { ctx, pg } = await open(st(payload));
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(350);
  await pg.click('[data-act="open-group"], .row[data-act]'); await pg.waitForTimeout(450);
  /* amaliyotlar tabi va amaliyotni ochish */
  const tab = pg.locator('[data-act="gtab"][data-t="entries"], [data-act="gtab"]').first();
  if (await tab.count()) { await tab.click(); await pg.waitForTimeout(350); }
  const row = pg.locator('[data-act="entry-view"]').first();
  if (await row.count()) { await row.click(); await pg.waitForTimeout(400); }
  const pwned = await pg.evaluate(() => !!window.__pwned);
  must(!pwned, 'XSS (' + name + '): kod ISHLAMADI');
  const bad = await pg.evaluate(p => {
    const imgs = Array.prototype.slice.call(document.querySelectorAll('img'));
    return imgs.filter(i => (i.getAttribute('src') || '').indexOf(p.slice(0, 12)) === 0).length;
  }, payload);
  must(bad === 0, 'XSS (' + name + '): zararli src umuman chizilmadi');
  must(!/onerror/i.test(await pg.locator('#screen').innerHTML()), 'XSS (' + name + '): HTML ga onerror tushmadi');
  await ctx.close();
}

/* to'g'ri rasm esa ko'rinadi */
{
  const { ctx, pg } = await open(st(GOOD));
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(350);
  await pg.click('[data-act="open-group"], .row[data-act]'); await pg.waitForTimeout(450);
  const row = pg.locator('[data-act="entry-view"]').first();
  if (await row.count()) { await row.click(); await pg.waitForTimeout(400); }
  must(await pg.locator('img[src^="data:image/png;base64,"]').count() > 0,
       'To‘g‘ri chek rasmi oldingidek ko‘rinadi');
  await ctx.close();
}

/* ================= 3. Nom va izohlardagi HTML ================= */
{
  const { ctx, pg } = await open(st(null, '<img src=x onerror="window.__pwned=1">Guruh', '<b>Men</b>'));
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(500);
  must(!(await pg.evaluate(() => !!window.__pwned)), 'Guruh nomidagi HTML ishlamadi');
  const txt = await pg.locator('#screen').textContent();
  must(/onerror/.test(txt), 'Guruh nomi MATN sifatida ko‘rsatildi');
  must(await pg.locator('#screen img[onerror], #screen img[src="x"]').count() === 0,
       'Guruh nomidan haqiqiy <img> yasalmadi');
  await pg.click('[data-act="open-group"], .row[data-act]'); await pg.waitForTimeout(450);
  must((await pg.locator('#screen').textContent()).indexOf('<b>Men</b>') >= 0,
       'A‘zo nomidagi teg ham MATN bo‘lib qoldi');
  await ctx.close();
}

/* ================= 4. Zararli taklif havolasi ================= */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const dialogs = [];
  pg.on('dialog', d => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  const bads = [
    '#invite=<img src=x onerror=window.__pwned=1>.tok',
    '#invite=11111111-1111-1111-1111-111111111111."><script>window.__pwned=1</script>',
    '#invite=javascript:alert(1).tok'
  ];
  let bi = 0;
  for (const h of bads) {
    /* har safar BOSHQA hujjat: aks holda brauzer faqat hash ni almashtiradi
       va sahifa qayta yuklanmaydi */
    await pg.goto(BASE + '/index.html?x=' + (++bi) + h, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(600);
    must(!(await pg.evaluate(() => !!window.__pwned)), 'Zararli taklif havolasi ishlamadi: ' + h.slice(0, 32));
    const shown = (await pg.locator('#screen').innerHTML())
                + (await pg.locator('#modal').innerHTML());
    // Remove only the exact static dashboard mark; any added attribute still fails.
    const withoutLogo = shown.replace('<img src="allwallet-192.png" width="30" height="30" alt="">', '');
    must(!/onerror=|<img|<script/i.test(withoutLogo), 'Havoladagi HTML sahifaga tushmadi');
    must(!/invite=/.test(await pg.evaluate(() => location.hash)), 'Havola manzildan tozalandi');
  }
  await ctx.close();
}

/* ================= 5. LocalStorage va tashqi so'rov ================= */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const out = [];
  pg.on('request', r => {
    const h = new URL(r.url()).hostname;
    if (h !== '127.0.0.1' && h !== 'localhost'
        && !/^fonts\.(googleapis|gstatic)\.com$/.test(h)
        && h !== 'cdn.jsdelivr.net') out.push(r.url());   /* kutubxona — testda baribir bloklangan */
  });
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), st(GOOD));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  const keys = await pg.evaluate(() => Object.keys(localStorage).sort());
  must(keys.every(k => /^birga_|^sb-/.test(k)), 'LocalStorage da faqat ilovaning kalitlari: ' + keys.join(', '));
  must(out.length === 0, 'Moliyaviy ma‘lumot tashqi servisga ketmaydi' + (out.length ? ': ' + out[0] : ''));
  await ctx.close();
}

/* ================= 6. QAT'IY CSP HAQIQATAN ISHLAYAPTIMI? ==============
 * PHASE 03 da JS alohida `app.<hash>.js` ga chiqdi va `script-src` dan
 * `'unsafe-inline'` olib tashlandi. Shu holatda ilova haqiqiy brauzerda
 * ishga tushishini va CSP buzilishi bo'lmasligini tekshiramiz.
 */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const viol = [];
  pg.on('console', m => { if (/Content Security Policy/i.test(m.text())) viol.push(m.text()); });
  pg.on('pageerror', e => viol.push('pageerror: ' + e.message));
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s2 => localStorage.setItem('birga_v1', JSON.stringify(s2)), st(GOOD));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1000);
  const tabs = await pg.$$eval('.tab', e => e.map(x => x.textContent.trim()));
  must(tabs.length === 6, 'Qat‘iy CSP bilan ilova ishga tushdi: ' + tabs.join(' '));
  must(!viol.some(v => /script-src/i.test(v)), 'script-src buzilishi yo‘q'
       + (viol.length ? ' | ' + viol[0].slice(0, 90) : ''));
  await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(600);
  must((await pg.locator('#screen').textContent()).length > 50, 'Hisobotlar ham chizildi');
  await pg.click('[data-act="nav"][data-screen="ombor"]'); await pg.waitForTimeout(500);
  must(!viol.length, 'Hech qanday CSP buzilishi yoki JS xatosi yo‘q'
       + (viol.length ? ': ' + viol[0].slice(0, 90) : ''));
  /* `style="…"` → `data-sv` → CSSOM: uslublar HAQIQATAN qo‘yilganmi? */
  await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(600);
  const left = await pg.locator('[data-sv]').count();
  must(left === 0, 'Ekranda qo‘llanmagan data-sv qolmadi: ' + left);
  const sv = await pg.evaluate(() => {
    var el = document.querySelector('#screen [style]');
    return el ? { css: el.getAttribute('style'), w: getComputedStyle(el).display } : null;
  });
  must(!!sv && sv.css.length > 3, 'Uslub inline style sifatida qo‘yildi: '
       + (sv ? sv.css.slice(0, 60) : 'yo‘q'));
  const styleAttrs = (SRC.match(/\sstyle="/g) || []).length;
  console.log('   (manbadagi style="…": ' + styleAttrs + ' ta — hammasi data-sv orqali CSSOM ga)');
  await ctx.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
