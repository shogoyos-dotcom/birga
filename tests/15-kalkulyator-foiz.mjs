import { chromium } from './browser.mjs';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 1000 }, hasTouch: true, isMobile: true });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

// Guruhning EGA oynalari (xarajat qo'shish, bo'linish) canEdit() talab qiladi,
// u esa SB_UID ga qarab ishlaydi. Bulut bloklangani uchun SB_UID normalda null
// bo'lib qoladi va bu oynalar umuman ochilmaydi. Shuning uchun sahifani yo'lda
// ushlab, "kirgan foydalanuvchi u1" holatini taqlid qilamiz.
await pg.route('**/app.*.js', async route => {
  const res = await route.fetch();
  const body = (await res.text())
    .replace('var SB=null, SB_UID=null,', "var SB=null, SB_UID='u1',");
  await route.fulfill({ response: res, body });
});
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());   // tashqi tarmoqqa bog‘liq bo‘lmasin

const ME = '__me__';
const now = new Date(), ym = now.toISOString().slice(0, 7);
const dd = n => ym + '-' + String(n).padStart(2, '0');
// modal sarlavhasi bosishni to'sib qolishi mumkin — to'g'ridan-to'g'ri bosamiz
const closeModal = async () => {
  await pg.locator('#modal .close-x').evaluate(e => e.click());
  await pg.waitForTimeout(300);
};

const grp = {
  id: 'g1', name: 'ETIKETKA', currency: 'UZS', meMemberId: ME,
  members: [{ id: ME, name: 'Men', role: 'owner', user_id: 'u1' },
            { id: 'm2', name: 'Aziz', role: 'editor', user_id: 'u2' },
            { id: 'm3', name: 'Bek',  role: 'editor', user_id: 'u3' }],
  expenses: [], settlements: [], items: [], stock: []
};

await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(o => {
  localStorage.setItem('birga_v1', JSON.stringify({
    version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
    accounts: [{ id: 'a', name: 'Kassa', opening: 0 }],
    categories: [{ id: 'c1', name: 'Ish haqi', kind: 'expense' }, { id: 'c2', name: 'Savdo', kind: 'income' }],
    transactions: [], budget: { monthly: 0 }, groups: [o.g],
    items: [{ id: 'i1', name: 'Qog‘oz', unit: 'quti', min: 0 }], stock: []
  }));
  localStorage.setItem('birga_groups_cache', JSON.stringify([o.g]));
}, { g: grp });
await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(900);

// ================= KALKULYATOR =================
// --- shaxsiy amaliyot oynasida ---
await pg.click('#fab'); await pg.waitForTimeout(500);
const amt = pg.locator('#modal input[name="amount"]');
must(await amt.count() === 1, 'Amaliyot oynasi ochildi');

must(await pg.locator('#modal .calc-sheet:not([hidden])').count() === 0, 'Klaviatura fokusdan oldin yashirin');
await amt.click();
const keys = pg.locator('#modal .calc-sheet:not([hidden]) [data-key]');
must(await keys.count() === 21, 'Bitta to‘liq kalkulyator ochiladi');
must((await keys.allTextContents()).join('') === 'C()⌫789÷456×123−0,=+Tayyor', 'Tugmalar kerakli tartibda');
const key = t => pg.locator('#modal .calc-sheet [data-key="'+t+'"]');
await amt.type('3');
await key('×').tap();
await amt.type('45000');
await key('+').tap();
await amt.type('500');
await pg.waitForTimeout(300);
must(await amt.inputValue() === '3×45000+500', 'Tugmalar maydonga belgi qo‘yadi: ' + await amt.inputValue());
must(/135 500/.test(await pg.locator('#modal .calcline:not([hidden])').first().textContent()),
     'Tugma bilan yozilgan ifoda hisoblanadi: 3 × 45 000 + 500 = 135 500');
must(await pg.evaluate(() => document.activeElement && document.activeElement.name) === 'amount',
     'Tugma bosilganda fokus maydonda qoladi (klaviatura yopilmaydi)');
