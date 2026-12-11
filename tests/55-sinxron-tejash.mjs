import { chromium } from './browser.mjs';

/* ============== PHASE 03.2 — SINXRON TEJAMKORLIGI =================
 * Avval ilova har 25 sekundda HAMMA guruh ma'lumotini qaytadan
 * yuklardi: o'lchovda bu bitta foydalanuvchiga ~720 KB javob, soatiga
 * ~100 MB (`tests/logs/phase03.2/yuklama-oldin.md`).
 *
 * Endi avval `sync_probe()` so'raladi — foydalanuvchi ko'radigan hamma
 * qatorning nazorat summasi. Summa o'zgarmagan bo'lsa to'liq sinxron
 * QILINMAYDI.
 *
 * Shu testning vazifasi — tejamkorlik MOLIYAVIY ANIQLIK evaziga
 * bo'lmaganini isbotlash:
 *   1) o'zgarmagan bo'lsa — so'rov yo'q;
 *   2) o'zgargan bo'lsa — DARHOL to'liq sinxron va yangi son ekranda;
 *   3) o'chirilgan yozuv ham shu yo'l bilan yo'qoladi;
 *   4) eski serverda (funksiya yo'q) — avvalgidek to'liq sinxron;
 *   5) tekshirgich xato bersa — jim o'tib ketilmaydi, to'liq sinxron;
 *   6) internet yo'q bo'lsa — so'rov umuman yuborilmaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const nb = s => String(s).replace(/ /g, ' ');

const ym = new Date().toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');
const grp = entries => [{
  id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true }],
  entries: entries, settlements: [], stock_items: [], stock_moves: [], group_notes: []
}];
const E1 = { id: 'e1', type: 'expense', title: 'Kanselyariya', amount: 480000,
             paid_by: 'm1', occurred_on: dd(10), splits: [] };
const E2 = { id: 'e2', type: 'expense', title: 'Kartridj', amount: 125000,
             paid_by: 'm1', occurred_on: dd(11), splits: [] };
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 500000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [],
  entryTx: {}, settings: {}
};

const b = await chromium.launch();
const errs = [];
const mk = async cfg => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  await pg.addInitScript(c => {
    window.__SB = Object.assign({
      rows: [], uid: 'u1', calls: 0, probes: 0,
      probe: 'HASH-1',          /* server qaytaradigan nazorat summasi */
      probeErr: null,           /* {message, code} — tekshirgich xatosi */
      noProbe: false            /* eski server: funksiya yo'q */
    }, c);
    const M = window.__SB;
    const sess = () => ({ user: { id: M.uid, email: null } });
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        rpc: (fn) => {
          if (fn !== 'sync_probe') return Promise.resolve({ error: null, data: null });
          M.probes++;
          if (M.noProbe) return Promise.resolve({
            data: null, error: { code: 'PGRST202', message: 'Could not find the function public.sync_probe' } });
          if (M.probeErr) return Promise.resolve({ data: null, error: M.probeErr });
          return Promise.resolve({ error: null, data: M.probe });
        },
        from: () => ({
          select: () => { M.calls++; return Promise.resolve({ error: null, data: M.rows }); },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, cfg);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1200);
  return { ctx, pg };
};
/* `visibilitychange` ilovada `syncIfChanged()` ni chaqiradi — ya'ni
   25 sekundni kutmasdan ayni shu yo'lni sinab ko'rsak bo'ladi. */
