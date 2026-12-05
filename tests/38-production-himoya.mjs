import { chromium } from './browser.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';

/* ================= PHASE 01.4 — QOLGAN DAXLSIZLIK TUZATISHLARI =================
 * 1. Productionda `?demo=1` bilan ham demo ma'lumot YARATILMAYDI
 * 2. Egasi noma'lum (eski umumiy) kesh KO'RSATILMAYDI, lekin o'chmaydi
 * 3. Hisob almashganda oldingi hisob guruhlari VAQTINCHA ham ko'rinmaydi
 * 4. Bitta foydalanuvchining eski javobi yangi holat ustiga yozilmaydi
 * 5. Buzilgan / noto'g'ri tuzilgan / o'qilmagan ma'lumotda — faqat o'qish
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript',
               '.json': 'application/json', '.css': 'text/css', '.png': 'image/png',
               '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

/* So'ralgan hamma bog'langan jadval MASSIV bo'lib qaytadi — PHASE
   03.3 dan beri ilova shuni talab qiladi (yetishmasa javob
   «to'liqsiz»). Dublyor ham to'liq shakl beradi. */
const G = (id, name) => ({ id, name, currency: 'UZS', created_by: 'x',
                           members: [], entries: [], settlements: [],
                           stock_items: [], stock_moves: [], group_notes: [] });

const ST = (extra) => Object.assign({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a1', name: 'Naqd pul', opening: 500000 }],
  categories: [{ id: 'c1', name: 'Oziq-ovqat', kind: 'expense' }],
  transactions: [{ id: 't1', accountId: 'a1', categoryId: 'c1', amount: 120000,
                   type: 'expense', note: 'Non', date: '2026-11-10' }],
  budget: { monthly: 0 }, groups: [], items: [], stock: [], entryTx: {},
  settings: { theme: 'light' }
}, extra || {});

/* ---- Supabase dublyori: har chaqiruvga alohida kechikish va javob ---- */
const stub = async (cfg) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/config.js', r => r.fulfill({
    contentType: 'application/javascript',
    body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
  }));
  await pg.addInitScript(c => {
    window.__SB = Object.assign({ uid: 'u1', delay: 0, err: null, byUid: {},
                                  plan: [], calls: 0, anon: 0 }, c);
    const M = window.__SB;
    window.supabase = {
      createClient: () => ({
        auth: {
          getSession: () => Promise.resolve({ data: { session: { user: { id: M.uid, email: null } } } }),
          signInAnonymously: () => { M.anon++; M.uid = 'anon-' + M.anon;
            return Promise.resolve({ data: { session: { user: { id: M.uid } } }, error: null }); },
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: function () {
            const uid = M.uid;
            const step = M.plan.length ? M.plan.shift() : null;
            const wait = step ? step.delay : M.delay;
            M.calls++;
            return new Promise(res => setTimeout(() => {
              if (step && step.err) return res({ error: { message: step.err }, data: null });
              if (M.err) return res({ error: { message: M.err }, data: null });
              if (step && step.data) return res({ error: null, data: step.data });
              res({ error: null, data: (M.byUid[uid] || []) });
            }, wait));
          },
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      })
    };
  }, cfg);
  return { ctx, pg };
};

/* ================= 1. PRODUCTIONДА DEMO YO'Q ================= */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/*.supabase.co/**', r => r.abort());
  /* Jonli manzilning AYNAN O'ZI: location.hostname = github.io */
  await pg.route('https://shogoyos-dotcom.github.io/**', route => {
    const u = new URL(route.request().url());
    let f = u.pathname.replace(/^\/birga\/?/, '');
    if (!f) f = 'index.html';
    const path = resolve('..', f);
    if (!existsSync(path) || f.indexOf('..') >= 0) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: MIME[extname(f)] || 'text/plain',
                           body: readFileSync(path) });
  });
  await pg.goto('https://shogoyos-dotcom.github.io/birga/index.html?demo=1',
                { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1000);
  must(await pg.evaluate(() => location.hostname) === 'shogoyos-dotcom.github.io',
       'Jonli manzil taqlid qilindi: ' + await pg.evaluate(() => location.hostname));
  const prod = await pg.evaluate(() => localStorage.getItem('birga_v1'));
  must(prod === null, 'Productionda `?demo=1` HECH NARSA yozmadi (birga_v1 yo‘q)');
  const txt = await pg.locator('#screen').textContent();
  must(!/Kvartira ijarasi|Sentabr oyligi|Plastik karta/.test(txt),
       'Ekranda namuna amaliyotlari yo‘q');
  must(await pg.locator('.tile').count() === 0 || !/Plastik/.test(txt),
       'Namuna hisoblari ham yaratilmadi');
  must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
  await ctx.close();
}

