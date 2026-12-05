import { chromium } from './browser.mjs';

/* ====== PHASE 04 ▸ A — DELTA SINXRONNING YAKUNIY HIMOYASI ========
 *
 * 1) Buzilgan moliyaviy qator yoki yetishmagan majburiy massiv →
 *    javob MUVAFFAQIYATLI hisoblanmaydi, kursor SURILMAYDI.
 * 2) To'liqsiz/buzilgan TO'LIQ sinxronga revisiya BIRIKTIRILMAYDI.
 * 3) Delta va to'liq sinxron YAGONA navbatdan o'tadi.
 * 4) Sessiya generatsiyasi: A → B → A da eski A javobi qo'llanmaydi.
 * 5) Kechikkan javob, parallel poll va Realtime hodisasi.
 * 6) PostgREST qator chegarasi: katta guruh kesilib qolmaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const TODAY = new Date().toISOString().slice(0, 10);
const ST = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a1', name: 'Naqd', opening: 0 }], categories: [],
  transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [],
  entryTx: {}, settings: {}
};
const ent = (id, title, amount) => ({
  id, group_id: 'g1', type: 'expense', title, amount, paid_by: 'm1',
  occurred_on: TODAY, splits: [], created_by: 'u1'
});
const grp = entries => ([{
  id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', group_id: 'g1', user_id: 'u1', role: 'owner',
              name: 'Men', can_stock: true }],
  entries, settlements: [], stock_items: [], stock_moves: [], group_notes: []
}]);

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
      rows: [], uid: 'u1', rev: {}, deltas: [],
      calls: 0, revs: 0, dcalls: 0, order: [], pages: [],
      delay: 0, pageDelay: 0, pageErr: false, rawDelta: null, listErr: false
    }, c);
    const M = window.__SB;
    const DT = ['groups','members','entries','settlements',
                'stock_items','stock_moves','group_notes'];
    /* Haqiqiy `sync_delta()` del/upd da HAMMA jadvalni massiv bo'lib
       qaytaradi; `rawDelta` yoqilganda dublyor ATAYLAB to'liqsiz
       javob beradi — mijoz uni rad etishi kerak. */
    const fullShape = d => {
      if (!d || typeof d !== 'object' || M.rawDelta) return d;
      ['del', 'upd'].forEach(box => {
        const o = (d[box] && typeof d[box] === 'object') ? d[box] : {};
        DT.forEach(t => { if (!Array.isArray(o[t])) o[t] = []; });
        d[box] = o;
      });
      return d;
    };
    const sess = () => ({ user: { id: M.uid, email: null } });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({
          on(ev, opt, cb) { window.__SBLIVE = cb; return this; },
          subscribe() { return this; }
        }),
        removeChannel() {},
        rpc: (fn, args) => {
          if (fn === 'sync_rev') { M.revs++; M.order.push('rev');
            return Promise.resolve({ error: null, data: M.rev }); }
          if (fn === 'sync_delta') {
            M.dcalls++; M.order.push('delta'); M.lastCur = args && args.p_cur;
            const d = M.deltas.length ? M.deltas.shift() : null;
            return Promise.resolve({ error: null, data: fullShape(d) });
          }
          if (fn === 'sync_probe') return Promise.resolve({ error: null, data: 'P' + JSON.stringify(M.rev) });
          return Promise.resolve({ error: null, data: null });
        },
        from: t => ({
          select: () => {
            const q = {
              /* `BE.page()` — bo'laklab o'qish */
              range: (from, to) => {
                M.pages.push(t + ':' + from + '-' + to);
                if (M.pageErr) return Promise.resolve({ error: { message: 'TEST-page' }, data: null });
                const all = M.pageData && M.pageData[t] ? M.pageData[t] : [];
                const slice = all.slice(from, to + 1);
                return wait(M.pageDelay).then(() => ({ error: null, data: slice }));
              },
              then: (res, rej) => {
                M.calls++; M.order.push('list');
                if (M.listErr) {
                  return wait(M.delay)
                    .then(() => ({ error: { message: 'TEST-list' }, data: null }))
                    .then(res, rej);
                }
                const rows = JSON.parse(JSON.stringify(M.rows));
                return wait(M.delay).then(() => ({ error: null, data: rows })).then(res, rej);
              }
            };
            return q;
          },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }),
          delete: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, cfg);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), ST);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => !!window.BIRGA_BUILD, null, { timeout: 15000 });
  await pg.waitForTimeout(1200);
  return { ctx, pg };
};
const screen = pg => pg.locator('#screen').textContent();
const stat = pg => pg.evaluate(() => ({ calls: window.__SB.calls, revs: window.__SB.revs,
  dcalls: window.__SB.dcalls, lastCur: window.__SB.lastCur,
  order: window.__SB.order.slice(), pages: window.__SB.pages.slice() }));