await pg.locator('#modal input[name="note"]').click(); await pg.waitForTimeout(400);
must(await amt.inputValue() === '135 500', 'Tugma bilan yozilgani ham songa aylanadi (minglik ajratilgan)');
must(await pg.locator('#modal .calc-sheet:not([hidden])').count() === 0, 'Maydondan chiqqanda tugmalar yashirinadi');

await amt.click();
await amt.fill('3*45000');
await pg.waitForTimeout(250);
let line = pg.locator('#modal .calcline:not([hidden])').first();
must(await line.count() === 1, 'Ifoda yozilsa natija ko‘rinadi');
must(/135 000/.test(await line.textContent()), 'Jonli natija: 3 × 45 000 = 135 000');
await pg.locator('#modal input[name="note"]').click();   // blur
await pg.waitForTimeout(250);
must(await amt.inputValue() === '135 000', 'Klaviaturadan yozilgan ifoda ham ishlaydi');
must(await pg.locator('#modal .calcline:not([hidden])').count() === 0, 'Natija qatori yashirinadi');

// oddiy son kalkulyator sifatida ko'rinmasin
await amt.fill('250000'); await pg.waitForTimeout(250);
must(await pg.locator('#modal .calcline:not([hidden])').count() === 0, 'Oddiy songa natija qatori chiqmaydi');
// chala ifodaga ham chiqmasin
await amt.fill('3*'); await pg.waitForTimeout(250);
must(await pg.locator('#modal .calcline:not([hidden])').count() === 0, 'Chala ifodaga natija chiqmaydi');
// qavs va bo'lish
await amt.fill('(100000+50000)/3'); await pg.waitForTimeout(250);
must(/50 000/.test(await pg.locator('#modal .calcline:not([hidden])').first().textContent()),
     'Qavs va bo‘lish ham ishlaydi: (100 000 + 50 000) ÷ 3 = 50 000');
await amt.fill('1/0');
await key('=').click();
must(/Son yoki ifodani/.test(await pg.locator('.calc-sheet [role=status]').textContent()), 'Nolga bo‘lish rad etiladi');
await amt.fill('(100000+50000)/3');
await key('done').click();
must(await amt.inputValue() === '50 000', 'Tayyor natijani maydonga qo‘yadi');
const note = pg.locator('#modal input[name="note"]');
await note.fill('QA CATEGORY DRAFT');
await pg.getByRole('button',{name:'Yangi kategoriya'}).click();
await pg.locator('.inline-category input').fill('QA Synthetic');
await pg.locator('.inline-category').getByRole('button',{name:'Saqlash'}).click();
must(await pg.locator('#tcat option:checked').textContent() === 'QA Synthetic', 'Yangi kategoriya avtomatik tanlandi');
must(await note.inputValue() === 'QA CATEGORY DRAFT' && await amt.inputValue() === '50 000','Kategoriya qoralamani saqladi');
if(process.env.BIRGA_SMART_SCREENSHOTS)await pg.screenshot({path:process.env.BIRGA_SMART_SCREENSHOTS+'/kategoriya.png'});
if(process.env.BIRGA_SMART_SCREENSHOTS){
  await amt.click();
  await pg.screenshot({path:process.env.BIRGA_SMART_SCREENSHOTS+'/kalkulyator.png'});
}
const originalViewport=pg.viewportSize();
const originalTheme=await pg.locator('html').getAttribute('data-theme');
await amt.click();
for(const theme of ['light','dark']){
  await pg.evaluate(value=>{document.documentElement.dataset.theme=value;document.documentElement.style.fontSize='125%';},theme);
  for(const width of [320,360,390,412,460]){
    await pg.setViewportSize({width,height:740});
    const bounds=await pg.locator('.calc-sheet').boundingBox();
    const done=await key('done').boundingBox();
    must(!!bounds&&bounds.x>=0&&bounds.x+bounds.width<=width+1&&done.height>=44,
      'Kalkulyator sig‘adi va tugma 44 px dan kichik emas: '+theme+' '+width);
  }
}
await pg.evaluate(value=>{
  if(value===null)document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme=value;
  document.documentElement.style.fontSize='';
},originalTheme);
await pg.setViewportSize(originalViewport);
// ================= MINGLIK AJRATISH =================
// Pul maydonida yozayotganda 2500000 → «2 500 000».
await amt.fill(''); await amt.click();
await amt.type('2500000', { delay: 25 });
must(await amt.inputValue() === '2 500 000', 'Yozayotganda minglik ajraladi: ' + await amt.inputValue());
await amt.type('0', { delay: 25 });
must(await amt.inputValue() === '25 000 000', 'Raqam qo‘shilsa qayta ajraladi: ' + await amt.inputValue());
// probel ustida «o'chirish» bosilsa — oldidagi RAQAM o'chadi
await pg.keyboard.press('Backspace');
must(await amt.inputValue() === '2 500 000', 'Probel ustida o‘chirish raqamni o‘chiradi: ' + await amt.inputValue());
// ifodaga tegilmaydi
await amt.fill(''); await amt.type('3', { delay: 25 });
await key('×').tap();
await amt.type('45000', { delay: 25 });
must(await amt.inputValue() === '3×45000', 'Ifodaga tegilmaydi: ' + await amt.inputValue());
await pg.locator('#modal input[name="note"]').click(); await pg.waitForTimeout(350);
must(await amt.inputValue() === '135 000', 'Kalkulyator natijasi ham ajratilgan holda yoziladi');
// saqlanadigan son toza
await amt.click(); await amt.fill(''); await amt.type('2500000', { delay: 25 });
await key('done').click();
await pg.click('#modal button[type="submit"]'); await pg.waitForTimeout(700);
must(await pg.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('birga_v1'));
  return s.transactions[s.transactions.length - 1].amount;
}) === 2500000, 'Saqlanadigan son toza: 2500000');
await pg.screenshot({ path: (process.argv[2] || '.') + '/k-minglik.png' });
await pg.click('#fab'); await pg.waitForTimeout(500);   // keyingi tekshiruvlar uchun oyna qayta ochiladi
await pg.screenshot({ path: (process.argv[2] || '.') + '/k-calc.png' });
await closeModal();

