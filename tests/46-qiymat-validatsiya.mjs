import { chromium } from './browser.mjs';

/* PHASE 03.4 — NOTO'G'RI MOLIYAVIY QIYMAT JIM RAVISHDA NOLGA
 * ALMASHTIRILMAYDI.
 *
 * Avval `sNum()` o'qilmagan summani 0 qilardi: serverdagi buzilgan
 * yozuv ekranda «0 so'm» bo'lib ko'rinardi va balans jim ravishda
 * boshqacha chiqardi. Endi bunday yozuv RO'YXATGA KIRITILMAYDI
 * (serverda joyida qoladi) va foydalanuvchiga ochiq aytiladi.
 *
 * Supabase mijozi o'rniga dublyor qo'yiladi (34-test dagidek), shunda
 * `loadGroups()` ning HAQIQIY kodi ishlaydi.
 */
const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const ym = new Date().toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');

/* 4 ta amaliyot, 1 ta hisob-kitob, 3 ta ombor harakati.
   Ulardan FAQAT `e1`, `sm1` va tovar to'g'ri. */
const ROWS = [{
  id: 'g1', name: 'Sinov guruhi', currency: 'UZS', created_by: 'u1',
  members: [{ id: 'm1', name: 'Men', user_id: 'u1', role: 'owner', can_stock: true },
            { id: 'm2', name: 'Ali', user_id: null, role: 'editor', can_stock: true }],
  entries: [
    { id: 'e1', type: 'expense', title: 'To‘g‘ri yozuv', amount: 100000, paid_by: 'm1',
      occurred_on: dd(3), splits: [{ member_id: 'm1', share: 50000 }, { member_id: 'm2', share: 50000 }] },
    { id: 'e2', type: 'expense', title: 'Matn summa', amount: 'salom', paid_by: 'm1',
      occurred_on: dd(4), splits: [{ member_id: 'm1', share: 1 }] },
    { id: 'e3', type: 'expense', title: 'Buzuq ulush', amount: 60000, paid_by: 'm1',
      occurred_on: dd(5), splits: [{ member_id: 'm1', share: null }, { member_id: 'm2', share: 30000 }] },
    { id: 'e4', type: 'expense', title: 'Bo‘sh summa', amount: null, paid_by: 'm1',
      occurred_on: dd(6), splits: [] },
    { id: 'e5', type: 'income', title: 'Cheksiz summa', amount: 1e18, paid_by: 'm1',
      occurred_on: dd(7), splits: [] }
  ],
  settlements: [{ id: 'st1', from_member: 'm2', to_member: 'm1', amount: '—', occurred_on: dd(8) }],
  stock_items: [{ id: 'i1', name: 'Non', unit: 'dona', min_qty: 5, cat: 'Oziq-ovqat' }],
  stock_moves: [
    { id: 'sm1', item_id: 'i1', type: 'in', qty: 10, price: 3000, occurred_on: dd(3) },
    { id: 'sm2', item_id: 'i1', type: 'in', qty: 'ko‘p', price: 3000, occurred_on: dd(4) },
    { id: 'sm3', item_id: 'i1', type: 'out', qty: 4, price: {}, occurred_on: dd(5) }
  ],
  group_notes: []
}];
const BAD = 7;        /* e2 e3 e4 e5 · st1 · sm2 sm3 */

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 1100 }, serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());
await pg.route('**/config.js', r => r.fulfill({
  contentType: 'application/javascript',
  body: "window.BIRGA_CONFIG={supabaseUrl:'https://test.supabase.co',supabaseAnonKey:'test-key'};"
}));
await pg.addInitScript(rows => {
  window.__SB = { rows: rows, uid: 'u1' };
  const sess = () => ({ user: { id: window.__SB.uid, email: null } });
  window.supabase = {
    createClient: function () {
      return {
        auth: {
          getSession: () => Promise.resolve({ data: { session: sess() } }),
          signInAnonymously: () => Promise.resolve({ data: { session: sess() }, error: null }),
          signOut: () => Promise.resolve({ error: null }),
          onAuthStateChange: cb => { window.__SBAUTH = cb; return { data: { subscription: { unsubscribe() {} } } }; }
        },
        channel: () => ({ on() { return this; }, subscribe() { return this; } }),
        removeChannel() {},
        from: () => ({
          select: () => Promise.resolve({ error: null, data: window.__SB.rows }),
          insert: () => Promise.resolve({ error: null, data: [] }),
          update: () => ({ eq: () => Promise.resolve({ error: null, data: [] }) })
        })
      };
    }
  };
}, ROWS);

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(() => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 100000 }], categories: [], transactions: [],
  budget: { monthly: 0 }, groups: [], items: [], stock: [], settings: { omborScope: 'g1' }
})));
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(1500);

