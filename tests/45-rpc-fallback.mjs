import { chromium } from './browser.mjs';

/* ================= PHASE 02.1 — RPC FALLBACK QAT'IY BO'LSIN ===========
 * `add_member` / `invite_link` RPC lari HAR QANDAY xatoda eski yo'lga
 * qaytardi: «permission denied», timeout va tarmoq xatosi ham «eski
 * sxema» deb qabul qilinib, xavfsizlik chetlab o'tilardi.
 *
 * Endi faqat «funksiya umuman yo'q» (PGRST202 / 42883) da qaytadi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const ym = new Date().toISOString().slice(0, 7);

const GROUP = {
  id: 'g1', name: 'Ish guruhi', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true },
            { id: 'm2', name: 'Bo‘sh o‘rin', user_id: null, role: 'viewer', can_stock: false,
              claim_token: 'ESKI-TOKEN' }],
  entries: [], settlements: [], stock_items: [], stock_moves: [], group_notes: []
};

/* rpcErr: null = RPC ishlaydi | obyekt = shu xato qaytadi | 'throw' = promise rad etadi */
const mk = async (cfg) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const dialogs = [];
  pg.on('dialog', d => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  await pg.addInitScript(c => {
    window.__SB = Object.assign({ rpcErr: null, rpcEmpty: false, group: null, inserts: [], rpcCalls: [] }, c);
    const M = window.__SB;
    const rpcAnswer = (name, args) => {
      M.rpcCalls.push(name);
      if (M.rpcErr === 'throw') return Promise.reject(new Error('Failed to fetch'));
      if (M.rpcErr) return Promise.resolve({ error: M.rpcErr, data: null });
      /* MUVAFFAQIYATLI, LEKIN BO'SH TANA (PostgREST `returns void`,
         RLS filtri, yoki proksi javobni kesib yuborgan holat) */
      if (M.rpcEmpty) return Promise.resolve({ error: null, data: null });
      if (name === 'add_member') {
        const id = 'new-' + (M.inserts.length + M.rpcCalls.length);
        M.group.members.push({ id: id, name: args.p_name, user_id: null, role: 'viewer', can_stock: false });
        return Promise.resolve({ error: null, data: { id: id, name: args.p_name } });
      }
      if (name === 'invite_link') return Promise.resolve({ error: null, data: 'SERVER-TOKEN-OK' });
      return Promise.resolve({ error: null, data: null });
    };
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
        rpc: rpcAnswer,
        from: () => ({
          select: () => Promise.resolve({ error: null, data: [M.group] }),
          insert: function (row) {
            M.inserts.push(row);
            const id = 'direct-' + M.inserts.length;
            M.group.members.push({ id: id, name: row.name, user_id: null, role: 'viewer',
                                   can_stock: false, claim_token: row.claim_token });
            const res = { error: null, data: { id: id } };
            return { select: () => ({ single: () => Promise.resolve(res) }) };
          },
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, cfg);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' }, accounts: [], categories: [],
    transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {}, settings: {}
  })));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1000);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  const row = pg.locator('[data-act="open-group"], .row[data-act]').first();
  if (await row.count()) { await row.click(); await pg.waitForTimeout(500); }
  /* A'zolar kartasi «Balanslar» tabida */
  const tab = pg.locator('[data-act="gtab"][data-tab="balances"]').first();
  if (await tab.count()) { await tab.click(); await pg.waitForTimeout(450); }
  return { ctx, pg, dialogs };
};

const addMember = async (pg, name) => {
  const btn = pg.locator('[data-act="add-member"]').first();
  if (!(await btn.count())) return false;
  await btn.click();
  await pg.locator('#modal input[name="n"]').waitFor({ state: 'visible', timeout: 5000 });
  await pg.fill('#modal input[name="n"]', name);
  await pg.click('#modal button[type="submit"]');
  await pg.waitForTimeout(800);
  return true;
};

