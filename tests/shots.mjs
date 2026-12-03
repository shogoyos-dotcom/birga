/* Skrinshot oluvchi — CLAUDE.md dagi «Skrinshotlar» qoidasi uchun.
 *
 *   npx http-server -p 8099 -s ..
 *   PHASE=phase01 node shots.mjs
 *
 * Ixtiyoriy: WIDTHS=320,390,460  (sukut bo'yicha shu uchtasi)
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
const WIDTHS = (process.env.WIDTHS || '320,390,460').split(',').map(Number);
const ROOT = join(process.cwd(), '..', 'screenshots', PHASE);
for (const d of ['yorug', 'qorongi', 'viewport', 'oldin-yangi', 'holatlar']) mkdirSync(join(ROOT, d), { recursive: true });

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
async function openApp(url, w, scale) {
  const pg = await b.newPage({ viewport: { width: w, height: 844 }, deviceScaleFactor: scale || 2, serviceWorkers: 'block' });
  await pg.route('**/app.*.js', async route => {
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
  if (tab) {
    const b2 = pg.locator('[data-act="reptab"][data-t="' + tab + '"]');
    if (await b2.count()) { await b2.click(); await pg.waitForTimeout(500); }
  }
};
/* To'liq sahifa: fixed pastki menyu va + tugmasi VAQTINCHA yashiriladi,
   aks holda ular sahifaning o'rtasida turib ma'lumotni berkitadi. */
/* PHASE 03: `addStyleTag` ishlatilmaydi — qat'iy CSP (`style-src 'self'`)
   inline <style> ni to'sadi. Element uslubini CSSOM orqali qo'yamiz. */
const shot = async (pg, dir, name) => {
  await pg.evaluate(() => {
    document.querySelectorAll('.tabbar,.fab-wrap').forEach(e => {
      e.setAttribute('data-shot-prev', e.style.display || '');
      e.style.display = 'none';
    });
    const sc = document.getElementById('screen');
    if (sc) { sc.setAttribute('data-shot-prev', sc.style.paddingBottom || '');
              sc.style.paddingBottom = '24px'; }
  });
  await pg.waitForTimeout(150);
  await pg.screenshot({ path: join(ROOT, dir, name + '.png'), fullPage: true });
  await pg.evaluate(() => {
    document.querySelectorAll('.tabbar,.fab-wrap').forEach(e => {
      e.style.display = e.getAttribute('data-shot-prev') || '';
      e.removeAttribute('data-shot-prev');
    });
    const sc = document.getElementById('screen');
    if (sc) { sc.style.paddingBottom = sc.getAttribute('data-shot-prev') || '';
              sc.removeAttribute('data-shot-prev'); }
  });
  await pg.waitForTimeout(80);
};
/* Haqiqiy telefon ko'rinishi: hech narsa yashirilmaydi, faqat ekranning o'zi */
const shotView = (pg, name) =>
  pg.screenshot({ path: join(ROOT, 'viewport', name + '.png'), fullPage: false });

/* o'zgargan ekranlar */
const SCREENS = [
  ['01-asosiy-dashboard', 'home', null],
  ['02-hisobot-umumiy', 'reports', 'all'],
  ['03-hisobot-kassa', 'reports', 'cash'],
  ['04-hisobot-ombor', 'reports', 'stock'],
  ['05-hisobot-guruhlar', 'reports', 'grp'],
  ['06-hisobot-kategoriyalar', 'reports', 'cat']
];

/* ---------- har kenglik × har mavzu × har ekran ---------- */
for (const w of WIDTHS) {
  const pg = await openApp(BASE, w, 2);
  for (const [theme, dir] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    const suf = (theme === 'light') ? 'yorug' : 'qorongi';
    await setTheme(pg, theme);
    for (const [name, screen, tab] of SCREENS) {
      await nav(pg, screen, tab);
      await shot(pg, dir, w + 'px-' + name);
      /* telefon ko'rinishi: 390 px da hamma ekran, chetki kengliklarda
         eng muhim ikkitasi — pastki menyu va + tugmasi bilan birga */
      if (w === 390) await shotView(pg, w + 'px-' + name + '-' + suf);
    }
    console.log(dir + '/' + w + 'px-*.png  (' + SCREENS.length + ' ta)');
  }
  await pg.close();
}

