/* ============ PHASE 04 G — UNUMDORLIK O'LCHOVI =======================
 * Faqat SUN'IY yozuvlar ishlatiladi (`Sinov N`, yumaloq summalar) —
 * haqiqiy shaxsiy yoki moliyaviy ma'lumot YO'Q.
 *
 *   node tools/bench-04.mjs            # hamma hajm, ikki rejim
 *   SIZES=1000,10000 node tools/bench-04.mjs
 *
 * Ikki rejim:
 *   web    — `localStorage` (PWA). ~5 MB chegara bor, shuning uchun
 *            katta hajmlar O'TMAYDI va jadvalda «sig'madi» deb yoziladi.
 *   sqlite — `ST` ning SQLite yo'li, Capacitor plaginining dublyori
 *            bilan. Dublyorning «diski» sahifa XOTIRASIDA — ya'ni
 *            5 MB chegarasi yo'q va 100 000 yozuv ham o'lchanadi.
 *            Native SQLite ning O'ZI bu yerda ishlamaydi (emulator
 *            kerak) — ya'ni bu son ilovaning JS qismining tezligi.
 */
import { chromium } from '../tests/browser.mjs';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
const SIZES = (process.env.SIZES || '1000,10000,25000,50000,100000')
  .split(',').map(s => parseInt(s, 10)).filter(Boolean);
const MODES = (process.env.MODES || 'web,sqlite').split(',');

const ym = new Date().toISOString().slice(0, 7);
const yr = +ym.slice(0, 4);

/* ---- sun'iy ma'lumot: hammasi o'ylab topilgan ---- */
function synth(n) {
  const accounts = [{ id: 'a1', name: 'Sinov naqd', opening: 10000000 },
                    { id: 'a2', name: 'Sinov karta', opening: 5000000 }];
  const categories = [];
  for (let i = 0; i < 12; i++) {
    categories.push({ id: 'c' + i, name: 'Sinov turkum ' + i, kind: i % 3 === 0 ? 'income' : 'expense' });
  }
  const items = [];
  for (let i = 0; i < 40; i++) {
    items.push({ id: 'i' + i, name: 'Sinov tovar ' + i, unit: 'dona', min: 5, cat: 'Sinov ' + (i % 4) });
  }
  const transactions = [], stock = [];
  const day = k => {
    const d = new Date(Date.UTC(yr - 2, 0, 1) + (k % 730) * 86400000);
    return d.toISOString().slice(0, 10);
  };
  for (let i = 0; i < n; i++) {
    transactions.push({
      id: 't' + i, accountId: i % 2 ? 'a2' : 'a1', categoryId: 'c' + (i % 12),
      amount: 10000 + (i % 97) * 1000, type: i % 4 === 0 ? 'income' : 'expense',
      note: 'Sinov yozuvi ' + i, date: day(i)
    });
  }
  const sn = Math.min(n, 20000);                /* ombor harakatlari */
  for (let i = 0; i < sn; i++) {
    stock.push({ id: 's' + i, itemId: 'i' + (i % 40), type: i % 3 === 0 ? 'out' : 'in',
                 qty: 1 + (i % 9), price: 5000 + (i % 50) * 100, date: day(i),
                 party: 'Sinov sherik ' + (i % 25), note: '' });
  }
  return { version: 1, currency: 'UZS', me: { id: 'me', name: 'Sinov' },
           accounts, categories, transactions, budget: { monthly: 5000000 },
           groups: [], items, stock, entryTx: {}, settings: { omborScope: 'local' } };
}

/* ---- SQLite dublyori ----
   «Disk» sahifa XOTIRASIDA (5 MB chegarasi yo'q), lekin urug'
   `addInitScript` ARGUMENTI bilan beriladi — shuning uchun qayta
   yuklangandan keyin ham joyida bo'ladi (CLAUDE.md ▸ tuzoq 31). */
const STUB = seed => {
  window.__D = { birga_v1: seed };
  window.__sq = { sets: 0 };
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      CapacitorSQLite: {
        createConnection: () => Promise.resolve({}),
        open: () => Promise.resolve({}),
        execute: () => Promise.resolve({}),
        query: o => Promise.resolve({ values: /from kv/.test(o.statement)
          ? Object.keys(window.__D).map(k => ({ k, v: window.__D[k] })) : [] }),
        executeSet: o => {
          window.__sq.sets++;
          o.set.forEach(st => {
            if (/^delete/.test(st.statement)) delete window.__D[st.values[0]];
            else window.__D[st.values[0]] = st.values[1];
          });
          return Promise.resolve({ changes: { changes: o.set.length } });
        }
      }
    }
  };
};
/* Web rejimi: urug' `localStorage` ga, har navigatsiyada */
const SEED_WEB = seed => {
  try { localStorage.setItem('birga_v1', seed); window.__fit = true; }
  catch (e) { window.__fit = false; }
};