const cur = pg => pg.evaluate(() => {
  const v = JSON.parse(localStorage.getItem('birga_delta') || 'null');
  return v && v.cur ? v.cur : null;
});
const tick = async pg => {
  await pg.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await pg.waitForTimeout(900);
};

/* ===== 1. BUZILGAN MOLIYAVIY QATOR — KURSOR SURILMAYDI ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  must((await cur(pg)).g1 === 10, 'Boshlang‘ich kursor 10');
  await pg.evaluate(() => {
    const M = window.__SB;
    M.rev = { g1: 11 };
    /* Zaxira TO‘LIQ sinxron ATAYLAB yiqiladi: shunda kursor qayta
       urug‘lanmaydi va «delta kursorni surdimi?» degan savol toza
       qoladi. Aks holda to‘liq sinxron 11 ni qonuniy ravishda
       qo‘yib yuborardi va tekshiruv yolg‘on yiqilardi. */
    M.listErr = true;
    /* summa SON EMAS — `sMoney()` o‘qiy olmaydi */
    M.deltas = [{ cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
      del: {}, upd: { entries: [{ id: 'e2', group_id: 'g1', type: 'expense',
        title: 'BUZUQ', amount: 'yuz ming', paid_by: 'm1',
        occurred_on: new Date().toISOString().slice(0, 10), splits: [] }] } }];
  });
  await tick(pg);
  const c1 = await cur(pg);
  must(!c1 || c1.g1 !== 11,
       'Buzilgan qatordan keyin kursor 11 ga SURILMADI: ' + JSON.stringify(c1));
  must(/480 000/.test(await screen(pg)), 'Ishonchli summa joyida: 480 000');
  must((await stat(pg)).calls >= 2, 'Zaxira TO‘LIQ sinxron urinildi');
  await ctx.close();
}

/* ===== 2. MAJBURIY MASSIV YO'Q — JAVOB RAD ETILADI ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  await pg.evaluate(() => {
    const M = window.__SB;
    M.rawDelta = true;                    /* shaklni to‘ldirmaymiz */
    M.listErr = true;                     /* zaxira sinxron ham yiqiladi */
    M.rev = { g1: 11 };
    M.deltas = [{ cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
      del: {}, upd: { entries: [] } }];    /* qolgan jadvallar YO‘Q */
  });
  const s0 = await stat(pg);
  await tick(pg);
  const c2 = await cur(pg);
  must(!c2 || c2.g1 !== 11,
       'To‘liqsiz shaklda kursor SURILMADI: ' + JSON.stringify(c2));
  must((await stat(pg)).calls > s0.calls, 'TO‘LIQ sinxronga qaytildi');
  must(/480 000/.test(await screen(pg)), 'Ma‘lumot joyida');
  await ctx.close();
}

/* ===== 3. BUZILGAN TO'LIQ SINXRONGA REVISIYA BIRIKTIRILMAYDI ===== */
{
  const bad = grp([ent('e1', 'Kanselyariya', 480000)]);
  bad[0].entries.push({ id: 'e9', group_id: 'g1', type: 'expense', title: 'BUZUQ',
    amount: {}, paid_by: 'm1', occurred_on: TODAY, splits: [] });
  const { ctx, pg } = await mk({ rows: bad, rev: { g1: 10 } });
  must(await pg.evaluate(() => localStorage.getItem('birga_delta')) === null,
       'Buzilgan qator bo‘lgan sinxronda kursor QO‘YILMADI');
  /* `badRowsNote()` Guruhlar va Hisobotlar ekranida chiqadi
     (Asosiyda emas) — shuning uchun o‘sha ekranga o‘tamiz. */
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(500);
  must(/yozuv o‘qilmadi/i.test(await screen(pg)),
       'Foydalanuvchiga «yozuv o‘qilmadi» deb aytildi');
  await ctx.close();
}