// --- ombor oynasida: miqdor ham hisoblansin ---
await pg.click('[data-screen="ombor"]'); await pg.waitForTimeout(400);
await pg.click('#fab'); await pg.waitForTimeout(500);
await pg.fill('#modal input[name="qty"]', '12*3'); await pg.waitForTimeout(250);
must(/36/.test(await pg.locator('#modal .calcline:not([hidden])').first().textContent()),
     'Miqdor maydonida ham hisoblanadi: 12 × 3 = 36');
await pg.fill('#modal input[name="price"]', '8000+500'); await pg.waitForTimeout(250);
const lines = await pg.locator('#modal .calcline:not([hidden])').allTextContents();
must(lines.some(x => /8 500/.test(x)), 'Narx maydonida ham: 8 000 + 500 = 8 500');
await closeModal();

// ================= FOIZ BILAN BO'LISH =================
/* SOBIT `waitForTimeout` CI da yetmay qolardi: guruh ekrani hali
   chizilmaganda `#fab` bosilib, BOSHQA oyna ochilardi va
   «Guruh amaliyoti oynasi ochildi» yiqilardi (bitta commit bir
   yurgizishda o'tib, boshqasida yiqilgan). Shuning uchun endi
   HAQIQIY holat kutiladi: guruh ro'yxati, keyin guruh ekrani
   (`[data-act="gtab"]` faqat o'sha ekranda bor), keyin oyna. */
await pg.click('[data-screen="groups"]');
await pg.locator('#screen .row.tap').first().waitFor({ state: 'visible', timeout: 15000 });
await pg.click('#screen .row.tap');
await pg.locator('#screen [data-act="gtab"]').first().waitFor({ state: 'visible', timeout: 15000 });
/* `pg.click('#fab')` CI da qayta-qayta yiqilardi (uch marta
   kuzatildi): ilova boot dan keyin bir necha marta qayta
   chiziladi (CLAUDE.md ▸ 40) va `.fab-wrap` qisqa vaqt
   `hidden` bo‘lib turadi, Playwright esa ko‘rinishni KUTADI va
   30 s dan keyin yiqiladi.

   Yechim — `closeModal()` dagidek: bosishni DOM orqali beramiz.
   Shunda ko‘rinish tekshiruvi chetlab o‘tiladi, lekin bosishning
   O‘ZI haqiqiy bo‘lib qoladi (ilovaning global `click`
   tinglovchisi ishlaydi). Tugmaning BORLIGI baribir
   tekshiriladi — regressiya jim o‘tmaydi. */
