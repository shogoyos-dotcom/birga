import { chromium } from './browser.mjs';

/* ====== PHASE 03.3 — DELTA SINXRON (ilova tomoni) ==================
 * Server tomoni `56-delta-server.mjs` da. Bu yerda ILOVANING xulqi:
 *
 *   • revisiya o'zgarmasa — HECH QANDAY so'rov yo'q;
 *   • o'zgarsa — faqat DELTA so'raladi, to'liq sinxron QILINMAYDI;
 *   • o'chirilgan yozuv ekrandan ketadi va JAMI to'g'ri qoladi;
 *   • `too_old`, tushunarsiz javob va xatoda — TO'LIQ sinxron
 *     (zaxira yo'l), ya'ni ma'lumot jim yo'qolmaydi;
 *   • `more` bo'lsa bir necha qadamda oxirigacha olinadi;
 *   • YANGI guruh delta bilan emas, to'liq sinxron bilan keladi;
 *   • serverda guruh yo'qolsa (a'zolik bekor) ekrandan chiqadi;
 *   • ombor huquqi bekor qilinsa KESHDAGI ombor ham tozalanadi;
 *   • eski serverda (funksiya yo'q) avvalgidek ishlaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const nb = s => String(s).replace(/ /g, ' ');

const ym = new Date().toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');
const G1 = 'g1';
const ent = (id, title, amount) => ({ id, group_id: G1, type: 'expense', title,
                                      amount, paid_by: 'm1', occurred_on: dd(10), splits: [] });
const grp = entries => ([{
  id: G1, name: 'Ofis', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true }],
  entries, settlements: [], stock_items: [], stock_moves: [], group_notes: []
}]);
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 500000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [],
  entryTx: {}, settings: {}
};
/* bo'sh delta javobi */
/* PHASE 03.4: kursor GURUH BO‘YICHA — `{gid: seq}` */
const D0 = () => ({ cur: {}, more: false, too_old: false, rev: {},
                    del: { members: [], entries: [], settlements: [],
                           stock_items: [], stock_moves: [], group_notes: [] },
                    upd: { groups: [], members: [], entries: [], settlements: [],
                           stock_items: [], stock_moves: [], group_notes: [] } });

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
      rows: [], uid: 'u1',
      rev: {}, deltas: [],
      calls: 0, revs: 0, dcalls: 0,
      noDelta: false, revErr: null, deltaErr: null
    }, c);
    /* HAQIQIY `sync_delta()` del/upd da HAMMA jadvalni massiv bo‘lib
       qaytaradi (bo‘sh bo‘lsa ham) — PHASE 04 dan beri mijoz shuni
       TALAB qiladi. Dublyor ham shunday qilishi kerak, aks holda
       test ilovaning haqiqiy xatti-harakatini sinamaydi. */
    const DT = ['groups','members','entries','settlements',
                'stock_items','stock_moves','group_notes'];
    const fullShape = d => {
      if (!d || typeof d !== 'object') return d;
      ['del', 'upd'].forEach(box => {
        const o = (d[box] && typeof d[box] === 'object') ? d[box] : {};
        DT.forEach(t => { if (!Array.isArray(o[t])) o[t] = []; });
        d[box] = o;
      });
      return d;
    };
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
        rpc: (fn, args) => {
          if (fn === 'sync_rev') {
            M.revs++;
            if (M.noDelta) return Promise.resolve({ data: null,
              error: { code: 'PGRST202', message: 'Could not find the function public.sync_rev' } });
            if (M.revErr) return Promise.resolve({ data: null, error: M.revErr });
            return Promise.resolve({ error: null, data: M.rev });
          }
          if (fn === 'sync_delta') {
            M.dcalls++;
            M.lastCursor = args && args.p_cur;
            if (M.noDelta) return Promise.resolve({ data: null,
              error: { code: 'PGRST202', message: 'Could not find the function public.sync_delta' } });
            if (M.deltaErr) return Promise.resolve({ data: null, error: M.deltaErr });
            const d = M.deltas.length ? M.deltas.shift() : null;
            return Promise.resolve({ error: null, data: fullShape(d) });
          }
          if (fn === 'sync_probe') return Promise.resolve({ error: null, data: 'PROBE-' + JSON.stringify(M.rev) });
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
/* `document.hidden` HAM almashtiriladi — aks holda ilovadagi
   `if(document.hidden) return` qo'riqchisi o'tib ketadi va bitta
   «tick» ikki marta hisoblanadi. */
const tick = async pg => {
  await pg.evaluate(() => {
    const set = v => {
      Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
      Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    set('hidden'); set('visible');
  });
  await pg.waitForTimeout(600);
};
const stat = pg => pg.evaluate(() => {
  const M = window.__SB;
  return { calls: M.calls, revs: M.revs, dcalls: M.dcalls, lastCursor: M.lastCursor };
});
const screen = pg => pg.locator('#screen').textContent().then(nb);
const put = (pg, fn, arg) => pg.evaluate(fn, arg);

/* ================= 1. BIRINCHI YUKLASH: to'liq + kursor ================= */
const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
await pg.click('[data-act="nav"][data-screen="groups"]');
await pg.waitForTimeout(400);
must(/480 000/.test(await screen(pg)), 'Birinchi to‘liq sinxron: 480 000 ekranda');
let s0 = await stat(pg);
must(s0.calls > 0, 'To‘liq sinxron bo‘ldi (' + s0.calls + ')');
must(s0.revs > 0, 'Keyin `sync_rev()` o‘qilib kursor belgilandi (' + s0.revs + ')');
must(await pg.evaluate(() => {
  const v = JSON.parse(localStorage.getItem('birga_delta') || 'null');
  return v && v.uid === 'u1' && v.cur && v.cur.g1 === 10;
}), 'Kursor diskda GURUH BO‘YICHA saqlandi: {uid:"u1", cur:{g1:10}}');

/* ================= 2. REVISIYA O'ZGARMADI — SO'ROV YO'Q ================= */
let s1 = await stat(pg);
await tick(pg); await tick(pg); await tick(pg);
let s2 = await stat(pg);
must(s2.calls === s1.calls, 'O‘zgarmaganda TO‘LIQ sinxron yo‘q ('
     + s1.calls + ' → ' + s2.calls + ')');
must(s2.dcalls === s1.dcalls, 'DELTA ham so‘ralmadi (' + s1.dcalls + ' → ' + s2.dcalls + ')');
must(s2.revs >= s1.revs + 3, 'Faqat arzon `sync_rev()` so‘raldi (' + s2.revs + ')');
must(/480 000/.test(await screen(pg)), 'Raqam o‘zgarmadi');

/* ================= 3. O'ZGARDI — FAQAT DELTA ================= */
await put(pg, () => {
  const M = window.__SB;
  M.rev = { g1: 11 };
  const d = { cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
    del: { entries: [] },
    upd: { entries: [{ id: 'e2', group_id: 'g1', type: 'expense', title: 'Kartridj',
                       amount: 125000, paid_by: 'm1',
                       occurred_on: new Date().toISOString().slice(0, 8) + '11', splits: [] }] }
  };
  M.deltas = [d];
});
let s3a = await stat(pg);
await tick(pg);
let s3 = await stat(pg);
must(s3.dcalls === s3a.dcalls + 1, 'Delta AYNAN BIR MARTA so‘raldi');
must(s3.calls === s3a.calls, 'TO‘LIQ sinxron QILINMADI (' + s3a.calls + ' → ' + s3.calls + ')');
must(s3.lastCursor && s3.lastCursor.g1 === 10,
     'Delta oxirgi kursordan so‘raldi: ' + JSON.stringify(s3.lastCursor));
let t3 = await screen(pg);
must(/605 000/.test(t3), 'Jami delta dan keyin to‘g‘ri: 605 000');
must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).cur.g1) === 11,
     'Kursor 11 ga surildi');

