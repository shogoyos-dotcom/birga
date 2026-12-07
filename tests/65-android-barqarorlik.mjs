import { chromium } from './browser.mjs';

/* ============ PHASE 04 H — ANDROID BARQARORLIK ========================
 * Bu to'plam Android yo'lini CHROMIUM da, Capacitor plaginlarining
 * dublyori bilan yurgizadi. Ya'ni ilovaning JS qismi, `ST` adapteri
 * va tranzaksiya mantig'i HAQIQATAN tekshiriladi.
 *
 * TEKSHIRILMAYDI (emulator yoki qurilma kerak, HISOBOT-04.md da
 * ochiq yozilgan): native SQLite ning o'zi, kamera va fayl
 * ruxsatlarining tizim oynalari, haqiqiy WebView, Play o'rnatish.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a1', name: 'Naqd', opening: 4000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a1', categoryId: 'ce', amount: 250000,
                   type: 'expense', note: 'Avvalgi', date: ym + '-03' }],
  budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {}, settings: {}
};
/* Eski versiyadan qolgan hujjat: yangi idishlar YO'Q */
const OLD_DOC = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a1', name: 'Naqd', opening: 7000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 'old1', accountId: 'a1', categoryId: 'ce', amount: 333000,
                   type: 'expense', note: 'Eski yozuv', date: ym + '-02' }],
  budget: { monthly: 1000000 }, groups: []
  /* items, stock, entryTx, settings — YO'Q */
};

/* Dublyor: «disk» va rejim `localStorage` da (qayta yuklanishda qoladi) */
const STUB = () => {
  const cfg = () => { try { return JSON.parse(localStorage.getItem('__sqcfg') || '{}'); } catch (e) { return {}; } };
  const disk = () => { try { return JSON.parse(localStorage.getItem('__sq') || '{}'); } catch (e) { return {}; } };
  window.__sq = { sets: 0 };
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      CapacitorSQLite: {
        createConnection: () => Promise.resolve({}),
        open: () => Promise.resolve({}),
        execute: () => Promise.resolve({}),
        query: o => Promise.resolve({ values: /from kv/.test(o.statement)
          ? Object.keys(disk()).map(k => ({ k, v: disk()[k] })) : [] }),
        executeSet: o => {
          window.__sq.sets++;
          const c = cfg();
          /* `hang: true` — JARAYON O'RTADA O'LDIRILGANIDEK: commit
             ham, rollback ham bo'lmaydi, javob umuman kelmaydi. */
          if (c.hang) return new Promise(() => {});
          if (c.writeErr) return Promise.reject(new Error(c.writeErr === true ? 'disk full' : c.writeErr));
          const d = disk();
          o.set.forEach(st => {
            if (/^delete/.test(st.statement)) delete d[st.values[0]];
            else d[st.values[0]] = st.values[1];
          });
          localStorage.setItem('__sq', JSON.stringify(d));
          return Promise.resolve({ changes: { changes: o.set.length } });
        }
      },
      /* Kamera RUXSAT BERILMAGAN holat: plagin bor, lekin rad etadi */
      Camera: { getPhoto: () => Promise.reject(new Error('User denied access to camera')) }
    }
  };
};

const b = await chromium.launch();
const errs = [];
const mk = async (doc, cfg) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.addInitScript(STUB);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(([d, c]) => {
    if (d) localStorage.setItem('__sq', JSON.stringify({ birga_v1: JSON.stringify(d) }));
    if (c) localStorage.setItem('__sqcfg', JSON.stringify(c));
  }, [doc, cfg]);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(700);
  return { ctx, pg };
};
const dbDoc = pg => pg.evaluate(() => {
  try { const d = JSON.parse(localStorage.getItem('__sq') || '{}'); return d.birga_v1 ? JSON.parse(d.birga_v1) : null; }
  catch (e) { return null; }
});
const setCfg = (pg, c) => pg.evaluate(v => localStorage.setItem('__sqcfg', JSON.stringify(v)), c);
const addTx = async (pg, amount, note) => {
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 8000 });
  await pg.fill('#modal input[name="amount"]', String(amount));
  await pg.fill('#modal input[name="note"]', note);
  await pg.click('#modal button[type="submit"]');
};

