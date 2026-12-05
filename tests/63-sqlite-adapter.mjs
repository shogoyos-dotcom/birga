import { chromium } from './browser.mjs';

/* ============ PHASE 04 D — SQLITE STORAGE ADAPTER =====================
 * `ST` — diskka tegadigan YAGONA joy. Web da u `localStorage` ustidagi
 * qobiq, Android da esa SQLite. Bu test SQLite yo'lini Capacitor
 * plaginining DUBLYORI bilan yurgizadi, ya'ni:
 *
 *   • adapterning mantig'i (navbat, tranzaksiya, rollback, hydrate,
 *     xavfsiz tiklash rejimi) HAQIQATAN tekshiriladi;
 *   • `@capacitor-community/sqlite` ning NATIVE qismi tekshirilmaydi —
 *     buning uchun emulator kerak (HISOBOT-04.md da ochiq yozilgan).
 *
 * Dublyorning «diski» — `localStorage['__sq']`. Ilovaning O'ZI
 * `localStorage` ga umuman tegmasligi kerak: shu ham tekshiriladi,
 * ya'ni SQLite haqiqatan YAGONA do'kon.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a', categoryId: 'ce', amount: 12345678,
                   type: 'expense', note: 'Birinchi', date: ym + '-05' }],
  budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {}, settings: {}
};

/* Capacitor + CapacitorSQLite dublyori. Konfiguratsiya
 * `localStorage['__sqcfg']` dan O'QILADI — shuning uchun «endi yozish
 * yiqiladi» holati QAYTA YUKLANGANDAN KEYIN ham saqlanadi
 * (CLAUDE.md ▸ tuzoq 31). */
const STUB = () => {
  const cfg = () => { try { return JSON.parse(localStorage.getItem('__sqcfg') || '{}'); } catch (e) { return {}; } };
  const disk = () => { try { return JSON.parse(localStorage.getItem('__sq') || '{}'); } catch (e) { return {}; } };
  const flush = d => localStorage.setItem('__sq', JSON.stringify(d));
  window.__sq = { sets: 0, batches: [] };
  const fail = m => Promise.reject(new Error(m));
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      CapacitorSQLite: {
        createConnection: () => cfg().openErr ? fail('createConnection') : Promise.resolve({}),
        open: () => Promise.resolve({}),
        close: () => Promise.resolve({}),
        execute: () => Promise.resolve({ changes: { changes: 0 } }),
        query: o => {
          if (!/from kv/.test(o.statement)) return Promise.resolve({ values: [] });
          const d = disk();
          return Promise.resolve({ values: Object.keys(d).map(k => ({ k, v: d[k] })) });
        },
        executeSet: o => {
          window.__sq.sets++;
          window.__sq.batches.push(o.set.map(x => (x.values || [])[0]));
          if (cfg().writeErr) return fail('disk full');      /* ROLLBACK */
          if (o.transaction !== true) return fail('tranzaksiyasiz yozish');
          const d = disk();
          o.set.forEach(st => {
            if (/^delete/.test(st.statement)) delete d[st.values[0]];
            else d[st.values[0]] = st.values[1];
          });
          flush(d);                                          /* COMMIT */
          return Promise.resolve({ changes: { changes: o.set.length } });
        }
      }
    }
  };
};

const b = await chromium.launch();
const errs = [];
const open = async (seed, cfg) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.addInitScript(STUB);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  if (seed !== undefined || cfg !== undefined) {
    await pg.evaluate(([s, c]) => {
      if (s) localStorage.setItem('__sq', JSON.stringify({ birga_v1: JSON.stringify(s) }));
      if (c) localStorage.setItem('__sqcfg', JSON.stringify(c));
    }, [seed, cfg]);
    await pg.reload({ waitUntil: 'domcontentloaded' });
  }
  await pg.waitForTimeout(700);
  return { ctx, pg };
};
const addTx = async (pg, amount, note) => {
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 8000 });
  await pg.fill('#modal input[name="amount"]', String(amount));
  await pg.fill('#modal input[name="note"]', note);
  await pg.click('#modal button[type="submit"]');
};
const sqlite = pg => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('__sq') || '{}'); } catch (e) { return {}; } });
const lsKeys = pg => pg.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('birga') === 0));