/* ---------- MAXSUS HOLATLAR (ma'lumot daxlsizligi) ---------- */
if (process.env.EXTRA === 'integrity') {
  const BROKEN = '{"version":1,"transactions":[{"id":"a","amount":1';
  const TD = new Date().toISOString().slice(0, 10);
  const LEGACY = {
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Demo foydalanuvchi' },
    accounts: [{ id: 'a', name: 'Naqd pul', opening: 2500000 }],
    categories: [{ id: 'c1', name: 'Oziq-ovqat', kind: 'expense' }],
    transactions: [
      { id: 't1', accountId: 'a', categoryId: 'c1', amount: 320000, type: 'expense', note: 'Bozor', date: TD },
      { id: 't2', accountId: 'a', categoryId: 'c1', amount: 150000, type: 'expense', note: 'Eski guruh ulushi', date: TD, groupId: 'g_old' },
      { id: 't3', accountId: 'a', categoryId: 'c1', amount: 90000, type: 'expense', note: 'Eski guruh ulushi 2', date: TD, groupId: 'g_old' }
    ],
    budget: { monthly: 0 }, groups: [], items: [], stock: [],
    settings: { theme: 'light' }
  };
  const states = [
    ['01-yangi-hisob',      async pg => { await pg.evaluate(() => localStorage.clear()); }],
    ['02-buzilgan-malumot', async pg => { await pg.evaluate(v => { localStorage.clear(); localStorage.setItem('birga_v1', v); }, BROKEN); }],
    ['03-eski-yozuvlar',    async pg => { await pg.evaluate(v => { localStorage.clear(); localStorage.setItem('birga_v1', JSON.stringify(v)); }, LEGACY); }, 'data']
  ];
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    for (const [name, prep, extra] of states) {
      const pg = await openApp(BASE, 390, 2);
      await prep(pg);
      /* mavzuni to'g'ridan-to'g'ri sozlamaga yozamiz — holat tozaligi muhim */
      await pg.evaluate(t => {
        try {
          const raw = localStorage.getItem('birga_v1');
          if (raw && raw.charAt(0) === '{' && raw.indexOf('"version"') >= 0) {
            const st = JSON.parse(raw);
            st.settings = st.settings || {}; st.settings.theme = t;
            localStorage.setItem('birga_v1', JSON.stringify(st));
          }
          document.documentElement.setAttribute('data-theme', t);
        } catch (e) { document.documentElement.setAttribute('data-theme', t); }
      }, theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(900);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      if (extra === 'data') {
        await nav(pg, 'profil');
        const s2 = pg.locator('[data-screen="settings"]').first();
        if (await s2.count()) { await s2.click(); await pg.waitForTimeout(450); }
      } else {
        await nav(pg, 'home');
      }
      await shot(pg, 'holatlar', name + '-' + suf);
      console.log('holatlar/' + name + '-' + suf + '.png');
      await pg.close();
    }
  }
}

/* ---------- MAXSUS HOLATLAR (PHASE 01.4 — faqat o'qish rejimi) ---------- */
if (process.env.EXTRA === 'himoya') {
  const PARSE = '{"version":1,"transactions":[{"id":"t1","amount":320000';
  const SHAPE = JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Demo foydalanuvchi' },
    accounts: [{ id: 'a', name: 'Naqd pul', opening: 2500000 }],
    categories: [], transactions: 5, budget: { monthly: 0 },
    groups: [], items: [], stock: [], settings: { theme: 'light' }
  });
  const states = [
    ['01-faqat-oqish-buzilgan', async pg => {
      await pg.evaluate(v => { localStorage.clear(); localStorage.setItem('birga_v1', v); }, PARSE);
    }],
    ['02-faqat-oqish-tuzilish', async pg => {
      await pg.evaluate(v => { localStorage.clear(); localStorage.setItem('birga_v1', v); }, SHAPE);
    }],
    ['03-faqat-oqish-storage', async pg => {
      await pg.addInitScript(() => {
        const real = Storage.prototype.getItem;
        Storage.prototype.getItem = function (k) {
          if (k === 'birga_v1') throw new Error('TEST-storage-read-blocked');
          return real.call(this, k);
        };
      });
    }]
  ];
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    for (const [name, prep] of states) {
      const pg = await openApp(BASE, 390, 2);
      pg.on('dialog', d => d.dismiss().catch(() => {}));
      await prep(pg);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(900);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await shot(pg, 'holatlar', name + '-' + suf);
      await shotView(pg, name + '-' + suf);
      console.log('holatlar/' + name + '-' + suf + '.png');
      await pg.close();
    }
  }
}

/* ---------- oldin / yangi: buzilgan ma'lumot kartasi (PHASE 01.4) ----------
   Eski variantda karta faqat «nusxa oling» deyardi; yangisida sabab
   aytiladi va «faqat o'qish rejimi» ekanligi yoziladi. */
