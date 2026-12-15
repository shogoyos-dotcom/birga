import { chromium } from './browser.mjs';

/* ================= PHASE 03.7 — BARQARORLIK =========================
 * • qurilma xotirasi to'lsa: amal «saqlandi» deb KO'RINMAYDI
 * • bir nechta oyna: biri ikkinchisining amalini bosib ketmaydi
 * • juda katta summalar
 * • tarmoq tez-tez uzilsa holat qotib qolmaydi
 * • uzoq ishlash: ko'p render dan keyin ham DOM va xotira o'smaydi
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const nb = s => s.replace(/ /g, ' ');

const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 1000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'ci', name: 'Oylik', kind: 'income' }],
  transactions: [], budget: { monthly: 0 }, groups: [], items: [], stock: [],
  entryTx: {}, settings: {}
};

const b = await chromium.launch();
const open = async (ctx, init) => {
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { errs.push(String(e)); });
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  if (init) await pg.addInitScript(init);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(600);
  return pg;
};
let errs = [];
const addTx = async (pg, amount, note) => {
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 5000 });
  await pg.fill('#modal input[name="amount"]', String(amount));
  await pg.fill('#modal input[name="note"]', note);
  await pg.click('#modal button[type="submit"]');
  await pg.waitForTimeout(500);
};

/* ============ 1. XOTIRA TO'LDI — AMAL «SAQLANDI» DEB KO'RINMAYDI ==== */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const dialogs = [];
  const pg = await open(ctx, () => {
    /* `birga_v1` ga yozishni to'sadigan dublyor: ilovaning o'z kodi
       o'zgarmaydi, faqat brauzer «xotira to'ldi» deb javob beradi */
    const real = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (k, v) {
      if (k === 'birga_v1' && window.__blockSave) {
        const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e;
      }
      return real(k, v);
    };
  });
  pg.on('dialog', d => { dialogs.push(d.message()); d.accept().catch(() => {}); });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(700);

  /* avval normal amal — yozilishi kerak */
  await addTx(pg, 150000, 'Oddiy amal');
  must(nb(await pg.locator('#screen').textContent()).indexOf('150 000') >= 0,
       'Oddiy amal saqlandi va ko‘rinadi');

  /* endi xotira to'ldi */
  await pg.evaluate(() => { window.__blockSave = true; });
  dialogs.length = 0;
  await addTx(pg, 777000, 'Saqlanmaydigan amal');
  must(dialogs.some(m => /SAQLANMADI/i.test(m)),
       'Foydalanuvchiga «saqlanmadi» deb aytildi: ' + (dialogs[0] || '').slice(0, 60));
  const scr = nb(await pg.locator('#screen').textContent());
  must(scr.indexOf('777 000') < 0, 'Saqlanmagan amal EKRANDA ham qolmadi');
  must(/Oxirgi amal saqlanmadi/.test(scr), 'Ogohlantirish kartasi chiqdi');
  must(scr.indexOf('150 000') >= 0, 'Oldingi (saqlangan) amal joyida');

  /* diskdagi nusxa ham toza */
  const disk = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')).transactions);
  must(disk.length === 1 && disk[0].amount === 150000,
       'Diskda faqat saqlangan amal bor: ' + JSON.stringify(disk.map(t => t.amount)));

  /* joy bo'shadi — yana ishlaydi */
  await pg.evaluate(() => { window.__blockSave = false; });
  await addTx(pg, 222000, 'Yana ishlaydi');
  const scr2 = nb(await pg.locator('#screen').textContent());
  must(scr2.indexOf('222 000') >= 0, 'Xotira bo‘shagach amal yana saqlanadi');
  must(!/Oxirgi amal saqlanmadi/.test(scr2), 'Ogohlantirish kartasi yo‘qoldi');
  await ctx.close();
}