/* ================= 1. FUNKSIYA YO'Q — eski yo'lga qaytadi ============= */
{
  const { ctx, pg } = await mk({ group: JSON.parse(JSON.stringify(GROUP)),
                                 rpcErr: { code: 'PGRST202', message: 'Could not find the function public.add_member' } });
  must(await addMember(pg, 'Eski sxema'), 'A‘zo qo‘shish oynasi ochildi');
  const st = await pg.evaluate(() => ({ ins: window.__SB.inserts.length, rpc: window.__SB.rpcCalls.length }));
  must(st.rpc >= 1 && st.ins === 1, 'PGRST202 da eski yo‘l ishladi (rpc=' + st.rpc + ', insert=' + st.ins + ')');
  const tok = await pg.evaluate(() => (window.__SB.inserts[0] || {}).claim_token || '');
  must(tok.length === 32, 'Eski yo‘lda token mijozda yaratildi (32 belgi): ' + tok.length);
  await ctx.close();
}

/* ================= 2. RUXSAT YO'Q — eski yo'lga QAYTMAYDI ============ */
{
  const { ctx, pg, dialogs } = await mk({ group: JSON.parse(JSON.stringify(GROUP)),
    rpcErr: { code: '42501', message: 'permission denied for function add_member' } });
  dialogs.length = 0;
  await addMember(pg, 'Ruxsatsiz');
  const st = await pg.evaluate(() => ({ ins: window.__SB.inserts.length, rpc: window.__SB.rpcCalls.length }));
  must(st.rpc >= 1, 'RPC chaqirildi');
  must(st.ins === 0, '«permission denied» da ESKI YO‘LGA O‘TILMADI (insert=' + st.ins + ')');
  must(dialogs.length > 0, 'Foydalanuvchiga xato aytildi: ' + (dialogs[0] || '').slice(0, 60));
  await ctx.close();
}

/* ================= 3. TARMOQ XATOSI — ham qaytmaydi ================== */
{
  const { ctx, pg, dialogs } = await mk({ group: JSON.parse(JSON.stringify(GROUP)), rpcErr: 'throw' });
  dialogs.length = 0;
  await addMember(pg, 'Tarmoqsiz');
  const st = await pg.evaluate(() => ({ ins: window.__SB.inserts.length }));
  must(st.ins === 0, 'Tarmoq xatosida eski yo‘lga o‘tilmadi');
  must(dialogs.length > 0, 'Tarmoq xatosi aytildi');
  await ctx.close();
}

/* ================= 4. TIMEOUT (javob umuman kelmaydi) ================ */
{
  const { ctx, pg, dialogs } = await mk({ group: JSON.parse(JSON.stringify(GROUP)),
    rpcErr: { code: 'PGRST301', message: 'statement timeout' } });
  dialogs.length = 0;
  await addMember(pg, 'Kechikdi');
  must(await pg.evaluate(() => window.__SB.inserts.length) === 0,
       'Timeout da ham eski yo‘lga o‘tilmadi');
  await ctx.close();
}

/* ================= 5. IKKI MARTA BOSISH — bitta a‘zo ================= */
{
  const { ctx, pg } = await mk({ group: JSON.parse(JSON.stringify(GROUP)), rpcErr: null });
  const btn = pg.locator('[data-act="add-member"]').first();
  must(await btn.count() === 1, 'A‘zo qo‘shish tugmasi bor');
  await btn.click();
  await pg.locator('#modal input[name="n"]').waitFor({ state: 'visible', timeout: 5000 });
  await pg.fill('#modal input[name="n"]', 'Ikki marta');
  const sub = pg.locator('#modal button[type="submit"]');
  await sub.click();
  await sub.click({ force: true }).catch(() => {});
  await sub.click({ force: true }).catch(() => {});
  await pg.waitForTimeout(900);
  const calls = await pg.evaluate(() => window.__SB.rpcCalls.filter(x => x === 'add_member').length);
  must(calls === 1, 'Uch marta bosilsa ham a‘zo BIR MARTA yaratildi (add_member × ' + calls + ')');
  await ctx.close();
}

