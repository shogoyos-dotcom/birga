import { chromium } from './browser.mjs';

/* ====== PHASE 03.3 — QOLGAN BARQARORLIK BANDLARI ==================
 * 1) YOZUV JURNALI DISKDA: boshqa oyna ham bizning tasdiqlanmagan
 *    yozuvimizni KO'RADI (avval `MY_WRITES` faqat xotirada edi va
 *    8 sekundlik soatga tayanardi);
 * 2) tasdiqlangach jurnaldan chiqadi (cheksiz o'smaydi);
 * 3) majburiy massiv `undefined` bo'lsa — sinxron RAD etiladi;
 * 4) o'qilmagan MOLIYAVIY qator ishonchli keshni ALMASHTIRMAYDI;
 * 5) hisob almashganda tekshirgich holati tozalanadi (yolg'on
 *    «o'zgarmagan» bo'lmaydi);
 * 6) guruhga kirish huquqi bekor qilinsa eski kesh orqali QAYTA
 *    KO'RINMAYDI.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const nb = s => String(s).replace(/ /g, ' ');

const ym = new Date().toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');
const tx = (id, amount, note) => ({ id, accountId: 'a', categoryId: 'ce', amount,
                                    type: 'expense', note, date: dd(5) });
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [tx('t1', 11000, 'Birinchi')], budget: { monthly: 0 },
  groups: [], items: [], stock: [], entryTx: {}, settings: {}
};

const b = await chromium.launch();
const errs = [];

/* ============ 1–2. YOZUV JURNALI ============ */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const open = async () => {
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(String(e)));
    pg.on('dialog', d => d.accept().catch(() => {}));
    await pg.route('**/supabase*.js', r => r.abort());
    await pg.route('**/cbu.uz/**', r => r.abort());
    await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(500);
    return pg;
  };
  const addTx = async (pg, amount, note) => {
    await pg.click('#fab');
    await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 10000 });
    await pg.fill('#modal input[name="amount"]', String(amount));
    await pg.fill('#modal input[name="note"]', note);
    await pg.click('#modal button[type="submit"]');
    await pg.waitForTimeout(400);
  };
  const jrn = pg => pg.evaluate(() => {
    try { return JSON.parse(localStorage.getItem('birga_v1_j') || 'null'); } catch (e) { return null; }
  });
  const notes = s => ((s && s.transactions) || []).map(t => t.note).sort().join(',');
  const disk = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));

  const A = await open();
  await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(500);
  const B = await open();
  await A.waitForTimeout(200);

  await addTx(A, 21000, 'A dan');
  const j1 = await jrn(A);
  const tabs = j1 ? Object.keys(j1) : [];
  must(tabs.length === 1, 'Jurnalda aynan bitta oyna bo‘limi bor: ' + JSON.stringify(tabs));
  const rows1 = j1 ? j1[tabs[0]].rows : {};
  must(Object.keys(rows1).length >= 1, 'Yangi yozuv jurnalga tushdi: ' + JSON.stringify(Object.keys(rows1)));

  /* BOSHQA OYNA ham ko'radi — avval bu mumkin emas edi */
  const seenByB = await B.evaluate(() => {
    try { return Object.keys(JSON.parse(localStorage.getItem('birga_v1_j')) || {}).length; }
    catch (e) { return 0; }
  });
  must(seenByB === 1, 'BOSHQA oyna ham jurnalni DISKDAN ko‘radi (' + seenByB + ')');

  /* B eski nusxasini yozadi — A ning yozuvi QAYTARILADI */
  await addTx(B, 22000, 'B dan');
  await A.waitForTimeout(500);
  const s2 = await disk(B);
  must(notes(s2) === 'A dan,B dan,Birinchi',
       'Ikki oyna yozdi — ikkalasi ham saqlandi: ' + notes(s2));

  /* tasdiqlangach jurnal tozalanadi */
  await addTx(A, 23000, 'A yana');
  await A.waitForTimeout(600);
  await addTx(B, 24000, 'B yana');
  await A.waitForTimeout(800);
  const s3 = await disk(A);
  must(notes(s3) === 'A dan,A yana,B dan,B yana,Birinchi',
       'To‘rtta yozuv ham joyida: ' + notes(s3));
  const j2 = await jrn(A);
  const total = j2 ? Object.keys(j2).reduce((n, k) => n + Object.keys(j2[k].rows || {}).length, 0) : 0;
  must(total <= 2, 'Jurnal cheksiz o‘smaydi — tasdiqlanganlar chiqadi (qoldi: ' + total + ')');
  await ctx.close();
}

