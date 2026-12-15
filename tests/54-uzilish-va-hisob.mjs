import { chromium } from './browser.mjs';

/* ============ PHASE 03.2 — SAQLAGANDAN KEYIN UZILISH ===============
 * Yakuniy auditning uch bandi shu yerda qo'riqlanadi:
 *
 *   2) oyna saqlagandan KEYIN darhol yopilsa / to'xtatilsa / internet
 *      uzilsa — yozuv diskda qolishi shart;
 *   3) LocalStorage O'QILMASA — diskdagi ma'lumot USTIGA YOZILMASIN;
 *   6) `GROUPS_KEPT` va `mergeStates` boshqa hisobning guruhlarini
 *      EKRANGA QAYTARMASIN (lekin diskdan ham o'chirmasin).
 *
 * Hammasi mahalliy serverda, haqiqiy brauzerda. Supabase bloklangan.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const d = n => ym + '-' + String(n).padStart(2, '0');
const tx = (id, amount, note) => ({ id, accountId: 'a', categoryId: 'ce', amount,
                                    type: 'expense', note, date: d(5) });
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [tx('t1', 11000, 'Birinchi')], budget: { monthly: 0 },
  groups: [], items: [], stock: [], entryTx: {}, settings: {}
};
/* Boshqa hisobning guruhi: a'zosi — BIZ EMAS (user_id boshqa) */
const FOREIGN = {
  id: 'g-old', name: 'Boshqa hisob guruhi', currency: 'UZS',
  members: [{ id: 'm-old', user_id: 'uid-BOSHQA', name: 'Begona', role: 'owner' }],
  entries: [{ id: 'e-old', title: 'Begona amaliyot', amount: 777000, type: 'expense' }],
  settlements: [], items: [], stock: []
};

const b = await chromium.launch();
const errs = [];
const newCtx = () => b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const open = async (ctx, init) => {
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', dd => dd.accept().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  if (init) await pg.addInitScript(init);
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(500);
  return pg;
};
const addTx = async (pg, amount, note) => {
  await pg.click('#fab');
  await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 5000 });
  await pg.fill('#modal input[name="amount"]', String(amount));
  await pg.fill('#modal input[name="note"]', note);
  await pg.click('#modal button[type="submit"]');
};
const notes = s => ((s && s.transactions) || []).map(t => t.note).sort().join(',');

/* ================= 1. SAQLAB, DARHOL YOPILDI ================= */
{
  const ctx = await newCtx();
  const A = await open(ctx);
  await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(400);
  await addTx(A, 31000, 'Yopilishdan oldin');
  /* KUTMASDAN yopamiz — «saqlandi» deb ko'ringan yozuv diskda
     bo'lishi shart. `save()` sinxron bo'lgani uchun shunday; agar
     kelajakda asinxron qilinsa, shu test darhol yiqiladi. */
  await A.close();
  const B = await open(ctx);
  const s = await B.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  must(notes(s) === 'Birinchi,Yopilishdan oldin',
       'Saqlagandan keyin oyna DARHOL yopildi — yozuv diskda: ' + notes(s));
  await ctx.close();
}

/* ================= 2. SAQLAB, FONGA O'TDI / TO'XTATILDI ================= */
{
  const ctx = await newCtx();
  const A = await open(ctx);
  await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(400);
  await addTx(A, 32000, 'Fonga o‘tishdan oldin');
  await A.evaluate(() => {
    /* brauzer sahifani to'xtatganda yuboradigan hodisalar */
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new Event('freeze'));
  });
  await A.waitForTimeout(300);
  const s = await A.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  must(notes(s) === 'Birinchi,Fonga o‘tishdan oldin',
       'Fonga o‘tish / to‘xtatish yozuvni yo‘qotmadi: ' + notes(s));
  await ctx.close();
}

/* ================= 3. SAQLAB, INTERNET UZILDI ================= */
{
  const ctx = await newCtx();
  const A = await open(ctx);
  await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(400);
  await ctx.setOffline(true);
  await A.evaluate(() => window.dispatchEvent(new Event('offline')));
  await A.waitForTimeout(200);
  await addTx(A, 33000, 'Oflaynda');
  await A.waitForTimeout(300);
  let s = await A.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  must(notes(s) === 'Birinchi,Oflaynda', 'Internet uzilgan holda ham saqlandi: ' + notes(s));
  await ctx.setOffline(false);
  await A.evaluate(() => window.dispatchEvent(new Event('online')));
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(500);
  s = await A.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  must(notes(s) === 'Birinchi,Oflaynda', 'Internet tiklangach ham joyida: ' + notes(s));
  must((await A.locator('#screen').textContent()).indexOf('Oflaynda') >= 0,
       'Yozuv ekranda ham ko‘rinadi');
  await ctx.close();
}