/* guruh ekranida yangi amaliyotning O'ZI ko'rinadi */
await pg.locator('#screen .row.tap').first().waitFor({ state: 'visible', timeout: 10000 });
await pg.click('#screen .row.tap');
await pg.locator('#screen [data-act="gtab"]').first().waitFor({ state: 'visible', timeout: 10000 });
let gt = await screen(pg);
must(/Kartridj/.test(gt), 'Delta dagi yangi amaliyot guruh ekranida');
must(/Kanselyariya/.test(gt), 'Eski amaliyot ham joyida (delta almashtirmadi)');
await pg.click('#tabbar [data-screen="groups"]');
await pg.waitForTimeout(400);

/* ================= 4. O'CHIRISH ================= */
await put(pg, () => {
  const M = window.__SB;
  M.rev = { g1: 12 };
  M.deltas = [{ cur: { g1: 12 }, more: false, too_old: false, rev: { g1: 12 },
                del: { entries: ['e2'] }, upd: {} }];
});
await tick(pg);
let t4 = await screen(pg);
must(/480 000/.test(t4) && !/605 000/.test(t4),
     'O‘chirilgan yozuv ketdi va JAMI to‘g‘ri: 480 000');

/* ================= 5. PAGINATION ================= */
await put(pg, () => {
  const M = window.__SB;
  const d = new Date().toISOString().slice(0, 8) + '12';
  const mk = (i, amt) => ({ id: 'p' + i, group_id: 'g1', type: 'expense',
                            title: 'P' + i, amount: amt, paid_by: 'm1',
                            occurred_on: d, splits: [] });
  M.rev = { g1: 20 };
  M.deltas = [
    { cur: { g1: 14 }, more: true,  too_old: false, rev: { g1: 20 }, del: {},
      upd: { entries: [mk(1, 1000), mk(2, 2000)] } },
    { cur: { g1: 17 }, more: true,  too_old: false, rev: { g1: 20 }, del: {},
      upd: { entries: [mk(3, 3000), mk(4, 4000)] } },
    { cur: { g1: 20 }, more: false, too_old: false, rev: { g1: 20 }, del: {},
      upd: { entries: [mk(5, 5000)] } }
  ];
});
let s5a = await stat(pg);
await tick(pg);
await pg.waitForTimeout(600);
let s5 = await stat(pg);
must(s5.dcalls === s5a.dcalls + 3, 'Uch qadamda olindi (' + s5a.dcalls + ' → ' + s5.dcalls + ')');
must(s5.calls === s5a.calls, 'Pagination da ham to‘liq sinxron yo‘q');
must(/495 000/.test(await screen(pg)),
     'Yettita qadamdagi hamma yozuv qo‘shildi: 480 000 + 15 000 = 495 000');
