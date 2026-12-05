import { chromium } from './browser.mjs';

/* ================= PHASE 02 — ZAXIRA NUSXASI =================
 * Eksport to'liqligi va importning xavfsizligi: noto'g'ri fayl
 * bloklanadi, ustiga yozishdan oldin aniq ogohlantiriladi, yozish
 * yiqilsa ESKI holat joyida qoladi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const ym = new Date().toISOString().slice(0, 7);

const FULL = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Dilshod' },
  accounts: [{ id: 'a-naqd', name: 'Naqd pul', opening: 1750000 },
             { id: 'a-karta', name: 'Plastik karta', opening: 3200000 }],
  categories: [{ id: 'c-oziq', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'c-oylik', name: 'Oylik', kind: 'income' }],
  transactions: [
    { id: 'tx-1', accountId: 'a-karta', categoryId: 'c-oylik', amount: 5400000, type: 'income', note: 'Oylik', date: ym + '-03' },
    { id: 'tx-2', accountId: 'a-naqd', categoryId: 'c-oziq', amount: 238000, type: 'expense', note: 'Bozorlik', date: ym + '-07' }
  ],
  budget: { monthly: 4000000 }, groups: [],
  items: [{ id: 'it-shakar', name: 'Shakar', unit: 'kg', min: 10, cat: 'Oziq-ovqat' }],
  stock: [{ id: 'sm-1', itemId: 'it-shakar', type: 'in', qty: 120, price: 11500, date: ym + '-05', note: 'Partiya', party: 'Omad', txId: 'tx-2' }],
  entryTx: { 'e-1': 'tx-1' },
  settings: { theme: 'dark', accent: 'indigo', repTab: 'cash', repPeriod: 'month', omborScope: 'local' }
};

const b = await chromium.launch();
const open = async (state) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), state);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(800);
  return { ctx, pg };
};
const toIO = async (pg) => {
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(350);
  await pg.locator('[data-screen="settings"]').first().click(); await pg.waitForTimeout(400);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#modal textarea[name="in"]').waitFor({ state: 'visible', timeout: 5000 });
};

/* ================= 1. EKSPORT TO'LIQMI ================= */
{
  const { ctx, pg } = await open(FULL);
  await toIO(pg);
  /* PHASE 04 E: eksport endi KONVERT ichida — `{birga, at, counts,
     sha256, data}`. Holatning o'zi `data` da; konvertning o'zi ham
     shu yerda tekshiriladi (to'liq tekshiruvi `64-zaxira-kochirish`). */
  const env = JSON.parse(await pg.locator('#ioout').inputValue());
  must(env.birga === 1, 'Zaxira KONVERT ichida (`birga` versiyasi bor)');
  must(typeof env.sha256 === 'string' && env.sha256.length === 64,
       'Konvertda SHA-256 xeshi bor');
  must(env.counts && env.counts.tx === 2 && env.counts.stock === 1,
       'Konvertda yozuvlar soni: ' + JSON.stringify(env.counts));
  const out = env.data;
  must(out.transactions.length === 2 && out.transactions.map(t => t.id).join(',') === 'tx-1,tx-2',
       'Zaxirada amaliyotlar va ID lari bor');
  must(out.transactions.map(t => t.amount).join(',') === '5400000,238000', 'Summalar bor');
  must(out.accounts.map(a => a.id + ':' + a.opening).join(',') === 'a-naqd:1750000,a-karta:3200000',
       'Hisoblar va ochilish qoldiqlari bor');
  must(out.categories.length === 2, 'Kategoriyalar bor');
  must(out.items.length === 1 && out.items[0].cat === 'Oziq-ovqat', 'Tovarlar turkumi bilan bor');
  must(out.stock.length === 1 && out.stock[0].qty === 120 && out.stock[0].price === 11500,
       'Ombor harakatlari bor');
  must(out.stock[0].txId === 'tx-2', 'Ombor ↔ kassa bog‘lanishi (txId) saqlangan');
  must(out.entryTx && out.entryTx['e-1'] === 'tx-1', 'Guruh amaliyoti ↔ kassa bog‘lanishi saqlangan');
  must(out.budget.monthly === 4000000, 'Byudjet bor');
  must(out.settings.theme === 'dark' && out.settings.repTab === 'cash', 'Sozlamalar bor');
  must(Array.isArray(out.groups) && out.groups.length === 0, 'Guruhlar zaxiraga kirmaydi (ular bulutda)');
  must(out.version === 1, 'version maydoni bor');
  await ctx.close();
}

/* ---- import yordamchisi: dialoglarni boshqaramiz ---- */
const doImport = async (pg, text, answers) => {
  const seen = [];
  let i = 0;
  const h = async d => {
    seen.push(d.message());
    const a = answers[i++];
    if (a === 'ok') await d.accept().catch(() => {});
    else await d.dismiss().catch(() => {});
  };
  pg.on('dialog', h);
  await pg.fill('#modal textarea[name="in"]', text);
  await pg.click('#modal button[type="submit"]');
  await pg.waitForTimeout(700);
  pg.off('dialog', h);
  return seen;
};
const stored = pg => pg.evaluate(() => localStorage.getItem('birga_v1'));

