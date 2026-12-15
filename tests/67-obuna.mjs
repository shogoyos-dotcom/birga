import { chromium } from './browser.mjs';
import { createHash } from 'node:crypto';

/* ============ PHASE 04.1 — OBUNA, HUQUQLAR VA 30 KUNLIK SINOV ========
 * Mijoz tomoni. Supabase ning DUBLYORI ishlatiladi: `sub_state()` va
 * `trial_start()` javoblari `localStorage['__subcfg']` dan o'qiladi,
 * shuning uchun holat QAYTA YUKLANGANDAN KEYIN ham saqlanadi
 * (CLAUDE.md ▸ tuzoq 31).
 *
 * Eng muhim uchta qoida tekshiriladi:
 *   1. chegaralar TASDIQLANMAGAN → hech narsa to'silmaydi, birorta
 *      yozuv yo'qolmaydi (oldingi/keyingi SHA-256 solishtiriladi);
 *   2. huquqni SERVER beradi — telefon o'ziga pullik tarif bermaydi;
 *   3. telefon soati sinovni UZAYTIRMAYDI.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [
    { id: 't1', accountId: 'a', categoryId: 'ce', amount: 1234567, type: 'expense', note: 'Bozor', date: ym + '-05' },
    { id: 't2', accountId: 'a', categoryId: 'ce', amount: 890123, type: 'income', note: 'Maosh', date: ym + '-07' }
  ],
  budget: { monthly: 0 },
  groups: [
    { id: 'g1', name: 'Ofis', currency: 'UZS', cloud: true, meMemberId: 'm1',
      members: [{ id: 'm1', name: 'Men', role: 'owner', user_id: 'u1' },
                { id: 'm2', name: 'Aziz', role: 'viewer', user_id: 'u2' }],
      entries: [{ id: 'e1', title: 'Suv', amount: 60000, paidBy: 'm1', type: 'expense',
                  splits: { m1: 30000, m2: 30000 }, date: ym + '-03' }],
      settlements: [] }
  ],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [{ id: 's1', itemId: 'i1', type: 'in', qty: 10, price: 12000, date: ym + '-02' }],
  entryTx: {}, settings: {}
};

/* Supabase dublyori: `sub_state` / `trial_start` / `trial_switch`
   va bitta guruh (PostgREST shaklida). */