must(await pg.locator('#fab').count() === 1, 'Guruh ekranida «+» tugmasi bor');
for (var fabTry = 0; fabTry < 4; fabTry++) {
  await pg.locator('#fab').evaluate(e => e.click()).catch(() => {});
  await pg.locator('#modal #mseg').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  if (await pg.locator('#modal #mseg').count() === 1) break;
  await closeModal().catch(() => {});
  await pg.locator('#screen [data-act="gtab"]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
}
must(await pg.locator('#modal #mseg').count() === 1, 'Guruh amaliyoti oynasi ochildi (ega sifatida)');
must(await pg.locator('#modal [data-m="pct"]').count() === 1, '«Foiz» tugmasi bor');

await pg.fill('#modal input[name="title"]', 'Foyda ulushi');
await pg.fill('#modal #eamt', '1450000');
await pg.click('#modal [data-m="pct"]'); await pg.waitForTimeout(400);
const pin = pg.locator('#modal .sinput');
must(await pin.count() === 3, 'Har a‘zo uchun foiz maydoni');
must(await pg.locator('#modal .pcs').count() === 3, '% belgisi ko‘rinadi');

await pin.nth(1).fill('10');
await pin.nth(2).fill('5');
await pg.waitForTimeout(400);
let st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/Jami 15%/.test(st) && /qolgan 85% bo‘linmaydi/.test(st),
     '15% da qolgani bo‘linmasligi aytiladi: ' + st);
let shares = (await pg.locator('#modal .calc').allTextContents()).map(x => x.replace(/\s+/g, ' ').trim());
must(/145 000/.test(shares[1]), 'Aziz 10% = 145 000');
must(/72 500/.test(shares[2]),  'Bek 5% = 72 500');
must(/^0/.test(shares[0]),      'Foiz yozilmaganga 0');
await pg.screenshot({ path: (process.argv[2] || '.') + '/k-foiz.png' });

// saqlanadigan ulushlar
let out = await pg.evaluate(() => document.getElementById('modal')._readSplits());
must(JSON.stringify(out) === JSON.stringify([{ memberId: 'm2', share: 145000 }, { memberId: 'm3', share: 72500 }]),
     'Saqlanadigan ulushlar to‘g‘ri: ' + JSON.stringify(out));

// 100%
await pin.nth(1).fill('95'); await pg.waitForTimeout(400);
st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/Jami 100%/.test(st) && /1 450 000/.test(st), '100% da jami summa ko‘rsatiladi: ' + st);

// --- KASR FOIZ (27,5%) — butun songa yaxlitlanib ketmasin ---
// Oldin parseAmount ishlatilgani uchun 27,5 → 28 bo'lib ketardi: jami 100
// o'rniga 101% chiqib "oshib ketdi" deyilardi, summa ham noto'g'ri edi.
await pg.fill('#modal #eamt', '66000');
await pin.nth(0).fill('27,5');
await pin.nth(1).fill('27,5');
await pin.nth(2).fill('45');
await pg.waitForTimeout(400);
st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/Jami 100%/.test(st) && /66 000/.test(st), '27,5 + 27,5 + 45 = aniq 100%: ' + st);
shares = (await pg.locator('#modal .calc').allTextContents()).map(x => x.replace(/\s+/g, ' ').trim());
must(/^18 150/.test(shares[0]), 'Men 27,5% = 18 150 (28% → 18 480 emas): ' + shares[0]);
must(/^18 150/.test(shares[1]), 'Aziz 27,5% = 18 150: ' + shares[1]);
must(/^29 700/.test(shares[2]), 'Bek 45% = 29 700: ' + shares[2]);
out = await pg.evaluate(() => document.getElementById('modal')._readSplits());
must(JSON.stringify(out) === JSON.stringify([{ memberId: '__me__', share: 18150 },
                                             { memberId: 'm2', share: 18150 },
                                             { memberId: 'm3', share: 29700 }]),
     'Kasr foizdagi ulushlar saqlanadi: ' + JSON.stringify(out));
