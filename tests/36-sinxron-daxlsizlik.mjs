import { chromium } from './browser.mjs';

/* PHASE 01.3 — SINXRONIZATSIYA XAVFSIZLIGI.
 * Eski foydalanuvchining kechikkan javobi, foydalanuvchi kesimidagi
 * keshlar, xato/tarmoq uzilishida keshning saqlanishi va yangilanish
 * paytida yangi anonim hisob OCHILMASLIGI.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();

/* PostgREST so'ralgan hamma bog'langan jadvalni MASSIV bo'lib
   qaytaradi (bo'sh bo'lsa ham). PHASE 03.3 dan beri ilova shuni
   TALAB qiladi: majburiy massiv yo'q bo'lsa javob «to'liqsiz»
   deb hisoblanadi va kesh joyida qoladi (`59-barqarorlik-03-3.mjs`
   ▸ 3). Shuning uchun dublyor ham to'liq shakl beradi. */
const G = (id, name) => ({ id, name, currency: 'UZS', created_by: 'x',
  members: [], entries: [], settlements: [],
  stock_items: [], stock_moves: [], group_notes: [] });

const mkPage = async (cfg) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load|TEST-|row-level/i.test(m.text())) console.log('   (console) ' + m.text()); });
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  /* har yuklanishda bir xil boshlang'ich holat — reload ham uni yo'qotmaydi */
  await pg.addInitScript(c => {
    window.__SB = Object.assign({ uid: 'u1', delay: 0, err: null, byUid: {},
                                  anon: 0, calls: 0, sessionNull: false }, c);
    const M = window.__SB;
    const sess = () => (M.sessionNull ? null : { user: { id: M.uid, email: null } });
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => { M.anon++; M.uid = 'anon-' + M.anon;
            return Promise.resolve({ data: { session: { user: { id: M.uid } } }, error: null }); },
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: function () {
            const uid = M.uid, wait = M.delay; M.calls++;
            return new Promise(res => setTimeout(() => {
              if (M.err) return res({ error: { message: M.err }, data: null });
              res({ error: null, data: (M.byUid[uid] || []) });
            }, wait));
          },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, cfg);
  return { ctx, pg };
};

/* ================= 1. KECHIKKAN JAVOB YANGI HOLATNI ALMASHTIRMAYDI ================= */
{
  const { pg } = await mkPage({ uid: 'u1', byUid: { u1: [G('ga', 'Birinchi hisob guruhi')], u2: [G('gb', 'Ikkinchi hisob guruhi')] } });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
    accounts: [], categories: [], transactions: [], budget: { monthly: 0 },
    groups: [], items: [], stock: []
  })));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  must(/Birinchi hisob guruhi/.test(await pg.locator('#screen').textContent()), 'u1 guruhlari yuklandi');

  // u1 ning so'rovi KECHIKADI, shu orada u2 ga o'tamiz
  await pg.evaluate(() => { window.__SB.delay = 1200; });
  await pg.click('[data-act="cloud-refresh"]');
  await pg.waitForTimeout(100);
  await pg.evaluate(() => {
    window.__SB.delay = 0;
    window.__SB.uid = 'u2';
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'ikki@example.test' } });
  });
  await pg.waitForTimeout(600);
  must(/Ikkinchi hisob guruhi/.test(await pg.locator('#screen').textContent()), 'u2 guruhlari ko‘rindi');
  await pg.waitForTimeout(1400);   // u1 ning kechikkan javobi shu orada keladi
  const t = await pg.locator('#screen').textContent();
  must(/Ikkinchi hisob guruhi/.test(t),
       'Kechikkan javob kelgach ham u2 guruhlari joyida');
  must(!/Birinchi hisob guruhi/.test(t),
       'ESKI foydalanuvchining kechikkan javobi yangi holatni ALMASHTIRMADI');

  // kesh foydalanuvchi kesimida
  const keys = await pg.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('birga_groups_cache') === 0).sort());
  must(keys.indexOf('birga_groups_cache_u1') >= 0 && keys.indexOf('birga_groups_cache_u2') >= 0,
       'Har foydalanuvchining keshi alohida kalitda: ' + keys.join(', '));
  /* PHASE 01.4: kesh ichida egasining uid i ham yoziladi — {v,uid,groups} */
  const c1 = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_groups_cache_u1')).groups[0].name);
  const c2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_groups_cache_u2')).groups[0].name);
  const own = await pg.evaluate(() => [JSON.parse(localStorage.getItem('birga_groups_cache_u1')).uid,
                                       JSON.parse(localStorage.getItem('birga_groups_cache_u2')).uid].join(','));
  must(own === 'u1,u2', 'Keshda egasining uid i yozilgan: ' + own);
  must(c1 === 'Birinchi hisob guruhi' && c2 === 'Ikkinchi hisob guruhi', 'Keshlar aralashmagan');
  await pg.context().close();
}

