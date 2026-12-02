/* Skrinshot oluvchi — CLAUDE.md dagi «Skrinshotlar» qoidasi uchun.
 *
 *   npx http-server -p 8099 -s ..
 *   PHASE=phase01 node shots.mjs
 *
 * Ixtiyoriy:
 *   OLD_URL=http://127.0.0.1:8098   oldingi variant ham suratga olinadi
 *   BIRGA_URL=...                   joriy variant manzili
 *
 * MA'LUMOT — FAQAT TEST: ismlar, summalar va guruhlar o'ylab topilgan.
 * Hech qachon haqiqiy foydalanuvchi localStorage idan nusxa olmang.
 */
import { chromium } from './browser.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
const OLD = process.env.OLD_URL || '';
const PHASE = process.env.PHASE || 'phase01';
const ROOT = join(process.cwd(), '..', 'screenshots', PHASE);
for (const d of ['yorug', 'qorongi', 'mobil', 'oldin-yangi']) mkdirSync(join(ROOT, d), { recursive: true });

const ym = new Date().toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');

/* ---- faqat test ma'lumoti ---- */
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Demo foydalanuvchi' },
  accounts: [{ id: 'a', name: 'Naqd pul', opening: 4200000 },
             { id: 'b', name: 'Plastik karta', opening: 7800000 }],
  categories: [{ id: 'ci', name: 'Oylik', kind: 'income' },
               { id: 'ci2', name: 'Qo‘shimcha daromad', kind: 'income' },
               { id: 'ce', name: 'Oziq-ovqat', kind: 'expense' },
               { id: 'ce2', name: 'Transport', kind: 'expense' },
               { id: 'ce3', name: 'Kommunal', kind: 'expense' },
               { id: 'ce4', name: 'Ko‘ngilochar', kind: 'expense' }],
  transactions: [
    { id: 't1', accountId: 'a', categoryId: 'ci', amount: 9500000, type: 'income', note: 'Oylik', date: dd(2) },
    { id: 't2', accountId: 'b', categoryId: 'ci2', amount: 2300000, type: 'income', note: 'Frilans', date: dd(5) },
    { id: 't3', accountId: 'a', categoryId: 'ce', amount: 1850000, type: 'expense', note: 'Bozor', date: dd(3) },
    { id: 't4', accountId: 'a', categoryId: 'ce2', amount: 640000, type: 'expense', note: 'Yoqilg‘i', date: dd(4) },
    { id: 't5', accountId: 'b', categoryId: 'ce3', amount: 980000, type: 'expense', note: 'Kommunal', date: dd(6) },
    { id: 't6', accountId: 'a', categoryId: 'ce4', amount: 420000, type: 'expense', note: 'Kino', date: dd(7) }
  ],
  budget: { monthly: 6000000 },
  groups: [{
    id: 'g1', name: 'Demo jamoa', cloud: true, currency: 'UZS',
    members: [{ id: 'me', name: 'Demo foydalanuvchi', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', name: 'Hamkor A', role: 'editor', user_id: 'u2', can_stock: true },
              { id: 'm3', name: 'Hamkor B', role: 'viewer', user_id: 'u3', can_stock: false }],
    expenses: [
      { id: 'e1', title: 'Suv va choy', amount: 450000, date: dd(4), paidBy: 'me',
        splits: [{ memberId: 'me', share: 150000 }, { memberId: 'm2', share: 150000 }, { memberId: 'm3', share: 150000 }] },
      { id: 'e2', title: 'Kanselyariya', amount: 720000, date: dd(6), paidBy: 'me',
        splits: [{ memberId: 'me', share: 240000 }, { memberId: 'm2', share: 240000 }, { memberId: 'm3', share: 240000 }] }
    ],
    settlements: [], items: [], stock: []
  }],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 20, cat: 'Oziq-ovqat' },
          { id: 'i2', name: 'Guruch', unit: 'kg', min: 30, cat: 'Oziq-ovqat' },
          { id: 'i3', name: 'Choy', unit: 'quti', min: 10, cat: 'Ichimlik' }],
  stock: [
    { id: 's1', itemId: 'i1', type: 'in', qty: 500, price: 12000, date: dd(2), note: '', party: 'Ta‘minotchi 1', txId: null },
    { id: 's2', itemId: 'i1', type: 'out', qty: 180, price: 17500, date: dd(5), note: '', party: 'Mijoz 1', txId: null },
    { id: 's3', itemId: 'i2', type: 'in', qty: 400, price: 14500, date: dd(3), note: '', party: 'Ta‘minotchi 1', txId: null },
    { id: 's4', itemId: 'i2', type: 'out', qty: 150, price: 19000, date: dd(6), note: '', party: 'Mijoz 2', txId: null },
    { id: 's5', itemId: 'i3', type: 'in', qty: 120, price: 35000, date: dd(4), note: '', party: 'Ta‘minotchi 2', txId: null },
    { id: 's6', itemId: 'i3', type: 'out', qty: 45, price: 52000, date: dd(7), note: '', party: 'Mijoz 3', txId: null }
  ]
};

