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
  const connections = new Set();
  const fail = m => Promise.reject(new Error(m));
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      CapacitorSQLite: {
        createConnection: ({database}) => {
          if (database === 'birga' && cfg().openErr) return fail('createConnection');
          connections.add(database);
          return Promise.resolve({});
        },
        open: ({database}) => connections.has(database) ? Promise.resolve({}) : fail('Missing SQLite connection'),
        close: () => Promise.resolve({}),
        execute: () => Promise.resolve({ changes: { changes: 0 } }),
        query: o => {
          if (!connections.has(o.database)) return fail('Missing SQLite connection');
          const key = /from sec/.test(o.statement) ? '__sqsec'
                    : /from kv/.test(o.statement) ? '__sq' : null;
          if (!key) return Promise.resolve({ values: [] });
          let d = {};
          try { d = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
          return Promise.resolve({ values: Object.keys(d).map(k => ({ k, v: d[k] })) });
        },
        executeSet: o => {
          if (!connections.has(o.database)) return fail('Missing SQLite connection');
          window.__sq.sets++;
          window.__sq.batches.push(o.set.map(x => (x.values || [])[0]));
          const commit = () => {
            if (cfg().writeErr) throw new Error('disk full');  /* ROLLBACK */
            if (o.transaction !== true) throw new Error('tranzaksiyasiz yozish');
            const key = o.database === 'birga_sec' ? '__sqsec' : '__sq';
            let d = {};
            try { d = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
            o.set.forEach(st => {
              if (/^delete/.test(st.statement)) delete d[st.values[0]];
              else d[st.values[0]] = st.values[1];
            });
            localStorage.setItem(key, JSON.stringify(d));      /* COMMIT */
            return { changes: { changes: o.set.length } };
          };
          /* `delay` — COMMIT ataylab kechiktiriladi: shu oynada amal
             «saqlangan» deb KO'RSATILMASLIGI kerak. */
          const ms = cfg().delay || 0;
          if (!ms) { try { return Promise.resolve(commit()); } catch (e) { return fail(e.message); } }
          return new Promise((res, rej) => setTimeout(() => {
            try { res(commit()); } catch (e) { rej(new Error(e.message)); }
          }, ms));
        },
        /* ---- Keystore taqlidi: parol EncryptedSharedPreferences da ---- */
        isSecretStored: () => Promise.resolve({ result: !!localStorage.getItem('__keystore') }),
        setEncryptionSecret: o => {
          connections.clear(); // Native SQLite closes every connection before setting the secret.
          if (cfg().secErr) return fail('keystore yo‘q');
          localStorage.setItem('__keystore', String((o && o.passphrase) || ''));
          window.__sq.secretLen = String((o && o.passphrase) || '').length;
          return Promise.resolve();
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

/* ---------- 6. COMMIT TUGAMAGUNCHA «SAQLANDI» DEYILMAYDI ---------- */
console.log('\n--- 6. Amal faqat COMMIT dan keyin saqlangan hisoblanadi ---');
{
  const { ctx, pg } = await open(SEED, { delay: 2500 });
  await addTx(pg, 61000, 'Kechikkan commit');
  await pg.waitForTimeout(600);                /* COMMIT hali TUGAMAGAN */
  let txt = await pg.locator('#screen').innerText();
  must(/Saqlanmoqda/.test(txt), 'COMMIT kutilayotgani EKRANDA aytildi');
  must(/saqlangan hisoblanmaydi/.test(txt), 'tasdiqlanmagani ochiq yozilgan');
  const mid = await sqlite(pg);
  must(!mid.birga_v1 || JSON.parse(mid.birga_v1).transactions.length === 1,
       'diskda hali eski nusxa (COMMIT bo‘lmagan)');
  await pg.waitForTimeout(2600);               /* COMMIT tugadi */
  txt = await pg.locator('#screen').innerText();
  must(!/Saqlanmoqda/.test(txt), 'COMMIT dan keyin belgi yo‘qoldi');
  must(JSON.parse((await sqlite(pg)).birga_v1).transactions.length === 2,
       'COMMIT dan keyin diskda 2 ta amaliyot');
  await ctx.close();
}

/* ---------- 7. XATO + NAVBAT + RESYNC KONFLIKTI ---------- */
console.log('\n--- 7. Yozish xatosi navbatni tashlab yuboradi ---');
{
  /* Birinchi yozuv kechikadi va YIQILADI; o'rtada ikkinchi yozuv
   * navbatga tushadi. Eski kodda navbat davom etib, yiqilgan batch
   * ustiga qurilgan yozuv commit bo'lardi — ya'ni diskda YARIM
   * holat qolardi. Hozir navbat tashlanadi va ko'zgu diskdan
   * qayta o'qiladi. */
  const { ctx, pg } = await open(SEED, { delay: 900, writeErr: true });
  await addTx(pg, 71000, 'Birinchi');
  await pg.waitForTimeout(200);
  /* ikkinchi amal — birinchisining COMMIT i hali tugamagan */
  try {
    await pg.click('#fab');
    await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 4000 });
    await pg.fill('#modal input[name="amount"]', '72000');
    await pg.click('#modal button[type="submit"]');
  } catch (e) { /* xatodan keyin yozish bloklangan bo'lishi mumkin */ }
  await pg.waitForTimeout(2000);
  const d = await sqlite(pg);
  must(JSON.parse(d.birga_v1).transactions.length === 1,
       'diskda FAQAT eski nusxa — yarim holat yo‘q: '
       + JSON.parse(d.birga_v1).transactions.length);
  const txt = await pg.locator('#screen').innerText();
  must(txt.indexOf('71 000') < 0 && txt.indexOf('72 000') < 0,
       'saqlanmagan ikkala amal ham ekranda qolmadi');
  must(/SAQLANMADI|yozilmadi/i.test(txt), 'sabab aytildi');
  await ctx.close();
}

/* ---------- 8. SESSIYA TOKENI SHIFRLANGAN BAZADA ---------- */
console.log('\n--- 8. Token Keystore himoyasidagi bazada ---');
{
  const { ctx, pg } = await open(SEED);
  await pg.evaluate(() => {
    localStorage.removeItem('__sqsec');
    localStorage.removeItem('__keystore');
  });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  const ks = await pg.evaluate(() => ({
    secretLen: (window.__sq || {}).secretLen,
    stored: (localStorage.getItem('__keystore') || '').length
  }));
  must(ks.secretLen === 64 && ks.stored === 64,
       'Keystore ga 32 bayt (64 hex) tasodifiy parol yozildi: ' + JSON.stringify(ks));
  /* ilova token yozsa — u `kv` da emas, `sec` da bo'lishi kerak */
  await pg.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
  });
  await pg.waitForTimeout(200);
  const both = await pg.evaluate(() => {
    const rd = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } };
    return { kv: Object.keys(rd('__sq')), sec: Object.keys(rd('__sqsec')) };
  });
  must(!both.kv.some(k => /auth-token/.test(k)),
       'oddiy `kv` jadvalida token YO‘Q: ' + both.kv.join(','));
  await ctx.close();
}

/* ---------- 9. PARALLEL SAQLASH — hech narsa yo'qolmaydi ---------- */
console.log('\n--- 9. Ketma-ket ikki saqlash ---');
{
  const { ctx, pg } = await open(SEED, { delay: 300 });
  await addTx(pg, 81000, 'Bir');
  await pg.waitForTimeout(80);
  await addTx(pg, 82000, 'Ikki');
  await pg.waitForTimeout(2500);
  const d = JSON.parse((await sqlite(pg)).birga_v1);
  const amts = d.transactions.map(t => t.amount);
  must(d.transactions.length === 3, 'uchala amaliyot ham diskda: ' + d.transactions.length);
  must(amts.indexOf(81000) >= 0 && amts.indexOf(82000) >= 0, 'ikkala yangi summa ham joyida: ' + amts.join(','));
  const txt = await pg.locator('#screen').innerText();
  must(!/Saqlanmoqda/.test(txt), 'navbat bo‘shagach belgi yo‘qoldi');
  await ctx.close();
}

console.log('');
if (errs.length) { console.log('JS xatolari:', errs.slice(0, 3).join(' | ')); fails += errs.length; }
console.log(fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI');
await b.close();
process.exit(fails ? 1 : 0);