const STUB = () => {
  const SRV_GROUP = {
    id: 'g1', name: 'Ofis', currency: 'UZS', created_by: 'u1',
    members: [{ id: 'm1', group_id: 'g1', name: 'Men', role: 'owner', user_id: 'u1', can_stock: true },
              { id: 'm2', group_id: 'g1', name: 'Aziz', role: 'viewer', user_id: 'u2', can_stock: false }],
    entries: [{ id: 'e1', group_id: 'g1', title: 'Suv', amount: 60000, type: 'expense',
                paid_by: 'm1', splits: { m1: 30000, m2: 30000 },
                date: new Date().toISOString().slice(0, 10) }],
    settlements: [], stock_items: [], stock_moves: [], group_notes: []
  };
  const cfg = () => { try { return JSON.parse(localStorage.getItem('__subcfg') || '{}'); } catch (e) { return {}; } };
  const put = o => localStorage.setItem('__subcfg', JSON.stringify(o));
  /* Hisoblagich `localStorage` da: sahifa qayta yuklanganda xotira
     tozalanadi, «qayta o‘rnatish» ssenariysi esa aynan shuni
     sinaydi (CLAUDE.md ▸ tuzoq 42). */
  const cnt = () => { try { return JSON.parse(localStorage.getItem('__subcnt') || '{}'); } catch (e) { return {}; } };
  const bump = k => { const c = cnt(); c[k] = (c[k] || 0) + 1; localStorage.setItem('__subcnt', JSON.stringify(c)); };
  window.__sub = { get calls(){ return cnt().calls || 0; },
                   get trials(){ return cnt().trials || 0; } };
  const row = () => {
    const c = cfg();
    return {
      tier: c.tier || 'free',
      /* PHASE 04.2: obuna holati ham keladi */
      state: c.state || (c.trial_ends_at && Date.parse(c.trial_ends_at) > Date.now() ? 'trial' : 'free'),
      paid_until: c.paid_until || null,
      verified: !!c.verified,
      auto_renew: !!c.auto_renew,
      trial_tier: c.trial_tier || null,
      trial_ends_at: c.trial_ends_at || null,
      trial_used: !!c.trial_used,
      /* SERVER vaqti — dublyorda surilishi mumkin (`srvSkew` ms) */
      now: new Date(Date.now() + (c.srvSkew || 0)).toISOString()
    };
  };
  /* PHASE 04.2: sinov TASDIQLANGAN hisobni talab qiladi, shuning
     uchun dublyor sukut bo‘yicha email beradi. `anon: true` bilan
     anonim hisob sinaladi. */
  const sess = () => ({ user: { id: cfg().uid || 'u1',
                                email: cfg().anon ? null : ((cfg().uid || 'u1') + '@example.com') } });
  window.supabase = {
    createClient: function () {
      return {
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          updateUser: () => Promise.resolve({ data: {}, error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        rpc: function (fn, args) {
          bump('calls');
          const c = cfg();
          if (c.noFn) return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.' + fn } });
          if (c.rpcErr) return Promise.resolve({ data: null, error: { message: c.rpcErr } });
          if (fn === 'trial_start') {
            bump('trials');
            if (!c.trial_used) {
              /* SERVER muddat qo'yadi — 30 kun */
              c.trial_used = true;
              c.trial_tier = (args && args.p_tier) || 'premium';
              c.trial_ends_at = new Date(Date.now() + (c.srvSkew || 0) + 30 * 86400000).toISOString();
              put(c);
            }
            return Promise.resolve({ data: [row()], error: null });
          }
          if (fn === 'trial_switch') {
            if (c.trial_ends_at && Date.parse(c.trial_ends_at) > Date.now() + (c.srvSkew || 0)) {
              c.trial_tier = (args && args.p_tier) || c.trial_tier; put(c);
            }
            return Promise.resolve({ data: [row()], error: null });
          }
          if (fn === 'sub_state') return Promise.resolve({ data: [row()], error: null });
          /* Qolgan RPC lar (sync_probe, sync_rev, …) — «funksiya yo‘q»:
             ilova TO‘LIQ sinxronga qaytadi, ya‘ni delta mantig‘i bu
             testga aralashmaydi. */
          return Promise.resolve({ data: null, error: { code: 'PGRST202',
            message: 'Could not find the function public.' + fn } });
        },
        /* SERVERDAGI guruhlar — hisob kesimida. Bo‘sh javob
           qaytarilsa ilova guruhni ekrandan olardi va «tarif
           yashirdimi?» degan savolni sinab bo‘lmasdi. */
        from: t => ({
          select: () => Promise.resolve({ error: null,
            data: (t === 'groups' && (cfg().uid || 'u1') === 'u1') ? [SRV_GROUP] : [] }),
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }),
          delete: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      };
    }
  };
};

const br = await chromium.launch();
const ctx = await br.newContext({serviceWorkers:'block'});
const page = async () => {
  const pg = await ctx.newPage();
  /* HAQIQIY supabase-js YUKLANMASIN — aks holda u bizning dublyorimizni
     ustiga yozadi va `cloudOn()` hech qachon rost bo‘lmaydi. */
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={apiUrl:'https://test.supabase.co',anonKey:'test-key'};"
  }));
  await pg.addInitScript(() => {
    const nativeOnline = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine').get;
    Object.defineProperty(navigator,'onLine',{get:()=>localStorage.getItem('__subnet')!=='off' && nativeOnline.call(navigator)});
  });
  await pg.addInitScript(STUB);
  return pg;
};
const settle = async pg => { await pg.waitForTimeout(700); };
const open = async (pg, q) => {
  await pg.goto(BASE + '/index.html' + (q || ''), { waitUntil: 'domcontentloaded' });
  await settle(pg);
};
/* KANONIK SHA-256 — testning O'ZIDA hisoblanadi, ilovaning
   funksiyalari bilan emas: shunda ilovadagi xato xeshni ham
   «tuzatib» qo'ya olmaydi. Kalitlar alifbo bo'yicha, bo'shliqsiz. */
