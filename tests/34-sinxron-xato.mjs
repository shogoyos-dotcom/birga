import { chromium } from './browser.mjs';

/* PHASE 01.2 REGRESSIYA — sinxronizatsiya holati haqiqiy bulut yo'lida.
 * Supabase mijozi o'rniga boshqariladigan dublyor qo'yiladi: shunda
 * loadGroups() ning HAQIQIY kodi ishlaydi va xato, parallel so'rov hamda
 * foydalanuvchi almashishi holatlarini tekshirish mumkin bo'ladi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load|TEST-|row-level security/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());
await pg.route('**/config.js', r => r.fulfill({
  contentType: 'application/javascript',
  body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
}));

await pg.addInitScript(() => {
  window.__SB = { err: null, delay: 0, uid: 'u1', calls: 0, inflight: 0, peak: 0 };
  const sess = () => ({ user: { id: window.__SB.uid, email: null } });
  window.supabase = {
    createClient: function () {
      return {
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: function () {
            const M = window.__SB;
            M.calls++; M.inflight++; M.peak = Math.max(M.peak, M.inflight);
            return new Promise(res => setTimeout(() => {
              M.inflight--;
              res(M.err ? { error: { message: M.err }, data: null } : { error: null, data: [] });
            }, M.delay));
          },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      };
    }
  };
});

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 100000 }], categories: [], transactions: [],
  budget: { monthly: 0 }, groups: [], items: [], stock: []
})));
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(1200);

const chip = () => pg.locator('.synced').first();
const txt = async () => (await chip().textContent()).trim();
const title = async () => (await chip().getAttribute('title')) || '';

// ================= 1. MUVAFFAQIYATLI ULANISH =================
must(await pg.evaluate(() => window.__SB.calls) > 0, 'Bulut so‘rovi haqiqatan yuborildi');
must(/Sinxron/.test(await txt()), 'Ulangach «Sinxron»: ' + await txt());
must(/Oxirgi sinxronizatsiya/.test(await title()), 'Oxirgi sinxronizatsiya vaqti yozilgan: ' + await title());
must(await pg.locator('.synced.on').count() === 1, 'Yashil holatda');

// ================= 2. HAQIQIY SUPABASE XATOSI =================
await pg.evaluate(() => { window.__SB.err = 'new row violates row-level security policy for table "groups"'; });
await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
must(await pg.locator('[data-act="cloud-refresh"]').count() === 1, 'Bulut ulangan — «Yangilash» tugmasi bor');
await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(700);
must(await txt() === 'Sinxron xatosi', 'Xatodan keyin «Sinxron xatosi»: ' + await txt());
must(/row-level security/.test(await title()), 'Supabase xabari tooltipda ko‘rinadi: ' + (await title()).slice(0, 60));
must(await pg.locator('.synced.bad').count() === 1, 'Qizil holatda');
must(!/Sinxron$/.test(await txt()), 'Xato turganda «Sinxron» deb yozilmaydi');
await pg.screenshot({ path: (process.argv[2] || '.') + '/x-xato.png' });

// ================= 3. TUZALISH =================
await pg.evaluate(() => { window.__SB.err = null; });
await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(700);
must(/Sinxron/.test(await txt()) && !/xato/i.test(await txt()), 'Xato ketgach yana «Sinxron»: ' + await txt());
must(await pg.locator('.synced.on').count() === 1, 'Yana yashil');

// ================= 4. PARALLEL SO'ROVLAR =================
await pg.evaluate(() => { window.__SB.delay = 700; window.__SB.peak = 0; });
await pg.click('[data-act="cloud-refresh"]');
await pg.click('[data-act="cloud-refresh"]');
await pg.waitForTimeout(250);
must(await txt() === 'Sinxronlanmoqda', 'So‘rov ketayotganda «Sinxronlanmoqda»: ' + await txt());
must(await pg.locator('.synced.busy').count() === 1, 'Sariq, pulsatsiyali holat');
await pg.waitForTimeout(1400);
/* PHASE 03.2 dan beri so'rovlar BIRLASHTIRILADI: bir vaqtda ikkita
   bir xil so'rov ketmaydi (server yuklamasi shu sababli kamaydi).
   Ikkala tugma bosilsa — biri uchadi, ikkinchisi uning tugashini
   kutib YANA BIR MARTA so'raydi, ya'ni yangi yozuv ham ko'rinadi.
   Avval bu satr `peak >= 2` ni talab qilardi; endi aynan teskarisi
   qo'riqlanadi. */
const peak = await pg.evaluate(() => window.__SB.peak);
must(peak === 1, 'Bir vaqtda BITTA so‘rov ketadi — parallel takror yo‘q (peak=' + peak + ')');
must(/Sinxron/.test(await txt()) && !/lanmoqda/.test(await txt()),
     'Parallel so‘rovdan keyin holat qotib qolmaydi: ' + await txt());

// parallel so'rovning biri xato bersa ham holat aniq bo'ladi
await pg.evaluate(() => { window.__SB.delay = 300; window.__SB.err = 'TEST-xato: timeout'; });
await pg.click('[data-act="cloud-refresh"]');
await pg.click('[data-act="cloud-refresh"]');
await pg.waitForTimeout(1200);
must(await txt() === 'Sinxron xatosi', 'Parallel so‘rovlar xato bersa — xato holati: ' + await txt());
await pg.evaluate(() => { window.__SB.err = null; window.__SB.delay = 0; });
await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(600);

// ================= 5. FOYDALANUVCHI ALMASHISHI =================
const before = await pg.evaluate(() => window.__SB.calls);
await pg.evaluate(() => {
  window.__SB.uid = 'u2';
  window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'demo@example.test' } });
});
await pg.waitForTimeout(800);
must(await pg.evaluate(() => window.__SB.calls) > before, 'Foydalanuvchi almashganda guruhlar qayta o‘qiladi');
must(/Sinxron/.test(await txt()), 'Yangi foydalanuvchida ham holat to‘g‘ri: ' + await txt());

// chiqib ketish — bulutsiz holatga qaytadi
await pg.evaluate(() => { window.__SBAUTH('SIGNED_OUT', null); });
await pg.waitForTimeout(600);
must(await txt() === 'Oflayn', 'Chiqilgach «Oflayn»: ' + await txt());
must(await pg.locator('[data-act="cloud-refresh"][data-scope="groups"] svg').count() === 1, 'Bulutsiz holatda ham guruh yangilash belgisi ko‘rinadi');
await pg.locator('[data-act="cloud-refresh"][data-scope="groups"]').click();
await pg.getByRole('status').filter({hasText:'Yangilanmadi'}).waitFor();
must(await pg.getByRole('status').filter({hasText:'Yangilanmadi'}).count() === 1, 'Bulutsiz yangilash muvaffaqiyat deb ko‘rsatilmaydi');

// ================= 6. TARMOQ UZILISHI BULUT BOR PAYTDA =================
await pg.evaluate(() => { window.__SBAUTH('SIGNED_IN', { user: { id: 'u1', email: null } }); });
await pg.waitForTimeout(600);
await pg.context().setOffline(true);
await pg.waitForTimeout(500);
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(400);
must(await txt() === 'Internet yo‘q', 'Bulut ulangan bo‘lsa ham tarmoqsiz «Internet yo‘q»: ' + await txt());
await pg.context().setOffline(false);
await pg.waitForTimeout(600);

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
