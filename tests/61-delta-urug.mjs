import { chromium } from './browser.mjs';

/* ====== PHASE 03.4 — DELTA KURSORINING IZCHILLIGI (mijoz) ==========
 *
 * 1) URUG' SINXRONDAN OLDIN o'qiladi. 03.3 da keyin o'qilardi va
 *    oradagi o'zgarish abadiy o'tkazib yuborilardi.
 * 2) KESH yozilmasa kursor oldinga SURILMAYDI.
 * 3) Buzilgan kursor / kursor bilan kesh mos kelmasa — to'liq sinxron.
 * 4) Bo'laklash uzilsa progress yo'qolmaydi, natija «YAKUNIY emas».
 * 5) Ombor huquqi QAYTA berilsa — to'liq sinxron (tarix kerak).
 * 6) A → B → A hisob almashishi kursorni aralashtirmaydi.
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
const grp = (entries, canStock) => ([{
  id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', group_id: 'g1', user_id: 'u1', role: 'owner',
              name: 'Men', can_stock: canStock !== false }],
  entries, settlements: [], stock_items: [], stock_moves: [], group_notes: []
}]);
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
      rows: [], uid: 'u1', rev: {}, deltas: [],
      calls: 0, revs: 0, dcalls: 0, order: [],
      deltaErr: null, onList: null, blockCache: false
    }, c);
    /* Dublyorning holati QAYTA YUKLANGANDAN keyin ham saqlanishi
       uchun `localStorage` dan ustiga yoziladi (03.3 dagi tuzoq 31). */
    try {
      const ov = JSON.parse(localStorage.getItem('__sbcfg') || 'null');
      if (ov && typeof ov === 'object') Object.assign(window.__SB, ov);
    } catch (e) {}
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

    /* KESHGA YOZISHNI ATAYLAB YIQITISH — `blockCache` yoqilganda */
    const realSet = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (k, v) {
      if (M.blockCache && String(k).indexOf('birga_groups_cache') === 0) {
        throw new Error('TEST-kesh-yozilmadi');
      }
      return realSet(k, v);
    };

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
            M.revs++; M.order.push('rev');
            return Promise.resolve({ error: null, data: M.rev });
          }
          if (fn === 'sync_delta') {
            M.dcalls++; M.order.push('delta');
            M.lastCur = args && args.p_cur;
            if (M.deltaErr) return Promise.resolve({ data: null, error: M.deltaErr });
            const d = M.deltas.length ? M.deltas.shift() : null;
            return Promise.resolve({ error: null, data: fullShape(d) });
          }
          if (fn === 'sync_probe') return Promise.resolve({ error: null, data: 'P' + JSON.stringify(M.rev) });
          return Promise.resolve({ error: null, data: null });
        },
        from: () => ({
          select: () => {
            M.calls++; M.order.push('list');
            const rows = JSON.parse(JSON.stringify(M.rows));
            /* Javob tayyorlangandan KEYIN serverda o'zgarish bo'ladi —
               aynan shu paytda 03.3 dagi urug' noto'g'ri qo'yilardi. */
            if (M.onList) { try { M.onList(); } catch (e) {} M.onList = null; }
            return Promise.resolve({ error: null, data: rows });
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
  dcalls: window.__SB.dcalls, lastCur: window.__SB.lastCur, order: window.__SB.order.slice() }));
const put = (pg, fn) => pg.evaluate(fn);
/* Davriy tekshiruvni bir marta yurgizish: `document.hidden` ni HAM
   almashtirish shart (03.2 dagi tuzoq 20). */
const tick = async pg => {
  await pg.evaluate(() => {
    const d = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    if (d) void d;
  });
  await pg.waitForTimeout(900);
};