/* Birinchi chizish: `performance.now()` sahifada NAVIGATSIYA
   BOSHIDAN sanaladi, ya'ni `#screen` to'lgan paytdagi qiymatning
   o'zi — ochilish vaqti. Playwright rAF bo'yicha tekshiradi,
   ya'ni aniqlik bir kadr (~16 ms). */
const SCREEN_FULL = () => {
  const e = document.getElementById('screen');
  return !!e && e.children.length > 0;
};

const ms = v => v == null ? '—' : (v < 10 ? v.toFixed(1) : Math.round(v)) + '';
const kb = v => v == null ? '—' : (v / 1024 >= 1024 ? (v / 1048576).toFixed(1) + ' MB' : Math.round(v / 1024) + ' KB');

/* Ilova ochilgandan keyin bir necha marta qayta chiziladi
   (`ratesLoad`, `sbReady`, `syncChip`). Har `render()` DOM ni
   almashtiradi, ya'ni Playwright ning «element barqarormi»
   tekshiruvi tugamay qolishi mumkin. Shuning uchun o'lchashdan
   oldin TINCHLANISHINI kutamiz: `#fab` 700 ms davomida
   almashmasa — tinch. */
async function settle(pg, ms = 700, max = 15000) {
  const t0 = Date.now();
  await pg.evaluate(() => {
    window.__rv = 0;
    const f = document.getElementById('fabwrap');
    if (!f) return;
    new MutationObserver(() => { window.__rv++; }).observe(
      document.getElementById('screen'), { childList: true });
  });
  while (Date.now() - t0 < max) {
    const a = await pg.evaluate(() => window.__rv);
    await pg.waitForTimeout(ms);
    const b2 = await pg.evaluate(() => window.__rv);
    if (a === b2) return;
  }
}

async function timeNav(pg, sel, waitFor) {
  const t = await pg.evaluate(() => performance.now());
  await pg.click(sel);
  await pg.waitForFunction(waitFor, null, { timeout: 60000 });
  return (await pg.evaluate(() => performance.now())) - t;
}

let STEPCTX = '';
const STEP = n => { if (process.env.BENCH_V) console.log('   .. ' + STEPCTX + ' ' + n); };
const rows = [];
const b = await chromium.launch();