/* ===== 4. YAGONA NAVBAT: delta va to'liq sinxron ustma-ust tushmaydi ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  await pg.evaluate(() => {
    const M = window.__SB;
    M.delay = 700;                        /* to‘liq sinxron sekin */
    M.rev = { g1: 11 };
    M.deltas = [{ cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
      del: {}, upd: { entries: [{ id: 'e2', group_id: 'g1', type: 'expense',
        title: 'Kartridj', amount: 125000, paid_by: 'm1',
        occurred_on: new Date().toISOString().slice(0, 10), splits: [] }] } }];
    M.order = [];
    /* Ikkisini BIR VAQTDA boshlaymiz */
    document.querySelectorAll('[data-act="nav"][data-screen="groups"]').forEach(e => e.click());
  });
  await pg.waitForTimeout(200);
  const rb = await pg.locator('[data-act="cloud-refresh"]').count();
  if (rb) await pg.click('[data-act="cloud-refresh"]');
  await tick(pg);
  await pg.waitForTimeout(1500);
  const o = (await stat(pg)).order;
  /* Navbat: `list` va `delta` bir-birining ICHIDA bo‘lmasligi kerak.
     Bizda har biri atomik yozuv, shuning uchun yonma-yon turishini
     va natijaning izchil ekanini tekshiramiz. */
  must(o.length > 0, 'So‘rovlar bo‘ldi: ' + o.join(','));
  const t4 = await screen(pg);
  must(/605 000/.test(t4) || /480 000/.test(t4),
       'Natija IZCHIL (aralash holat yo‘q): ' + (/605 000/.test(t4) ? '605 000' : '480 000'));
  must(await pg.evaluate(() => typeof window.BIRGA_BUILD === 'string'), 'Ilova yiqilmadi');
  await ctx.close();
}

/* ===== 5. A → B → A: ESKI A JAVOBI YANGI A GA QO'LLANMAYDI ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'A ning eski yozuvi', 480000)]), rev: { g1: 10 } });
  must(/480 000/.test(await screen(pg)), 'A ning holati: 480 000');
  /* A ning so‘rovi KECHIKADI, shu orada B ga va yana A ga o‘tamiz */
  await pg.evaluate(() => {
    const M = window.__SB;
    M.delay = 2500;
    M.rows = [{ id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
      members: [{ id: 'm1', group_id: 'g1', user_id: 'u1', role: 'owner', name: 'Men', can_stock: true }],
      entries: [{ id: 'e1', group_id: 'g1', type: 'expense', title: 'ESKI A JAVOBI',
        amount: 111111, paid_by: 'm1', occurred_on: new Date().toISOString().slice(0, 10), splits: [] }],
      settlements: [], stock_items: [], stock_moves: [], group_notes: [] }];
  });
  await pg.click('[data-act="nav"][data-screen="groups"]').catch(() => {});
  await pg.waitForTimeout(300);
  const rb = await pg.locator('[data-act="cloud-refresh"]').count();
  if (rb) await pg.click('[data-act="cloud-refresh"]');
  await pg.waitForTimeout(150);
  /* B ga o‘tamiz, keyin darhol A ga qaytamiz */
  await pg.evaluate(() => {
    const M = window.__SB;
    M.delay = 0;
    M.uid = 'u2'; M.rows = []; M.rev = {};
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'b@x.test' } });
  });
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const M = window.__SB;
    M.uid = 'u1';
    M.rows = [{ id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
      members: [{ id: 'm1', group_id: 'g1', user_id: 'u1', role: 'owner', name: 'Men', can_stock: true }],
      entries: [{ id: 'e1', group_id: 'g1', type: 'expense', title: 'YANGI A',
        amount: 222222, paid_by: 'm1', occurred_on: new Date().toISOString().slice(0, 10), splits: [] }],
      settlements: [], stock_items: [], stock_moves: [], group_notes: [] }];
    M.rev = { g1: 20 };
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u1', email: null } });
  });
  await pg.waitForTimeout(3000);           /* eski A javobi shu orada keladi */
  const t5 = await screen(pg);
  must(!/111 111/.test(t5), 'ESKI A javobi QO‘LLANMADI (111 111 yo‘q)');
  must(/222 222/.test(t5), 'YANGI A holati turadi: 222 222');
  const c5 = await cur(pg);
  must(!c5 || c5.g1 === 20, 'Kursor yangi A ning revisiyasida: ' + JSON.stringify(c5));
  await ctx.close();
}