/* ================= 2. XATO VA TARMOQ UZILISHI KESHNI YO'QOTMAYDI ================= */
{
  const { pg, ctx } = await mkPage({ uid: 'u1', byUid: { u1: [G('gx', 'Muhim guruh')] } });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' }, accounts: [], categories: [],
    transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: []
  })));
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(900);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  must(/Muhim guruh/.test(await pg.locator('#screen').textContent()), 'Guruh yuklandi');
  const cacheBefore = await pg.evaluate(() => localStorage.getItem('birga_groups_cache_u1'));

  await pg.evaluate(() => { window.__SB.err = 'new row violates row-level security policy'; });
  await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(700);
  must(/Muhim guruh/.test(await pg.locator('#screen').textContent()),
       'RLS xatosidan keyin ham guruh ekranda qoldi');
  must(await pg.evaluate(() => localStorage.getItem('birga_groups_cache_u1')) === cacheBefore,
       'Xato keshni o‘zgartirmadi');

  await pg.evaluate(() => { window.__SB.err = null; });
  await ctx.setOffline(true);
  await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(300);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(500);
  must(/Muhim guruh/.test(await pg.locator('#screen').textContent()), 'Oflaynda ham guruh joyida');
  must(await pg.evaluate(() => localStorage.getItem('birga_groups_cache_u1')) === cacheBefore,
       'Oflaynda kesh o‘zgarmadi');
  await ctx.setOffline(false);

  await pg.context().close();
}

/* ================= 3. YANGILANISHDA YANGI ANONIM HISOB OCHILMAYDI ================= */
{
  const { pg } = await mkPage({ uid: 'u1', byUid: {}, sessionNull: true });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  // qurilmada Supabase tokeni YOTIBDI — sessiya vaqtincha o'qilmadi
  await pg.evaluate(() => {
    localStorage.setItem('sb-testproj-auth-token', JSON.stringify({ access_token: 'x', user: { id: 'u1' } }));
    localStorage.setItem('birga_v1', JSON.stringify({
      version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' }, accounts: [], categories: [],
      transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: []
    }));
    localStorage.setItem('birga_groups_cache_u1', JSON.stringify([{ id: 'gk', name: 'Keshdagi guruh', members: [], expenses: [], settlements: [] }]));
  });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1200);
  must(await pg.evaluate(() => window.__SB.anon) === 0,
       'Sessiya vaqtincha o‘qilmaganda YANGI ANONIM HISOB ochilmadi');
  must(await pg.evaluate(() => !!localStorage.getItem('sb-testproj-auth-token')),
       'Mavjud sessiya tokeni joyida qoldi');

  // sessiya yo'q va token ham yo'q — birinchi o'rnatish, anonim hisob o'rinli
  await pg.evaluate(() => { localStorage.removeItem('sb-testproj-auth-token'); });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1200);
  must(await pg.evaluate(() => window.__SB.anon) === 1,
       'Token umuman bo‘lmasa — birinchi o‘rnatish, anonim hisob ochiladi');
  await pg.context().close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