must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).cur.g1) === 20,
     'Kursor oxirgi qadamga surildi: 20');

/* ================= 6. too_old → TO'LIQ SINXRON ================= */
await put(pg, () => {
  const M = window.__SB;
  M.rev = { g1: 21 };
  M.rows[0].entries = [{ id: 'e1', group_id: 'g1', type: 'expense', title: 'Kanselyariya',
                         amount: 480000, paid_by: 'm1',
                         occurred_on: new Date().toISOString().slice(0, 8) + '10', splits: [] }];
  M.deltas = [{ cur: { g1: 20 }, more: false, too_old: true, rev: {}, del: {}, upd: {} }];
});
let s6a = await stat(pg);
await tick(pg);
await pg.waitForTimeout(600);
let s6 = await stat(pg);
must(s6.calls === s6a.calls + 1, '`too_old` da TO‘LIQ sinxron qilindi ('
     + s6a.calls + ' → ' + s6.calls + ')');
must(/480 000/.test(await screen(pg)), 'To‘liq sinxrondan keyin server holati: 480 000');

/* ================= 7. DELTA XATOSI → TO'LIQ SINXRON ================= */
await put(pg, () => {
  window.__SB.rev = { g1: 30 };
  window.__SB.deltaErr = { code: '08006', message: 'network error' };
  window.__SB.deltas = [];
});
let s7a = await stat(pg);
await tick(pg);
await pg.waitForTimeout(600);
let s7 = await stat(pg);
must(s7.calls === s7a.calls + 1, 'Delta xatosida TO‘LIQ sinxron (jim o‘tilmadi)');
await put(pg, () => { window.__SB.deltaErr = null; });