/* ===== 1. URUG' SINXRONDAN OLDIN — ORADAGI YOZUV YO'QOLMAYDI ===== */
{
  const { ctx, pg } = await mk({
    rows: grp([ent('e1', 'Kanselyariya', 480000)]),
    rev: { g1: 10 }
  });
  const s0 = await stat(pg);
  must(s0.order.indexOf('rev') >= 0 && s0.order.indexOf('list') >= 0,
       '`sync_rev()` ham, to‘liq sinxron ham bo‘ldi');
  must(s0.order.indexOf('rev') < s0.order.indexOf('list'),
       'Urug‘ to‘liq sinxrondan OLDIN o‘qildi: ' + s0.order.slice(0, 4).join(' → '));
  must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).cur.g1) === 10,
       'Kursor urug‘dan (10) qo‘yildi');
  must(/480 000/.test(await screen(pg)), 'Birinchi sinxron: 480 000');

  /* ORADAGI O'ZGARISH: javob tayyorlangandan keyin server yangilanadi */
  await put(pg, () => {
    const M = window.__SB;
    M.rev = { g1: 10 };
    M.onList = () => {
      M.rev = { g1: 11 };                     /* sinxrondan KEYIN o'zgardi */
      M.deltas = [{
        cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
        del: {}, upd: { entries: [{ id: 'e2', group_id: 'g1', type: 'expense',
          title: 'ORADAGI', amount: 125000, paid_by: 'm1',
          occurred_on: new Date().toISOString().slice(0, 10), splits: [] }] }
      }];
    };
    window.__SB.order = [];
    birgaTestFull();                           /* to'liq sinxronni majburlash */
  }).catch(() => {});
  /* `birgaTestFull` yo'q — to'liq sinxronni «⟳ Yangilash» orqali qilamiz */
  await pg.click('[data-act="nav"][data-screen="groups"]').catch(() => {});
  await pg.waitForTimeout(400);
  const hasRefresh = await pg.locator('[data-act="cloud-refresh"]').count();
  if (hasRefresh) { await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(1200); }
  const curAfter = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).cur.g1);
  must(curAfter === 10,
       'Oradagi o‘zgarishdan keyin ham kursor 10 da (urug‘ OLDIN o‘qilgan): ' + curAfter);
  await tick(pg);
  must(/605 000/.test(await screen(pg)),
       'ORADAGI yozuv delta bilan YETIB KELDI: 605 000');
  await ctx.close();
}

/* ===== 2. KESH YOZILMASA KURSOR SURILMAYDI ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).cur.g1) === 10,
       'Boshlang‘ich kursor 10');
  await put(pg, () => {
    const M = window.__SB;
    M.blockCache = true;                       /* keshga yozish YIQILADI */
    M.rev = { g1: 11 };
    M.deltas = [{ cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
      del: {}, upd: { entries: [{ id: 'e2', group_id: 'g1', type: 'expense',
        title: 'KESHSIZ', amount: 125000, paid_by: 'm1',
        occurred_on: new Date().toISOString().slice(0, 10), splits: [] }] } }];
  });
  await tick(pg);
  const saved = await pg.evaluate(() => {
    const v = JSON.parse(localStorage.getItem('birga_delta') || 'null');
    return v && v.cur ? v.cur.g1 : null;
  });
  must(saved !== 11, 'Kesh yozilmaganda kursor 11 ga SURILMADI: ' + saved);
  await ctx.close();
}

/* ===== 3. BUZILGAN KURSOR va KESH BILAN MOS KELMASLIK ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  /* 3a. qiymat son emas */
  await pg.evaluate(() => localStorage.setItem('birga_delta',
    JSON.stringify({ uid: 'u1', cur: { g1: 'xx' } })));
  await pg.evaluate(() => { window.__SB.order = []; window.__SB.calls = 0; });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => !!window.BIRGA_BUILD, null, { timeout: 15000 });
  await pg.waitForTimeout(1200);
  must((await stat(pg)).calls > 0, 'Buzilgan kursorda TO‘LIQ sinxron qilindi');
  must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).cur.g1) === 10,
       'Kursor qaytadan to‘g‘ri qo‘yildi');

  /* 3b. kursor BOSHQA guruhlar uchun — kesh bilan mos kelmaydi */
  await pg.evaluate(() => localStorage.setItem('birga_delta',
    JSON.stringify({ uid: 'u1', cur: { gZZZ: 7 } })));
  await pg.evaluate(() => { window.__SB.calls = 0; });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => !!window.BIRGA_BUILD, null, { timeout: 15000 });
  await pg.waitForTimeout(1200);
  must((await stat(pg)).calls > 0, 'Kursor keshga mos kelmasa TO‘LIQ sinxron');
  must(/480 000/.test(await screen(pg)), 'Ma‘lumot joyida: 480 000');
  await ctx.close();
}

