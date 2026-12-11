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
/* `sbRows` berilsa — Supabase dublyori qo'yiladi va `loadGroups()` ning
   HAQIQIY kodi shu qatorlarni o'qiydi (PHASE 03 holatlari uchun). */
async function openApp(url, w, scale, sbRows) {
  const pg = await b.newPage({ viewport: { width: w, height: 844 }, deviceScaleFactor: scale || 2, serviceWorkers: 'block' });
  if (sbRows) {
    await pg.route('**/config.js', r => r.fulfill({ contentType: 'application/javascript',
      body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};" }));
    await pg.addInitScript(rows => {
      window.__SB = { rows: rows, uid: 'u1' };
      const sess = () => ({ user: { id: 'u1', email: null } });
      window.supabase = { createClient: () => ({
        auth: { getSession: () => Promise.resolve({ data: { session: sess() } }),
                signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
                signOut: () => Promise.resolve({ error: null }),
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({ select: () => Promise.resolve({ error: null, data: window.__SB.rows }),
                       insert: () => Promise.resolve({ error: null, data: [] }),
                       update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }) })
      }) };
    }, sbRows);
  }
  /* SB_UID yamog'i — faqat dublyor BO'LMAGANDA. Dublyor bo'lsa
     sessiya haqiqiy yo'ldan (`applySession`) keladi, aks holda
     birinchi autentifikatsiya mantig'i ishlamay qolardi. */
  if (!sbRows) await pg.route('**/app.*.js', async route => {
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

/* ---------- MAXSUS HOLATLAR (PHASE 03 — barqarorlik) ----------
   Uchta yangi holat: uzun ro'yxatning «Yana ko'rsatish» tugmasi,
   xotira to'lganda chiqadigan ogohlantirish va serverdan noto'g'ri
   qiymat kelganda chiqadigan karta. */
if (process.env.EXTRA === 'barqarorlik') {
  /* Serverdan ATAYLAB buzuq qiymatlar: matn summa, bo'sh summa,
     obyekt narx. Ilova ularni ko'rsatmaydi va nechtasi o'qilmaganini
     yozadi (PHASE 03.4). Hammasi o'ylab topilgan test ma'lumoti. */
  const BAD_ROWS_DATA = [{
    id: 'g-sinov', name: 'Ofis xarajatlari', currency: 'UZS', created_by: 'u1',
    members: [{ id: 'm1', name: 'Demo foydalanuvchi', user_id: 'u1', role: 'owner', can_stock: true },
              { id: 'm2', name: 'Nodira', user_id: null, role: 'editor', can_stock: true }],
    entries: [
      { id: 'e1', type: 'expense', title: 'Kanselyariya', amount: 480000, paid_by: 'm1',
        occurred_on: dd(12), splits: [{ member_id: 'm1', share: 240000 }, { member_id: 'm2', share: 240000 }] },
      { id: 'e2', type: 'expense', title: 'Buzuq yozuv', amount: 'xato', paid_by: 'm1',
        occurred_on: dd(13), splits: [] },
      { id: 'e3', type: 'expense', title: 'Bo‘sh summa', amount: null, paid_by: 'm1',
        occurred_on: dd(14), splits: [] }
    ],
    settlements: [{ id: 's1', from_member: 'm2', to_member: 'm1', amount: '—', occurred_on: dd(15) }],
    stock_items: [], stock_moves: [], group_notes: []
  }];
  const many = () => {
    const s2 = JSON.parse(JSON.stringify(SEED));
    const tx = [];
    for (let i = 0; i < 1000; i++) {
      tx.push({ id: 'g' + i, accountId: 'a', categoryId: i % 2 ? 'ce' : 'ce2',
                amount: 25000 + (i % 40) * 1500, type: i % 5 === 0 ? 'income' : 'expense',
                note: 'Namuna yozuv ' + (i + 1), date: dd(1 + (i % 28)) });
    }
    s2.transactions = tx; s2.groups = [];
    return s2;
  };
  const states = [
    ['04-uzun-royxat', async pg => {
      await pg.evaluate(v => localStorage.setItem('birga_v1', JSON.stringify(v)), many());
    }, 'tx'],
    ['05-xotira-toldi', async pg => {
      await pg.addInitScript(() => {
        const real = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'birga_v1' && window.__full) {
            const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e;
          }
          return real.call(this, k, v);
        };
      });
    }, 'quota'],
    ['06-oqilmagan-yozuv', async pg => {
      await pg.evaluate(() => { const st = JSON.parse(localStorage.getItem('birga_v1'));
        st.groups = []; localStorage.setItem('birga_v1', JSON.stringify(st)); });
    }, 'badrows']
  ];
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    for (const [name, prep, mode] of states) {
      const pg = await openApp(BASE, 390, 2, mode === 'badrows' ? BAD_ROWS_DATA : null);
      pg.on('dialog', d => d.accept().catch(() => {}));
      await prep(pg);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(1000);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      if (mode === 'tx') {
        /* 300 qator — to'liq sahifa 40 000 px bo'lardi. Shuning uchun
           faqat RO'YXAT OXIRI: «Yana ko'rsatish» tugmasi ko'rinsin. */
        await nav(pg, 'tx');
        await pg.evaluate(() => {
          const b2 = document.querySelector('[data-act="tx-more"]');
          if (b2) b2.scrollIntoView({ block: 'center' });
        });
        await pg.waitForTimeout(300);
        await shotView(pg, name + '-' + suf);
        console.log('viewport/' + name + '-' + suf + '.png');
        await pg.close();
        continue;
      }
      if (mode === 'quota') {
        /* bitta amaliyot qo'shamiz — saqlanmaydi va ogohlantirish chiqadi */
        await pg.evaluate(() => { window.__full = true; });
        await pg.click('#fab');
        await pg.locator('#modal input[name="amount"]').waitFor({ state: 'visible', timeout: 5000 });
        await pg.fill('#modal input[name="amount"]', '450000');
        await pg.click('#modal button[type="submit"]');
        await pg.waitForTimeout(600);
      }
      if (mode === 'badrows') { await nav(pg, 'groups'); }
      await shot(pg, 'holatlar', name + '-' + suf);
      await shotView(pg, name + '-' + suf);
      console.log('holatlar/' + name + '-' + suf + '.png');
      await pg.close();
    }
  }
}

/* ---------- MAXSUS HOLATLAR (PHASE 03.1) ----------
   Ikkita yangi ogohlantirish: egasi noma'lum guruhlar va serverdan
   kelgan to'liqsiz javob. */
if (process.env.EXTRA === 'daxlsizlik') {
  const ORPHAN = (() => {
    const s2 = JSON.parse(JSON.stringify(SEED));
    s2.groups = [{ id: 'gx1', name: 'Eski hisob guruhi', currency: 'UZS',
                   members: [], expenses: [], settlements: [], items: [], stock: [], notes: [] },
                 { id: 'gx2', name: 'Yana bir guruh', currency: 'UZS',
                   members: [], expenses: [], settlements: [], items: [], stock: [], notes: [] }];
    return s2;
  })();
  const BADROW = [{
    id: 'g1', name: 'Ofis xarajatlari', currency: 'UZS', created_by: 'u1',
    members: [{ id: 'm1', name: 'Demo foydalanuvchi', user_id: 'u1', role: 'owner', can_stock: true }],
    entries: null,                 /* massiv emas — TO'LIQSIZ javob */
    settlements: [], stock_items: [], stock_moves: [], group_notes: []
  }];
  for (const [theme, suf] of [['light', 'yorug'], ['dark', 'qorongi']]) {
    /* 07 — egasi noma'lum guruhlar ko'rsatilmaydi, lekin saqlanadi */
    {
      /* bulut ULANGAN (dublyor) va server BO'SH ro'yxat qaytaradi —
         shunda egasi noma'lum guruhlar ko'rsatilmaydi */
      const pg = await openApp(BASE, 390, 2, []);
      pg.on('dialog', d => d.accept().catch(() => {}));
      await pg.evaluate(v => localStorage.setItem('birga_v1', JSON.stringify(v)), ORPHAN);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(1100);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await nav(pg, 'groups');
      await shot(pg, 'holatlar', '07-egasi-nomalum-' + suf);
      await shotView(pg, '07-egasi-nomalum-' + suf);
      console.log('holatlar/07-egasi-nomalum-' + suf + '.png');
      await pg.close();
    }
    /* 08 — to'liqsiz javob: hisobot YAKUNIY emas */
    {
      const pg = await openApp(BASE, 390, 2, BADROW);
      pg.on('dialog', d => d.accept().catch(() => {}));
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(1200);
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      await nav(pg, 'reports', 'all');
      await shot(pg, 'holatlar', '08-toliqsiz-javob-' + suf);
      await shotView(pg, '08-toliqsiz-javob-' + suf);
      console.log('holatlar/08-toliqsiz-javob-' + suf + '.png');
      await pg.close();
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
