import { chromium } from './browser.mjs';
import crypto from 'node:crypto';

/* ============ PHASE 04 E — XAVFSIZ MA'LUMOT KO'CHIRISH ===============
 * PWA va Android WebView ning xotirasi ALOHIDA, ya'ni ma'lumot
 * avtomatik ko'chmaydi. Yo'l bitta: JSON zaxira. Shu test zaxira
 * zanjirining har bir bo'g'inini tekshiradi:
 *
 *   1. konvert: `{birga, at, counts, sha256, data}`
 *   2. kanonik SHA-256 — qayta formatlansa ham O'ZGARMAYDI
 *   3. bir bayt o'zgarsa — import RAD etiladi, ma'lumot joyida qoladi
 *   4. id, summa va bog'lanishlar bayt-baytigacha saqlanadi
 *   5. AYNAN shu faylni ikki marta import qilsa — TAKRORLANMAYDI
 *   6. qulf kodi, barmoq izi va sessiya tokeni faylga TUSHMAYDI
 *   7. eski (konvertsiz) zaxira ham joylanadi
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const d = n => ym + '-' + String(n).padStart(2, '0');
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a1', name: 'Naqd', opening: 5000000 },
             { id: 'a2', name: 'Karta', opening: 1234567 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'ci', name: 'Ish haqi', kind: 'income' }],
  transactions: [
    { id: 't1', accountId: 'a1', categoryId: 'ce', amount: 12345678, type: 'expense', note: 'Bozor', date: d(5) },
    { id: 't2', accountId: 'a2', categoryId: 'ci', amount: 9000001, type: 'income', note: 'Oylik', date: d(6) }
  ],
  budget: { monthly: 3000000 },
  groups: [], entryTx: { e1: 't1' },
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 5, cat: 'Oziq-ovqat' }],
  stock: [{ id: 's1', itemId: 'i1', type: 'in', qty: 10, price: 13500, date: d(4), party: 'Anvar', txId: 't1' }],
  settings: { theme: 'dark', accent: 2, omborScope: 'local' }
};

/* kanonik JSON — ilovadagi `canonJson()` ning aynan nusxasi */
const canon = v => {
  if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'undefined') return 'null';
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (typeof v !== 'object') return 'null';
  return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined)
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
};
const sha = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

const b = await chromium.launch();
const errs = [];
const open = async seed => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  if (seed) {
    await pg.evaluate(s => { localStorage.setItem('birga_v1', JSON.stringify(s)); }, seed);
    await pg.reload({ waitUntil: 'domcontentloaded' });
  }
  /* Qulf va sessiya tokeni QAYTA YUKLASHDAN KEYIN qo'yiladi — aks
     holda ilova qulf ekranini ko'rsatib, testni to'sib qo'yardi.
     Eksport baribir `state` dan oziqlanadi, ya'ni bu kalitlar
     faylga tushmasligini tekshirish uchun shu yetarli. */
  await pg.evaluate(() => {
    localStorage.setItem('birga_lock', JSON.stringify({ kind: 'pin', salt: 'TUZ', hash: 'XESH', len: 4, bio: true, credId: 'CRED' }));
    localStorage.setItem('sb-abcdef-auth-token', JSON.stringify({ access_token: 'MAXFIY' }));
  });
  await pg.waitForTimeout(500);
  return { ctx, pg };
};
const openIO = async pg => {
  await pg.click('[data-act="nav"][data-screen="profil"]');
  await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]');
  await pg.waitForTimeout(250);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#ioout').waitFor({ state: 'visible', timeout: 8000 });
  return pg.locator('#ioout').inputValue();
};
const disk = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('birga_v1') || 'null'));
const doImport = async (pg, raw, accept = true) => {
  const seen = [];
  const h = dd => { seen.push(dd.message()); (accept ? dd.accept() : dd.dismiss()).catch(() => {}); };
  pg.on('dialog', h);
  await pg.fill('#modal textarea[name="in"]', raw);
  await pg.click('#modal button[type="submit"]');
  await pg.waitForTimeout(900);
  pg.off('dialog', h);
  return seen;
};

/* ---------- 1. Konvert va kanonik xesh ---------- */
console.log('\n--- 1. Zaxira konverti va SHA-256 ---');
let BACKUP = null;
{
  const { ctx, pg } = await open(SEED);
  const raw = await openIO(pg);
  const env = JSON.parse(raw);
  BACKUP = raw;
  must(env.birga === 1, 'konvert `birga` versiyasi bilan');
  must(typeof env.sha256 === 'string' && env.sha256.length === 64, 'SHA-256 xeshi (64 hex) bor');
  must(env.sha256 === sha(canon(env.data)),
       'xesh mustaqil hisoblangan kanonik xeshga TENG');
  must(env.counts && env.counts.tx === 2 && env.counts.stock === 1,
       'konvertda yozuvlar soni: ' + JSON.stringify(env.counts));

  /* qayta formatlash xeshni o'zgartirmasligi kerak */
  const reformatted = JSON.stringify({ birga: 1, data: env.data, sha256: env.sha256 });
  must(sha(canon(JSON.parse(reformatted).data)) === env.sha256,
       'bo‘shliq va kalit tartibi o‘zgarsa ham xesh O‘ZGARMAYDI');

  /* ---- maxfiy maydonlar faylda YO'Q ---- */
  const txt = raw;
  must(txt.indexOf('MAXFIY') < 0, 'sessiya tokeni faylda YO‘Q');
  must(txt.indexOf('XESH') < 0 && txt.indexOf('TUZ') < 0, 'qulf kodining xeshi va tuzi faylda YO‘Q');
  must(txt.indexOf('CRED') < 0, 'barmoq izi (WebAuthn credId) faylda YO‘Q');
  must(env.data.groups.length === 0, 'guruhlar faylga tushmaydi (bulutda)');

  /* ---- id, summa va bog'lanishlar bayt-baytigacha ---- */
  must(env.data.transactions[0].amount === 12345678 &&
       env.data.transactions[1].amount === 9000001, 'summalar aynan saqlangan');
  must(env.data.accounts[1].opening === 1234567, 'boshlang‘ich qoldiq aynan');
  must(env.data.entryTx.e1 === 't1', 'guruh↔kassa bog‘lanishi saqlangan');
  must(env.data.stock[0].txId === 't1' && env.data.stock[0].price === 13500,
       'ombor harakati va `txId` bog‘lanishi saqlangan');
  await ctx.close();
}