/* ============ 3–6. SERVER JAVOBI VA HISOB ============ */
const G = [{
  id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true }],
  entries: [{ id: 'e1', type: 'expense', title: 'Kanselyariya', amount: 480000,
              paid_by: 'm1', occurred_on: dd(10), splits: [] },
            { id: 'e2', type: 'expense', title: 'Kartridj', amount: 125000,
              paid_by: 'm1', occurred_on: dd(11), splits: [] }],
  settlements: [], stock_items: [], stock_moves: [], group_notes: []
}];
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
    window.__SB = Object.assign({ rows: [], uid: 'u1', calls: 0, revs: 0,
                                  rev: {}, noRpc: false }, c);
    /* Dublyorning holati QAYTA YUKLANGANDAN KEYIN ham saqlanishi
       uchun `localStorage` dan ustiga yoziladi. Aks holda
       `addInitScript` har navigatsiyada ASL konfiguratsiyani
       qaytarardi va «server huquqni qaytarib berdi» degan soxta
       holat chiqardi (test yolg'on yiqilardi). */
    try {
      const ov = JSON.parse(localStorage.getItem('__sbcfg') || 'null');
      if (ov && typeof ov === 'object') Object.assign(window.__SB, ov);
    } catch (e) {}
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
          if (M.noRpc) return Promise.resolve({ data: null,
            error: { code: 'PGRST202', message: 'Could not find the function' } });
          if (fn === 'sync_rev') { M.revs++; return Promise.resolve({ error: null, data: M.rev }); }
          if (fn === 'sync_delta') return Promise.resolve({ error: null,
            data: { cursor: 0, more: false, too_old: true, rev: {}, del: {}, upd: {} } });
          if (fn === 'sync_probe') return Promise.resolve({ error: null, data: 'P-' + JSON.stringify(M.rev) });
          return Promise.resolve({ error: null, data: null });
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
  await pg.waitForTimeout(1300);
  return { ctx, pg };
};
const tick = async pg => {
  await pg.evaluate(() => {
    const set = v => {
      Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
      Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    set('hidden'); set('visible');
  });
  await pg.waitForTimeout(700);
};
const screen = pg => pg.locator('#screen').textContent().then(nb);

/* ---- 3. majburiy massiv `undefined` ---- */
{
  const { ctx, pg } = await mk({ rows: JSON.parse(JSON.stringify(G)), rev: { g1: 1 } });
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(400);
  must(/605 000/.test(await screen(pg)), 'Avval to‘g‘ri javob keldi: 605 000');
  /* `entries` ni UMUMAN olib tashlaymiz — ya‘ni `undefined` */
  await pg.evaluate(() => { delete window.__SB.rows[0].entries; window.__SB.rev = { g1: 2 }; });
  await tick(pg);
  const t = await screen(pg);
  must(/605 000/.test(t), '`undefined` massiv javobni RAD etdi, kesh joyida: 605 000');
  must(/YAKUNIY emas|to‘liqsiz|xato/i.test(t), 'Foydalanuvchiga ogohlantirish ko‘rsatildi');
  await ctx.close();
}

/* ---- 4. o'qilmagan MOLIYAVIY qator ---- */
{
  const { ctx, pg } = await mk({ rows: JSON.parse(JSON.stringify(G)), rev: { g1: 1 } });
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(400);
  must(/605 000/.test(await screen(pg)), 'Avval ikkala amaliyot ham o‘qildi: 605 000');
  /* bitta amaliyotning summasi SON EMAS */
  await pg.evaluate(() => {
    window.__SB.rows[0].entries[0].amount = 'xato-qiymat';
    window.__SB.rev = { g1: 2 };
  });
  await tick(pg);
  const t = await screen(pg);
  must(/605 000/.test(t),
       'O‘qilmagan moliyaviy qator ISHONCHLI keshni almashtirmadi: 605 000');
  must(!/125 000\b(?!.*605)/.test(t) || /605 000/.test(t),
       'Kesilgan ro‘yxat ekranga chiqmadi');
  must(/YAKUNIY emas|o‘qilmadi|to‘liqsiz/i.test(t), 'Sabab ekranda yozilgan');
  await ctx.close();
}

/* ---- 5. hisob almashganda tekshirgich holati ---- */
{
  const { ctx, pg } = await mk({ rows: JSON.parse(JSON.stringify(G)), rev: { g1: 1 } });
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(400);
  const c0 = await pg.evaluate(() => window.__SB.calls);
  /* u1 da hech narsa o'zgarmagan — sinxron bo'lmaydi */
  await tick(pg);
  must(await pg.evaluate(() => window.__SB.calls) === c0,
       'u1 da o‘zgarmagan — to‘liq sinxron yo‘q');
  /* hisob almashadi; YANGI hisobda rev AYNI O'SHA qiymat */
  await pg.evaluate(() => {
    window.__SB.uid = 'u2';
    window.__SB.rows = [];
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'ikki@example.test' } });
  });
  await pg.waitForTimeout(1200);
  const c1 = await pg.evaluate(() => window.__SB.calls);
  must(c1 > c0, 'Hisob almashgach TO‘LIQ sinxron bo‘ldi (yolg‘on «o‘zgarmagan» emas): '
       + c0 + ' → ' + c1);
  must(!/605 000/.test(await screen(pg)), 'Oldingi hisobning summasi ko‘rinmaydi');
  await ctx.close();
}

/* ---- 6. huquq bekor qilinsa eski kesh qaytmaydi ---- */
{
  const { ctx, pg } = await mk({ rows: JSON.parse(JSON.stringify(G)), rev: { g1: 1 } });
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(400);
  must(/Ofis/.test(await screen(pg)), 'Guruh ko‘rinadi');
  must(await pg.evaluate(() => !!localStorage.getItem('birga_groups_cache_u1')),
       'Kesh yozilgan');
  /* server endi guruhni BERMAYDI — a'zolik bekor qilindi.
     `__sbcfg` orqali bu holat qayta yuklangandan keyin ham qoladi. */
  await pg.evaluate(() => {
    window.__SB.rows = []; window.__SB.rev = {};
    localStorage.setItem('__sbcfg', JSON.stringify({ rows: [], rev: {} }));
  });
  await tick(pg);
  await pg.waitForTimeout(500);
  must(!/Ofis/.test(await screen(pg)), 'Huquq bekor qilingach guruh EKRANDAN ketdi');
  must(await pg.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('birga_groups_cache_u1') || 'null');
    return !!c && Array.isArray(c.groups) && c.groups.length === 0;
  }), 'Kesh ham bo‘shatildi (guruh keshda qolmadi)');
  /* qayta yuklanganda ham eski keshdan QAYTMASIN */
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1400);
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(500);
  must(!/Ofis/.test(await screen(pg)),
       'Qayta yuklangandan keyin ham ESKI KESH orqali qaytmadi');
  await ctx.close();
}

await b.close();
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0] : ''));
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