/* ---------- 1. SQLite dan o'qiladi, LocalStorage ga yozilmaydi ---------- */
console.log('\n--- 1. SQLite = yagona do‘kon ---');
{
  const { ctx, pg } = await open(SEED);
  const txt = await pg.locator('#screen').innerText();
  must(/12\s?345\s?678|Birinchi/.test(txt) || txt.indexOf('4 987') >= 0,
       'SQLite dagi ma‘lumot bilan ochildi');
  must((await lsKeys(pg)).length === 0,
       'ilova LocalStorage ga `birga*` kalit YOZMADI (SQLite yagona do‘kon)');

  /* yangi amaliyot qo'shamiz */
  await addTx(pg, 777000, 'Ikkinchi');
  await pg.waitForTimeout(500);
  const d = await sqlite(pg);
  const st = JSON.parse(d.birga_v1 || '{}');
  must((st.transactions || []).length === 2, 'yangi amaliyot SQLite ga yozildi');
  const amt = (st.transactions || []).map(t => t.amount);
  must(amt.indexOf(777000) >= 0 && amt.indexOf(12345678) >= 0,
       'summalar BUTUN SON bo‘lib qoldi (tiyin yo‘qolmadi): ' + amt.join(', '));
  must((await lsKeys(pg)).length === 0, 'yozishdan keyin ham LocalStorage toza');

  /* qayta yuklanishdan keyin ham joyida */
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(700);
  const d2 = JSON.parse((await sqlite(pg)).birga_v1 || '{}');
  must((d2.transactions || []).length === 2, 'qayta yuklangandan keyin ham 2 ta amaliyot');
  await ctx.close();
}

/* ---------- 2. Bitta amal = BITTA tranzaksiya ---------- */
console.log('\n--- 2. Atomarlik: bitta amal, bitta tranzaksiya ---');
{
  const { ctx, pg } = await open(SEED);
  await pg.evaluate(() => { window.__sq.sets = 0; window.__sq.batches = []; });
  await addTx(pg, 41000, 'Uchinchi');
  await pg.waitForTimeout(600);
  const q = await pg.evaluate(() => window.__sq);
  must(q.sets === 1, 'bitta amaliyot uchun `executeSet` AYNAN bir marta: ' + q.sets);
  const b0 = q.batches[0] || [];
  must(b0.indexOf('birga_v1') >= 0 && b0.indexOf('birga_v1_w') >= 0,
       'holat va muhr BITTA tranzaksiyada: ' + b0.join(', '));
  await ctx.close();
}

/* ---------- 3. ROLLBACK: saqlanmagan amal ekranda QOLMAYDI ---------- */
console.log('\n--- 3. Rollback — «saqlandi» deb ko‘rinmaydi ---');
{
  const { ctx, pg } = await open(SEED, { writeErr: true });
  const before = JSON.parse((await sqlite(pg)).birga_v1 || '{}');
  must((before.transactions || []).length === 1, 'boshida 1 ta amaliyot');

  await addTx(pg, 999000, 'Saqlanmaydi');
  await pg.waitForTimeout(900);

  const after = JSON.parse((await sqlite(pg)).birga_v1 || '{}');
  must((after.transactions || []).length === 1,
       'SQLite da hech narsa o‘zgarmadi (ROLLBACK): ' + (after.transactions || []).length);
  const txt = await pg.locator('#screen').innerText();
  must(txt.indexOf('999 000') < 0 && txt.indexOf('999000') < 0,
       'saqlanmagan amal EKRANDA qolmadi');
  must(/saqlan|yozilmadi|xotira/i.test(txt), 'sababi ekranda yozilgan');
  await ctx.close();
}

/* ---------- 4. SQLite OCHILMADI → xavfsiz tiklash rejimi ---------- */
console.log('\n--- 4. SQLite ochilmadi — jim eski nusxaga qaytilmaydi ---');
{
  const { ctx, pg } = await open(SEED, { openErr: true });
  const txt = await pg.locator('#screen').innerText();
  must(/o‘qilmadi|o‘qilmad|tiklash|Ma‘lumot/i.test(txt), 'sabab ekranda: ' + txt.slice(0, 60));
  const fab = await pg.locator('#fabwrap').evaluate(e => e.hidden);
  must(fab === true, 'FAB yashirilgan — yozish yo‘li yopiq');

  /* yozishga urinish — ma'lumot O'ZGARMAYDI */
  await pg.evaluate(() => { try { localStorage.setItem('__sqcfg', '{}'); } catch (e) {} });
  const d = await sqlite(pg);
  must(JSON.parse(d.birga_v1 || '{}').transactions.length === 1,
       'SQLite dagi asl nusxa JOYIDA qoldi');
  must((await lsKeys(pg)).length === 0,
       'eskirgan LocalStorage nusxasiga JIM qaytilmadi');
  await ctx.close();
}

/* ---------- 5. Bo'sh disk — namuna ma'lumot YARATILMAYDI ---------- */
console.log('\n--- 5. Bo‘sh SQLite — demo ma‘lumot yo‘q ---');
{
  const { ctx, pg } = await open();
  await pg.waitForTimeout(400);
  const d = await sqlite(pg);
  const st = d.birga_v1 ? JSON.parse(d.birga_v1) : null;
  must(!st || (st.transactions || []).length === 0,
       'bo‘sh hisobga amaliyot QO‘SHILMADI');
  must(!st || (st.accounts || []).length === 0, 'hisob ham qo‘shilmadi');
  await ctx.close();
}

console.log('');
if (errs.length) { console.log('JS xatolari:', errs.slice(0, 3).join(' | ')); fails += errs.length; }
console.log(fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI');
await b.close();
process.exit(fails ? 1 : 0);