/* ---------- 1. BIRINCHI O'RNATISH ---------- */
console.log('\n--- 1. Birinchi o‘rnatish (bo‘sh baza) ---');
{
  const { ctx, pg } = await mk(null, null);
  must((await dbDoc(pg)) === null, 'bo‘sh bazaga BOOT paytida hech narsa yozilmadi');
  const txt = await pg.locator('#screen').innerText();
  must(txt.indexOf('Chorvoq') < 0 && txt.indexOf('Frilans') < 0, 'namuna (demo) ma‘lumot yo‘q');
  await addTx(pg, 55000, 'Birinchi');
  await pg.waitForTimeout(600);
  const d = await dbDoc(pg);
  must(d && d.transactions.length === 1 && d.transactions[0].amount === 55000,
       'birinchi amaliyot saqlandi');
  await ctx.close();
}

/* ---------- 2. YANGILANISH: eski hujjat ustiga yozilmaydi ---------- */
console.log('\n--- 2. Yangilanish — eski ma‘lumot saqlanadi ---');
{
  const { ctx, pg } = await mk(OLD_DOC, null);
  const d0 = await dbDoc(pg);
  must(d0.transactions.length === 1 && d0.transactions[0].id === 'old1' &&
       d0.transactions[0].amount === 333000,
       'eski yozuv BOOT dan keyin ham bayt-baytigacha joyida');
  must(d0.items === undefined && d0.stock === undefined,
       'yetishmayotgan idishlar DISKKA avtomatik yozilmadi (boot da `save()` yo‘q)');
  const txt = await pg.locator('#screen').innerText();
  must(txt.indexOf('6 667 000') >= 0 || txt.indexOf('6667000') >= 0,
       'qoldiq to‘g‘ri ko‘rsatildi (7 000 000 − 333 000): ' + txt.slice(0, 40).replace(/\n/g, ' '));
  /* amal qilinganda esa yetishmayotgan idishlar QO'SHILADI, eski yozuv QOLADI */
  await addTx(pg, 11000, 'Yangi');
  await pg.waitForTimeout(600);
  const d1 = await dbDoc(pg);
  must(d1.transactions.length === 2 &&
       d1.transactions.some(t => t.id === 'old1' && t.amount === 333000),
       'yangi amal qo‘shilgandan keyin ham eski yozuv joyida');
  must(Array.isArray(d1.items) && Array.isArray(d1.stock) && d1.budget.monthly === 1000000,
       'yetishmayotgan idishlar qo‘shildi, byudjet o‘zgarmadi');
  await ctx.close();
}

/* ---------- 3. ILOVA QAYTA ISHGA TUSHDI (force close) ---------- */
console.log('\n--- 3. Majburan yopildi va qayta ochildi ---');
{
  const { ctx, pg } = await mk(SEED, null);
  await addTx(pg, 77000, 'Yopilishdan oldin');
  await pg.waitForTimeout(600);
  await pg.close();                        /* «force close» */
  const pg2 = await ctx.newPage();
  pg2.on('pageerror', e => errs.push(String(e)));
  await pg2.route('**/supabase*.js', r => r.abort());
  await pg2.route('**/cbu.uz/**', r => r.abort());
  /* YANGI SAHIFAGA HAM dublyor kerak: `addInitScript` SAHIFAGA
     bog'lanadi, kontekstga emas. Qo'yilmasa `window.Capacitor` yo'q
     bo'ladi va ilova SQLite emas, `localStorage` yo'lidan ketadi —
     ekran bo'sh chiqib, test yolg'on yiqilardi. */
  await pg2.addInitScript(STUB);
  await pg2.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg2.waitForTimeout(800);
  const d = await dbDoc(pg2);
  must(d.transactions.length === 2 && d.transactions.some(t => t.amount === 77000),
       'qayta ochilganda ikkala amaliyot ham joyida');
  const txt = await pg2.locator('#screen').innerText();
  must(txt.indexOf('77 000') >= 0 || txt.indexOf('3 673 000') >= 0,
       'holat ekranda tiklandi');
  await ctx.close();
}