// nuqta bilan yozilgani ham
await pin.nth(0).fill('27.5'); await pg.waitForTimeout(400);
st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/Jami 100%/.test(st), 'Nuqta bilan ham: 27.5 → 100%: ' + st);
// kasr foiz yetmasa — qolgani ko'rsatiladi
await pin.nth(2).fill('40'); await pg.waitForTimeout(400);
st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/Jami 95%/.test(st) && /qolgan 5% bo‘linmaydi/.test(st), '95% da qolgan 5%: ' + st);
await pin.nth(0).fill('27,55'); await pg.waitForTimeout(400);
st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/Jami 95,05%/.test(st), 'Yuzdan bir ham ko‘rinadi: ' + st);
await pg.screenshot({ path: (process.argv[2] || '.') + '/k-foiz-kasr.png' });
await pg.fill('#modal #eamt', '1450000');
await pin.nth(0).fill('');
await pin.nth(2).fill('5');
await pg.waitForTimeout(300);

// 100% dan oshsa — saqlanmasin
await pin.nth(1).fill('120'); await pg.waitForTimeout(400);
st = (await pg.locator('#modal #sstat').textContent()).replace(/\s+/g, ' ');
must(/oshib ketdi/.test(st), '125% da ogohlantiradi: ' + st);
must(await pg.evaluate(() => document.getElementById('modal')._readSplits()) === null,
     '100% dan oshsa saqlanmaydi');

// foiz maydonida ham kalkulyator ishlasin
await pin.nth(1).fill('5+5'); await pg.waitForTimeout(400);
shares = (await pg.locator('#modal .calc').allTextContents()).map(x => x.replace(/\s+/g, ' ').trim());
must(/145 000/.test(shares[1]), 'Foiz maydonida ham hisoblanadi: 5+5 = 10% → 145 000');

await pg.fill('#modal #eamt','150000');
await pg.locator('#modal [data-m=exact]').click();
const exact=pg.locator('#splitbox .split-line input');
must((await exact.evaluateAll(inputs=>inputs.map(i=>i.value))).every(value=>value===''),'Aniq rejimida ulushlar bo‘sh');
await exact.nth(0).fill('80000');
await exact.nth(1).fill('40000');
await exact.nth(2).fill('20000');
must(/Qoldi 10 000/.test(await pg.locator('#sstat').textContent()),'Qoldiq 10 000');
must(await pg.evaluate(()=>document.querySelector('#modal')._readSplits())===null,'Kam ulush saqlanmaydi');
await exact.nth(2).fill('40000');
must(/Ortiqcha 10 000/.test(await pg.locator('#sstat').textContent()),'Ortiqcha 10 000');
await exact.nth(2).fill('30000');
await pg.locator('#modal [data-m=equal]').click();
if(process.env.BIRGA_SMART_SCREENSHOTS){
  await pg.locator('#splitbox').scrollIntoViewIfNeeded();
  await pg.screenshot({path:process.env.BIRGA_SMART_SCREENSHOTS+'/teng-ulush.png'});
}
await pg.locator('#modal [data-m=exact]').click();
must(await exact.nth(0).inputValue()==='80 000' && await exact.nth(2).inputValue()==='30 000','Rejim almashganda qoralama saqlanadi');
const exactOut=await pg.evaluate(()=>document.querySelector('#modal')._readSplits());
must(exactOut?.map(row=>row.share).join(',')==='80000,40000,30000','Aniq summalar qayta masshtablanmaydi');
if(process.env.BIRGA_SMART_SCREENSHOTS){
  await pg.locator('#splitbox').scrollIntoViewIfNeeded();
  await pg.screenshot({path:process.env.BIRGA_SMART_SCREENSHOTS+'/aniq-ulush.png'});
}

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