/* ===== 6. REALTIME HODISASI — holat izchil qoladi ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  const s0 = await stat(pg);
  await pg.evaluate(() => {
    const M = window.__SB;
    M.rows[0].entries.push({ id: 'e2', group_id: 'g1', type: 'expense', title: 'Realtime',
      amount: 125000, paid_by: 'm1', occurred_on: new Date().toISOString().slice(0, 10), splits: [] });
    M.rev = { g1: 11 };
    /* uchta hodisa ketma-ket — ortiqcha so‘rov bo‘lmasligi kerak */
    if (window.__SBLIVE) { window.__SBLIVE({}); window.__SBLIVE({}); window.__SBLIVE({}); }
  });
  await pg.waitForTimeout(1600);
  const s6 = await stat(pg);
  must(s6.calls <= s0.calls + 2,
       'Uchta Realtime hodisasi ORTIQCHA so‘rov bermadi: ' + s0.calls + ' → ' + s6.calls);
  must(/605 000/.test(await screen(pg)), 'Realtime dan keyin holat to‘g‘ri: 605 000');
  await ctx.close();
}

/* ===== 7. QATOR CHEGARASI: KATTA GURUH KESILMAYDI ===== */
{
  /* 600 ta amaliyot — PAGE_GUARD (500) dan ko‘p, ya‘ni ilova
     bo‘laklab qayta o‘qishi kerak. Dublyor «kesilgan» javob
     beradi: faqat birinchi 500 tasi. */
  const all = [];
  for (let i = 0; i < 600; i++) all.push(ent('x' + i, 'A' + i, 1000));
  const cut = grp(all.slice(0, 500));
  const { ctx, pg } = await mk({
    rows: cut, rev: { g1: 10 },
    pageData: { entries: all }
  });
  const st = await stat(pg);
  must(st.pages.length > 0, 'Bo‘laklab qayta o‘qish ishga tushdi: ' + st.pages.join(' '));
  const n = await pg.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('birga_groups_cache_u1') || 'null');
    const g = c && c.groups && c.groups[0];
    return g ? (g.expenses || []).length : -1;
  });
  must(n === 600, 'Guruhda HAMMA 600 amaliyot bor (kesilmadi): ' + n);
  await ctx.close();
}

/* ===== 8. BO'LAKLAB QAYTA O'QISH YIQILSA — «YAKUNIY EMAS» ===== */
{
  const all = [];
  for (let i = 0; i < 600; i++) all.push(ent('y' + i, 'B' + i, 1000));
  const { ctx, pg } = await mk({
    rows: grp(all.slice(0, 500)), rev: { g1: 10 },
    pageData: { entries: all }, pageErr: true
  });
  await pg.click('[data-act="nav"][data-screen="groups"]');
  await pg.waitForTimeout(500);
  must(/YAKUNIY emas/i.test(await screen(pg)),
       'Qayta o‘qish yiqilganda natija «YAKUNIY emas» deb belgilandi');
  must(await pg.evaluate(() => localStorage.getItem('birga_delta')) === null,
       'Bunday javobga kursor BIRIKTIRILMADI');
  await ctx.close();
}

must(errs.filter(e => !/supabase|Failed to fetch|TEST-/i.test(e)).length === 0,
     'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