/* ================= 8. YANGI GURUH → TO'LIQ SINXRON ================= */
await put(pg, () => {
  const M = window.__SB;
  M.rev = { g1: 31, g2: 5 };
  M.rows.push({ id: 'g2', name: 'Yangi guruh', currency: 'UZS', created_by: 'u1',
    members: [{ id: 'm9', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true }],
    entries: [{ id: 'z1', group_id: 'g2', type: 'expense', title: 'Boshlanish',
                amount: 70000, paid_by: 'm9',
                occurred_on: new Date().toISOString().slice(0, 8) + '13', splits: [] }],
    settlements: [], stock_items: [], stock_moves: [], group_notes: [] });
  M.deltas = [];
});
let s8a = await stat(pg);
await tick(pg);
await pg.waitForTimeout(700);
let s8 = await stat(pg);
must(s8.calls === s8a.calls + 1, 'YANGI guruh delta bilan emas, TO‘LIQ sinxron bilan keldi');
must(/Yangi guruh/.test(await screen(pg)), 'Yangi guruh ekranda');

/* ================= 9. GURUH YO'QOLDI (a'zolik bekor) ================= */
await put(pg, () => {
  const M = window.__SB;
  M.rev = { g1: 31 };                       /* g2 ro'yxatdan chiqdi */
  M.deltas = [{ cur: { g1: 31 }, more: false, too_old: false, rev: { g1: 31 }, del: {}, upd: {} }];
});
await tick(pg);
await pg.waitForTimeout(600);
let t9 = await screen(pg);
must(!/Yangi guruh/.test(t9), 'A‘zolik bekor qilingan guruh EKRANDAN KETDI');
must(/Ofis/.test(t9), 'Qolgan guruh joyida');

/* ================= 10. OMBOR HUQUQI BEKOR ================= */
await put(pg, () => {
  const M = window.__SB;
  /* avval ombor ko'rinadi */
  M.rows[0].stock_items = [{ id: 'i1', group_id: 'g1', name: 'Shakar', unit: 'dona', min_qty: 0 }];
  M.rows[0].stock_moves = [{ id: 'v1', group_id: 'g1', item_id: 'i1', type: 'in',
                             qty: 10, price: 1000,
                             occurred_on: new Date().toISOString().slice(0, 8) + '10' }];
  M.rev = { g1: 40 };
  M.deltas = [{ cur: { g1: 40 }, more: false, too_old: false, rev: { g1: 40 }, del: {}, upd: {} }];
});
await tick(pg);                              /* delta bo'sh — hech narsa o'zgarmaydi */
await put(pg, () => { window.__SB.rev = { g1: 41 }; window.__SB.deltas = [
  { cur: { g1: 41 }, more: false, too_old: false, rev: { g1: 41 }, del: {},
    upd: { stock_items: [{ id: 'i1', group_id: 'g1', name: 'Shakar', unit: 'dona', min_qty: 0 }],
           stock_moves: [{ id: 'v1', group_id: 'g1', item_id: 'i1', type: 'in', qty: 10,
                           price: 1000, occurred_on: new Date().toISOString().slice(0, 8) + '10' }] } }]; });
