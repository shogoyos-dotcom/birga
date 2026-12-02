// Guruh amaliyoti kassaga ham yozilsin — «Pulim» va hisobotga ta'siri
import { chromium } from './browser.mjs';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 1500 }, hasTouch: true, isMobile: true,
                             serviceWorkers: 'block' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });
await pg.route('**/index.html*', async r0 => {
  const res = await r0.fetch();
  await r0.fulfill({ response: res, body: (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',") });
});
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());

const ME = '__me__';
const ym = new Date().toISOString().slice(0, 7), d = n => ym + '-' + String(n).padStart(2, '0');
// Kechki ovqat: 69 000 ni O'ZIM to'ladim, to'rtga teng → ulushim 17 250,
// qolgan 51 750 menga qaytariladi.
const grp = {
  id: 'g1', name: 'ETIKETKA', currency: 'UZS', meMemberId: ME,
  members: [{ id: ME, name: 'Izzat', role: 'owner', user_id: 'u1' },
            { id: 'm2', name: 'SHO', role: 'editor', user_id: 'u2' },
            { id: 'm3', name: 'Ismoil', role: 'editor', user_id: 'u3' },
            { id: 'm4', name: 'Etiketka', role: 'editor', user_id: 'u4' }],
  expenses: [{ id: 'e1', type: 'expense', title: 'Kechki ovqat', amount: 69000, date: d(5), paidBy: ME,
               categoryName: 'Oziq-ovqat',
               splits: [{ memberId: ME, share: 17250 }, { memberId: 'm2', share: 17250 },
                        { memberId: 'm3', share: 17250 }, { memberId: 'm4', share: 17250 }] }],
  settlements: [], items: [], stock: [], notes: []
};
const base = extra => ({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Izzat' },
  accounts: [{ id: 'a', name: 'Kassa', opening: 0 }, { id: 'b', name: 'Karta', opening: 0 }],
  categories: [], transactions: [], budget: { monthly: 0 },
  groups: [grp], items: [], stock: [], entryTx: {}, ...extra
});
const load = async st => {
  await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(o => {
    localStorage.setItem('birga_v1', JSON.stringify(o.st));
    localStorage.setItem('birga_groups_cache', JSON.stringify(o.st.groups));
  }, { st });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(900);
};
// .kv da yorliq bilan qiymat orasida bo'sh joy yo'q, shuning uchun
// yorliqni ANIQ taqqoslaymiz: «Sof» bilan «Sof boylik» aralashmasin.
const kv = async label => {
  // ba'zi qatorlarda yorliq ham <b> ichida: <span><b>Sof boylik</b></span>
  // shuning uchun qiymat — ENG OXIRGI <b>
  const rows = await pg.locator('.kv').evaluateAll(els => els.map(e => {
    const bs = e.querySelectorAll('b');
    return {
      k: (e.querySelector('span') || {}).textContent || '',
      v: bs.length ? bs[bs.length - 1].textContent : ''
    };
  }));
  // dashboard kartochkalari .kv emas: yorliq .tl span, qiymat .tv
  const tiles = await pg.locator('.tile').evaluateAll(els => els.map(e => ({
    k: (e.querySelector('.tl span') || {}).textContent || '',
    v: (e.querySelector('.tv') || {}).textContent || ''
  })));
  const r = rows.concat(tiles).filter(x => x.k.trim() === label)[0];
  return r ? r.v.replace(/\s+/g, ' ').trim() : '(yo‘q)';
};
// Birlashgan hisobot endi Hisobotlar ▸ Umumiy da
const toRep = async () => {
  await pg.click('[data-screen="reports"]'); await pg.waitForTimeout(400);
  await pg.click('[data-act="reptab"][data-t="all"]'); await pg.waitForTimeout(500);
};

// ================= 1. KATAKCHA BELGILANMAGAN =================
await load(base());
let hero = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/Pulim — naqd\s*0 so'm/.test(hero), 'Belgilanmasa naqd pul o‘zgarmaydi: ' + hero.slice(0, 40));
must(await kv('Menga qaytariladi') === "51 750 so'm", 'Qaytariladigan 51 750 ko‘rinadi');
must(await kv('Sof boylik') === "+51 750 so'm", 'Sof boylik hozircha +51 750 (naqd yozilmagan)');

// ================= 2. KATAKCHA BELGILANGAN =================
// bog'langan pul harakati: 69 000 chiqim
await load(base({
  transactions: [{ id: 'tx1', accountId: 'a', categoryId: 'c_guruh_out', amount: 69000,
                   type: 'expense', note: 'Kechki ovqat · ETIKETKA', date: d(5) }],
  categories: [{ id: 'c_guruh_out', name: 'Guruh xarajati', kind: 'expense' }],
  entryTx: { e1: 'tx1' }
}));
hero = (await pg.locator('.balance-hero').first().textContent()).replace(/\s+/g, ' ');
must(/−69 000 so'm/.test(hero), 'Naqd pul −69 000 bo‘ldi: ' + hero.slice(0, 45));
must(await kv('Menga qaytariladi') === "51 750 so'm", 'Qaytariladigan baribir 51 750');
must(await kv('Sof boylik') === "−17 250 so'm", 'Sof boylik −17 250 — aynan mening ulushim');
await pg.screenshot({ path: (process.argv[2] || '.') + '/g-kassa.png' });

// hisobotda ham: ombordan tashqari sof −69 000, guruh qarzi +51 750, jami −17 250
await toRep();
must(await kv('Xarajat') === "69 000 so'm", 'Ombordan tashqari xarajat 69 000: ' + await kv('Xarajat'));
must(await kv('Sof') === "−69 000 so'm", 'Ombordan tashqari sof −69 000: ' + await kv('Sof'));
must(await kv('Xarajat (ulushingiz)') === "17 250 so'm", 'Guruhdagi ulushim 17 250');
must(await kv('Guruh bo‘yicha sof') === "+51 750 so'm", 'Guruh bo‘yicha sof +51 750');
must(await kv('Umumiy natija') === "−17 250 so'm",
     'UMUMIY NATIJA −17 250 — ikki marta sanalmaydi: ' + await kv('Umumiy natija'));

// ================= 3. TAHRIRLASHDA KATAKCHA BELGILI TURADI =================
await pg.click('[data-screen="groups"]'); await pg.waitForTimeout(500);
await pg.locator('[data-act="open-group"]').first().click(); await pg.waitForTimeout(700);
await pg.locator('[data-act="edit-expense"]').first().click(); await pg.waitForTimeout(700);
// qator avval MA'LUMOT oynasini ochadi, tahrirlash undan keyin
await pg.click('#modal [data-act="edit-entry-go"]'); await pg.waitForTimeout(800);
must(await pg.locator('#modal input[name="kassa"]').isChecked(), 'Tahrirlashda katakcha belgili turadi');
must((await pg.locator('#modal select[name="accountId"]').inputValue()) === 'a', 'Qaysi hisob ekani ham eslanadi');
await pg.locator('#modal .close-x').evaluate(e => e.click()); await pg.waitForTimeout(300);

// ================= 4. OYNADAGI XULQ =================
await pg.click('#fab'); await pg.waitForTimeout(600);
const hint = () => pg.locator('#modal #ehint').textContent();
must(await pg.locator('#modal input[name="kassa"]').count() === 1, 'Yangi amaliyotda katakcha bor');
must(!(await pg.locator('#modal input[name="kassa"]').isChecked()), 'Sukut bo‘yicha belgilanmagan');
must(/tegmaydi/.test(await hint()), 'Belgilanmaganda nima bo‘lishi yozilgan: ' + await hint());
must((await pg.locator('#modal #eaccf').getAttribute('hidden')) !== null, 'Hisob tanlagichi yashirin');

await pg.fill('#modal #eamt', '69000'); await pg.waitForTimeout(250);
await pg.check('#modal input[name="kassa"]'); await pg.waitForTimeout(300);
must((await pg.locator('#modal #eaccf').getAttribute('hidden')) === null, 'Belgilansa hisob tanlagichi chiqadi');
must(/69 000 so'm CHIQIM/.test(await hint()), 'Qancha yozilishi aytiladi: ' + await hint());
// tushumga o'tsa — KIRIM
await pg.click('#modal [data-et="income"]'); await pg.waitForTimeout(300);
must(/69 000 so'm KIRIM/.test(await hint()), 'Tushumda KIRIM deyiladi: ' + await hint());
await pg.click('#modal [data-et="expense"]'); await pg.waitForTimeout(300);

// boshqa a'zo to'lasa — kassaga yozilmaydi
await pg.selectOption('#modal select[name="paidBy"]', 'm2'); await pg.waitForTimeout(300);
must(await pg.locator('#modal input[name="kassa"]').isDisabled(), 'Boshqa a‘zo to‘lasa katakcha o‘chiq');
must(!(await pg.locator('#modal input[name="kassa"]').isChecked()), 'Va belgisi olinadi');
must(/boshqa a‘zo to‘lagan/.test(await hint()), 'Sababi yozilgan: ' + await hint());
await pg.selectOption('#modal select[name="paidBy"]', ME); await pg.waitForTimeout(300);
must(!(await pg.locator('#modal input[name="kassa"]').isDisabled()), 'O‘zim tanlansa yana ochiladi');

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
