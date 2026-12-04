import { chromium } from './browser.mjs';

/* ================= PHASE 03.1 — SINXRONIZATSIYA QAT'IY ================
 * • ichki massivlar ham tekshiriladi: to'liqsiz javob ISHONCHLI keshni
 *   almashtirmaydi;
 * • hisobot noto'liq ma'lumotdan hisoblangani ochiq aytiladi;
 * • birinchi autentifikatsiyada BOSHQA hisobning guruhlari ko'rinmaydi
 *   (lekin diskdan O'CHIRILMAYDI);
 * • sessiya vaqtincha o'qilmasa, internet tiklanishi bilan qayta
 *   urinib ko'riladi va yangi anonim hisob ochilmaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const nb = s => s.replace(/ /g, ' ');

const ym = new Date().toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');
const GOOD = [{
  id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true }],
  entries: [{ id: 'e1', type: 'expense', title: 'Kanselyariya', amount: 480000,
              paid_by: 'm1', occurred_on: dd(10), splits: [] }],
  settlements: [], stock_items: [], stock_moves: [], group_notes: []
}];
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 500000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [],
  entryTx: {}, settings: {}
};

const b = await chromium.launch();
const errs = [];
const mk = async (cfg, seed) => {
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
    window.__SB = Object.assign({ rows: [], uid: 'u1', noSession: false, calls: 0, anon: 0 }, c);
    const M = window.__SB;
    const sess = () => (M.noSession ? null : { user: { id: M.uid, email: null } });
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => { M.anon++; return Promise.resolve({ data: { session: sess() }, error: null }); },
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: () => { M.calls++; return Promise.resolve({ error: null, data: M.rows }); },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, cfg);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), seed || SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1200);
  return { ctx, pg };
};

/* ===== 1. ICHKI MASSIV TO'LIQ EMAS — KESH JOYIDA QOLADI ===== */
{
  const { ctx, pg } = await mk({ rows: JSON.parse(JSON.stringify(GOOD)) });
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(500);
  let t = nb(await pg.locator('#screen').textContent());
  must(/480 000/.test(t), 'Avval to‘g‘ri javob keldi: 480 000');

  /* `entries` massiv emas — to'liqsiz javob */
  await pg.evaluate(() => { window.__SB.rows[0].entries = null; });
  await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(800);
  t = nb(await pg.locator('#screen').textContent());
  must(/480 000/.test(t), 'TO‘LIQSIZ javob keshni almashtirmadi (480 000 joyida)');
  must(/Sinxron xatosi|to‘liqsiz/i.test(t), 'Holat «xato» deb ko‘rsatildi');

  /* hisobotda ham ogohlantirish bo'lishi kerak */
  await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(600);
  const r = nb(await pg.locator('#screen').textContent());
  must(/YAKUNIY emas|aloqa yo‘q/i.test(r),
       'Hisobot noto‘liq ma‘lumotdan ekani aytildi');

  /* javob tuzalsa — hammasi joyiga qaytadi */
  await pg.evaluate(() => { window.__SB.rows[0].entries =
    [{ id: 'e1', type: 'expense', title: 'Kanselyariya', amount: 480000,
       paid_by: 'm1', occurred_on: '2026-12-10', splits: [] }]; });
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(300);
  await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(800);
  t = nb(await pg.locator('#screen').textContent());
  must(!/YAKUNIY emas/.test(t) && /480 000/.test(t), 'Javob tuzalgach ogohlantirish ketdi');
  await ctx.close();
}

/* ===== 2. BIRINCHI AUTENTIFIKATSIYA: BEGONA GURUHLAR KO'RINMAYDI ===== */
{
  /* diskda — egasi noma'lum guruh (boshqa hisobdan qolgan) */
  const withGroups = JSON.parse(JSON.stringify(SEED));
  withGroups.groups = [{ id: 'gX', name: 'Begona guruh', currency: 'UZS',
    members: [{ id: 'mX', name: 'Kimdir', user_id: 'boshqa', role: 'owner', can_stock: true }],
    expenses: [{ id: 'eX', type: 'expense', title: 'Begona xarajat', amount: 777000,
                 paidBy: 'mX', date: dd(9), splits: [] }],
    settlements: [], items: [], stock: [], notes: [] }];
  const { ctx, pg } = await mk({ rows: [] }, withGroups);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(600);
  const t = nb(await pg.locator('#screen').textContent());
  must(!/Begona guruh/.test(t), 'Boshqa hisobning guruhi KO‘RSATILMADI');
  must(!/777 000/.test(t), 'Uning summasi ham ko‘rinmadi');
  must(/saqlanib turibdi/.test(t), 'Lekin «saqlanib turibdi» deb aytildi');

  /* diskda esa O'CHIRILMAGAN — hatto yangi amaliyot saqlangandan keyin ham */
  await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(300);
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 5000 });
  await pg.fill('#modal input[name="amount"]', '12000');
  await pg.click('#modal button[type="submit"]');
  await pg.waitForTimeout(600);
  const disk = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  must((disk.groups || []).length === 1 && disk.groups[0].id === 'gX',
       'Diskdagi begona guruh O‘CHIRILMADI');
  must((disk.transactions || []).length === 1, 'Yangi amaliyot esa saqlandi');
  await ctx.close();
}

/* ===== 3. SESSIYA VAQTINCHA O'QILMADI ===== */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  await pg.addInitScript(rows => {
    window.__SB = { rows: rows, uid: 'u1', noSession: true, anon: 0, calls: 0 };
    const M = window.__SB;
    const sess = () => (M.noSession ? null : { user: { id: M.uid, email: null } });
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => { M.anon++; return Promise.resolve({ data: { session: sess() }, error: null }); },
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: () => { M.calls++; return Promise.resolve({ error: null, data: M.rows }); },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, JSON.parse(JSON.stringify(GOOD)));
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => {
    localStorage.setItem('birga_v1', JSON.stringify(s));
    localStorage.setItem('sb-testref-auth-token', '{"access_token":"x"}');
  }, SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1200);
  must(await pg.evaluate(() => window.__SB.anon) === 0,
       'Token yotgan holda YANGI ANONIM HISOB ochilmadi');
  must(await pg.evaluate(() => window.__SB.calls) === 0, 'Guruhlar ham so‘ralmadi');
  must(await pg.evaluate(() => !!localStorage.getItem('sb-testref-auth-token')),
       'Qurilmadagi token O‘CHIRILMADI');

  /* internet tiklandi — sessiya endi o'qiladi */
  await pg.evaluate(() => { window.__SB.noSession = false; window.dispatchEvent(new Event('online')); });
  await pg.waitForTimeout(900);
  must(await pg.evaluate(() => window.__SB.calls) > 0,
       'Internet tiklanishi bilan sessiya QAYTA tekshirildi va guruhlar o‘qildi');
  must(await pg.evaluate(() => window.__SB.anon) === 0, 'Baribir yangi hisob ochilmadi');
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(500);
  must(/480 000/.test(nb(await pg.locator('#screen').textContent())),
       'Guruh ma‘lumoti ekranga chiqdi');
  await ctx.close();
}

must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 140) : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