/* ---------- 2. Buzilgan fayl RAD etiladi ---------- */
console.log('\n--- 2. Bir bayt o‘zgarsa — import RAD etiladi ---');
{
  const { ctx, pg } = await open(SEED);
  await openIO(pg);
  const env = JSON.parse(BACKUP);
  env.data.transactions[0].amount = 99999999;        /* summa o'zgartirildi */
  const msgs = await doImport(pg, JSON.stringify(env));
  must(msgs.some(m => /xesh.*mos kelmadi/i.test(m)), 'xesh mos kelmagani aytildi: ' + (msgs[0] || '—').slice(0, 50));
  const dk = await disk(pg);
  must(dk.transactions.length === 2 && dk.transactions[0].amount === 12345678,
       'mavjud ma‘lumot O‘Z JOYIDA qoldi');
  await ctx.close();
}

/* ---------- 3. To'g'ri fayl joylanadi va SOLISHTIRILADI ---------- */
console.log('\n--- 3. To‘g‘ri fayl: joylanadi va solishtiriladi ---');
{
  const { ctx, pg } = await open({ ...SEED, transactions: [], accounts: [], items: [], stock: [], categories: [] });
  await openIO(pg);
  const msgs = await doImport(pg, BACKUP);
  must(msgs.some(m => /Joylandi/.test(m)), 'natija aytildi: ' + (msgs.find(m => /Joylandi/.test(m)) || '—').slice(0, 60));
  must(!msgs.some(m => /farq qiladi/.test(m)), 'yozuvlar soni fayldagi bilan BIR XIL');
  const dk = await disk(pg);
  must(dk.transactions.length === 2 && dk.stock.length === 1 && dk.items.length === 1,
       'hamma yozuv joylandi: ' + dk.transactions.length + '/' + dk.stock.length + '/' + dk.items.length);
  must(dk.transactions[0].amount === 12345678, 'summa aynan joylandi');
  must(dk.entryTx.e1 === 't1', 'bog‘lanish joylandi');
  await ctx.close();
}

/* ---------- 4. Ikki marta import — TAKRORLANMAYDI ---------- */
console.log('\n--- 4. Bir xil faylni ikki marta import qilish ---');
{
  const { ctx, pg } = await open({ ...SEED, transactions: [], accounts: [], items: [], stock: [], categories: [] });
  await openIO(pg);
  await doImport(pg, BACKUP);
  const a1 = await disk(pg);
  await openIO(pg);
  const msgs = await doImport(pg, BACKUP);
  const a2 = await disk(pg);
  must(msgs.some(m => /allaqachon joylangan/.test(m)),
       'aynan shu nusxa allaqachon joylangani aytildi');
  must(a2.transactions.length === a1.transactions.length &&
       a2.stock.length === a1.stock.length && a2.items.length === a1.items.length,
       'yozuvlar TAKRORLANMADI: ' + a2.transactions.length + ' ta amaliyot');
  const ids = a2.transactions.map(t => t.id);
  must(new Set(ids).size === ids.length, 'id lar takrorlanmadi: ' + ids.join(','));
  await ctx.close();
}

/* ---------- 5. Eski (konvertsiz) zaxira ham joylanadi ---------- */
console.log('\n--- 5. Eski zaxira nusxasi bilan moslik ---');
{
  const { ctx, pg } = await open({ ...SEED, transactions: [], accounts: [], items: [], stock: [], categories: [] });
  await openIO(pg);
  const legacy = JSON.stringify(JSON.parse(BACKUP).data);    /* konvert YO'Q */
  const msgs = await doImport(pg, legacy);
  console.log('   (xabarlar: ' + msgs.map(m => m.slice(0, 45).replace(/\n/g, ' ')).join(' || ') + ')');
  must(msgs.some(m => /xesh/i.test(m) && /yo‘q/.test(m)), 'xesh yo‘qligi OCHIQ aytildi');
  const dk = await disk(pg);
  must(dk.transactions.length === 2, 'eski zaxira ham joylandi: ' + dk.transactions.length);
  await ctx.close();
}

/* ---------- 6. Bekor qilinsa — hech narsa o'zgarmaydi ---------- */
console.log('\n--- 6. Tasdiq bekor qilinsa ---');
{
  const { ctx, pg } = await open(SEED);
  await openIO(pg);
  await doImport(pg, BACKUP, false);
  const dk = await disk(pg);
  must(dk.transactions.length === 2 && dk.transactions[0].amount === 12345678,
       'bekor qilinganda ma‘lumot o‘zgarmadi');
  const lock = await pg.evaluate(() => localStorage.getItem('birga_lock'));
  must(lock && lock.indexOf('XESH') >= 0, 'qulf sozlamasi JOYIDA (import unga tegmaydi)');
  await ctx.close();
}

console.log('');
if (errs.length) { console.log('JS xatolari:', errs.slice(0, 3).join(' | ')); fails += errs.length; }
console.log(fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI');
await b.close();
process.exit(fails ? 1 : 0);