/* ---- izolyatsiyalangan muhitda esa demo ISHLAYDI (test uchun kerak) ---- */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.goto(BASE + '/index.html?demo=1', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  const local = await pg.evaluate(() => localStorage.getItem('birga_v1'));
  must(!!local && JSON.parse(local).transactions.length > 0,
       'Mahalliy (izolyatsiyalangan) muhitda `?demo=1` ishlaydi');
  await ctx.close();
}

/* ---- ANDROID (Capacitor) — `https://localhost`: demo YO'Q (PHASE 03.1) ----
 * Capacitor ilovasi `https://localhost` originida ishlaydi. Avval
 * `isTestEnv()` faqat hostname ga qarardi, ya'ni PRODUCTION Android
 * buildda `?demo=1` bilan namuna yozuvlar yaratilishi mumkin edi.
 */
for (const [name, origin, native] of [
  ['Android (https://localhost)', 'https://localhost', false],
  ['Android + Capacitor obyekti', 'https://localhost', true]
]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.route('**/*.supabase.co/**', r => r.abort());
  await pg.route(origin + '/**', route => {
    const u = new URL(route.request().url());
    let f = u.pathname.replace(/^\/+/, '');
    if (!f) f = 'index.html';
    const path = resolve('..', f);
    if (!existsSync(path) || f.indexOf('..') >= 0) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: MIME[extname(f)] || 'text/plain',
                           body: readFileSync(path) });
  });
  if (native) await pg.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  await pg.goto(origin + '/index.html?demo=1', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  must(await pg.evaluate(() => location.hostname) === 'localhost', name + ': manzil taqlid qilindi');
  must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === null,
       name + ': `?demo=1` HECH NARSA yozmadi');
  must(!/Kvartira ijarasi|Sentabr oyligi/.test(await pg.locator('#screen').textContent()),
       name + ': ekranda namuna yozuvlari yo‘q');
  must(errs.length === 0, name + ': JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
  await ctx.close();
}