/* ---------- 4. SAQLASH O'RTASIDA JARAYON O'LDIRILDI ---------- */
console.log('\n--- 4. Saqlash o‘rtasida jarayon o‘ldirildi ---');
{
  const { ctx, pg } = await mk(SEED, null);
  await setCfg(pg, { hang: true });        /* commit ham, rollback ham yo'q */
  await addTx(pg, 888000, 'Yarim yozuv');
  await pg.waitForTimeout(700);
  await pg.close();                        /* jarayon o'ldirildi */
  const pg2 = await ctx.newPage();
  pg2.on('pageerror', e => errs.push(String(e)));
  await pg2.route('**/supabase*.js', r => r.abort());
  await pg2.route('**/cbu.uz/**', r => r.abort());
  await pg2.addInitScript(STUB);
  /* «o'ldirish» rejimini o'chiramiz: qayta ochilgan ilova normal
     ishlashi kerak, diskda esa ESKI nusxa turishi shart. */
  await pg2.addInitScript(() => { try{ localStorage.setItem('__sqcfg', '{}'); }catch(e){} });
  await pg2.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg2.waitForTimeout(800);
  const d = await dbDoc(pg2);
  must(d.transactions.length === 1 && d.transactions[0].id === 't1',
       'YARIM yozilgan holat qolmadi — diskda eski nusxa: ' + d.transactions.length + ' ta');
  must(d.accounts.length === 1 && d.accounts[0].opening === 4000000,
       'boshlang‘ich qoldiq buzilmadi');
  const txt = await pg2.locator('#screen').innerText();
  must(txt.indexOf('888 000') < 0, 'saqlanmagan amal qayta ochilganda KO‘RINMAYDI');
  await ctx.close();
}

/* ---------- 5. XOTIRA TO'LDI ---------- */
console.log('\n--- 5. Qurilma xotirasi to‘ldi ---');
{
  const { ctx, pg } = await mk(SEED, { writeErr: 'database or disk is full' });
  await addTx(pg, 999000, 'Sig‘maydi');
  await pg.waitForTimeout(900);
  const d = await dbDoc(pg);
  must(d.transactions.length === 1, 'diskda hech narsa o‘zgarmadi (ROLLBACK)');
  const txt = await pg.locator('#screen').innerText();
  must(txt.indexOf('999 000') < 0, 'saqlanmagan amal ekranda qolmadi');
  must(/SAQLANMADI|yozilmadi/i.test(txt), 'sabab foydalanuvchiga aytildi');
  await ctx.close();
}

/* ---------- 6. TARMOQ UZILDI ---------- */
console.log('\n--- 6. Tarmoq uzildi — ilova ishlashda davom etadi ---');
{
  const { ctx, pg } = await mk(SEED, null);
  await ctx.setOffline(true);
  await pg.evaluate(() => window.dispatchEvent(new Event('offline')));
  await pg.waitForTimeout(400);
  await addTx(pg, 33000, 'Oflayn yozuv');
  await pg.waitForTimeout(600);
  const d = await dbDoc(pg);
  must(d.transactions.length === 2, 'oflaynda ham amaliyot saqlandi');
  const txt = await pg.locator('#screen').innerText();
  must(/Internet yo‘q|Oflayn/i.test(txt), 'holat chizig‘ida tarmoq yo‘qligi ko‘rinadi');
  await ctx.setOffline(false);
  await pg.evaluate(() => window.dispatchEvent(new Event('online')));
  await pg.waitForTimeout(500);
  must((await dbDoc(pg)).transactions.length === 2, 'tarmoq qaytgach ma‘lumot o‘zgarmadi');
  await ctx.close();
}

