// To'liq huquq · guruh zametkasi · guruh ombori haqida eslatma · chiqishda tasdiq
import { chromium } from './browser.mjs';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 1500 }, hasTouch: true, isMobile: true,
                             serviceWorkers: 'block', timezoneId: 'UTC' });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

// guruh egasi sifatida ishlaymiz
await pg.route('**/app.*.js', async route => {
  const res = await route.fetch();
  await route.fulfill({ response: res, body: (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',") });
});
await pg.route('**/supabase*.js', r => r.abort());

const ME = '__me__';
const grp = {
  id: 'g1', name: 'ETIKETKA', currency: 'UZS', meMemberId: ME,
  members: [{ id: ME,   name: 'Izzat',  role: 'owner',  user_id: 'u1' },
            { id: 'm2', name: 'Ismoil', role: 'viewer', user_id: 'u2', can_stock: false },
            { id: 'm3', name: 'SHO',    role: 'editor', user_id: 'u3' }],
  expenses: [], settlements: [],
  items: [{ id: 'gi', name: 'Qog‘oz', unit: 'dona', min: 0 }], stock: [],
  notes: [{ id: 'n1', body: 'Nurikka 500 000 qarz\nSeshanba kuni beriladi',
            createdBy: 'u1', createdAt: '2026-11-26T10:40:00Z' }]
};

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(o => {
  localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Izzat' },
    accounts: [{ id: 'a', name: 'Kassa', opening: 0 }],
    categories: [], transactions: [], budget: { monthly: 0 },
    groups: [o.g], items: [], stock: []
  }));
  localStorage.setItem('birga_groups_cache', JSON.stringify([o.g]));
}, { g: grp });
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(900);

// ============ GURUH OMBORI HAQIDA ESLATMA ============
// A'zo Ombor ni ochsa o'zining shaxsiy omborini ko'radi — guruhnikini topa olmaydi
await pg.click('[data-screen="ombor"]'); await pg.waitForTimeout(500);
let t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Guruh ombori/.test(t), 'Shaxsiy profilda turganda guruh ombori haqida aytiladi');
must(/shaxsiy/i.test(t), 'Hozir qaysi ombor ochiqligi yozilgan');
must(await pg.locator('[data-act="oscope"][data-s="g1"]').count() === 1, 'Bir bosishda o‘tish tugmasi bor');
await pg.screenshot({ path: (process.argv[2] || '.') + '/h-ombor-eslatma.png' });
await pg.click('[data-act="oscope"][data-s="g1"]'); await pg.waitForTimeout(600);
t = (await pg.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/ETIKETKA/.test(t) && await pg.locator('[data-act="oscope"][data-s="g1"]').count() === 0,
  'Guruh omborida profil almashtirish eslatmasi yopildi');
must(await pg.locator('[data-act="nav"][data-screen="moves"]').count() === 1, 'Guruh omborida ham Harakatlar bor');

// ============ ZAMETKA ============
await pg.click('[data-screen="groups"]'); await pg.waitForTimeout(400);
await pg.click('.row.tap'); await pg.waitForTimeout(600);
must(await pg.locator('[data-act="edit-note"]').count() === 1, 'Zametka guruh ekranida ko‘rinadi');
t = (await pg.locator('.card', { hasText: 'Zametkalar' }).textContent()).replace(/\s+/g, ' ');
must(/Nurikka 500 000 qarz/.test(t), 'Zametka matni ko‘rinadi');
must(/Seshanba kuni beriladi/.test(t), 'Ko‘p qatorli matn ham to‘liq');
must(/Izzat · 26-noy 10:40/.test(t), 'Kim va qachon yozgani ko‘rinadi: ' + t.slice(0, 90));
// ikkala tabda ham
await pg.click('[data-act="gtab"][data-tab="balances"]'); await pg.waitForTimeout(400);
must(await pg.locator('[data-act="edit-note"]').count() === 1, 'Balanslar tabida ham ko‘rinadi');
await pg.click('[data-act="gtab"][data-tab="expenses"]'); await pg.waitForTimeout(400);

await pg.click('[data-act="edit-note"]'); await pg.waitForTimeout(500);
must(await pg.locator('#modal textarea[name="body"]').count() === 1, 'Zametka oynasi ochildi');
must((await pg.locator('#modal textarea[name="body"]').inputValue()).indexOf('Nurikka') === 0, 'Matn oynaga tushdi');
must(/Qo‘shdi/.test(await pg.locator('#modal .view-meta').textContent()), 'Oynada ham kim qo‘shgani yozilgan');
must(await pg.locator('#modal [data-act="del-note"]').count() === 1, '«O‘chirish» bor');
await pg.screenshot({ path: (process.argv[2] || '.') + '/h-zametka.png' });
await pg.locator('#modal .close-x').evaluate(e => e.click()); await pg.waitForTimeout(300);

// ============ TO'LIQ HUQUQ ============
await pg.click('[data-act="gtab"][data-tab="balances"]'); await pg.waitForTimeout(500);
const row = nm => pg.locator('.card', { hasText: 'A‘zolar' }).locator('.row', { hasText: nm }).last();
// Endi qatorda bitta tugma: «Huquqlar» — hammasi bitta oynada
must(await row('Ismoil').locator('[data-act="mperm"]').count() === 1, 'Har a‘zoda «Huquqlar» tugmasi');
must(await row('SHO').locator('[data-act="mperm"]').count() === 1, 'Tahrirlovchida ham bor');
must(/ombor yopiq/.test(await row('Ismoil').textContent()),
     'Qatorda holat ko‘rinadi: Ismoilga ombor yopiq');
