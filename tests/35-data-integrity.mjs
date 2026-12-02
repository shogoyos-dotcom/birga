import { chromium } from './browser.mjs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

/* ================= PHASE 01.3 — MA'LUMOT DAXLSIZLIGI =================
 * Haqiqiy yangilanish ssenariysi: AYNAN BIR ORIGIN va bir brauzer
 * profilida avval eski dastur (origin/main) ochiladi, keyin yangisiga
 * o'tiladi. Yangilanishdan oldin va keyin localStorage dagi hamma narsa
 * solishtiriladi: yozuvlar soni, ID lar, qiymatlar va canonical JSON
 * hash. Hech narsa o'chmasligi, o'zgarmasligi va QO'SHILMASLIGI shart.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

/* ---- eski dastur manbasi: AYNAN BIR COMMIT ----
 * Avval `origin/main` olinardi — main yangilangach «eski versiya»
 * yangisiga aylanib, test o'z-o'zini tekshirmay qo'yardi. Endi SHA
 * qotirilgan (PHASE 01.4). */
const OLD_SHA = '752abf1a111637bfd52e21287eb61e4dde6f10ef';
const gitShow = sha => execFileSync('git', ['show', sha + ':index.html'],
                                    { cwd: '..', encoding: 'utf8', maxBuffer: 40 * 1024 * 1024 });
let OLD_HTML = null;
try {
  if (process.env.OLD_HTML && existsSync(process.env.OLD_HTML)) {
    OLD_HTML = readFileSync(process.env.OLD_HTML, 'utf8');
  } else {
    try {
      OLD_HTML = gitShow(OLD_SHA);
    } catch (e) {
      /* sayoz (shallow) klonda commit yo'q — aynan shuni olib kelamiz */
      execFileSync('git', ['fetch', '--depth=1', 'origin', OLD_SHA],
                   { cwd: '..', stdio: 'ignore' });
      OLD_HTML = gitShow(OLD_SHA);
    }
  }
} catch (e) { OLD_HTML = null; }
must(!!OLD_HTML && OLD_HTML.length > 10000,
     'Eski dastur (' + OLD_SHA.slice(0, 7) + ') topildi: ' + (OLD_HTML ? OLD_HTML.length : 0) + ' bayt');
if (!OLD_HTML) { console.log('\n1 TA YIQILDI'); process.exit(1); }
must(/state = seed\(\); state\.groups=\[\]; save\(\);/.test(OLD_HTML),
     'Eski dasturda avtomatik seed() bor edi — yangilanish shundan boshlanadi');

/* ---- canonical JSON + hash ---- */
const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
};
const hash = v => createHash('sha256').update(canon(v)).digest('hex').slice(0, 16);

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

/* ---- tashqi so'rovlarni kuzatamiz: productionга hech narsa ketmasin ---- */
const outside = [];
pg.on('request', r => {
  const u = new URL(r.url());
  if (u.hostname !== '127.0.0.1' && u.hostname !== 'localhost') outside.push(r.method() + ' ' + r.url());
});
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());
await pg.route('**/*.supabase.co/**', r => r.abort());

/* ---- qaysi versiya beriladi: AYNAN BIR ORIGIN ---- */
let serveOld = true;
await pg.route(/\/index\.html(\?.*)?$/, async route => {
  if (!serveOld) return route.continue();
  await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: OLD_HTML });
});

const dump = () => pg.evaluate(() => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
});

/* ================= 1. ESKI DASTUR + FOYDALANUVCHI MA'LUMOTI ================= */
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(800);
const seeded = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1') || 'null'));
must(seeded && (seeded.transactions || []).length > 0,
     'Eski dastur bo‘sh hisobga namuna yozib qo‘ygan: ' + ((seeded && seeded.transactions) || []).length + ' ta amaliyot');

/* foydalanuvchining haqiqiy ma'lumoti — ESKI format, jumladan groupId li
   tarixiy yozuvlar, entryTx bog'lanishi, qulf va sozlamalar */
