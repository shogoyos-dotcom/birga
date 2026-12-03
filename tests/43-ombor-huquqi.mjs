import { chromium } from './browser.mjs';

/* ================= PHASE 02 — OMBORNI KO'RISH HUQUQI =================
 * `members.can_stock` serverdan mijozgacha TO'G'RI yetib borishi va
 * ekranda aynan shunday ko'rinishi kerak. Avval bu maydon loadGroups()
 * da umuman o'qilmasdi — ya'ni ilova uni har doim «yo'q» deb bilardi.
 *
 * Serverdagi himoya `40-rls.mjs` da; bu yerda — mijoz tomoni.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const ym = new Date().toISOString().slice(0, 7);

/* serverdan keladigan guruh qatori (PostgREST ko'rinishida) */
const row = (role, canStock, withStock) => ({
  id: 'g1', name: 'Ish guruhi', currency: 'UZS', created_by: 'u9',
  members: [
    { id: 'm1', name: 'Men', user_id: 'u1', role: role, can_stock: canStock },
    { id: 'm2', name: 'Ega', user_id: 'u9', role: 'owner', can_stock: true },
    { id: 'm3', name: 'Ko‘ruvchi', user_id: 'u3', role: 'viewer', can_stock: false }
  ],
  entries: [{ id: 'e1', type: 'expense', title: 'Kechki ovqat', amount: 90000,
              occurred_on: ym + '-06', paid_by: 'm2', splits: [] }],
  settlements: [],
  stock_items: withStock ? [{ id: 'i1', name: 'Shakar', unit: 'kg', min_qty: 5, cat: 'Oziq-ovqat' }] : [],
  stock_moves: withStock ? [{ id: 's1', item_id: 'i1', type: 'in', qty: 100, price: 12000,
                              occurred_on: ym + '-05', note: '', party: 'Ta‘minotchi' }] : [],
  group_notes: []
});

const mk = async (role, canStock, withStock) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  await pg.addInitScript(cfg => {
    window.__SB = cfg;
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1', email: null } } } }),
          signInAnonymously: () => Promise.resolve({ data: { session: { user: { id: 'u1' } } }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: () => Promise.resolve({ error: null, data: [window.__SB.row] }),
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, { row: row(role, canStock, withStock) });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' }, accounts: [], categories: [],
    transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {},
    settings: { omborScope: 'g1' }       /* ombor profili — shu guruh */
  })));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1100);
  return { ctx, pg };
};

/* ================= 1. can_stock = false — ombor YOPIQ ================= */
{
  const { ctx, pg } = await mk('viewer', false, true);
  await pg.click('[data-act="nav"][data-screen="ombor"]'); await pg.waitForTimeout(600);
  const t = await pg.locator('#screen').textContent();
  must(!/Shakar/.test(t), 'can_stock=false: tovar nomi ko‘rinmaydi');
  must(/ko‘rsatilmagan|ruxsat|yopiq|bera oladi/i.test(t), 'can_stock=false: sabab yozilgan');
  must(await pg.locator('#fabwrap').isHidden(), 'can_stock=false: «+» tugmasi yashirilgan');
  await ctx.close();
}

/* ================= 2. can_stock = true — ombor OCHIQ ================= */
{
  const { ctx, pg } = await mk('viewer', true, true);
  await pg.click('[data-act="nav"][data-screen="ombor"]'); await pg.waitForTimeout(600);
  const t = await pg.locator('#screen').textContent();
  must(/Shakar/.test(t) || /1 200 000|Ombor/.test(t), 'can_stock=true: ombor ma‘lumoti ko‘rinadi');
  must(!/ruxsat berilmagan|ko‘rsatilmagan/i.test(t), 'can_stock=true: qulf ekrani yo‘q');
  await ctx.close();
}

/* ================= 3. editor — can_stock=false bo‘lsa ham ko‘radi ================= */
{
  const { ctx, pg } = await mk('editor', false, true);
  await pg.click('[data-act="nav"][data-screen="ombor"]'); await pg.waitForTimeout(600);
  const t = await pg.locator('#screen').textContent();
  must(/Shakar/.test(t) || /Ombor/.test(t), 'Tahrirlovchi omborni ko‘radi (can_stock shart emas)');
  must(!(await pg.locator('#fabwrap').isHidden()), 'Tahrirlovchida «+» tugmasi bor');
  await ctx.close();
}

/* ================= 4. a‘zolar ro‘yxatida holat yoziladi ================= */
{
  const { ctx, pg } = await mk('owner', true, true);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(450);
  const r = pg.locator('[data-act="open-group"], .row[data-act]').first();
  if (await r.count()) { await r.click(); await pg.waitForTimeout(500); }
  const tab = pg.locator('[data-act="gtab"][data-tab="balances"]').first();
  if (await tab.count()) { await tab.click(); await pg.waitForTimeout(450); }
  const t = await pg.locator('#screen').textContent();
  must(/ombor yopiq/.test(t), 'can_stock=false a‘zoda «ombor yopiq» yozuvi bor');
  must(/omborni ko‘radi|ombor yopiq/.test(t), 'Ega uchun a‘zoning ombor holati ko‘rinadi');
  await ctx.close();
}

/* ================= 5. server can_stock yubormasa — yopiq deb olinadi ====== */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  const noField = row('viewer', false, true);
  noField.members.forEach(m => { delete m.can_stock; });     /* eski server */
  await pg.addInitScript(cfg => {
    window.__SB = cfg;
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1', email: null } } } }),
          signInAnonymously: () => Promise.resolve({ data: { session: { user: { id: 'u1' } } }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({ select: () => Promise.resolve({ error: null, data: [window.__SB.row] }),
                       insert: () => Promise.resolve({ error: null, data: [] }),
                       update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }) })
      })
    };
  }, { row: noField });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' }, accounts: [], categories: [],
    transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {},
    settings: { omborScope: 'g1' }
  })));
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1100);
  await pg.click('[data-act="nav"][data-screen="ombor"]'); await pg.waitForTimeout(600);
  must(!/Shakar/.test(await pg.locator('#screen').textContent()),
       'Eski serverda (can_stock yo‘q) ko‘ruvchiga ombor YOPIQ — xavfsiz tomonga');
  await ctx.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
