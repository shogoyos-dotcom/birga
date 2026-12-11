/* PHASE 04.1 — «Tariflar va obuna» ekranining skrinshotlari.
 *
 *   npx http-server -p 8099 -s ..
 *   node shots-tarif.mjs
 *
 * Uch kenglik × ikki mavzu × ikki holat (Free va sinov faol).
 * MA'LUMOT — FAQAT TEST: ismlar, summalar va guruhlar o'ylab topilgan.
 */
import { chromium } from './browser.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
const WIDTHS = (process.env.WIDTHS || '320,390,460').split(',').map(Number);
const ROOT = join(process.cwd(), '..', 'screenshots', process.env.PHASE || 'phase04.1');
for (const d of ['yorug', 'qorongi', 'viewport']) mkdirSync(join(ROOT, d), { recursive: true });

const ym = new Date().toISOString().slice(0, 7);
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Demo foydalanuvchi' },
  accounts: [{ id: 'a', name: 'Naqd pul', opening: 4200000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a', categoryId: 'ce', amount: 240000,
                   type: 'expense', note: 'Bozor', date: ym + '-04' }],
  budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {}, settings: {}
};

const STUB = cfg => {
  window.__cfg = cfg;
  const row = () => ({
    tier: cfg.tier || 'free', state: cfg.state || 'free',
    paid_until: cfg.paid_until || null, verified: !!cfg.verified,
    auto_renew: !!cfg.auto_renew,
    trial_tier: cfg.trial_tier || null,
    trial_ends_at: cfg.trial_ends_at || null, trial_used: !!cfg.trial_used,
    now: new Date().toISOString()
  });
  /* PHASE 04.2: sinov email bog‘langan hisobni talab qiladi */
  const sess = () => ({ user: { id: 'u1', email: cfg.anon ? null : 'demo@example.com' } });
  window.supabase = { createClient: () => ({
    auth: { getSession: () => Promise.resolve({ data: { session: sess() } }),
            signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
            signOut: () => Promise.resolve({ error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel() {},
    rpc: fn => (fn === 'sub_state')
      ? Promise.resolve({ data: [row()], error: null })
      : Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.' + fn } }),
    from: () => ({ select: () => Promise.resolve({ error: null, data: [] }),
                   insert: () => Promise.resolve({ error: null, data: [] }),
                   update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }) })
  }) };
};

const b = await chromium.launch();
const open = async (w, cfg) => {
  const pg = await b.newPage({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await pg.route('**/config.js', r => r.fulfill({ contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={apiUrl:'https://test.supabase.co',anonKey:'test-key'};" }));
  await pg.addInitScript(STUB, cfg);
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1100);
  return pg;
};
const setTheme = async (pg, t) => {
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(350);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(400);
  const btn = pg.locator('[data-act="set-theme"][data-v="' + t + '"]');
  if (await btn.count()) { await btn.click(); await pg.waitForTimeout(400); }
};
const toPlans = async pg => {
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(300);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(350);
  await pg.click('[data-screen="plans"]');
  await pg.locator('.ptab').first().waitFor({ state: 'visible', timeout: 10000 });
  await pg.waitForTimeout(300);
};
const shot = async (pg, dir, name) => {
  await pg.evaluate(() => {
    document.querySelectorAll('.tabbar,.fab-wrap').forEach(e => { e.style.display = 'none'; });
  });
  await pg.waitForTimeout(150);
  await pg.screenshot({ path: join(ROOT, dir, name + '.png'), fullPage: true });
  await pg.evaluate(() => {
    document.querySelectorAll('.tabbar,.fab-wrap').forEach(e => { e.style.display = ''; });
  });
};

const TRIAL = { trial_used: true, trial_tier: 'premium', state: 'trial',
                trial_ends_at: new Date(Date.now() + 23 * 86400000).toISOString() };
/* PHASE 04.2: faol va bekor qilingan obuna */
const ACTIVE = { state: 'active', verified: true, tier: 'business', auto_renew: true,
                 paid_until: new Date(Date.now() + 19 * 86400000).toISOString() };
const CANCEL = { state: 'cancelled', verified: true, tier: 'premium', auto_renew: false,
                 paid_until: new Date(Date.now() + 11 * 86400000).toISOString() };
const STATES = [['01-tariflar-free', {}], ['02-tariflar-sinov', TRIAL],
                ['03-obuna-faol', ACTIVE], ['04-obuna-bekor', CANCEL]];

for (const w of WIDTHS) {
  for (const [name, cfg] of STATES) {
    for (const [theme, dir] of [['light', 'yorug'], ['dark', 'qorongi']]) {
      const pg = await open(w, cfg);
      await setTheme(pg, theme);
      await toPlans(pg);
      await shot(pg, dir, w + 'px-' + name);
      if (w === 390) {
        await pg.screenshot({ path: join(ROOT, 'viewport', w + 'px-' + name + '-' + dir + '.png') });
      }
      await pg.close();
    }
  }
  console.log(w + 'px — tayyor');
}
/* Sinovni boshlash oynasi */
const pg = await open(390, {});
await toPlans(pg);
await pg.click('[data-act="trial-start"][data-t="premium"]');
await pg.locator('#modal .sheet').waitFor({ state: 'visible', timeout: 10000 });
await pg.waitForTimeout(300);
await pg.screenshot({ path: join(ROOT, 'viewport', '390px-03-sinov-oynasi-yorug.png') });
await pg.close();

await b.close();
console.log('Skrinshotlar: screenshots/' + (process.env.PHASE || 'phase04.1') + '/');