/* ================= 2. EGASI NOMA'LUM KESH KO'RSATILMAYDI ================= */
{
  const { pg, ctx } = await stub({ uid: 'u1', byUid: {}, err: 'uzilish' });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(st => {
    localStorage.setItem('birga_v1', JSON.stringify(st));
    /* eski, UIDSIZ umumiy kesh — kimga tegishli ekani bilinmaydi */
    localStorage.setItem('birga_groups_cache', JSON.stringify(
      [{ id: 'gold', name: 'Egasiz keshdagi guruh', members: [], expenses: [], settlements: [] }]));
    /* boshqa odamning keshi — kalit u1, lekin ichida uid u2 */
    localStorage.setItem('birga_groups_cache_u1', JSON.stringify(
      { v: 1, uid: 'u2', groups: [{ id: 'gbad', name: 'Boshqa hisob guruhi', members: [], expenses: [], settlements: [] }] }));
  }, ST());
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1100);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  const t = await pg.locator('#screen').textContent();
  must(!/Egasiz keshdagi guruh/.test(t), 'Eski UIDSIZ kesh KO‘RSATILMADI');
  must(!/Boshqa hisob guruhi/.test(t), 'Egasi boshqa bo‘lgan kesh KO‘RSATILMADI');
  must(await pg.evaluate(() => !!localStorage.getItem('birga_groups_cache')),
       'Eski umumiy kesh diskda JOYIDA QOLDI (o‘chirilmadi)');
  must(await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_groups_cache_u1')).uid) === 'u2',
       'Begona kesh ham o‘chirilmadi — faqat ko‘rsatilmadi');

  /* egasi MOS kelsa — ko'rinadi */
  await pg.evaluate(() => localStorage.setItem('birga_groups_cache_u1', JSON.stringify(
    { v: 1, uid: 'u1', groups: [{ id: 'gok', name: 'Mening keshdagi guruhim', members: [], expenses: [], settlements: [] }] })));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1100);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  must(/Mening keshdagi guruhim/.test(await pg.locator('#screen').textContent()),
       'Egasi mos keshdan guruhlar ko‘rindi (oflayn ham ishlaydi)');

  /* BIRINCHI AUTENTIFIKATSIYA (oldingi uid yo'q) va egasi noma'lum
     ro'yxat. PHASE 03.1 auditi: bunday guruhlar BOSHQA hisobniki
     bo'lishi mumkin, shuning uchun EKRANDA KO'RSATILMAYDI — lekin
     diskdan O'CHIRILMAYDI ham va foydalanuvchiga aytiladi.
     (PHASE 01.4 da ular ko'rsatilardi; audit buni o'zgartirdi.) */
  await pg.evaluate(() => {
    localStorage.removeItem('birga_groups_cache_u1');
    const st = JSON.parse(localStorage.getItem('birga_v1'));
    st.groups = [{ id: 'gloc', name: 'Eski mahalliy guruh', members: [], expenses: [], settlements: [] }];
    localStorage.setItem('birga_v1', JSON.stringify(st));
  });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1100);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  const gtxt = await pg.locator('#screen').textContent();
  must(!/Eski mahalliy guruh/.test(gtxt),
       'Egasi noma‘lum guruh birinchi kirishda KO‘RSATILMADI');
  must(/saqlanib turibdi/.test(gtxt), 'Foydalanuvchiga saqlanib turgani aytildi');
  must(/"id":"gloc"/.test(await pg.evaluate(() => localStorage.getItem('birga_v1'))),
       'Diskda esa O‘CHIRILMADI');
  await ctx.close();
}

/* ================= 3. HISOB ALMASHDI — VAQTINCHA HAM KO'RINMASIN ================= */
{
  const { pg, ctx } = await stub({ uid: 'u1', byUid: { u1: [G('ga', 'Birinchi hisob guruhi')],
                                                       u2: [G('gb', 'Ikkinchi hisob guruhi')] } });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(st => localStorage.setItem('birga_v1', JSON.stringify(st)), ST());
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1000);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
  must(/Birinchi hisob guruhi/.test(await pg.locator('#screen').textContent()), 'u1 guruhi ko‘rindi');

  /* yangi hisobning javobi KECHIKADI — shu oraliqda ekranda nima turadi? */
  await pg.evaluate(() => { window.__SB.delay = 1500; });
  await pg.evaluate(() => {
    window.__SB.uid = 'u2';
    window.__SBAUTH('SIGNED_IN', { user: { id: 'u2', email: 'ikki@example.test' } });
  });
  await pg.waitForTimeout(120);                       /* javob hali kelmagan */
  const mid = await pg.locator('#screen').textContent();
  must(!/Birinchi hisob guruhi/.test(mid),
       'Hisob almashgan zahoti oldingi hisob guruhi EKRANDAN KETDI (javobni kutmasdan)');
  await pg.waitForTimeout(1800);
  const after = await pg.locator('#screen').textContent();
  must(/Ikkinchi hisob guruhi/.test(after), 'Yangi hisob guruhi keldi');
  must(!/Birinchi hisob guruhi/.test(after), 'Oldingi hisob guruhi qaytib kelmadi');
  must(await pg.evaluate(() => !!localStorage.getItem('birga_groups_cache_u1')),
       'Oldingi hisobning keshi diskda qoldi (o‘chirilmadi)');
  await ctx.close();
}