for (const mode of MODES) {
  for (const n of SIZES) {
    const st = synth(n);
    const json = JSON.stringify(st);
    const r = { mode, n, bytes: json.length };
    STEPCTX = mode + '/' + n;
    const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/supabase*.js', rt => rt.abort());
    await pg.route('**/cbu.uz/**', rt => rt.abort());
    await pg.addInitScript(mode === 'sqlite' ? STUB : SEED_WEB, json);
    await pg.goto(BASE + '/index.html', { waitUntil: 'commit' });

    /* `localStorage` ga sig'dimi? (SQLite da bu savol yo'q) */
    let seeded = true;
    if (mode === 'web') {
      try {
        await pg.waitForFunction(() => window.__fit !== undefined, null, { timeout: 30000 });
        seeded = await pg.evaluate(() => window.__fit === true);
      } catch (e) { seeded = false; }
    }
    if (!seeded) {
      r.skip = 'LocalStorage ga sig‘madi';
      rows.push(r); await ctx.close();
      console.log(`${mode} / ${n}: ${r.skip}`);
      continue;
    }

    /* ---- 1. BIRINCHI OCHILISH + dashboard ---- */
    await pg.waitForFunction(SCREEN_FULL, null, { timeout: 120000 });
    r.boot = await pg.evaluate(() => performance.now());
    await settle(pg);

    STEP('amaliyotlar');
    /* ---- 2. Amaliyotlar ekrani ---- */
    try {
    r.tx = await timeNav(pg, '[data-act="nav"][data-screen="tx"]',
      () => !!document.querySelector('#screen .row') && !!document.getElementById('txsearch'));
    STEP('qidiruv');
    /* ---- 3. Qidiruv ---- */
    {
      const before = await pg.locator('#screen .row').count();
      const t = await pg.evaluate(() => performance.now());
      /* Filtr `title` (ya'ni izoh) bo'yicha ham ishlaydi; «Sinov
         yozuvi 999» hamma hajmda BOR va ozgina qator qoldiradi —
         shuning uchun `.row` soni ANIQ o'zgaradi. Keng filtr
         (masalan turkum nomi) 300 ta chegaradan ko'p qoldiradi va
         son o'zgarmaganidan o'lchov to'xtab qolardi. */
      await pg.fill('#txsearch', 'Sinov yozuvi 999');
      await pg.waitForFunction(k => {
        const n = document.querySelectorAll('#screen .row').length;
        return n !== k || !!document.querySelector('#screen .empty');
      }, before, { timeout: 90000 });
      r.search = (await pg.evaluate(() => performance.now())) - t;
      await pg.fill('#txsearch', '');
      await pg.waitForTimeout(200);
    }
    STEP('hisobotlar');
    /* ---- 4. Hisobotlar ---- */
    r.rep = await timeNav(pg, '[data-act="nav"][data-screen="reports"]',
      () => !!document.querySelector('#screen .perbar') && !!document.querySelector('#screen .kv'));
    STEP('ombor');
    /* ---- 5. Ombor (FIFO) ---- */
    r.fifo = await timeNav(pg, '[data-act="nav"][data-screen="ombor"]',
      () => (document.getElementById('screen').innerText || '').indexOf('Ombor qiymati') >= 0);

    } catch (e) { r.err = String(e).slice(0, 60); }

    STEP('xotira');
    /* ---- 6. JS heap: eksport/import dan OLDIN (ular vaqtincha
       ikkinchi nusxa yasaydi va o'lchovni buzadi) ---- */
    try {
      r.heap = await pg.evaluate(() => (performance.memory && performance.memory.usedJSHeapSize) || null);
    } catch (e) { r.heap = null; }

    STEP('saqlash');
    /* ---- 7. Saqlash (bitta amaliyot qo'shish) ---- */
    try {
      await pg.click('[data-act="nav"][data-screen="home"]');
      await settle(pg);
      await pg.click('#fab');
      await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 10000 });
      await pg.fill('#modal input[name="amount"]', '12000');
      const t = await pg.evaluate(() => performance.now());
      await pg.click('#modal button[type="submit"]');
      await pg.waitForFunction(() => document.querySelectorAll('#modal .sheet').length === 0, null, { timeout: 60000 });
      r.save = (await pg.evaluate(() => performance.now())) - t;
    } catch (e) { r.save = null; }

    STEP('eksport');
    /* ---- 7. Eksport (kanonik JSON + SHA-256) ---- */
    try {
      await pg.click('[data-act="nav"][data-screen="profil"]');
      await settle(pg);
      await pg.click('[data-screen="settings"]');
      await settle(pg);
      const t = await pg.evaluate(() => performance.now());
      await pg.click('[data-act="data-io"]');
      await pg.locator('#ioout').waitFor({ state: 'visible', timeout: 90000 });
      await pg.waitForFunction(() => { const e = document.getElementById('ioout'); return !!e && e.value.length > 1000; }, null, { timeout: 90000 });
      r.exp = (await pg.evaluate(() => performance.now())) - t;
      r.expBytes = await pg.evaluate(() => document.getElementById('ioout').value.length);
      /* ---- 8. Import (xesh tekshiruvi + bitta tranzaksiya) ---- */
      const raw = await pg.evaluate(() => document.getElementById('ioout').value);
      pg.on('dialog', d => d.accept().catch(() => {}));
      /* `page.fill` 10 MB satrda sekin (har belgini tekshiradi) —
         forma `f.in.value` ni o'qiydi, ya'ni to'g'ridan-to'g'ri
         qo'yish o'lchovni buzmaydi va to'xtab qolmaydi. */
      await pg.evaluate(v => {
        const t = document.querySelector('#modal textarea[name="in"]');
        t.value = v;
      }, raw);
      const t2 = await pg.evaluate(() => performance.now());
      await pg.click('#modal button[type="submit"]');
      await pg.waitForFunction(() => document.querySelectorAll('#modal .sheet').length === 0, null, { timeout: 120000 });
      r.imp = (await pg.evaluate(() => performance.now())) - t2;
    } catch (e) { r.expErr = String(e).split('\n')[0].slice(0, 90); if (process.env.BENCH_V) console.log('   !! eksport/import:', r.expErr); }

    r.errs = errs.length;
    rows.push(r);
    console.log(`${mode} / ${n}: boot ${ms(r.boot)} ms, amaliyotlar ${ms(r.tx)} ms, ` +
                `hisobot ${ms(r.rep)} ms, ombor ${ms(r.fifo)} ms, saqlash ${ms(r.save)} ms, ` +
                `eksport ${ms(r.exp)} ms, import ${ms(r.imp)} ms, heap ${kb(r.heap)}, xato ${r.errs}`);
    await ctx.close();
  }
}
await b.close();

/* ---- jadval ---- */
const head = '| Rejim | Amaliyot | Hujjat | Ochilish | Amaliyotlar | Qidiruv | Hisobotlar | Ombor (FIFO) | Saqlash | Eksport | Import | JS heap | Xato |';
const dash = '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|';
const body = rows.map(r => r.skip
  ? `| ${r.mode} | ${r.n.toLocaleString('ru')} | ${kb(r.bytes)} | ${r.skip} | | | | | | | | | |`
  : `| ${r.mode} | ${r.n.toLocaleString('ru')} | ${kb(r.bytes)} | ${ms(r.boot)} ms | ${ms(r.tx)} ms | ` +
    `${ms(r.search)} ms | ${ms(r.rep)} ms | ${ms(r.fifo)} ms | ${ms(r.save)} ms | ${ms(r.exp)} ms | ` +
    `${ms(r.imp)} ms | ${kb(r.heap)} | ${r.errs} |`).join('\n');
console.log('\n' + head + '\n' + dash + '\n' + body);