if (process.env.EXTRA === 'himoya' && OLD) {
  const PARSE = '{"version":1,"transactions":[{"id":"t1","amount":320000';
  for (const [tag, url] of [['oldin', OLD], ['yangi', BASE]]) {
    for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
      const pg = await openApp(url, 390, 2);
      pg.on('dialog', d => d.dismiss().catch(() => {}));
      await pg.evaluate(v => { localStorage.clear(); localStorage.setItem('birga_v1', v); }, PARSE);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(900);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.screenshot({ path: join(ROOT, 'oldin-yangi', tag + '-buzilgan-malumot-' + suf + '.png'),
                            fullPage: false });
      console.log('oldin-yangi/' + tag + '-buzilgan-malumot-' + suf + '.png');
      await pg.close();
    }
  }
}

/* ---------- MAXSUS HOLATLAR (PHASE 02 — xavfsizlik) ---------- */
if (process.env.EXTRA === 'xavfsizlik') {
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAO0lEQVR42u3OMQEAAAgDoC251a3gLwdQgDvTBwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgIcFxYgAAWS4zPcAAAAASUVORK5CYII=';
  const EVIL = 'x" onerror="window.__pwned=1" data-x="';
  const withReceipt = rc => {
    const s2 = JSON.parse(JSON.stringify(SEED));
    s2.groups[0].expenses[0].receipt = rc;
    /* eng so'nggi sana — qator ro'yxatning BOSHIDA tursin, aks holda
       kichik rasm kadrga tushmaydi */
    s2.groups[0].expenses[0].date = dd(9);
    return s2;
  };
  const states = [
    ['01-chek-xavfsiz', PNG],
    ['02-chek-zararli', EVIL]
  ];
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    for (const [name, rc] of states) {
      const pg = await openApp(BASE, 390, 2);
      pg.on('dialog', d => d.dismiss().catch(() => {}));
      await pg.evaluate(s2 => localStorage.setItem('birga_v1', JSON.stringify(s2)), withReceipt(rc));
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(900);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      /* Chek rasmi «Amaliyotlar» ro'yxatida kichik rasm bo'lib ko'rinadi:
         eski versiyada buzilgan rasm belgisi, yangisida oddiy avatar. */
      await nav(pg, 'tx');
      await pg.waitForTimeout(400);
      const thumb = pg.locator('.avatar.rcimg, .row').first();
      if (await thumb.count()) { await thumb.scrollIntoViewIfNeeded().catch(() => {}); }
      await pg.waitForTimeout(250);
      await pg.screenshot({ path: join(ROOT, 'holatlar', name + '-' + suf + '.png'), fullPage: false });
      console.log('holatlar/' + name + '-' + suf + '.png');
      await pg.close();
    }
  }

  /* oldin / yangi: zararli chek rasmi eski versiyada qanday edi */
  if (OLD) {
    for (const [tag, url] of [['oldin', OLD], ['yangi', BASE]]) {
      for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
        const pg = await openApp(url, 390, 2);
        pg.on('dialog', d => d.dismiss().catch(() => {}));
        await pg.evaluate(s2 => localStorage.setItem('birga_v1', JSON.stringify(s2)), withReceipt(EVIL));
        await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await pg.waitForTimeout(900);
        await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
        await nav(pg, 'tx');
        await pg.waitForTimeout(400);
        const r2 = pg.locator('.avatar.rcimg, .row').first();
        if (await r2.count()) { await r2.scrollIntoViewIfNeeded().catch(() => {}); }
        await pg.waitForTimeout(250);
        await pg.screenshot({ path: join(ROOT, 'oldin-yangi', tag + '-chek-zararli-' + suf + '.png'), fullPage: false });
        console.log('oldin-yangi/' + tag + '-chek-zararli-' + suf + '.png');
        await pg.close();
      }
    }
  }
}

/* ---------- oldin / yangi ---------- */
if (OLD) {
  const pairs = [['oldin', OLD], ['yangi', BASE]];
  for (const [tag, url] of pairs) {
    const pg = await openApp(url, 390, 2);
    for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
      await setTheme(pg, theme);
      await nav(pg, 'home');
      await shot(pg, 'oldin-yangi', tag + '-asosiy-' + suf);
      await nav(pg, 'reports', 'cash');
      await shot(pg, 'oldin-yangi', tag + '-hisobot-kassa-' + suf);
      await nav(pg, 'reports', 'cat');
      await shot(pg, 'oldin-yangi', tag + '-hisobot-kategoriyalar-' + suf);
    }
    console.log('oldin-yangi/' + tag + '-*.png');
    await pg.close();
  }
} else {
  console.log('OLD_URL berilmadi — oldin/yangi juftligi olinmadi');
}
await b.close();
console.log('\nTayyor: screenshots/' + PHASE + '/');