/* ===== 4. BO'LAKLASH UZILSA — PROGRESS YO'QOLMAYDI, «YAKUNIY EMAS» ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  const mv = (id, t, a, d) => ({ id, group_id: 'g1', type: 'expense', title: t,
    amount: a, paid_by: 'm1', occurred_on: d, splits: [] });
  await put(pg, () => {
    const M = window.__SB;
    M.rev = { g1: 20 };
    M.deltas = [{ cur: { g1: 14 }, more: true, too_old: false, rev: { g1: 20 },
      del: {}, upd: { entries: [{ id: 'e2', group_id: 'g1', type: 'expense',
        title: 'BIRINCHI BO‘LAK', amount: 100000, paid_by: 'm1',
        occurred_on: new Date().toISOString().slice(0, 10), splits: [] }] } }];
    /* ikkinchi bo'lak YO'Q — `deltas` bo'shaydi va javob `null` keladi */
  });
  await tick(pg);
  const c4 = await pg.evaluate(() => {
    const v = JSON.parse(localStorage.getItem('birga_delta') || 'null');
    return v && v.cur ? v.cur.g1 : null;
  });
  must(c4 === 14, 'Birinchi bo‘lakning kursori SAQLANDI: ' + c4);
  must(/580 000/.test(await screen(pg)), 'Birinchi bo‘lak qo‘llandi: 580 000');
  await pg.click('[data-act="nav"][data-screen="reports"]');
  await pg.waitForTimeout(600);
  must(/YAKUNIY emas|to‘liqsiz|tugamadi/i.test(await screen(pg)),
       'Natija «YAKUNIY emas» deb ogohlantirildi');
  /* keyingi tekshiruv AYNAN O'SHA joydan davom etadi */
  await put(pg, () => {
    window.__SB.deltas = [{ cur: { g1: 20 }, more: false, too_old: false, rev: { g1: 20 },
      del: {}, upd: { entries: [{ id: 'e3', group_id: 'g1', type: 'expense',
        title: 'IKKINCHI BO‘LAK', amount: 25000, paid_by: 'm1',
        occurred_on: new Date().toISOString().slice(0, 10), splits: [] }] } }];
  });
  await tick(pg);
  const s4 = await stat(pg);
  must(s4.lastCur && s4.lastCur.g1 === 14,
       'Delta 14 dan davom etdi (boshidan emas): ' + JSON.stringify(s4.lastCur));
  await pg.click('[data-act="nav"][data-screen="home"]');
  await pg.waitForTimeout(500);
  must(/605 000/.test(await screen(pg)), 'Ikkinchi bo‘lakdan keyin jami: 605 000');
  await ctx.close();
}

/* ===== 5. OMBOR HUQUQI QAYTA BERILSA — TO'LIQ SINXRON ===== */
{
  /* DIQQAT: `owner` va `editor` omborni BARIBIR ko‘radi
     (`canSeeStock`), shuning uchun huquq o‘zgarishini faqat
     `viewer` da sinash mumkin. Birinchi urinishda `owner` bilan
     yozilgan va test bekordan yiqilgan edi. */
  const { ctx, pg } = await mk({
    rows: [{ id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u9',
      members: [{ id: 'm1', group_id: 'g1', user_id: 'u1', role: 'viewer',
                  name: 'Men', can_stock: false }],
      entries: [ent('e1', 'Kanselyariya', 480000)], settlements: [],
      stock_items: [], stock_moves: [], group_notes: [] }],
    rev: { g1: 10 }
  });
  /* Ilova IIFE ichida, `state` global emas — keshdan o‘qiymiz. */
  const seen0 = await pg.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('birga_groups_cache_u1') || 'null');
    const g = c && c.groups && c.groups[0];
    return g ? (g.items || []).length : -1;
  });
  must(seen0 === 0, 'Boshida ombor ko‘rinmaydi (can_stock = false): ' + seen0);
  await put(pg, () => {
    const M = window.__SB;
    /* server endi omborni ham beradi */
    M.rows[0].members[0].can_stock = true;
    M.rows[0].stock_items = [{ id: 'i1', group_id: 'g1', name: 'Shakar', unit: 'kg', min_qty: 0 }];
    M.rows[0].stock_moves = [{ id: 'sm1', group_id: 'g1', item_id: 'i1', type: 'in',
      qty: 10, price: 1000, occurred_on: new Date().toISOString().slice(0, 10) }];
    M.rev = { g1: 11 };
    /* delta FAQAT `members` qatorini beradi — ombor tarixi jurnalda eski */
    M.deltas = [{ cur: { g1: 11 }, more: false, too_old: false, rev: { g1: 11 },
      del: {}, upd: { members: [{ id: 'm1', group_id: 'g1', user_id: 'u1',
        role: 'viewer', name: 'Men', can_stock: true }] } }];
    M.calls = 0;
  });
  await tick(pg);
  await pg.waitForTimeout(900);
  must((await stat(pg)).calls > 0,
       'Ombor huquqi qaytarilganda TO‘LIQ sinxron qilindi');
  const st5 = await pg.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('birga_groups_cache_u1') || 'null');
    const g = c && c.groups && c.groups[0];
    return g ? { items: (g.items || []).length, stock: (g.stock || []).length } : null;
  });
  must(st5 && st5.items === 1 && st5.stock === 1,
       'Ombor TARIXI to‘liq yuklandi: ' + JSON.stringify(st5));
  await ctx.close();
}