const tick = async pg => {
  /* DIQQAT: `document.hidden` — ALOHIDA xossa. Faqat
     `visibilityState` ni almashtirsa, ilovadagi `if(document.hidden)`
     qo'riqchisi ikkala hodisada ham o'tib ketadi va bitta «tick»
     ikki marta hisoblanadi (o'lchov yolg'on chiqadi). */
  await pg.evaluate(() => {
    const set = v => {
      Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
      Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    set('hidden'); set('visible');
  });
  await pg.waitForTimeout(500);
};
const stat = pg => pg.evaluate(() => window.__SB);
const screen = pg => pg.locator('#screen').textContent().then(nb);

/* ================= 1. O'ZGARMAGAN — SO'ROV YO'Q ================= */
const { ctx, pg } = await mk({ rows: grp([E1]), probe: 'HASH-1' });
await pg.click('[data-act="nav"][data-screen="groups"]');
await pg.waitForTimeout(400);
let txt = await screen(pg);
must(/Ofis/.test(txt), 'Guruh yuklandi');
must(/480 000/.test(txt), 'Guruh summasi ekranda: 480 000');

let s0 = await stat(pg);
must(s0.calls > 0, 'Boshida to‘liq sinxron bo‘ldi (' + s0.calls + ' ta so‘rov)');
must(s0.probes > 0, 'Nazorat summasi ham so‘raldi (' + s0.probes + ' ta)');

await tick(pg); await tick(pg); await tick(pg);
let s1 = await stat(pg);
must(s1.calls === s0.calls,
     'O‘ZGARMAGAN holatda uch marta tekshirildi, TO‘LIQ SINXRON BO‘LMADI ('
     + s0.calls + ' → ' + s1.calls + ')');
must(s1.probes >= s0.probes + 3, 'Tekshirgich esa har safar so‘raldi (' + s1.probes + ')');
must(/480 000/.test(await screen(pg)), 'Raqam o‘zgarmadi — ma‘lumot joyida');
must(/Sinxron/.test(await pg.locator('.synced').first().textContent()),
     'Holat «Sinxron» deb turadi (tekshirgich javob berdi)');

/* ================= 2. O'ZGARDI — DARHOL YUKLANADI ================= */
await pg.evaluate(e => { window.__SB.rows[0].entries.push(e); window.__SB.probe = 'HASH-2'; }, E2);
await tick(pg);
let s2 = await stat(pg);
must(s2.calls === s1.calls + 1, 'Summa o‘zgargach AYNAN BIR MARTA to‘liq sinxron bo‘ldi ('
     + s1.calls + ' → ' + s2.calls + ')');
txt = await screen(pg);
must(/605 000/.test(txt), 'Yangi jami ekranda: 605 000 (480 000 + 125 000)');
/* Avval shu yerda `... || true` turgan va u HAR QANDAY holatda
   o'tib ketardi — ya'ni hech narsani qo'riqlamasdi. Endi haqiqiy
   tekshiruv: guruh ekraniga kirib, YANGI amaliyotning o'zini
   ko'ramiz (jami emas, aynan qator). */
await pg.locator('#screen .row.tap').first().waitFor({ state: 'visible', timeout: 10000 });
await pg.click('#screen .row.tap');
await pg.locator('#screen [data-act="gtab"]').first().waitFor({ state: 'visible', timeout: 10000 });
const gtxt = nb(await pg.locator('#screen').textContent());
must(/Kartridj/.test(gtxt), 'Yangi amaliyot guruh ekranida ko‘rinadi');
must(/Kanselyariya/.test(gtxt), 'Eski amaliyot ham joyida');
must(/125 000/.test(gtxt), 'Yangi amaliyotning summasi to‘g‘ri: 125 000');
await pg.click('#tabbar [data-screen="groups"]');
await pg.locator('#screen .row.tap').first().waitFor({ state: 'visible', timeout: 10000 });

await tick(pg);
let s3 = await stat(pg);
must(s3.calls === s2.calls, 'Keyingi tekshiruvda yana yuklanmadi (summa endi mos)');

/* ================= 3. O'CHIRILGAN YOZUV ================= */
await pg.evaluate(() => { window.__SB.rows[0].entries.length = 1; window.__SB.probe = 'HASH-3'; });
await tick(pg);
txt = await screen(pg);
must(/480 000/.test(txt) && !/605 000/.test(txt),
     'O‘CHIRILGAN yozuv tekshirgich orqali sezildi: jami yana 480 000');
const sd = await stat(pg);
must(sd.calls === s3.calls + 1, 'O‘chirish ham AYNAN BITTA to‘liq sinxron chaqirdi ('
     + s3.calls + ' → ' + sd.calls + ')');

/* ================= 4. TEKSHIRGICH XATO BERDI ================= */
let s4 = await stat(pg);
await pg.evaluate(() => { window.__SB.probeErr = { code: '08006', message: 'network error' }; });
await tick(pg);
const se = await stat(pg);
must(se.calls === s4.calls + 1, 'Tekshirgich xato bersa — jim o‘tilmaydi, TO‘LIQ sinxron qilinadi ('
     + s4.calls + ' → ' + se.calls + ')');
await pg.evaluate(() => { window.__SB.probeErr = null; });

/* ================= 5. INTERNET YO'Q ================= */
let s5 = await stat(pg);
await ctx.setOffline(true);
await pg.evaluate(() => window.dispatchEvent(new Event('offline')));
await pg.waitForTimeout(200);
await pg.evaluate(() => {
  /* polling zaxira yo'li: internet yo'q bo'lsa so'rov yubormasligi kerak */
  if (typeof window.__pollTick === 'function') window.__pollTick();
});
await pg.waitForTimeout(400);
must((await stat(pg)).calls === s5.calls && (await stat(pg)).probes === s5.probes,
     'Internet yo‘q — na tekshirgich, na to‘liq sinxron so‘ralmadi');
must(/Internet yo‘q/.test(await pg.locator('.synced').first().textContent()),
     'Holat «Internet yo‘q» deb turadi');
await ctx.setOffline(false);
await pg.evaluate(() => window.dispatchEvent(new Event('online')));
await ctx.close();

/* ================= 6. ESKI SERVER (funksiya yo'q) ================= */
{
  const o = await mk({ rows: grp([E1]), noProbe: true });
  await o.pg.click('[data-act="nav"][data-screen="groups"]');
  await o.pg.waitForTimeout(400);
  must(/480 000/.test(await screen(o.pg)), 'Eski serverda ham guruh ko‘rinadi');
  const a = await stat(o.pg);
  await tick(o.pg); await tick(o.pg);
  const c = await stat(o.pg);
  must(c.calls === a.calls + 2,
       'Funksiya yo‘q — AVVALGIDEK to‘liq sinxron ishlaydi (' + a.calls + ' → ' + c.calls + ')');
  must(c.probes === a.probes,
       'Bir marta aniqlangach tekshirgich qayta so‘ralmaydi (' + c.probes + ')');
  await o.ctx.close();
}

await b.close();
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0] : ''));
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