/* ================= 6. TAKLIF HAVOLASI ================= */
{
  /* ruxsat yo'q → havola ko'rsatilmaydi, eski tokenga tushib qolmaydi */
  const { ctx, pg, dialogs } = await mk({ group: JSON.parse(JSON.stringify(GROUP)),
    rpcErr: { code: '42501', message: 'permission denied for function invite_link' } });
  dialogs.length = 0;
  const inv = pg.locator('[data-act="invite-member"], [data-act="mperm"]').first();
  await pg.evaluate(() => { window.__openInvite = true; });
  /* taklif tugmasi a'zolar ro'yxatida — «Bo‘sh o‘rin» qatorida */
  const invBtn = pg.locator('[data-act="invite-member"]').first();
  if (await invBtn.count()) {
    await invBtn.click(); await pg.waitForTimeout(700);
    must(await pg.locator('#modal .sheet').count() === 0, 'Xatoda taklif oynasi OCHILMADI');
    must(dialogs.some(m => /havolani olib bo.lmadi|urinib/i.test(m)), 'Sabab aytildi: ' + (dialogs[0] || '').slice(0, 50));
    must(!(await pg.locator('#screen').textContent()).includes('ESKI-TOKEN'),
         'Eski token ekranga chiqmadi');
  } else {
    must(true, '(taklif tugmasi bu ekranda yo‘q — o‘tkazib yuborildi)');
  }
  await ctx.close();
}
{
  /* RPC ishlaydi → serverdagi token ishlatiladi, mijozdagi eskisi EMAS */
  const { ctx, pg } = await mk({ group: JSON.parse(JSON.stringify(GROUP)), rpcErr: null });
  const invBtn = pg.locator('[data-act="invite-member"]').first();
  if (await invBtn.count()) {
    await invBtn.click();
    await pg.locator('#modal .sheet').waitFor({ state: 'attached', timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(500);
    const txt = await pg.locator('#modal').textContent();
    must(/SERVER-TOKEN-OK/.test(txt), 'Havola SERVERDAN olingan token bilan');
    must(!/ESKI-TOKEN/.test(txt), 'Mijozdagi eski token ishlatilmadi');
  } else {
    must(true, '(taklif tugmasi yo‘q — o‘tkazib yuborildi)');
  }
  await ctx.close();
}

/* ===== 7. RPC ISHLADI, LEKIN JAVOB BO'SH — QAYTA INSERT QILINMAYDI ====
 * PHASE 03.6 auditi. Avval bu holat ham `direct()` ga tushardi: RPC
 * a'zoni allaqachon yaratgan bo'lsa, ikkinchi insert uni IKKI MARTA
 * yozardi — guruhda ikkita bir xil a'zo paydo bo'lardi.
 */
{
  const { ctx, pg, dialogs } = await mk({ group: JSON.parse(JSON.stringify(GROUP)),
                                          rpcErr: null, rpcEmpty: true });
  dialogs.length = 0;
  await addMember(pg, 'Bo‘sh javob');
  const st = await pg.evaluate(() => ({ ins: window.__SB.inserts.length,
                                        rpc: window.__SB.rpcCalls.filter(x => x === 'add_member').length }));
  must(st.rpc === 1, 'add_member bir marta chaqirildi');
  must(st.ins === 0, 'Bo‘sh javobda QAYTA INSERT QILINMADI (insert=' + st.ins + ')');
  must(dialogs.some(m => /javob bo.sh qaytdi/i.test(m)),
       'Foydalanuvchiga holat aytildi: ' + (dialogs[0] || '').slice(0, 70));
  const names = await pg.evaluate(() => window.__SB.group.members.map(m => m.name).join(','));
  must((names.match(/Bo‘sh javob/g) || []).length === 0,
       'Guruhda takroriy a‘zo paydo bo‘lmadi: ' + names);
  await ctx.close();
}
{
  /* invite_link bo'sh javob qaytarsa — ESKI TOKENGA tushib qolmaydi */
  const { ctx, pg, dialogs } = await mk({ group: JSON.parse(JSON.stringify(GROUP)),
                                          rpcErr: null, rpcEmpty: true });
  dialogs.length = 0;
  const invBtn = pg.locator('[data-act="invite-member"]').first();
  if (await invBtn.count()) {
    await invBtn.click(); await pg.waitForTimeout(700);
    must(await pg.locator('#modal .sheet').count() === 0,
         'Bo‘sh javobda taklif oynasi OCHILMADI');
    must(!(await pg.locator('#screen').textContent()).includes('ESKI-TOKEN'),
         'Eski token ishlatilmadi');
    must(dialogs.length > 0, 'Sabab aytildi: ' + (dialogs[0] || '').slice(0, 70));
  } else {
    must(true, '(taklif tugmasi yo‘q — o‘tkazib yuborildi)');
  }
  await ctx.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