/* ===== 6. A → B → A: KURSOR ARALASHMAYDI ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta')).uid) === 'u1',
       'Kursor u1 ga tegishli');
  /* B ga o'tamiz */
  await put(pg, () => {
    const M = window.__SB;
    M.uid = 'u2';
    M.rows = [{ id: 'g9', name: 'Boshqa', currency: 'UZS', created_by: 'u2',
      members: [{ id: 'm9', group_id: 'g9', user_id: 'u2', role: 'owner', name: 'B', can_stock: true }],
      entries: [{ id: 'x1', group_id: 'g9', type: 'expense', title: 'B ning yozuvi',
        amount: 30000, paid_by: 'm9', occurred_on: new Date().toISOString().slice(0, 10), splits: [] }],
      settlements: [], stock_items: [], stock_moves: [], group_notes: [] }];
    M.rev = { g9: 50 };
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'b@example.test' } });
  });
  await pg.waitForTimeout(1500);
  const vB = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta') || 'null'));
  must(vB && vB.uid === 'u2', 'Kursor endi u2 ga tegishli: ' + (vB && vB.uid));
  must(vB && vB.cur && vB.cur.g9 === 50 && vB.cur.g1 === undefined,
       'u1 ning guruhi u2 ning kursorida YO‘Q: ' + JSON.stringify(vB && vB.cur));
  must(!/480 000/.test(await screen(pg)), 'u1 ning summasi ko‘rinmaydi');
  /* A ga qaytamiz */
  await put(pg, () => {
    const M = window.__SB;
    M.uid = 'u1';
    M.rows = [{ id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
      members: [{ id: 'm1', group_id: 'g1', user_id: 'u1', role: 'owner', name: 'Men', can_stock: true }],
      entries: [{ id: 'e1', group_id: 'g1', type: 'expense', title: 'Kanselyariya',
        amount: 480000, paid_by: 'm1', occurred_on: new Date().toISOString().slice(0, 10), splits: [] }],
      settlements: [], stock_items: [], stock_moves: [], group_notes: [] }];
    M.rev = { g1: 10 };
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u1', email: null } });
  });
  await pg.waitForTimeout(1500);
  const vA = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_delta') || 'null'));
  must(vA && vA.uid === 'u1' && vA.cur && vA.cur.g9 === undefined,
       'A ga qaytganda B ning guruhi kursorda yo‘q: ' + JSON.stringify(vA && vA.cur));
  must(/480 000/.test(await screen(pg)), 'A ning ma‘lumoti qaytdi: 480 000');
  await ctx.close();
}

/* ===== 7. RUNTIME DAGI O'QISH XATOSI USTIGA YOZILMAYDI ===== */
{
  const { ctx, pg } = await mk({ rows: grp([ent('e1', 'Kanselyariya', 480000)]), rev: { g1: 10 } });
  /* Diskdagi asl nusxani eslab qolamiz */
  const before = await pg.evaluate(() => localStorage.getItem('birga_v1'));
  must(!!before && before.length > 50, 'Diskda ma‘lumot bor');
  /* Endi O'QISH yiqiladi (yozish esa ishlaydi) */
  await pg.evaluate(() => {
    const real = localStorage.getItem.bind(localStorage);
    localStorage.getItem = function (k) {
      if (k === 'birga_v1') throw new Error('TEST-oqilmadi');
      return real(k);
    };
  });
  /* Foydalanuvchi amaliyot qo'shadi — saqlash YIQILISHI kerak */
  await pg.click('[data-act="nav"][data-screen="home"]').catch(() => {});
  await pg.waitForTimeout(300);
  const saved = await pg.evaluate(() => {
    /* `save()` ilova ichida — amaliyot qo'shish orqali chaqiramiz */
    const fab = document.getElementById('fab');
    if (fab) fab.click();
    return true;
  });
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const f = document.querySelector('#modal form');
    if (!f) return;
    const amt = f.querySelector('[name="amount"]');
    if (amt) { amt.value = '12345'; amt.dispatchEvent(new Event('input', { bubbles: true })); }
    const btn = f.querySelector('button[type="submit"]');
    if (btn) btn.click();
  });
  await pg.waitForTimeout(800);
  /* O'qishni tiklaymiz va diskdagi nusxani solishtiramiz */
  const after = await pg.evaluate(() => {
    const real = Object.getPrototypeOf(localStorage).getItem;
    return real.call(localStorage, 'birga_v1');
  });
  must(after === before,
       'O‘qish xatosida disk USTIGA YOZILMADI (bayt-baytigacha o‘sha)');
  must(saved === true, 'Ilova yiqilmadi');
  /* Tekshiruv BEKORGA o‘tib ketmasligi uchun: saqlash HAQIQATAN
     urinilgan va yiqilgan bo‘lishi kerak — buni ekrandagi
     ogohlantirish isbotlaydi (`saveBanner()`). */
  must(/Oxirgi amal saqlanmadi/.test(await screen(pg)),
       'Foydalanuvchiga «saqlanmadi» deb AYTILDI (amal jim o‘tmadi)');
  await ctx.close();
}

must(errs.filter(e => !/supabase|Failed to fetch|TEST-/i.test(e)).length === 0,
     'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