must(!/ombor yopiq/.test(await row('SHO').textContent()), 'Tahrirlovchida bunday yozuv yo‘q');

await row('Ismoil').locator('[data-act="mperm"]').click(); await pg.waitForTimeout(600);
must(await pg.locator('#modal .permrow').count() === 4, 'To‘rtta huquq qatori');
const chk = id => pg.locator('#modal #' + id);
must(await chk('pSee').isChecked() && await chk('pSee').isDisabled(),
     '«Amaliyotlarni ko‘radi» doim yoqiq va o‘zgarmas');
must(!(await chk('pEdit').isChecked()), 'Ko‘ruvchida «yozadi» yoqilmagan');
must(!(await chk('pStock').isChecked()), 'Ombor ham yopiq');
must(!(await chk('pOwner').isChecked()), 'Ega emas');
await pg.screenshot({ path: (process.argv[2] || '.') + '/h-huquqlar.png' });

// «yozadi» yoqilsa ombor ham yoqiladi va o'zgarmas bo'ladi
await chk('pEdit').check(); await pg.waitForTimeout(300);
must(await chk('pStock').isChecked() && await chk('pStock').isDisabled(),
     'Yozuvchida ombor baribir ochiq — galochka o‘zgarmas');
// «ega» yoqilsa hammasi yoqiladi
await chk('pOwner').check(); await pg.waitForTimeout(300);
must(await chk('pEdit').isChecked() && await chk('pEdit').isDisabled(), 'Egada «yozadi» ham yoqiq va o‘zgarmas');
// egalik berishdan oldin tasdiq so'raladi
let asked = '';
pg.once('dialog', d => { asked = d.message(); d.dismiss(); });
await pg.click('#modal #permsave'); await pg.waitForTimeout(500);
must(/guruh egasi bo‘lsinmi/i.test(asked), 'Egalik berishdan oldin so‘raladi: ' + asked.split('\n')[0]);
must(await pg.locator('#modal .permrow').count() === 4, 'Rad etilsa oyna yopilmaydi');
must(await pg.locator('#modal [data-act="del-member"]').count() === 1, 'Oynada «Guruhdan chiqarish» ham bor');
await pg.locator('#modal .close-x').evaluate(e => e.click()); await pg.waitForTimeout(300);



// ============ CHIQISHDA TASDIQ ============
await pg.click('[data-screen="profil"]'); await pg.waitForTimeout(500);
if (await pg.locator('[data-act="sign-out"]').count()) {
  asked = '';
  pg.once('dialog', d => { asked = d.message(); d.dismiss(); });
  await pg.click('[data-act="sign-out"]'); await pg.waitForTimeout(400);
  must(/chiqasizmi/i.test(asked), 'Chiqishdan oldin tasdiq so‘raladi: ' + asked.split('\n')[0]);
} else {
  must(true, 'Chiqish tugmasi yo‘q (bulut ulanmagan) — o‘tkazib yuborildi');
}

// ============ RUXSATSIZ A'ZO: OMBOR BORLIGINI BILSIN ============
// Ilgari u Ombor ni ochib o'zining bo'sh shaxsiy omborini ko'rardi va
// «guruhda ombor yo'q» deb o'ylardi.
// endi Ismoilning o'zi bo'lib kiramiz
const ctx2 = await b.newContext({ viewport: { width: 390, height: 1300 }, serviceWorkers: 'block' });
const pg2 = await ctx2.newPage();
await pg2.route('**/app.*.js', async r0 => {
  const res = await r0.fetch();
  await r0.fulfill({ response: res, body: (await res.text()).replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u2',") });
});
await pg2.route('**/supabase*.js', r => r.abort());
await pg2.route('**/cbu.uz/**', r => r.abort());
await pg2.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg2.evaluate(o => {
  localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Ismoil' },
    accounts: [{ id: 'a', name: 'Kassa', opening: 0 }],
    categories: [], transactions: [], budget: { monthly: 0 },
    groups: [o.g], items: [], stock: [], entryTx: {}
  }));
  localStorage.setItem('birga_groups_cache', JSON.stringify([o.g]));
}, { g: grp });
await pg2.reload({ waitUntil: 'domcontentloaded' }); await pg2.waitForTimeout(900);
await pg2.click('[data-screen="ombor"]'); await pg2.waitForTimeout(600);
const t2 = (await pg2.locator('#screen').textContent()).replace(/\s+/g, ' ');
must(/Guruh ombori/.test(t2), 'Ruxsatsiz a‘zoga ham «Guruh ombori» kartasi chiqadi');
must(/«ETIKETKA» guruhida ombor bor, lekin sizga ko‘rsatilmagan/.test(t2),
     'Ombor borligi, lekin yopiqligi aytiladi');
must(/«Omborni ko‘rsin»/.test(t2) && /«To‘liq huquq»/.test(t2),
     'Egadan nimani so‘rash kerakligi aniq yozilgan');
must(await pg2.locator('[data-act="oscope"][data-s="g1"]').count() === 0,
     'O‘tish tugmasi yo‘q — ruxsati yo‘q');
await pg2.screenshot({ path: (process.argv[2] || '.') + '/h-ombor-yopiq.png' });
await ctx2.close();

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