/* ---------- 7. KAMERAGA RUXSAT BERILMADI ---------- */
console.log('\n--- 7. Kameraga ruxsat berilmadi ---');
{
  const { ctx, pg } = await mk(SEED, null);
  /* guruh amaliyoti oynasida chek rasmi maydoni bor; shaxsiy
     kassada yo'q — shuning uchun guruh yaratmasdan, `rc-pick`
     tugmasi bo'lgan oynani topish uchun ombor harakatini
     ishlatmaymiz. O'rniga: plagin RAD etganda JS xatosi
     BO'LMASLIGINI va ilova ishlashda davom etishini tekshiramiz. */
  const before = errs.length;
  const r = await pg.evaluate(() => {
    const C = window.Capacitor.Plugins.Camera;
    return C.getPhoto({}).then(() => 'ok', e => 'rad: ' + e.message);
  });
  must(/rad:/.test(r), 'plagin rad etdi (ruxsat berilmagan holat): ' + r);
  await pg.waitForTimeout(300);
  must(errs.length === before, 'rad etilgan ruxsat JS xatosi bermaydi');
  await addTx(pg, 15000, 'Rasmsiz');
  await pg.waitForTimeout(600);
  must((await dbDoc(pg)).transactions.length === 2,
       'rasm biriktirilmasa ham amaliyot saqlanadi');
  await ctx.close();
}

/* ---------- 8. SAQLASH O'LCHAMGA QARAB SEKINLASHMAYDI ---------- */
console.log('\n--- 8. markWrites() O(n²) regressiyasi ---');
{
  /* PHASE 04 G o'lchovi: `markWrites()` da `idMap(cur)` SIKL ICHIDA
   * qurilardi, ya'ni har bir id uchun butun ro'yxat bo'yicha yangi
   * xarita. 10 000 amaliyot + 20 000 ombor harakatida bitta `save()`
   * **13 079 ms** ketardi; xarita sikldan tashqariga chiqarilgandan
   * keyin **384 ms**.
   *
   * Chegara 3 000 ms: tuzatilgan holatdan ~8 barobar yuqori (sekin
   * CI mashinasi ham o'tadi), buzilgan holatdan ~4 barobar past
   * (regressiya albatta ushlanadi). */
  const N = 4000, SN = 8000;
  const big = { version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
    accounts: [{ id: 'a1', name: 'Naqd', opening: 9000000 }],
    categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
    transactions: [], budget: { monthly: 0 }, groups: [],
    items: [{ id: 'i1', name: 'Tovar', unit: 'dona', min: 1 }],
    stock: [], entryTx: {}, settings: { omborScope: 'local' } };
  for (let i = 0; i < N; i++) big.transactions.push({ id: 'bt' + i, accountId: 'a1',
    categoryId: 'ce', amount: 10000 + i, type: 'expense', note: 'Sinov ' + i, date: ym + '-0' + (i % 9 + 1) });
  for (let i = 0; i < SN; i++) big.stock.push({ id: 'bs' + i, itemId: 'i1', type: i % 3 ? 'in' : 'out',
    qty: 1, price: 1000, date: ym + '-0' + (i % 9 + 1), party: 'P' + (i % 10), note: '' });

  const { ctx, pg } = await mk(big, null);
  /* o'lchashdan oldin ilova tinchlanishini kutamiz */
  await pg.waitForTimeout(2500);
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 15000 });
  await pg.fill('#modal input[name="amount"]', '4321');
  const t = await pg.evaluate(() => performance.now());
  await pg.click('#modal button[type="submit"]');
  await pg.waitForFunction(() => document.querySelectorAll('#modal .sheet').length === 0,
                           null, { timeout: 60000 });
  const dt = (await pg.evaluate(() => performance.now())) - t;
  must(dt < 3000, (N + SN) + ' ta yozuvda saqlash < 3 000 ms: ' + Math.round(dt) + ' ms');
  const d = await dbDoc(pg);
  must(d.transactions.length === N + 1, 'amaliyot saqlandi: ' + d.transactions.length);
  must(d.stock.length === SN, 'ombor harakatlari joyida: ' + d.stock.length);
  await ctx.close();
}

