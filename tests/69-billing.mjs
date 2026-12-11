import { chromium } from './browser.mjs';
import { createHash } from 'node:crypto';

/* ====== PHASE 04.2 — BILLING VA HUQUQ (mijoz tomoni) ==============
 * `BILL` adapteri, obuna holatlari va PHASE 04.1 auditidan kelgan
 * qattiqlashtirishlar.
 *
 * To'rt qoida tekshiriladi:
 *   1. HUQUQNI FAQAT SERVER BERADI — `verified` bo'lmasa Free;
 *   2. CHEKLANGAN OFLAYN HUQUQ — server javobi eskirsa Free;
 *   3. TELEFON SOATI huquq bermaydi (monoton soat);
 *   4. ESKI javob yangi holatni almashtirmaydi.
 *
 * Google Play ga HAQIQIY chaqiruv YO'Q: `BILLING_ON = false`.
 * Haqiqiy license tester sinovi `docs/PLAY-BILLING-SINOV.md` da va
 * u BAJARILMAGAN.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const SEED = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 5000000 }],
  categories: [{ id: 'ce', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a', categoryId: 'ce', amount: 1234567,
                   type: 'expense', note: 'Bozor', date: ym + '-05' }],
  budget: { monthly: 0 }, groups: [],
  items: [{ id: 'i1', name: 'Shakar', unit: 'kg', min: 0 }],
  stock: [{ id: 's1', itemId: 'i1', type: 'in', qty: 10, price: 12000, date: ym + '-02' }],
  entryTx: {}, settings: {}
};

const STUB = () => {
  const cfg = () => { try { return JSON.parse(localStorage.getItem('__subcfg') || '{}'); } catch (e) { return {}; } };
  const cnt = () => { try { return JSON.parse(localStorage.getItem('__subcnt') || '{}'); } catch (e) { return {}; } };
  const bump = k => { const c = cnt(); c[k] = (c[k] || 0) + 1; localStorage.setItem('__subcnt', JSON.stringify(c)); };
  window.__sub = { get calls(){ return cnt().calls || 0; },
                   get trials(){ return cnt().trials || 0; },
                   get submits(){ return cnt().submits || 0; } };
  const row = () => {
    const c = cfg();
    return {
      tier: c.tier || 'free', state: c.state || 'free',
      paid_until: c.paid_until || null, verified: !!c.verified,
      auto_renew: !!c.auto_renew,
      trial_tier: c.trial_tier || null, trial_ends_at: c.trial_ends_at || null,
      trial_used: !!c.trial_used,
      now: new Date(Date.now() + (c.srvSkew || 0)).toISOString()
    };
  };
  const sess = () => ({ user: { id: cfg().uid || 'u1',
                                email: cfg().anon ? null : ((cfg().uid || 'u1') + '@example.com') } });
  window.supabase = { createClient: () => ({
    auth: { getSession: () => Promise.resolve({ data: { session: sess() } }),
            signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
            signOut: () => Promise.resolve({ error: null }),
            updateUser: () => Promise.resolve({ data: {}, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel() {},
    rpc: (fn, args) => {
      bump('calls');
      const c = cfg();
      if (fn === 'trial_start') {
        bump('trials');
        if (!c.trial_used) {
          c.trial_used = true; c.state = 'trial';
          c.trial_tier = (args && args.p_tier) || 'premium';
          c.trial_ends_at = new Date(Date.now() + 30 * 86400000).toISOString();
          localStorage.setItem('__subcfg', JSON.stringify(c));
        }
        return Promise.resolve({ data: [row()], error: null });
      }
      if (fn === 'purchase_submit') {
        bump('submits');
        /* SERVER XUDDI SHUNDAY QILADI: token yoziladi, lekin
           `verified` false bo‘lib qoladi — HUQUQ YO‘Q. */
        window.__lastToken = args && args.p_token;
        c.state = 'pending'; localStorage.setItem('__subcfg', JSON.stringify(c));
        return Promise.resolve({ data: [row()], error: null });
      }
      if (fn === 'sub_state') {
        /* `slow` — javobni kechiktirish (eski javob testi uchun) */
        if (c.slow) return new Promise(r => setTimeout(() => r({ data: [row()], error: null }), c.slow));
        return Promise.resolve({ data: [row()], error: null });
      }
      return Promise.resolve({ data: null, error: { code: 'PGRST202',
        message: 'Could not find the function public.' + fn } });
    },
    from: () => ({ select: () => Promise.resolve({ error: null, data: [] }),
                   insert: () => Promise.resolve({ error: null, data: [] }),
                   update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }),
                   delete: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) }) })
  }) };
};