/* ================= 4. BITTA FOYDALANUVCHI — ESKIRGAN JAVOB ================= */
{
  const { pg, ctx } = await stub({
    uid: 'u1',
    plan: [{ delay: 10, data: [G('g0', 'Boshlangich guruh')] },          /* boot */
           { delay: 1500, data: [G('g1', 'ESKI javob guruhi')] },        /* 1-so'rov, sekin */
           { delay: 150,  data: [G('g2', 'YANGI javob guruhi')] }]       /* 2-so'rov, tez */
  });
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(st => localStorage.setItem('birga_v1', JSON.stringify(st)), ST());
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(700);
  await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(300);
  must(/Boshlangich guruh/.test(await pg.locator('#screen').textContent()), 'Boshlang‘ich holat yuklandi');

  /* PHASE 03.2: so'rovlar BIRLASHTIRILADI, ya'ni ikkita «⟳ Yangilash»
     bir vaqtda ketmaydi. Ikkinchi bosish uchayotgan so'rovni kutadi va
     u tugagach AYNAN BIR MARTA qayta so'raydi — shunda hozirgina
     yozilgan yozuv ham ko'rinadi. Avval bu yerda «tez javob sekinini
     bosib ketdi» tekshirilardi; endi aynan SERIALIZATSIYA
     qo'riqlanadi, `GLOAD_SEQ`/`GLOAD_APPLIED` esa ikkinchi qatlam
     bo'lib qoladi. */
  const c0 = await pg.evaluate(() => window.__SB.calls);
  await pg.click('[data-act="cloud-refresh"]');      /* sekin so'rov */
  await pg.waitForTimeout(60);
  await pg.click('[data-act="cloud-refresh"]');      /* kutadi, keyin qayta so'raydi */
  await pg.waitForTimeout(500);
  must(await pg.evaluate(() => window.__SB.calls) === c0 + 1,
       'Ikki marta bosilsa ham bir vaqtda BITTA so‘rov ketdi');
  must(/Boshlangich guruh/.test(await pg.locator('#screen').textContent()),
       'Javob kelmaguncha ekranda eski ISHONCHLI holat turadi');
  await pg.waitForTimeout(2600);                     /* sekin javob, keyin qayta so'rov */
  must(await pg.evaluate(() => window.__SB.calls) === c0 + 2,
       'Ikkinchi bosish ortiqcha emas, AYNAN BITTA qayta so‘rov berdi');
  const t = await pg.locator('#screen').textContent();
  must(/YANGI javob guruhi/.test(t), 'Oxirida eng YANGI holat turadi');
  must(!/ESKI javob guruhi/.test(t),
       'Eskirgan javob yangi holat ustiga YOZILMADI');
  const cache = await pg.evaluate(() => JSON.parse(localStorage.getItem('birga_groups_cache_u1')).groups[0].name);
  must(cache === 'YANGI javob guruhi', 'Keshda ham yangi holat: ' + cache);
  await ctx.close();
}

/* ================= 5. FAQAT O'QISH REJIMI ================= */
const BROKEN = '{"version":1,"transactions":[{"id":"t1"';   /* yarim JSON */
const roCase = async (raw, label, kind) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const dialogs = [];
  pg.on('dialog', d => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(v => localStorage.setItem('birga_v1', v), raw);
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);

  const txt = await pg.locator('#screen').textContent();
  must(new RegExp(kind).test(txt), label + ': ogohlantirish kartasi chiqdi');
  must(/faqat o.qish rejimida/i.test(txt), label + ': «faqat o‘qish rejimi» aytildi');
  must(await pg.locator('#fabwrap').isHidden(), label + ': «+» tugmasi yashirilgan');

  /* yozishga urinish — modal OCHILMASLIGI kerak */
  dialogs.length = 0;
  await pg.click('[data-act="nav"][data-screen="tx"]'); await pg.waitForTimeout(300);
  const addBtn = pg.locator('[data-act="add-expense"], [data-act="edit-tx"], [data-act="add-account"]').first();
  if (await addBtn.count()) { await addBtn.click({ force: true }); await pg.waitForTimeout(300); }
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(300);
  const acc = pg.locator('[data-act="add-account"]').first();
  if (await acc.count()) { await acc.click({ force: true }); await pg.waitForTimeout(300); }
  /* `#modal` o‘zi 0 o‘lchamli o‘ram (ichidagi .scrim/.sheet — fixed),
     shuning uchun isHidden() aldaydi: .sheet bor-yo‘qligini sanaymiz */
  must(await pg.locator('#modal .sheet').count() === 0, label + ': yozish oynasi ochilmadi');
  must(dialogs.some(m => /faqat o.qish/i.test(m)), label + ': sabab tushuntirildi');

  /* asl nusxa — bayt-baytigacha joyida, nusxasi olingan */
  must(await pg.evaluate(() => localStorage.getItem('birga_v1')) === raw,
       label + ': asl nusxa O‘ZGARMADI');
  must(await pg.evaluate(() => localStorage.getItem('birga_v1_broken')) === raw,
       label + ': buzilgan nusxa `birga_v1_broken` ga olindi');
  return { ctx, pg };
};