/* ---------- 1. GURUHLAR EKRANI: ogohlantirish bor ---------- */
await pg.click('[data-act="nav"][data-screen="groups"]');
await pg.waitForTimeout(600);
const gTxt = await pg.locator('#screen').textContent();
must(/yozuv o‘qilmadi/.test(gTxt), 'Guruhlar ekranida ogohlantirish bor');
must(new RegExp('<b>' + BAD + ' ta yozuv o‘qilmadi</b>')
       .test(await pg.locator('#screen').innerHTML()),
     'Aynan ' + BAD + ' ta yozuv o‘qilmadi deb yozilgan');
must(/hisobga kiritilmadi/.test(gTxt) && /serverda joyida qoladi/.test(gTxt),
     'Sabab va «server da joyida qoladi» aytilgan');

/* ---------- 2. JAMI — faqat TO'G'RI yozuvdan ---------- */
must(/Jami xarajat\s*100 000/.test(gTxt.replace(/\u00a0/g, ' ')),
     'Jami xarajat 100 000 (buzuq 60 000 qo‘shilmadi va 0 ham bo‘lmadi)');
must(!/160 000/.test(gTxt), 'Buzuq ulushli amaliyot jamiga kirmadi');

/* ---------- 3. GURUH EKRANI: buzuq yozuvlar KO'RINMAYDI ---------- */
await pg.click('.glist-item, [data-act="group-open"], .card [data-act="open-group"]').catch(() => {});
if (!/To‘g‘ri yozuv/.test(await pg.locator('#screen').textContent())) {
  const row = pg.locator('[data-act]').filter({ hasText: 'Sinov guruhi' }).first();
  if (await row.count()) { await row.click(); await pg.waitForTimeout(500); }
}
const eTxt = await pg.locator('#screen').textContent();
must(/To‘g‘ri yozuv/.test(eTxt), 'To‘g‘ri amaliyot ko‘rinadi');
must(!/Matn summa/.test(eTxt), 'Matn summali amaliyot KO‘RSATILMADI');
must(!/Buzuq ulush/.test(eTxt), 'Buzuq ulushli amaliyot KO‘RSATILMADI');
must(!/Bo‘sh summa/.test(eTxt), 'Bo‘sh summali amaliyot KO‘RSATILMADI');
must(!/Cheksiz summa/.test(eTxt), 'Ishonchsiz katta summa ham KO‘RSATILMADI');
must(/yozuv o‘qilmadi/.test(eTxt), 'Guruh ekranida ham ogohlantirish bor');
must(!/0 so‘m/.test(eTxt), 'Hech qayerda «0 so‘m» paydo bo‘lmadi');

/* ---------- 4. OMBOR: buzuq harakat FIFO ga kirmaydi ---------- */
await pg.click('[data-act="nav"][data-screen="ombor"]');
await pg.waitForTimeout(700);
const oTxt = (await pg.locator('#screen').textContent()).replace(/\u00a0/g, ' ');
must(/Non/.test(oTxt), 'Tovar ko‘rinadi (tovarning o‘zi buzilmagan)');
/* FAQAT `sm1` qoldi: 10 × 3 000 = 30 000. Buzuq prihod (`qty:'ko‘p'`)
   va buzuq rasxod (`price:{}`) hisobga kirmadi. */
must(/Harakatlar \(1\)/.test(oTxt), 'Ombor harakati bittagina qoldi');
must(/Ombor qiymati\s*30 000/.test(oTxt), 'Qoldiq qiymati 30 000 (10 × 3 000)');
must(/Jami prihod\s*30 000/.test(oTxt), 'Jami prihod ham 30 000 — buzuq prihod qo‘shilmadi');
must(/Sotuv \(rasxod\)\s*0 so‘m|Sotuv \(rasxod\)\s*0 so'm/.test(oTxt),
     'Buzuq narxli rasxod SOTUV ga 0 bo‘lib kirmadi (harakat umuman yo‘q)');
must(!/ko‘p/.test(oTxt), 'Buzuq miqdorli harakat hisobga kirmadi');

/* ---------- 5. JS xatolari yo'q ---------- */
must(errs.length === 0, 'JS xatolari yo‘q' + (errs.length ? ': ' + errs[0].slice(0, 120) : ''));

/* ---------- 6. TO'G'RI qiymatlar o'zgarmadi ---------- */
await pg.evaluate(() => {
  window.__SB.rows = [JSON.parse(JSON.stringify(window.__SB.rows[0]))];
  window.__SB.rows[0].entries = window.__SB.rows[0].entries.filter(e => e.id === 'e1');
  window.__SB.rows[0].settlements = [];
  window.__SB.rows[0].stock_moves = window.__SB.rows[0].stock_moves.filter(m => m.id === 'sm1');
});
await pg.click('[data-act="nav"][data-screen="groups"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="cloud-refresh"]'); await pg.waitForTimeout(800);
const cTxt = (await pg.locator('#screen').textContent()).replace(/\u00a0/g, ' ');
must(!/yozuv o‘qilmadi/.test(cTxt), 'Toza javobdan keyin ogohlantirish yo‘qoldi');
must(/Jami xarajat\s*100 000/.test(cTxt), 'Toza javobda ham jami 100 000');

await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