const YM = new Date().toISOString().slice(0, 7);
const d = n => YM + '-' + String(n).padStart(2, '0');
const USER = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Haqiqiy foydalanuvchi' },
  accounts: [{ id: 'acc1', name: 'Naqd', opening: 1234567 },
             { id: 'acc2', name: 'Karta', opening: 7654321 }],
  categories: [{ id: 'c1', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'c2', name: 'Oylik', kind: 'income' },
               { id: 'c3', name: 'Transport', kind: 'expense' }],
  transactions: [
    { id: 'tx1', accountId: 'acc1', categoryId: 'c2', amount: 5000000, type: 'income', note: 'Oylik', date: d(2) },
    { id: 'tx2', accountId: 'acc1', categoryId: 'c1', amount: 345678, type: 'expense', note: 'Bozor', date: d(3) },
    { id: 'tx3', accountId: 'acc2', categoryId: 'c3', amount: 99999, type: 'expense', note: 'Taksi', date: d(4) },
    /* ESKI format: guruh ulushi kassada alohida yozuv bo‘lib yotibdi */
    { id: 'tx4', accountId: 'acc1', categoryId: 'c1', amount: 250000, type: 'expense',
      note: 'Guruh ulushi (eski)', date: d(5), groupId: 'g_old' },
    { id: 'tx5', accountId: 'acc1', categoryId: 'c1', amount: 120000, type: 'expense',
      note: 'Guruh ulushi 2 (eski)', date: d(6), groupId: 'g_old' },
    { id: 'tx6', accountId: 'acc1', categoryId: 'c1', amount: 777000, type: 'expense',
      note: 'Guruhga bog‘langan', date: d(7) }
  ],
  entryTx: { e_1: 'tx6' },
  budget: { monthly: 4000000 },
  groups: [{
    id: 'g1', name: 'Oilaviy', cloud: false, currency: 'UZS',
    members: [{ id: 'me', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Aka', role: 'editor', user_id: 'u2', can_stock: false }],
    expenses: [{ id: 'e_1', title: 'Umumiy xarid', amount: 777000, date: d(7), paidBy: 'me',
                 splits: [{ memberId: 'me', share: 388500 }, { memberId: 'm2', share: 388500 }] }],
    settlements: [{ id: 's_1', from: 'm2', to: 'me', amount: 100000, date: d(8) }],
    notes: [{ id: 'n1', body: 'Eslatma matni', createdAt: d(8) }],
    items: [], stock: []
  }],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 15, cat: 'Oziq-ovqat' },
          { id: 'i2', name: 'Choy', unit: 'quti', min: 5, cat: 'Ichimlik' }],
  stock: [
    { id: 'm1', itemId: 'i1', type: 'in', qty: 120, price: 11500, date: d(2), note: 'birinchi', party: 'Ta‘minotchi', txId: null },
    { id: 'm2', itemId: 'i1', type: 'out', qty: 45, price: 17000, date: d(5), note: '', party: 'Mijoz', txId: null },
    { id: 'm3', itemId: 'i2', type: 'in', qty: 30, price: 42000, date: d(3), note: '', party: '', txId: null }
  ],
  settings: { lang: 'ru', theme: 'dark', accent: 'plum', omborScope: 'local',
              repPeriod: 'year', chartMonths: 12, bankRate: { name: 'Ipak Yo‘li', buy: 11900, sell: 12100 } },
  isSample: false
};
await pg.evaluate(u => {
  localStorage.setItem('birga_v1', JSON.stringify(u));
  localStorage.setItem('birga_lock', JSON.stringify({ kind: 'pin', salt: 'abc', hash: 'deadbeef', len: 4, bio: false }));
  localStorage.setItem('birga_groups_cache', JSON.stringify(u.groups));
  localStorage.setItem('birga_rates', JSON.stringify({ date: '01.12.2026', list: { USD: 12002.1 }, at: Date.now() }));
  localStorage.setItem('boshqa_ilova_kaliti', 'tegmaslik kerak');
}, USER);
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

const before = await dump();
const stBefore = JSON.parse(before['birga_v1']);
must(stBefore.transactions.length === 6, 'Yangilanishdan oldin 6 ta amaliyot bor');
must(stBefore.transactions.filter(t => t.groupId).length === 2, 'Shundan 2 tasi eski groupId li');
const hBefore = {
  tx: hash(stBefore.transactions), acc: hash(stBefore.accounts), cat: hash(stBefore.categories),
  items: hash(stBefore.items), stock: hash(stBefore.stock), groups: hash(stBefore.groups),
  entryTx: hash(stBefore.entryTx), settings: hash(stBefore.settings), budget: hash(stBefore.budget)
};
const idsBefore = stBefore.transactions.map(t => t.id).sort().join(',');

/* ================= 2. YANGI VERSIYAGA O'TISH ================= */
serveOld = false;
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(1100);
must(await pg.locator('.tab').count() === 6, 'Yangi versiya yuklandi (6 bo‘limli menyu)');