const b = await chromium.launch();
async function openApp(url, w = 390, scale = 2) {
  const pg = await b.newPage({ viewport: { width: w, height: 844 }, deviceScaleFactor: scale, serviceWorkers: 'block' });
  await pg.route('**/index.html*', async route => {
    const res = await route.fetch();
    const body = (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',");
    await route.fulfill({ response: res, body });
  });
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.goto(url + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1000);
  return pg;
}
const setTheme = async (pg, t) => {
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(350);
  const s = pg.locator('[data-screen="settings"]').first();
  if (await s.count()) { await s.click(); await pg.waitForTimeout(400); }
  const btn = pg.locator('[data-act="set-theme"][data-v="' + t + '"]');
  if (await btn.count()) { await btn.click(); await pg.waitForTimeout(400); }
};
const nav = async (pg, screen, tab) => {
  await pg.click('[data-act="nav"][data-screen="' + screen + '"]'); await pg.waitForTimeout(450);
  if (tab) { await pg.click('[data-act="reptab"][data-t="' + tab + '"]'); await pg.waitForTimeout(500); }
};
const shot = (pg, dir, name) => pg.screenshot({ path: join(ROOT, dir, name + '.png'), fullPage: true });

/* ---------- 1. Yorug' va qorong'i: har bir o'zgargan ekran ---------- */
const SCREENS = [
  ['01-asosiy-dashboard', 'home', null],
  ['02-hisobot-umumiy', 'reports', 'all'],
  ['03-hisobot-kassa', 'reports', 'cash'],
  ['04-hisobot-ombor', 'reports', 'stock'],
  ['05-hisobot-guruhlar', 'reports', 'grp'],
  ['06-hisobot-kategoriyalar', 'reports', 'cat']
];
const pg = await openApp(BASE);
for (const [theme, dir] of [['light', 'yorug'], ['dark', 'qorongi']]) {
  await setTheme(pg, theme);
  for (const [name, screen, tab] of SCREENS) {
    await nav(pg, screen, tab);
    await shot(pg, dir, name);
    console.log(dir + '/' + name + '.png');
  }
}
await pg.close();

/* ---------- 2. Mobil o'lchamlar: eng tor va eng keng ---------- */
for (const w of [320, 460]) {
  const m = await openApp(BASE, w, 2);
  await setTheme(m, 'light');
  await nav(m, 'home');       await shot(m, 'mobil', w + 'px-asosiy-yorug');
  await nav(m, 'reports', 'cash'); await shot(m, 'mobil', w + 'px-hisobot-yorug');
  await setTheme(m, 'dark');
  await nav(m, 'home');       await shot(m, 'mobil', w + 'px-asosiy-qorongi');
  await nav(m, 'reports', 'stock'); await shot(m, 'mobil', w + 'px-hisobot-qorongi');
  console.log('mobil/' + w + 'px-*.png');
  await m.close();
}

/* ---------- 3. Oldin / yangi ---------- */
if (OLD) {
  const o = await openApp(OLD);
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    await setTheme(o, theme);
    await nav(o, 'home');
    await shot(o, 'oldin-yangi', 'oldin-asosiy-' + suf);
    console.log('oldin-yangi/oldin-asosiy-' + suf + '.png');
  }
  await o.close();
  const n = await openApp(BASE);
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    await setTheme(n, theme);
    await nav(n, 'home');
    await shot(n, 'oldin-yangi', 'yangi-asosiy-' + suf);
    console.log('oldin-yangi/yangi-asosiy-' + suf + '.png');
  }
  await n.close();
} else {
  console.log('OLD_URL berilmadi — oldin/yangi juftligi olinmadi');
}
await b.close();
console.log('\nTayyor: screenshots/' + PHASE + '/');