const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
};
const hash = async pg => {
  const raw = await pg.evaluate(() => localStorage.getItem('birga_v1') || '');
  const o = JSON.parse(raw || '{}');
  /* huquq keshi va sinxron belgilaridan tashqari — FAQAT ma'lumot */
  const data = {};
  ['accounts','categories','transactions','budget','groups','items','stock','entryTx','me','currency']
    .forEach(k => { data[k] = o[k]; });
  return createHash('sha256').update(canon(data), 'utf8').digest('hex');
};
const counts = async pg => {
  const o = JSON.parse(await pg.evaluate(() => localStorage.getItem('birga_v1') || '{}'));
  return { transactions:(o.transactions||[]).length, groups:(o.groups||[]).length,
           items:(o.items||[]).length, stock:(o.stock||[]).length,
           accounts:(o.accounts||[]).length };
};
/* Huquq holati — EKRANDAN va keshdan o'qiladi (ilovaga test eshigi
   qo'shilmaydi: `tests/README.md` dagi konvensiya). */
const entCache = async (pg, uid) => {
  const raw = await pg.evaluate(u => localStorage.getItem('birga_ent_' + u), uid || 'u1');
  try { return JSON.parse(raw); } catch (e) { return null; }
};
const planOpen = async pg => {
  await pg.click('[data-screen="profil"]');
  await pg.locator('[data-screen="settings"]').first().waitFor({ state:'visible', timeout:8000 });
  await pg.click('[data-screen="settings"]');
  await pg.locator('[data-screen="plans"]').first().waitFor({ state:'visible', timeout:8000 });
  await pg.click('[data-screen="plans"]');
  await pg.locator('.ptab').first().waitFor({ state:'visible', timeout:8000 });
};
/* «Joriy tarif» kartasidagi qatorlar: {Tarif:'Premium', ...} */
const planKv = async pg => {
  const out = {};
  const rows = await pg.locator('#screen .card').first().locator('.kv').all();
  for (const r of rows) {
    const k = (await r.locator('span').first().textContent()).trim();
    const v = (await r.locator('b').first().textContent()).trim();
    out[k] = v;
  }
  return out;
};
const setCfg = (pg, o) => pg.evaluate(o => localStorage.setItem('__subcfg', JSON.stringify(o)), o);

let pg = await page();
await open(pg);
await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
/* Guruh keshini ham egasi bilan birga yozamiz: aks holda birinchi
   autentifikatsiyada ro‘yxat ekrandan olinadi (PHASE 03.1 qoidasi) va
   «tarif guruhni yashirdimi?» degan savolni sinab bo‘lmaydi. */
await pg.evaluate(g => localStorage.setItem('birga_groups_cache_u1',
  JSON.stringify({ v: 1, uid: 'u1', groups: [g] })), SEED.groups[0]);
await setCfg(pg, { uid: 'u1' });
await open(pg);