/* ===== 1.1 BIRINCHI AMALIYOT SAQLANMASA HAM EKRANDA QOLMAYDI =====
 * Diskda hech qanday nusxa yo'q: avval `saveFail()` tiklash uchun
 * diskka qarardi va topa olmay, saqlanmagan yozuvni ekranda
 * qoldirardi (PHASE 03.1 auditi).
 */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const dialogs = [];
  const pg = await open(ctx, () => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'birga_v1') { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; }
      return real.call(this, k, v);
    };
  });
  pg.on('dialog', d => { dialogs.push(d.message()); d.accept().catch(() => {}); });
  /* localStorage BO'SH — birinchi amaliyot */
  must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === null,
       'Boshlanishda diskda nusxa yo‘q');
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(300);
  /* hisob qo'shish ham saqlanmaydi; amaliyot uchun hisob kerak, shuning
     uchun to'g'ridan-to'g'ri FAB dan boramiz */
  await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(300);
  await pg.click('#fab');
  const amt = pg.locator('#modal input[name="amount"]');
  if (await amt.count()) {
    await pg.fill('#modal input[name="amount"]', '123000');
    await pg.click('#modal button[type="submit"]');
    await pg.waitForTimeout(500);
  }
  const t1 = nb(await pg.locator('#screen').textContent());
  must(t1.indexOf('123 000') < 0, 'Saqlanmagan BIRINCHI amaliyot ekranda qolmadi');
  must(/Oxirgi amal saqlanmadi/.test(t1) || dialogs.length > 0,
       'Foydalanuvchiga aytildi: ' + (dialogs[0] || '').slice(0, 50));
  must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === null,
       'Diskka ham hech narsa yozilmadi');
  await ctx.close();
}

/* ===== 1.2 O'QISH VA YOZISH IKKALASI HAM ISHLAMAYDI ===== */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const dialogs = [];
  const pg = await open(ctx);
  pg.on('dialog', d => { dialogs.push(d.message()); d.accept().catch(() => {}); });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(600);
  await addTx(pg, 10000, 'Saqlangan');
  /* endi ikkalasi ham yiqiladi */
  await pg.evaluate(() => {
    const g = Storage.prototype.getItem, s2 = Storage.prototype.setItem;
    Storage.prototype.getItem = function (k) {
      if (k === 'birga_v1') throw new Error('TEST-read-blocked');
      return g.call(this, k);
    };
    Storage.prototype.setItem = function (k, v) {
      if (k === 'birga_v1') throw new Error('TEST-write-blocked');
      return s2.call(this, k, v);
    };
  });
  dialogs.length = 0;
  await addTx(pg, 55000, 'Yo‘qolishi kerak');
  const t2 = nb(await pg.locator('#screen').textContent());
  must(t2.indexOf('55 000') < 0,
       'O‘qish ham, yozish ham ishlamaganda saqlanmagan amal ekranda qolmadi');
  must(t2.indexOf('10 000') >= 0, 'Oldingi (saqlangan) amal xotiradan tiklandi');
  must(dialogs.length > 0, 'Sabab aytildi');
  await ctx.close();
}

/* ===== 1.3 JSON.stringify YIQILSA ===== */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const dialogs = [];
  const pg = await open(ctx);
  pg.on('dialog', d => { dialogs.push(d.message()); d.accept().catch(() => {}); });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(600);
  await addTx(pg, 44000, 'Avvalgi');
  await pg.evaluate(() => {
    const real = JSON.stringify;
    JSON.stringify = function (v) {
      if (window.__breakJson && v && typeof v === 'object' && Array.isArray(v.transactions))
        throw new TypeError('TEST-stringify');
      return real.apply(JSON, arguments);
    };
    window.__breakJson = true;
  });
  dialogs.length = 0;
  await addTx(pg, 66000, 'Stringify xatosi');
  const t3 = nb(await pg.locator('#screen').textContent());
  must(t3.indexOf('66 000') < 0, 'stringify yiqilganda amal ekranda qolmadi');
  must(t3.indexOf('44 000') >= 0, 'Oldingi amal joyida');
  must(dialogs.length > 0, 'Sabab aytildi: ' + (dialogs[0] || '').slice(0, 50));
  await ctx.close();
}

/* ===== 1.4 SAQLANMAGAN AMAL KEYINGI AMAL BILAN SAQLANIB KETMAYDI ===== */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await open(ctx, () => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'birga_v1' && window.__full) {
        const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e;
      }
      return real.call(this, k, v);
    };
  });
  pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(600);
  await pg.evaluate(() => { window.__full = true; });
  await addTx(pg, 71000, 'Saqlanmagan');
  await pg.evaluate(() => { window.__full = false; });
  await addTx(pg, 72000, 'Saqlangan');
  const disk = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')).transactions);
  const amts = disk.map(t => t.amount);
  must(amts.indexOf(71000) < 0, 'Saqlanmagan amal keyin ham yozilmadi: ' + amts.join(','));
  must(amts.indexOf(72000) >= 0, 'Keyingi amal esa saqlandi');
  await ctx.close();
}