await tick(pg);
must(await pg.evaluate(() => {
  const c = JSON.parse(localStorage.getItem('birga_groups_cache_u1') || 'null');
  const g = c && c.groups && c.groups[0];
  return !!(g && g.stock && g.stock.length === 1);
}), 'Ombor harakati keshga tushdi (huquq bor)');
/* endi huquq bekor qilinadi */
await put(pg, () => {
  window.__SB.rev = { g1: 42 };
  window.__SB.deltas = [{ cur: { g1: 42 }, more: false, too_old: false, rev: { g1: 42 }, del: {},
    upd: { members: [{ id: 'm1', group_id: 'g1', name: 'Men', user_id: 'u1',
                       role: 'viewer', can_stock: false }] } }];
});
await tick(pg);
must(await pg.evaluate(() => {
  const c = JSON.parse(localStorage.getItem('birga_groups_cache_u1') || 'null');
  const g = c && c.groups && c.groups[0];
  return !!g && (!g.stock || g.stock.length === 0) && (!g.items || g.items.length === 0);
}), 'Ombor huquqi bekor qilingach KESHDAGI ombor ham tozalandi');
await ctx.close();

/* ================= 11. ESKI SERVER (funksiya yo'q) ================= */
{
  const o = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), noDelta: true });
  await o.pg.click('[data-act="nav"][data-screen="groups"]');
  await o.pg.waitForTimeout(400);
  must(/480 000/.test(await screen(o.pg)), 'Eski serverda ham guruh ko‘rinadi');
  const a = await stat(o.pg);
  await tick(o.pg); await tick(o.pg);
  const c = await stat(o.pg);
  /* `sync_delta()` yo'q, lekin `sync_probe()` (PHASE 03.2) BOR —
     shuning uchun o'zgarmaganda to'liq sinxron ham bo'lmaydi.
     Muhimi: delta QAYTA so'ralmaydi va ma'lumot joyida. */
  must(c.dcalls <= a.dcalls + 1,
       'Bir marta aniqlangach `sync_delta()` qayta so‘ralmaydi ('
       + a.dcalls + ' → ' + c.dcalls + ')');
  must(c.calls === a.calls,
       'Tekshirgich yo‘li ishlaydi: o‘zgarmaganda to‘liq sinxron yo‘q ('
       + a.calls + ' → ' + c.calls + ')');
  must(/480 000/.test(await screen(o.pg)), 'Ma‘lumot joyida');
  /* server holati o'zgarsa — to'liq sinxron bo'ladi */
  await o.pg.evaluate(() => {
    window.__SB.rev = { g1: 99 };
    window.__SB.rows[0].entries.push({ id: 'e9', group_id: 'g1', type: 'expense',
      title: 'Yangi', amount: 20000, paid_by: 'm1',
      occurred_on: new Date().toISOString().slice(0, 8) + '14', splits: [] });
  });
  await tick(o.pg);
  const c2 = await stat(o.pg);
  must(c2.calls === c.calls + 1,
       'O‘zgarish bo‘lsa delta siz ham TO‘LIQ sinxron qilinadi ('
       + c.calls + ' → ' + c2.calls + ')');
  must(/500 000/.test(await screen(o.pg)), 'Yangi jami: 500 000');
  must(await o.pg.evaluate(() => localStorage.getItem('birga_delta')) === null,
       'Eski serverda kursor saqlanmaydi');
  await o.ctx.close();
}

/* ================= 12. HISOB ALMASHDI — KURSOR ISHLATILMAYDI ======== */
{
  const o = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  await o.pg.waitForTimeout(300);
  must(await o.pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).uid) === 'u1',
       'u1 ning kursori saqlangan');
  await o.pg.evaluate(() => {
    window.__SB.uid = 'u2';
    window.__SB.rows = [];
    window.__SB.rev = {};
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'ikki@example.test' } });
  });
  await o.pg.waitForTimeout(1200);
  must(await o.pg.evaluate(() => {
    const v = JSON.parse(localStorage.getItem('birga_delta') || 'null');
    return !v || v.uid === 'u2';
  }), 'Hisob almashgach BOSHQA hisobning kursori ishlatilmaydi');
  must(!/480 000/.test(await screen(o.pg)), 'Oldingi hisobning summasi ko‘rinmaydi');
  await o.ctx.close();
}

await b.close();
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0] : ''));
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