const after = await dump();
const stAfter = JSON.parse(after['birga_v1']);
const hAfter = {
  tx: hash(stAfter.transactions), acc: hash(stAfter.accounts), cat: hash(stAfter.categories),
  items: hash(stAfter.items), stock: hash(stAfter.stock), groups: hash(stAfter.groups),
  entryTx: hash(stAfter.entryTx), settings: hash(stAfter.settings), budget: hash(stAfter.budget)
};

must(stAfter.transactions.length === 6,
     'Amaliyotlar soni o‘zgarmadi: ' + stAfter.transactions.length);
must(stAfter.transactions.map(t => t.id).sort().join(',') === idsBefore, 'Hamma ID joyida');
must(stAfter.transactions.filter(t => t.groupId).length === 2,
     'Eski groupId li yozuvlar O‘CHIRILMADI');
Object.keys(hBefore).forEach(k => {
  must(hBefore[k] === hAfter[k], 'Hash o‘zgarmadi — ' + k + ': ' + hBefore[k] + (hBefore[k] === hAfter[k] ? '' : ' ≠ ' + hAfter[k]));
});
must(stAfter.accounts[0].opening === 1234567 && stAfter.accounts[1].opening === 7654321,
     'Boshlang‘ich qoldiqlar o‘zgarmadi');
must(stAfter.entryTx && stAfter.entryTx.e_1 === 'tx6', 'entryTx bog‘lanishi saqlandi');
must(stAfter.groups[0].settlements.length === 1 && stAfter.groups[0].notes.length === 1,
     'Guruh hisob-kitobi va eslatmasi joyida');
must(stAfter.settings.lang === 'ru' && stAfter.settings.theme === 'dark' && stAfter.settings.accent === 'plum',
     'Til, mavzu va rang sozlamalari saqlandi');
must(after['birga_lock'] === before['birga_lock'], 'PIN qulfi tegilmadi');
must(after['boshqa_ilova_kaliti'] === 'tegmaslik kerak', 'Boshqa ilovaning kaliti tegilmadi');
must(Object.keys(after).filter(k => !(k in before)).join(',') === '' ||
     Object.keys(after).filter(k => !(k in before)).every(k => /^birga_sync$/.test(k)),
     'Yangi kalit qo‘shilmadi (birga_sync bundan mustasno): ' +
     Object.keys(after).filter(k => !(k in before)).join(',') || '—');

/* yangi versiya eski yozuvni HISOBGA qo'shmaydi (lekin saqlaydi).
   Qulf tekshirildi — endi uni olib, ekranlar bo‘ylab yuramiz. */
await pg.evaluate(() => localStorage.removeItem('birga_lock'));
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(800);
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(500);
const tiles = await pg.locator('.tile').evaluateAll(e => e.map(x => ({
  k: ((x.querySelector('.tl span') || {}).textContent || '').trim(),
  v: ((x.querySelector('.tv') || {}).textContent || '').replace(/\s+/g, ' ').trim()
})));
const expTile = (tiles.filter(x => x.k === 'Bu oy chiqim')[0] || {}).v || '';
must(!/715 677/.test(expTile) && !/1 085 677/.test(expTile),
     'Eski groupId li yozuvlar hisobga QO‘SHILMAYDI: ' + expTile);
await pg.screenshot({ path: (process.argv[2] || '.') + '/i-yangilangan.png', fullPage: true });

/* ================= 3. BO'SH HISOBGA DEMO TUSHMAYDI ================= */
await pg.evaluate(() => localStorage.clear());
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);
const fresh = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1') || 'null'));
must(fresh === null, 'Yangi foydalanuvchida boot HECH NARSA yozmaydi (birga_v1 yo‘q)');
const scr = await pg.locator('#screen').textContent();
must(!/Namuna ma‘lumot/.test(scr), '«Namuna ma‘lumot» yorlig‘i yo‘q');
const tiles2 = await pg.locator('.tile').evaluateAll(e => e.map(x =>
  ((x.querySelector('.tv') || {}).textContent || '').replace(/\s+/g, ' ').trim()));