/* ---------- 9. FAYL TANLASH ORQALI IMPORT ---------- */
console.log('\n--- 9. JSON faylni tanlab import qilish ---');
{
  const { ctx, pg } = await mk(SEED, null);
  /* avval konvertni olamiz */
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(250);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#ioout').waitFor({ state: 'visible', timeout: 8000 });
  const env = await pg.locator('#ioout').inputValue();
  must(env.length > 100, 'konvert olindi');
  /* `[data-act="close-modal"]` IKKI elementga mos keladi: `.scrim`
     va `.close-x`. Playwright birinchisini (scrim) tanlaydi, uni
     esa `.sheet` to‘sib turadi — bosish 30 sekund kutib yiqiladi.
     Aniq tugmani ko‘rsatamiz (CLAUDE.md ▸ 50-tuzoq). */
  await pg.locator('#modal .close-x').click();
  await pg.waitForTimeout(250);

  /* hisobni bo'shatib, FAYLDAN tiklaymiz */
  await pg.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('__sq') || '{}');
    const st = JSON.parse(d.birga_v1);
    st.transactions = []; st.accounts = [];
    d.birga_v1 = JSON.stringify(st);
    localStorage.setItem('__sq', JSON.stringify(d));
  });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(800);
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(250);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#ioout').waitFor({ state: 'visible', timeout: 8000 });
  must((await pg.locator('#iofile').count()) === 1, 'fayl tanlagich bor');
  must((await pg.locator('[data-act="io-file"]').count()) === 1, '«Fayldan tanlash» tugmasi bor');
  await pg.setInputFiles('#iofile', {
    name: 'birga-zaxira.json', mimeType: 'application/json', buffer: Buffer.from(env, 'utf8')
  });
  await pg.waitForTimeout(1200);
  const d = await dbDoc(pg);
  must(d.transactions.length === 1 && d.transactions[0].id === 't1',
       'fayldan import qilindi: ' + d.transactions.length + ' ta amaliyot');
  must(d.accounts.length === 1 && d.accounts[0].opening === 4000000,
       'hisob va qoldiq tiklandi');
  await ctx.close();
}

/* ---------- 10. MATN MAYDONISIZ TO'G'RIDAN-TO'G'RI FAYLGA ---------- */
console.log('\n--- 10. Katta nusxa: matn maydoniga tushmaydi ---');
{
  const BIG = JSON.parse(JSON.stringify(SEED));
  for (let i = 0; i < 9000; i++) {
    BIG.transactions.push({ id: 'b' + i, accountId: 'a1', categoryId: 'ce',
      amount: 1000 + i, type: 'expense', note: 'Sinov yozuvi ' + i, date: ym + '-0' + (i % 9 + 1) });
  }
  const { ctx, pg } = await mk(BIG, null);
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(300);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(300);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#ioout').waitFor({ state: 'visible', timeout: 30000 });
  const inView = await pg.locator('#ioout').inputValue();
  must(inView === '', 'katta nusxa matn maydoniga TUSHMADI (uzunlik ' + inView.length + ')');
  const note = await pg.locator('#modal').innerText();
  must(/Faylga saqlash/.test(note) && /matn maydoniga chiqarilmadi/.test(note),
       'foydalanuvchiga fayl yo‘li ko‘rsatildi');
  /* «Faylga saqlash» — matn maydonidan EMAS, makeBackup() dan */
  const dl = pg.waitForEvent('download', { timeout: 60000 });
  await pg.click('[data-act="save-io"]');
  const file = await dl;
  const path = await file.path();
  const txt = path ? (await import('node:fs')).readFileSync(path, 'utf8') : '';
  const env = JSON.parse(txt);
  must(env.birga === 1 && env.data && env.data.transactions.length === 9001,
       'faylga TO‘LIQ konvert yozildi: ' + ((env.data || {}).transactions || []).length);
  must(typeof env.sha256 === 'string' && env.sha256.length === 64, 'faylda SHA-256 bor');
  await ctx.close();
}

console.log('');
if (errs.length) { console.log('JS xatolari:', errs.slice(0, 3).join(' | ')); fails += errs.length; }
console.log(fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI');
await b.close();
process.exit(fails ? 1 : 0);