const br = await chromium.launch();
const ctx = await br.newContext({serviceWorkers:'block'});
const page = async () => {
  const pg = await ctx.newPage();
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({ contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={apiUrl:'https://test.supabase.co',anonKey:'test-key'};" }));
  await pg.addInitScript(() => {
    const nativeOnline=Object.getOwnPropertyDescriptor(Navigator.prototype,'onLine').get;
    Object.defineProperty(navigator,'onLine',{get:()=>localStorage.getItem('__billingnet')!=='off'&&nativeOnline.call(navigator)});
  });
  await pg.addInitScript(STUB);
  return pg;
};
const open = async pg => {
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(800);
};
const setCfg = (pg, o) => pg.evaluate(o => localStorage.setItem('__subcfg', JSON.stringify(o)), o);
const planOpen = async pg => {
  await pg.click('[data-screen="profil"]');
  await pg.locator('[data-screen="settings"]').first().waitFor({ state: 'visible', timeout: 8000 });
  await pg.click('[data-screen="settings"]');
  await pg.locator('[data-screen="plans"]').first().waitFor({ state: 'visible', timeout: 8000 });
  await pg.click('[data-screen="plans"]');
  await pg.locator('.ptab').first().waitFor({ state: 'visible', timeout: 8000 });
};
const planKv = async pg => {
  const out = {};
  const rows = await pg.locator('#screen .card').first().locator('.kv').all();
  for (const r of rows) {
    out[(await r.locator('span').first().textContent()).trim()] =
      (await r.locator('b').first().textContent()).trim();
  }
  return out;
};
const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
};
const hash = async pg => {
  const o = JSON.parse(await pg.evaluate(() => localStorage.getItem('birga_v1') || '{}'));
  const d = {};
  ['accounts','categories','transactions','budget','groups','items','stock','entryTx','me','currency']
    .forEach(k => { d[k] = o[k]; });
  return createHash('sha256').update(canon(d), 'utf8').digest('hex');
};
const counts = async pg => {
  const o = JSON.parse(await pg.evaluate(() => localStorage.getItem('birga_v1') || '{}'));
  return { tx:(o.transactions||[]).length, items:(o.items||[]).length, stock:(o.stock||[]).length };
};
const future = d => new Date(Date.now() + d * 86400000).toISOString();
const past   = d => new Date(Date.now() - d * 86400000).toISOString();

let pg = await page();
await open(pg);
await pg.evaluate(s => localStorage.setItem('birga_v1', JSON.stringify(s)), SEED);
await setCfg(pg, { uid: 'u1' });
await open(pg);

try {
  const txt = () => pg.locator('#screen').textContent();

  /* ---------- 1. Billing O‘CHIQ va sababi aytilgan ---------- */
  console.log('\n--- 1. Billing hozircha o‘chiq ---');
  await planOpen(pg);
  let T = await txt();
  must(/To‘lov hali ulanmagan/.test(T), 'Sabab ochiq yozilgan');
  must(/Narxlar ham e‘lon qilinmagan/.test(T), 'Narx yo‘qligi aytilgan');
  must(await pg.locator('[data-act="buy"]').count() === 0, 'Xarid tugmasi KO‘RSATILMAYDI');
  must(await pg.locator('[data-act="buy-restore"]').count() === 1, '«Xaridni tiklash» tugmasi bor');
  must(await pg.locator('[data-act="buy-restore"]').isDisabled(), 'U ham o‘chiq turibdi');
  must(!/\$\s*\d|\d+\s*so‘m\s*\/\s*oy/.test(T), 'Ekranda narx YO‘Q');
  const H0 = await hash(pg);

  /* ---------- 2. Holatlar ro‘yxati to‘liq ---------- */
  console.log('\n--- 2. Obuna holatlari ---');
  const states = ['free','trial','active','pending','grace','hold',
                  'paused','cancelled','expired','refunded','revoked'];
  for (const st of states) {
    await setCfg(pg, { uid: 'u1', state: st, verified: st !== 'free',
                       tier: 'premium', paid_until: future(20) });
    await open(pg); await pg.waitForTimeout(500); await planOpen(pg);
    const kv = await planKv(pg);
    const paid = ['active','grace','cancelled'].indexOf(st) >= 0;
    const okTier = paid ? 'AllWallet Premium' : 'AllWallet Free';
    must(kv['Tarif'] === okTier, st + ' → tarif ' + kv['Tarif'] + ' (kutilgan ' + okTier + ')');
  }

  /* ---------- 3. Server tekshirmasa HUQUQ YO‘Q ---------- */
  console.log('\n--- 3. Tekshirilmagan xarid ---');
  await setCfg(pg, { uid: 'u1', state: 'active', verified: false,
                     tier: 'business', paid_until: future(30) });
  await open(pg); await pg.waitForTimeout(500); await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Free',
       '`verified` false → HUQUQ YO‘Q, tarif Free');
  await setCfg(pg, { uid: 'u1', state: 'active', verified: true,
                     tier: 'business', paid_until: future(30), auto_renew: true });
  await open(pg); await pg.waitForTimeout(500); await planOpen(pg);
  let kv3 = await planKv(pg);
  must(kv3['Tarif'] === 'AllWallet Business', 'Server tasdiqlagach — Business');
  must(kv3['Obuna'] === 'Faol', 'Holat ko‘rsatildi: ' + kv3['Obuna']);
  must(kv3['Avtomatik yangilanish'] === 'yoqilgan', 'Avtomatik yangilanish aytildi');
  must(!!kv3['Keyingi to‘lov'], 'Keyingi to‘lov sanasi bor');

  /* ---------- 4. To‘langan muddat tugasa — Free ---------- */
  console.log('\n--- 4. Muddat tugadi ---');
  await setCfg(pg, { uid: 'u1', state: 'active', verified: true,
                     tier: 'business', paid_until: past(1) });
  await open(pg); await pg.waitForTimeout(500); await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Free', 'Muddat o‘tgan → Free');

  /* ---------- 5. Bekor qilingan obuna — muddatgacha ishlaydi ---------- */
  console.log('\n--- 5. Bekor qilingan obuna ---');
  await setCfg(pg, { uid: 'u1', state: 'cancelled', verified: true,
                     tier: 'premium', paid_until: future(12), auto_renew: false });
  await open(pg); await pg.waitForTimeout(500); await planOpen(pg);
  const kv5 = await planKv(pg);
  T = await txt();
  must(kv5['Tarif'] === 'AllWallet Premium', 'Bekor qilingan, lekin tarif hali Premium');
  must(kv5['Obuna'] === 'Bekor qilingan', 'Holat — «Bekor qilingan»');
  must(kv5['Avtomatik yangilanish'] === 'o‘chirilgan', 'Avtomatik yangilanish o‘chiq');
  must(/To‘langan muddat tugaguncha/.test(T), 'Muddatgacha ishlashi yozilgan');
  must(/Shu sanagacha ishlaydi/.test(T), 'Sana yorlig‘i to‘g‘ri');

  /* ---------- 6. CHEKLANGAN OFLAYN HUQUQ ---------- */
  console.log('\n--- 6. Oflayn huquq chegarasi ---');
  await setCfg(pg, { uid: 'u1', state: 'active', verified: true,
                     tier: 'premium', paid_until: future(60), auto_renew: true });
  await open(pg); await pg.waitForTimeout(600); await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Premium', 'Onlayn — Premium');
  // Keep the synthetic page shell reachable while entitlement checks observe no network.
  await pg.evaluate(() => localStorage.setItem('__billingnet','off'));
  await open(pg); await pg.waitForTimeout(500); await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Premium', 'Qisqa oflaynda huquq SAQLANADI');
  /* Soatni 10 kun oldinga suramiz — kesh 7 kundan eskiradi */
  await pg.evaluate(() => {
    if (!window.__realNow) window.__realNow = Date.now;
    Date.now = () => window.__realNow() + 10 * 86400000;
  });
  await pg.click('[data-screen="profil"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="plans"]');
  await pg.locator('.ptab').first().waitFor({ state: 'visible', timeout: 8000 });
  const kv6 = await planKv(pg); T = await txt();
  must(kv6['Tarif'] === 'AllWallet Free', 'Kesh eskirgach pullik tarif BERILMAYDI: ' + kv6['Tarif']);
  must(/Obuna holati eskirgan/.test(T), 'Sababi ekranda yozilgan');
  must(/ta‘sir qilmaydi/.test(T), 'Ma‘lumotga ta‘sir qilmasligi aytilgan');
  must(await hash(pg) === H0, 'Ma‘lumot DAXLSIZ (SHA-256 o‘sha)');
  await pg.evaluate(() => { Date.now = window.__realNow; });
  await pg.evaluate(() => {
    localStorage.removeItem('__billingnet');
    window.dispatchEvent(new Event('online'));
  });

  /* ---------- 7. Telefon soati huquq bermaydi ---------- */
  console.log('\n--- 7. Telefon soati ---');
  await setCfg(pg, { uid: 'u1', state: 'active', verified: true,
                     tier: 'premium', paid_until: future(3), auto_renew: true });
  await open(pg); await pg.waitForTimeout(600); await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Premium', 'Boshida Premium');
  await ctx.setOffline(true);
  /* Soatni ORQAGA suramiz — muddat UZAYMASLIGI kerak */
  await pg.evaluate(() => {
    if (!window.__realNow) window.__realNow = Date.now;
    Date.now = () => window.__realNow() - 90 * 86400000;
  });
  await pg.click('[data-screen="profil"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="plans"]');
  await pg.locator('.ptab').first().waitFor({ state: 'visible', timeout: 8000 });
  const kv7 = await planKv(pg);
  must(kv7['Tarif'] === 'AllWallet Free', 'Soat orqaga surilsa pullik huquq yopiladi');
  must(/Obunani tekshirish uchun internetga ulaning/.test(await txt()), 'Soat xatosi uchun qayta tekshirish xabari bor');
  /* Soatni OLDINGA suramiz — muddat tugashi kerak */
  await pg.evaluate(() => { Date.now = () => window.__realNow() + 10 * 86400000; });
  await pg.click('[data-screen="profil"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="settings"]'); await pg.waitForTimeout(250);
  await pg.click('[data-screen="plans"]');
  await pg.locator('.ptab').first().waitFor({ state: 'visible', timeout: 8000 });
  must((await planKv(pg))['Tarif'] === 'AllWallet Free',
       'Soat oldinga surilsa muddat TUGAYDI (xavfsiz tomon)');
  await pg.evaluate(() => { Date.now = window.__realNow; });
  await ctx.setOffline(false);

  /* ---------- 8. Telefondagi keshni buzib huquq olib bo‘lmaydi ---------- */
  console.log('\n--- 8. Keshni qo‘lda o‘zgartirish ---');
  await setCfg(pg, { uid: 'u9' });
  await open(pg);
  await pg.evaluate(() => localStorage.setItem('birga_ent_u9', JSON.stringify({
    v: 2, uid: 'u9', tier: 'business', state: 'active', verified: true,
    paidUntil: Date.now() + 90 * 86400000, autoRenew: true,
    trialTier: null, trialEnds: 0, trialUsed: false,
    srvNow: Date.now(), at: Date.now()
  })));
  await open(pg); await pg.waitForTimeout(800); await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Free',
       'Server «free» degach qo‘lda yozilgan «business» BEKOR bo‘ldi');

  /* ---------- 9. Sinov: TASDIQLANGAN HISOB ---------- */
  console.log('\n--- 9. Sinov uchun email kerak ---');
  await setCfg(pg, { uid: 'u2', anon: true });
  await open(pg); await pg.waitForTimeout(600); await planOpen(pg);
  T = await txt();
  must(/email bog‘langan hisobga/.test(T), 'Anonim hisobga sabab yozilgan');
  must(await pg.locator('[data-act="trial-start"]').count() === 0,
       'Anonim hisobda sinov tugmasi KO‘RSATILMAYDI');
  must(await pg.locator('[data-act="link-email"]').count() >= 1, '«Email qo‘shish» tugmasi bor');
  must(/kuzatilmaydi/.test(T), 'Qurilma kuzatilmasligi ochiq yozilgan');
  must(await pg.evaluate(() => window.__sub.trials) === 0, 'Serverga sinov so‘ralmadi');

  await setCfg(pg, { uid: 'u2' });                 /* endi email bor */
  await open(pg); await pg.waitForTimeout(600); await planOpen(pg);
  must(await pg.locator('[data-act="trial-start"]').count() === 2,
       'Email bog‘langach sinov tugmalari chiqdi');

  /* ---------- 10. ESKI javob yangi holatni almashtirmaydi ---------- */
  console.log('\n--- 10. Eski javob ---');
  await setCfg(pg, { uid: 'u3', state: 'active', verified: true,
                     tier: 'business', paid_until: future(40), auto_renew: true, slow: 2500 });
  await open(pg);
  /* Sekin javob uchayotganda serverda holat O‘ZGARADI: endi Free */
  await pg.waitForTimeout(300);
  await setCfg(pg, { uid: 'u3', state: 'free', verified: false, slow: 0 });
  /* Ikkinchi (tez) so‘rov — u birinchisidan KEYIN boshlanadi, lekin
     OLDIN qaytadi. Birinchisi qaytganda uni qabul qilmasligi kerak. */
  await pg.evaluate(() => { try{ window.dispatchEvent(new Event('online')); }catch(e){} });
  await pg.waitForTimeout(3500);
  await planOpen(pg);
  must((await planKv(pg))['Tarif'] === 'AllWallet Free',
       'Sekin ESKI javob tez YANGI javobni bosib ketmadi: ' + (await planKv(pg))['Tarif']);

  /* ---------- 11. Ma'lumot daxlsizligi ---------- */
  console.log('\n--- 11. Ma‘lumot daxlsizligi ---');
  await setCfg(pg, { uid: 'u1', state: 'revoked', verified: true, tier: 'business' });
  await open(pg); await pg.waitForTimeout(600);
  must(await hash(pg) === H0, 'Obuna bekor qilindi — SHA-256 O‘ZGARMADI');
  const c11 = await counts(pg);
  must(c11.tx === 1 && c11.items === 1 && c11.stock === 1,
       'Yozuvlar soni o‘sha: ' + JSON.stringify(c11));
  await pg.click('[data-screen="tx"]'); await pg.waitForTimeout(400);
  must(/Bozor/.test(await txt()), 'Amaliyot ko‘rinadi');
  must(await pg.locator('#fab').isVisible(), 'Qo‘shish tugmasi joyida — hech narsa to‘silmadi');
  await pg.click('[data-screen="ombor"]'); await pg.waitForTimeout(400);
  must(/Shakar/.test(await txt()), 'Ombor tovari ko‘rinadi');

  /* ---------- 12. Maxfiy ma'lumot ilovada yo‘q ---------- */
  console.log('\n--- 12. Maxfiy ma‘lumot ---');
  const js = await (await fetch(BASE + '/index.html')).text();
  const m = js.match(/app\.[0-9a-f]+\.js/);
  const app = m ? await (await fetch(BASE + '/' + m[0])).text() : '';
  must(app.length > 1000, 'Yig‘ilgan JS o‘qildi');
  must(!/PLAY_SERVICE_ACCOUNT|private_key|SERVICE_ROLE/.test(app),
       'Service account va service_role kaliti ILOVADA YO‘Q');
  must(!/androidpublisher\.googleapis\.com/.test(app),
       'Play Developer API ga ilovadan chaqiruv yo‘q');
  must(/BILLING_ON\s*=\s*!1|BILLING_ON\s*=\s*false/.test(app) || app.indexOf('BILLING_ON') >= 0,
       'Billing bayrog‘i yig‘ilgan faylda bor');

  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await open(pg); await planOpen(pg); await pg.waitForTimeout(400);
  must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0] : ''));

} catch (e) {
  console.log('✗ FAIL kutilmagan xato: ' + (e && e.message));
  fails++;
}

await br.close();
console.log(fails ? ('\n' + fails + ' ta tekshiruv YIQILDI') : '\nHAMMASI O‘TDI');
process.exit(fails ? 1 : 0);