/* ============ 2. BIR NECHTA OYNA ============ */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const A = await open(ctx);
  await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(600);
  const B = await open(ctx);
  await B.waitForTimeout(400);

  await addTx(A, 100000, 'A oynasi');
  await B.waitForTimeout(500);
  const bTxt = nb(await B.locator('#screen').textContent());
  must(bTxt.indexOf('100 000') >= 0, 'Ikkinchi oyna birinchisining amalini ko‘rdi');

  await addTx(B, 300000, 'B oynasi');
  await A.waitForTimeout(500);
  const disk = await A.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')).transactions);
  must(disk.length === 2, 'IKKALA oynaning amali ham saqlandi: ' + disk.length
       + ' (' + disk.map(t => t.amount).join(', ') + ')');
  const aTxt = nb(await A.locator('#screen').textContent());
  must(aTxt.indexOf('300 000') >= 0 && aTxt.indexOf('100 000') >= 0,
       'Birinchi oyna ham ikkalasini ko‘radi');
  await ctx.close();
}

/* ============ 3. JUDA KATTA SUMMA ============ */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await open(ctx);
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(600);
  await addTx(pg, 999999999999, 'Katta summa');
  const t = nb(await pg.locator('#screen').textContent());
  must(!/NaN|Infinity|undefined/.test(t), 'Katta summada NaN/Infinity yo‘q');
  must(t.indexOf('999 999 999 999') >= 0, 'Katta summa to‘liq ko‘rinadi');
  const saved = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')).transactions[0].amount);
  must(saved === 999999999999, 'Diskda ham aynan shu son: ' + saved);
  await pg.click('[data-act="nav"][data-screen="reports"]'); await pg.waitForTimeout(600);
  must(!/NaN|Infinity/.test(nb(await pg.locator('#screen').textContent())),
       'Hisobotlarda ham NaN yo‘q');
  await ctx.close();
}

/* ============ 4. TARMOQ TEZ-TEZ UZILSA ============ */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await open(ctx);
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(
    Object.assign({}, s, { transactions: [{ id: 't1', accountId: 'a', categoryId: 'ce',
      amount: 50000, type: 'expense', date: new Date().toISOString().slice(0, 10), note: 'x' }] })
  )), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(600);
  for (let i = 0; i < 12; i++) {
    await ctx.setOffline(true); await pg.waitForTimeout(60);
    await ctx.setOffline(false); await pg.waitForTimeout(60);
  }
  await pg.waitForTimeout(600);
  const t = nb(await pg.locator('#screen').textContent());
  must(t.indexOf('50 000') >= 0, 'Tarmoq o‘n ikki marta uzilgach ham ma‘lumot joyida');
  must(await pg.evaluate(() => !!localStorage.getItem('birga_v1')), 'Diskdagi nusxa ham joyida');
  await ctx.setOffline(true); await pg.waitForTimeout(300);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  must(/Internet yo‘q|Bulut/.test(nb(await pg.locator('#screen').textContent())),
       'Oflaynda holat aniq aytiladi');
  await ctx.setOffline(false);
  await ctx.close();
}

/* ============ 5. UZOQ ISHLASH — 200 RENDER ============ */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await open(ctx);
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(600);
  const screens = ['home', 'tx', 'ombor', 'groups', 'reports', 'profil'];
  const dom0 = await pg.evaluate(() => document.getElementsByTagName('*').length);
  for (let i = 0; i < 200; i++) {
    await pg.click('[data-act="nav"][data-screen="' + screens[i % 6] + '"]');
  }
  await pg.waitForTimeout(800);
  await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(400);
  const dom1 = await pg.evaluate(() => document.getElementsByTagName('*').length);
  must(Math.abs(dom1 - dom0) < 60, '200 render dan keyin DOM o‘smadi: ' + dom0 + ' → ' + dom1);
  must(await pg.locator('.tabbar .tab').count() === 6, 'Ilova hamon ishlayapti');
  must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 140) : ''));
  await ctx.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