try {
  /* ---------- 1. Yangi foydalanuvchi: Free, sinov berilmagan ---------- */
  console.log('\n--- 1. Yangi foydalanuvchi ---');
  await planOpen(pg);
  let kv = await planKv(pg);
  must(kv['Tarif'] === 'AllWallet Free', 'Tarif — Free: ' + kv['Tarif']);
  must(!kv['Qolgan kun'], 'Sinov faol emas');
  must(!kv['Sinov'], 'Sinov AVTOMATIK berilmadi');
  must(await pg.evaluate(() => window.__sub.trials) === 0,
       '`trial_start` UMUMAN chaqirilmadi (avtomatik faollashtirish yo‘q)');
  const c1 = await entCache(pg, 'u1');
  must(c1 && c1.tier === 'free' && c1.trialUsed === false,
       'Keshda ham free: ' + JSON.stringify(c1 && { t: c1.tier, u: c1.trialUsed }));

  /* ---------- 2. Chegaralar KO‘RSATILADI, lekin MAJBURLANMAYDI ---------- */
  console.log('\n--- 2. Chegaralar majburlanmaydi ---');
  const txt = () => pg.locator('#screen').textContent();
  let T = await txt();
  must(/Tariflar va obuna/.test(T), '«Tariflar va obuna» ekrani ochildi');
  const heads = (await pg.locator('.ptab th').allTextContents()).join('|');
  must(/Free/.test(heads) && /Premium/.test(heads) && /Business/.test(heads),
       'Uchta tarif solishtiriladi: ' + heads);
  const r1 = await pg.locator('.ptab tr').nth(1).locator('td').allTextContents();
  must(r1.join('|') === 'Guruh soni|3|25|100', 'Guruh chegaralari: ' + r1.join('|'));
  must(/Narx hali e‘lon qilinmagan/.test(T), 'Narx TASDIQLANMAGANI ochiq yozilgan');
  must(!/\d[\d\s]*\s*so‘m\s*\/\s*oy/.test(T) && !/\$\s*\d/.test(T),
       'Ekranda haqiqiy sotuv narxi KO‘RSATILMAYDI');
  must(/majburiy emas/.test(T), 'Chegaralar hozir majburiy emasligi yozilgan');
  must(/haqiqiy xarid yo‘q/.test(T), 'Haqiqiy xarid yo‘qligi yozilgan');
  const H0 = await hash(pg);
  must(/^[0-9a-f]{64}$/.test(H0), 'Boshlang‘ich SHA-256: ' + H0.slice(0, 16) + '…');

  /* ---------- 3. 30 kunlik sinovni foydalanuvchi boshlaydi ---------- */
  console.log('\n--- 3. Sinovni boshlash ---');
  must(await pg.locator('[data-act="trial-start"]').count() === 2,
       'Premium va Business uchun sinov tugmasi bor');
  await pg.click('[data-act="trial-start"][data-t="premium"]');
  await pg.locator('#modal .sheet').waitFor({ state: 'visible', timeout: 8000 });
  const mtxt = await pg.locator('#modal .sheet').textContent();
  must(/Bank kartasi/.test(mtxt) && /so‘ralmaydi/.test(mtxt), 'Karta so‘ralmasligi yozilgan');
  must(/avtomatik pul/.test(mtxt), 'Avtomatik pul olinmasligi yozilgan');
  must(/bir marta/.test(mtxt), 'Sinov bir marta berilishi yozilgan');
  pg.once('dialog', d => d.accept());
  await pg.click('#modal button[type=submit]');
  await pg.waitForTimeout(900);
  kv = await planKv(pg);
  must(kv['Tarif'] === 'AllWallet Premium', 'Joriy tarif — Premium: ' + kv['Tarif']);
  must(kv['Qolgan kun'] === '30', 'Qolgan kun — 30: ' + kv['Qolgan kun']);
  must(!!kv['Tugash sanasi'], 'Tugash sanasi ko‘rsatildi: ' + kv['Tugash sanasi']);
  must(await pg.evaluate(() => window.__sub.trials) === 1, 'Serverga AYNAN BIR marta so‘raldi');
  const r2 = await pg.locator('.ptab tr').nth(1).locator('td.on').allTextContents();
  must(r2.join('') === '25', 'Jadvalda Premium ustuni belgilandi: ' + r2.join('|'));

  /* ---------- 4. Ma'lumot DAXLSIZ qoldi ---------- */
  console.log('\n--- 4. Tarif o‘zgarganda ma‘lumot ---');
  must(await hash(pg) === H0, 'Tarif o‘zgardi, SHA-256 O‘ZGARMADI');
  const c4 = await counts(pg);
  must(c4.transactions === 2 && c4.groups === 1 && c4.stock === 1 && c4.items === 1,
       'Yozuvlar soni o‘sha: ' + JSON.stringify(c4));

  /* ---------- 5. Telefon soatini surish sinovni uzaytirmaydi ---------- */
  console.log('\n--- 5. Telefon vaqtini o‘zgartirish ---');
  await ctx.setOffline(true);
  const shift = async days => {
    await pg.evaluate(d => {
      if (!window.__realNow) window.__realNow = Date.now;
      Date.now = () => window.__realNow() + d * 86400000;
    }, days);
    await pg.click('[data-screen="profil"]');
    await pg.locator('[data-screen="plans"]').first().waitFor({ state:'visible', timeout:8000 }).catch(()=>{});
    await pg.click('[data-screen="settings"]').catch(()=>{});
    await pg.click('[data-screen="plans"]');
    await pg.locator('.ptab').first().waitFor({ state:'visible', timeout:8000 });
    return planKv(pg);
  };
  let k5 = await shift(-60);
  must(k5['Tarif'] === 'AllWallet Free' && !k5['Qolgan kun'],
       'Soat orqaga surilganda sinov ishonchli tasdiqqacha yopiladi');
  k5 = await shift(40);
  must(!k5['Qolgan kun'], 'Soat 40 kun oldinga surilsa sinov TUGAGAN hisoblanadi');
  must(k5['Tarif'] === 'AllWallet Free', 'Tarif Free ga qaytdi (xavfsiz tomon): ' + k5['Tarif']);
  await pg.evaluate(() => { Date.now = window.__realNow; });
  k5 = await shift(0);
  must(k5['Tarif'] === 'AllWallet Free' && !k5['Qolgan kun'],
       'Soat tiklanganda server tasdig‘isiz sinov qaytmaydi');

  /* ---------- 5b. Tarif pasayganda yozuvlar YASHIRILMAYDI ----------
     Hisob O‘ZGARMAYDI (u1), faqat sinov tugaydi — ya‘ni ekrandagi
     o‘zgarish faqat tarifdan bo‘ladi. */
  console.log('\n--- 5b. Tarif pasayganda yozuvlar ---');
  await pg.evaluate(() => { Date.now = () => window.__realNow() + 40 * 86400000; });
  await pg.click('[data-screen="groups"]');
  await pg.waitForTimeout(500);
  must(/Ofis/.test(await txt()), 'Free ga tushganda ham guruh KO‘RINADI');
  await pg.click('[data-screen="tx"]'); await pg.waitForTimeout(400);
  must(/Bozor/.test(await txt()), 'Amaliyot ko‘rinadi');
  await pg.click('[data-screen="ombor"]'); await pg.waitForTimeout(400);
  must(/Shakar/.test(await txt()), 'Ombor tovari ko‘rinadi');
  must(await pg.locator('#fab').isVisible(), 'Qo‘shish tugmasi joyida — amal to‘silmagan');
  must(await hash(pg) === H0, 'SHA-256 o‘zgarmadi');
  await pg.evaluate(() => { Date.now = window.__realNow; });
  await ctx.setOffline(false);

  /* ---------- 6. Qayta o‘rnatish yangi sinov bermaydi ---------- */
  console.log('\n--- 6. Ilovani qayta o‘rnatish ---');
  /* «Qayta o‘rnatish» = qurilmadagi ilova ma'lumoti yo'q, lekin
     SERVERDAGI hisob o'sha. */
  await pg.evaluate(() => {
    Object.keys(localStorage).filter(k => k.indexOf('birga_') === 0)
      .forEach(k => localStorage.removeItem(k));
  });
  await open(pg);
  await pg.waitForTimeout(600);
  await planOpen(pg);
  kv = await planKv(pg);
  must(kv['Sinov'] === 'ishlatilgan' || kv['Qolgan kun'],
       'Serverda «sinov ishlatilgan» belgisi qoldi: ' + JSON.stringify(kv));
  must(await pg.evaluate(() => window.__sub.trials) === 1,
       'Qayta o‘rnatishdan keyin YANGI `trial_start` chaqirilmadi');
  must(/bir marta/.test(await txt()) || kv['Qolgan kun'],
       'Sinov bir martaligini ekran aytadi');
  await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
  await open(pg);

  /* ---------- 7. Premium ↔ Business yangi 30 kun bermaydi ---------- */
  console.log('\n--- 7. Sinov ichida tarif almashtirish ---');
  await planOpen(pg);
  const endBefore = (await planKv(pg))['Tugash sanasi'];
  must(await pg.locator('[data-act="trial-switch"]').count() === 2, 'Almashtirish tugmalari bor');
  await pg.click('[data-act="trial-switch"][data-t="business"]');
  await pg.waitForTimeout(900);
  kv = await planKv(pg);
  must(kv['Tarif'] === 'AllWallet Business', 'Tarif Business ga almashdi: ' + kv['Tarif']);
  must(kv['Tugash sanasi'] === endBefore,
       'Tugash sanasi O‘ZGARMADI: ' + kv['Tugash sanasi'] + ' = ' + endBefore);
  must(/yangi 30 kun bermaydi/.test(await txt()), 'Buni ekran ham aytadi');

  /* ---------- 8. Hisob almashishi ---------- */
  console.log('\n--- 8. Hisob almashishi ---');
  await setCfg(pg, { uid: 'u2' });     /* boshqa odam, sinovi yo‘q */
  await open(pg);
  await pg.waitForTimeout(600);
  await planOpen(pg);
  kv = await planKv(pg);
  must(kv['Tarif'] === 'AllWallet Free', 'Yangi hisob — Free: ' + kv['Tarif']);
  must(!kv['Qolgan kun'], 'Oldingi hisobning sinovi O‘TMADI');
  const ends1 = new Date(Date.now() + 30 * 86400000).toISOString();
  await setCfg(pg, { uid: 'u1', trial_used: true, trial_tier: 'premium', trial_ends_at: ends1 });
  await open(pg);
  await pg.waitForTimeout(600);
  await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Premium', 'Egasiga qaytganda huquq ham qaytdi');

  /* ---------- 9. Oflayn ishlash ---------- */
  console.log('\n--- 9. Oflayn ishlash ---');
  // The mock page shell stays reachable on loopback. The app observes no network.
  await pg.evaluate(() => localStorage.setItem('__subnet','off'));
  await open(pg);
  await pg.waitForTimeout(600);
  await planOpen(pg);
  kv = await planKv(pg);
  T = await txt();
  must(kv['Tarif'] === 'AllWallet Premium', 'Oflaynda oxirgi TASDIQLANGAN huquq ishlaydi: ' + kv['Tarif']);
  must(/oxirgi.*tasdiqlangan/i.test(T), 'Holat kesh ekani ochiq yozilgan');
  must(await hash(pg) === H0, 'Oflaynda ham ma‘lumot daxlsiz (SHA-256 o‘sha)');
  const tr0 = await pg.evaluate(() => window.__sub.trials);
  await pg.click('[data-screen="tx"]'); await pg.waitForTimeout(300);
  must(/Bozor/.test(await txt()), 'Oflaynda amaliyotlar ochiladi');
  await pg.evaluate(() => {
    localStorage.removeItem('__subnet');
    window.dispatchEvent(new Event('online'));
  });
  must(await pg.evaluate(() => window.__sub.trials) === tr0,
       'Oflaynda yangi sinov serverga SO‘RALMADI');

  /* ---------- 10. Telefondagi qiymat huquq bermaydi ---------- */
  console.log('\n--- 10. Ruxsatsiz tarif almashtirish ---');
  await setCfg(pg, { uid: 'u3' });
  await open(pg);
  /* keshga O‘ZIMIZ «business» yozib ko‘ramiz — telefonni buzgan odam
     aynan shunday qilardi */
  await pg.evaluate(() => localStorage.setItem('birga_ent_u3', JSON.stringify({
    v: 1, uid: 'u3', tier: 'business', trialTier: null, trialEnds: 0,
    trialUsed: false, srvNow: Date.now(), at: Date.now()
  })));
  await open(pg);
  await pg.waitForTimeout(900);
  await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Free',
       'Server «free» degach telefondagi «business» BEKOR bo‘ldi: ' + (await planKv(pg))['Tarif']);
  const c10 = await entCache(pg, 'u3');
  must(c10 && c10.tier === 'free', 'Kesh ham serverning javobi bilan almashdi');
  /* begona uid ga yozilgan kesh UMUMAN o‘qilmaydi */
  await pg.evaluate(() => localStorage.setItem('birga_ent_u3', JSON.stringify({
    v: 1, uid: 'BEGONA', tier: 'business', trialTier: null, trialEnds: 0,
    trialUsed: false, srvNow: Date.now(), at: Date.now()
  })));
  await setCfg(pg, { uid: 'u3', noFn: true });   /* server javob bermaydi */
  await open(pg);
  await pg.waitForTimeout(700);
  await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Free', 'Egasi boshqa bo‘lgan kesh ISHLATILMADI');

  /* ---------- 11. Eski server (funksiya yo‘q) ---------- */
  console.log('\n--- 11. Eski versiya bilan moslik ---');
  await setCfg(pg, { uid: 'u4', noFn: true });
  await open(pg);
  await pg.waitForTimeout(700);
  await planOpen(pg);
  T = await txt();
  must((await planKv(pg))['Tarif'] === 'AllWallet Free', 'Eski serverda tarif — Free (ilova yiqilmaydi)');
  must(/Obuna xizmati hozir mavjud emas.*Keyinroq qayta urinib ko‘ring/.test(T), 'Eski server uchun oddiy qayta urinish xabari');
  must(!/schema-04-obuna\.sql|SQL Editor/.test(T), 'Obuna oynasi foydalanuvchiga SQL tavsiya qilmaydi');
  must(await hash(pg) === H0, 'Eski serverda ham ma‘lumot daxlsiz');

  /* ---------- 12. Tarif pasayganda daxlsizlik ---------- */
  console.log('\n--- 12. Tarif pasayganda daxlsizlik ---');
  await setCfg(pg, { uid: 'u1', trial_used: true, trial_tier: 'business',
                     trial_ends_at: new Date(Date.now() - 86400000).toISOString() });
  await open(pg);
  await pg.waitForTimeout(700);
  await planOpen(pg);
  kv = await planKv(pg);
  must(kv['Tarif'] === 'AllWallet Free', 'Sinov tugagach Free: ' + kv['Tarif']);
  must(!kv['Qolgan kun'], 'Sinov faol emas');
  must(await hash(pg) === H0, 'Tarif PASAYDI, SHA-256 baribir O‘ZGARMADI');
  const c12 = await counts(pg);
  must(c12.transactions === 2 && c12.groups === 1 && c12.items === 1 && c12.stock === 1,
       'Hamma yozuv joyida: ' + JSON.stringify(c12));
  /* Guruh RO‘YXATI bu yerda hisob almashgani uchun ekranda
     ko‘rsatilmaydi (PHASE 03.1 qoidasi) — lekin DISKDA qoladi:
     yuqoridagi `counts` shuni tasdiqlaydi. Tarifning o‘zi hech
     narsani yashirmasligi 5b-bo‘limda, hisob o‘zgarmagan holda
     tekshirilgan. */
  await pg.click('[data-screen="tx"]'); await pg.waitForTimeout(400);
  must(/Bozor/.test(await txt()), 'Shaxsiy amaliyotlar ko‘rinadi');
  must(await pg.locator('#fab').isVisible(), 'Qo‘shish tugmasi joyida — amal to‘silmagan');
  await pg.click('[data-screen="ombor"]'); await pg.waitForTimeout(400);
  must(/Shakar/.test(await txt()), 'Ombor tovari ko‘rinadi');

  /* ---------- 13. Zaxira ishlayveradi ---------- */
  console.log('\n--- 13. Zaxira va JS xatolari ---');
  await pg.click('[data-screen="profil"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(300);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#modal .sheet').waitFor({ state: 'visible', timeout: 8000 });
  const bk = await pg.locator('#modal textarea').first().inputValue();
  must(bk.length > 200, 'Free ga qaytgandan keyin ham zaxira olinadi: ' + bk.length + ' bayt');
  const env = JSON.parse(bk);
  must(env.birga === 1 && /^[0-9a-f]{64}$/.test(env.sha256), 'Zaxira konverti to‘g‘ri');
  must((env.data.transactions || []).length === 2, 'Zaxirada ikkala amaliyot ham bor');
  await pg.click('#modal .close-x');

  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await open(pg);
  await planOpen(pg);
  await pg.waitForTimeout(400);
  must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0] : ''));
  must(await hash(pg) === H0, 'Yakunda ham SHA-256 o‘zgarmagan');

} catch (e) {
  console.log('✗ FAIL kutilmagan xato: ' + (e && e.message));
  fails++;
}

await br.close();
console.log(fails ? ('\n' + fails + ' ta tekshiruv YIQILDI') : '\nHAMMASI O‘TDI');
process.exit(fails ? 1 : 0);