{
  const { ctx } = await roCase(BROKEN, 'Buzilgan JSON', 'Ma.lumot o.qilmadi');
  await ctx.close();
}
{
  /* JSON to'g'ri, lekin tuzilishi noto'g'ri: massiv o'rnida son */
  const bad = JSON.stringify(Object.assign(ST(), { transactions: 5 }));
  const { ctx, pg } = await roCase(bad, 'Noto‘g‘ri tuzilish', 'tuzilishi noto.g.ri');

  /* zaxiradan tiklash — foydalanuvchining BEVOSITA amali */
  pg.removeAllListeners('dialog');
  pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.click('[data-act="nav"][data-screen="profil"]'); await pg.waitForTimeout(300);
  await pg.locator('[data-screen="settings"]').first().click(); await pg.waitForTimeout(400);
  await pg.click('[data-act="data-io"]');
  await pg.locator('#modal textarea[name="in"]').waitFor({ state: 'visible', timeout: 5000 });
  must(await pg.locator('#modal .sheet').count() === 1, 'Tiklash oynasi RO rejimida ham ochiladi');
  await pg.fill('#modal textarea[name="in"]', JSON.stringify(ST()));
  await pg.click('#modal button[type="submit"]'); await pg.waitForTimeout(600);
  const saved = await pg.evaluate(() => localStorage.getItem('birga_v1'));
  must(!!saved && JSON.parse(saved).transactions.length === 1,
       'Zaxiradan tiklangach ma‘lumot saqlandi (RO rejimi yopildi)');
  must(await pg.evaluate(() => !!localStorage.getItem('birga_v1_broken')),
       'Buzilgan aslning nusxasi baribir saqlanib qoldi');
  must(await pg.locator('#fabwrap').isHidden() === false, '«+» tugmasi qaytdi');
  await ctx.close();
}
{
  /* LocalStorage O'QILMADI — «bo'sh» deb hisoblanmasin */
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route('**/cbu.uz/**', r => r.abort());
  await pg.route('**/supabase*.js', r => r.abort());
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(st => localStorage.setItem('birga_v1', JSON.stringify(st)), ST());
  await pg.addInitScript(() => {
    const real = Storage.prototype.getItem;
    window.__realGet = k => real.call(localStorage, k);
    Storage.prototype.getItem = function (k) {
      if (k === 'birga_v1') throw new Error('TEST-storage-read-blocked');
      return real.call(this, k);
    };
  });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
  const txt = await pg.locator('#screen').textContent();
  must(/LocalStorage o.qilmadi/.test(txt), 'O‘qish xatosi: ogohlantirish chiqdi');
  must(/faqat o.qish rejimida/i.test(txt), 'O‘qish xatosi: faqat o‘qish rejimi');
  must(await pg.locator('#fabwrap').isHidden(), 'O‘qish xatosi: «+» tugmasi yashirilgan');
  must(await pg.evaluate(() => JSON.parse(window.__realGet('birga_v1')).transactions.length) === 1,
       'O‘qish xatosida ham asl ma‘lumot joyida (ustiga yozilmadi)');
  await ctx.close();
}

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