/* ================= 4. LOCALSTORAGE O'QILMADI ================= */
{
  const ctx = await newCtx();
  const seedPg = await open(ctx);
  await seedPg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  const ORIG = await seedPg.evaluate(() => localStorage.getItem('birga_v1'));
  await seedPg.close();

  /* `birga_v1` ni O'QISH xato beradi, YOZISH esa ishlaydi — ya'ni
     ilova xohlasa ustiga yozib yuborishi mumkin. Yozmasligi kerak. */
  const A = await open(ctx, () => {
    window.__okuv = false;
    const g = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) {
      if (k === 'birga_v1' && !window.__okuv) throw new Error('read blocked');
      return g.call(this, k);
    };
  });
  const txt = await A.locator('#screen').textContent();
  must(/LocalStorage o‘qilmadi|o‘qilmadi/.test(txt), 'Sabab ekranda yozilgan: «LocalStorage o‘qilmadi»');
  must(await A.locator('#fab').isHidden() || await A.evaluate(() =>
         !!document.querySelector('.fab-wrap') && document.querySelector('.fab-wrap').hidden),
       'Faqat o‘qish rejimi: + tugmasi ko‘rinmaydi');

  /* yozishga URINIB ko'ramiz: mavzuni almashtirish odatda commit() qiladi */
  await A.click('#tabbar [data-screen="profil"]').catch(() => {});
  await A.waitForTimeout(200);
  await A.click('[data-screen="settings"]').catch(() => {});
  await A.waitForTimeout(300);
  await A.locator('[data-act="set-theme"]').first().click({ timeout: 2000 }).catch(() => {});
  await A.waitForTimeout(300);
  const after = await A.evaluate(() => { window.__okuv = true; return localStorage.getItem('birga_v1'); });
  must(after === ORIG, 'Diskdagi ma‘lumot USTIGA YOZILMADI (bayt-baytigacha o‘sha)');
  must(await A.evaluate(() => localStorage.getItem('birga_v1_broken')) === null,
       'O‘qish xatosida nusxa ham olinmaydi (asl joyida turibdi)');
  await ctx.close();
}

/* ========= 5. BOSHQA HISOBNING GURUHI DISKDAN QAYTMAYDI ========= */
{
  const ctx = await newCtx();
  const A = await open(ctx);
  await A.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await A.reload({ waitUntil: 'domcontentloaded' }); await A.waitForTimeout(400);

  /* BOSHQA OYNA diskka boshqa hisobning guruhi bilan yozdi */
  await A.evaluate(([s, g]) => {
    const o = JSON.parse(JSON.stringify(s));
    o.groups = [g];
    o.transactions = o.transactions.concat([{ id: 't-other', accountId: 'a', categoryId: 'ce',
      amount: 12000, type: 'expense', note: 'Boshqa oynadan', date: o.transactions[0].date }]);
    localStorage.setItem('birga_v1', JSON.stringify(o));
  }, [SEED, FOREIGN]);

  /* bizning oynamiz yozadi → `mergeDisk` ishga tushadi */
  await addTx(A, 34000, 'Biz yozdik');
  await A.waitForTimeout(600);

  const s = await A.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  must(notes(s) === 'Birinchi,Biz yozdik,Boshqa oynadan',
       'Parallel yozuvlar birlashdi: ' + notes(s));
  must((s.groups || []).some(g => g.id === 'g-old'),
       'Begona guruh DISKDA QOLDI (o‘chirilmadi)');

  await A.click('#tabbar [data-screen="groups"]');
  await A.waitForTimeout(500);
  const gtxt = await A.locator('#screen').textContent();
  must(gtxt.indexOf('Boshqa hisob guruhi') < 0,
       'Begona guruh EKRANDA KO‘RINMAYDI');
  must(gtxt.indexOf('777') < 0 && gtxt.indexOf('Begona amaliyot') < 0,
       'Uning summasi ham ko‘rinmaydi');
  /* ENG MUHIM TEKSHIRUV. Begona guruh `state.groups` ga emas,
     `GROUPS_KEPT` ga tushgani shu yozuvdan bilinadi — ya'ni
     `mergeStates` uni ekranga qaytarmadi. `mergeGroups` olib
     tashlansa, guruh `state.groups` ga kiradi, `GROUPS_KEPT` esa
     bo'sh qoladi va bu satr YIQILADI. */
  must(/avvalgi hisobning <b>1 ta guruhi<\/b>|avvalgi hisobning/.test(gtxt),
       'Begona guruh `GROUPS_KEPT` ga o‘tdi (ekranga emas) va shu aytildi');
  must(/1 ta guruhi/.test(gtxt), 'Aynan bitta begona guruh saqlanib turibdi');
  await ctx.close();
}

await b.close();
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0] : ''));
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