must(tiles2.every(v => /^(\+?0 so'm|—)$/.test(v)),
     'Soxta balans, kirim yoki chiqim yo‘q: ' + tiles2.join(' | '));
must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1') || '{"groups":[],"items":[]}').groups.length) === 0,
     'Soxta guruh ham yo‘q');
await pg.screenshot({ path: (process.argv[2] || '.') + '/i-yangi-hisob.png', fullPage: true });

/* demo faqat ataylab so'ralganda */
await pg.goto(BASE + '/index.html?demo=1', { waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);
must(await pg.evaluate(() => (JSON.parse(localStorage.getItem('birga_v1') || '{"transactions":[]}').transactions || []).length) > 0,
     '?demo=1 bilan namuna ma‘lumot yuklanadi (faqat test muhiti uchun)');

/* ================= 4. BUZILGAN JSON USTIGA YOZILMAYDI ================= */
const BROKEN = '{"version":1,"transactions":[{"id":"a","amount":1';
await pg.evaluate(bad => { localStorage.clear(); localStorage.setItem('birga_v1', bad); }, BROKEN);
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);
must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === BROKEN,
     'Buzilgan asl nusxa BAYTMA-BAYT joyida');
must(await pg.evaluate(() => localStorage.getItem('birga_v1_broken')) === BROKEN,
     'Nusxasi alohida kalitga olindi');
must(/Ma‘lumot o‘qilmadi/.test(await pg.locator('#screen').textContent()), 'Tiklash yo‘li taklif qilinadi');
must(await pg.locator('[data-act="broken-copy"]').count() === 1, '«Nusxani yuklab olish» tugmasi bor');
await pg.screenshot({ path: (process.argv[2] || '.') + '/i-buzilgan.png' });
/* ilova ichida ishlashga urinsak ham yozmaydi */
await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="nav"][data-screen="home"]'); await pg.waitForTimeout(400);
must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === BROKEN,
     'Ekranlar bo‘ylab yurilsa ham asl nusxa o‘zgarmadi');
/* reload — hali ham o'sha */
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(700);
must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === BROKEN,
     'Qayta yuklangandan keyin ham o‘zgarmadi');

/* version yo'q bo'lsa — ALMASHTIRILMAYDI, to'ldiriladi */
const NOVER = JSON.stringify({ transactions: [{ id: 'z1', accountId: 'a', categoryId: 'c', amount: 42, type: 'expense', date: d(9), note: 'versiyasiz' }],
                               accounts: [{ id: 'a', name: 'Naqd', opening: 500 }] });
await pg.evaluate(v => { localStorage.clear(); localStorage.setItem('birga_v1', v); }, NOVER);
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(800);
const nv = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
must(nv.transactions.length === 1 && nv.transactions[0].id === 'z1' && nv.transactions[0].amount === 42,
     'version yo‘q bo‘lsa ham yozuv saqlanadi (ustiga yozilmaydi)');
must(nv.accounts[0].opening === 500, 'Boshlang‘ich qoldiq ham joyida');

/* ================= 5. INTERNET UZILISHI VA TIKLANISHI ================= */
await pg.evaluate(u => { localStorage.clear(); localStorage.setItem('birga_v1', JSON.stringify(u)); }, USER);
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(800);
const beforeOff = await pg.evaluate(() => localStorage.getItem('birga_v1'));
/* SW bloklangani uchun oflaynda qayta yuklamaymiz (sahifa umuman
   ochilmaydi) — ilova ichida yurib tekshiramiz */
await ctx.setOffline(true);
await pg.waitForTimeout(400);
for (const sc of ['groups', 'reports', 'ombor', 'home']) {
  await pg.click('[data-act="nav"][data-screen="' + sc + '"]').catch(() => {});
  await pg.waitForTimeout(350);
}
must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === beforeOff,
     'Oflaynda ma‘lumot o‘zgarmadi');
must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')).groups.length) === 1,
     'Oflaynda guruh keshi joyida');
await ctx.setOffline(false);
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(900);
must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === beforeOff,
     'Tarmoq qaytgach ham o‘zgarmadi');
const gl = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')).groups.length);
must(gl === 1, 'Guruh keshi yo‘qolmadi: ' + gl);

/* ================= 6. PRODUCTION SERVERGA YOZILMAYDI ================= */
const writes = outside.filter(r => /^(POST|PUT|PATCH|DELETE)\s/.test(r));
must(writes.length === 0, 'Tashqi serverga yozish so‘rovi yo‘q: ' + (writes[0] || '—'));
const sb = outside.filter(r => /supabase\.co/.test(r));
must(sb.length === 0, 'Supabase ga umuman so‘rov ketmadi: ' + (sb[0] || '—'));
console.log('   (tashqi so‘rovlar: ' + (outside.length ? [...new Set(outside.map(r => new URL(r.split(' ')[1]).hostname))].join(', ') : 'yo‘q') + ')');

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