/* ================= 2. YAROQSIZ FAYLLAR ================= */
{
  const { ctx, pg } = await open(FULL);
  const before = await stored(pg);
  await toIO(pg);

  let msgs = await doImport(pg, 'bu json emas', ['ok']);
  must(/zaxirasiga o.xshamaydi/i.test(msgs[0] || ''), 'Noto‘g‘ri fayl aniq xabar bilan rad etildi');
  must(await stored(pg) === before, 'Noto‘g‘ri faylda ma‘lumot O‘ZGARMADI');

  msgs = await doImport(pg, JSON.stringify({ hello: 1 }), ['ok']);
  must(/version/i.test(msgs[0] || ''), '«version» siz fayl rad etildi');
  must(await stored(pg) === before, 'Ma‘lumot joyida');

  msgs = await doImport(pg, JSON.stringify(Object.assign({}, FULL, { transactions: 5 })), ['ok']);
  must(/tuzilishi noto.g.ri/i.test(msgs[0] || ''), 'Tuzilishi buzuq zaxira rad etildi');
  must(await stored(pg) === before, 'Ma‘lumot joyida');

  msgs = await doImport(pg, '{"version":1,"__proto__":{"pwned":1},"transactions":[]}', ['ok']);
  must(/xavfli kalit/i.test(msgs[0] || ''), 'Prototip ifloslanishi (__proto__) bloklandi');
  must(await stored(pg) === before, 'Ma‘lumot joyida');
  must(await pg.evaluate(() => ({}).pwned === undefined), 'Object.prototype ifloslanmadi');

  msgs = await doImport(pg, '{"version":1,"transactions":[],"big":"' + 'x'.repeat(13 * 1024 * 1024) + '"}', ['ok']);
  must(/juda katta/i.test(msgs[0] || ''), 'Haddan katta fayl rad etildi');
  must(await stored(pg) === before, 'Ma‘lumot joyida');
  await ctx.close();
}

/* ================= 3. OGOHLANTIRISH VA BEKOR QILISH ================= */
{
  const { ctx, pg } = await open(FULL);
  const before = await stored(pg);
  await toIO(pg);
  const NEW = JSON.stringify(Object.assign({}, FULL, {
    transactions: [{ id: 'nx-1', accountId: 'a-naqd', categoryId: 'c-oziq', amount: 1000, type: 'expense', note: 'Yangi', date: ym + '-09' }]
  }));

  let msgs = await doImport(pg, NEW, ['cancel']);
  must(/BUTUNLAY almashtiriladi/.test(msgs[0] || ''), 'Ustiga yozishdan oldin ANIQ ogohlantirish chiqdi');
  must(/Hozir: 2 ta amaliyot/.test(msgs[0] || ''), 'Ogohlantirishda hozirgi yozuvlar soni bor');
  must(/Bo.ladi: 1 ta amaliyot/.test(msgs[0] || ''), 'Ogohlantirishda yangi yozuvlar soni bor');
  must(await stored(pg) === before, 'BEKOR qilinganda ma‘lumot o‘zgarmadi');

  msgs = await doImport(pg, NEW, ['ok', 'cancel']);
  must(msgs.length === 2 && /Aniqmisiz/.test(msgs[1] || ''), 'Ikkinchi tasdiq ham so‘raladi');
  must(await stored(pg) === before, 'Ikkinchi bosqichda bekor qilinsa ham o‘zgarmadi');

  await doImport(pg, NEW, ['ok', 'ok']);
  const after = JSON.parse(await stored(pg));
  must(after.transactions.length === 1 && after.transactions[0].id === 'nx-1', 'Tasdiqlangach zaxira tiklandi');
  await ctx.close();
}

/* ================= 4. YOZISH YIQILSA — ESKI HOLAT QOLADI ================= */
{
  const { ctx, pg } = await open(FULL);
  const before = await stored(pg);
  await toIO(pg);
  /* diskka yozishni ataylab yiqitamiz (xotira to'lgan holat) */
  await pg.evaluate(() => {
    const real = Storage.prototype.setItem;
    window.__realSet = (k, v) => real.call(localStorage, k, v);
    Storage.prototype.setItem = function (k, v) {
      if (k === 'birga_v1') throw new Error('TEST-quota');
      return real.call(this, k, v);
    };
  });
  const NEW = JSON.stringify(Object.assign({}, FULL, { transactions: [] }));
  const msgs = await doImport(pg, NEW, ['ok', 'ok', 'ok']);
  must(/bajarilmadi/i.test(msgs[msgs.length - 1] || ''), 'Yozish yiqilgani aytildi: ' + (msgs[msgs.length - 1] || '').slice(0, 40));
  must(await stored(pg) === before, 'Yozish yiqilsa ESKI ma‘lumot joyida qoldi');
  /* PHASE 03.1: EKRANDA ham yarim tiklangan holat qolmasligi kerak */
  await pg.evaluate(() => {
    const x = document.querySelector('#modal [data-act="close-modal"]');
    if (x) x.click();
  });
  await pg.waitForTimeout(300);
  await pg.click('[data-act="nav"][data-screen="tx"]'); await pg.waitForTimeout(400);
  must((await pg.locator('#screen .row').count()) === 2,
       'Yiqilgan importdan keyin ekranda ham eski ma‘lumot: '
       + (await pg.locator('#screen .row').count()) + ' qator');
  await pg.evaluate(() => { delete Storage.prototype.setItem; });
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(700);
  must(JSON.parse(await stored(pg)).transactions.length === 2, 'Qayta ochilganda ham eski ma‘lumot');
  await ctx.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
