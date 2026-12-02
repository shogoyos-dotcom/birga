import { chromium } from './browser.mjs';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 900 } });
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/supabase|net::|Failed to load/i.test(m.text())) errs.push('console: ' + m.text()); });

const ym = '2026-11';
const tx = (id, d, type, amount) => ({ id, accountId: 'a', categoryId: type === 'income' ? 'c2' : 'c1', amount, type, note: '', date: ym + '-' + String(d).padStart(2, '0') });
await pg.route('**/supabase*.js', r => r.abort());
await pg.route('**/cbu.uz/**', r => r.abort());   // tashqi tarmoqqa bog‘liq bo‘lmasin
await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(t => localStorage.setItem('birga_v1', JSON.stringify({
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Men' },
  accounts: [{ id: 'a', name: 'Naqd', opening: 0 }],
  categories: [{ id: 'c1', name: 'Oziq-ovqat', kind: 'expense' }, { id: 'c2', name: 'Oylik', kind: 'income' }],
  transactions: t, budget: { monthly: 0 }, items: [], stock: [], groups: [],
  settings: { chartMonths: 1 }
})), [tx('t1', 3, 'income', 2000000), tx('t2', 3, 'expense', 400000), tx('t3', 17, 'expense', 900000), tx('t4', 28, 'income', 500000)]);
await pg.reload({ waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(900);

// sanani noyabr 2026 ga qo'yamiz
await pg.click('[data-act="pick-ym"]'); await pg.waitForTimeout(300);
const y = await pg.locator('.sheet-b b').first().textContent();
if (y.trim() !== '2026') { await pg.click('[data-act="py"][data-y="2026"]'); await pg.waitForTimeout(250); }
await pg.click('[data-act="pick-month"][data-ym="2026-11"]'); await pg.waitForTimeout(400);

// kunlik grafik endi Hisobotlar ▸ Kassa bo‘limida
await pg.click('[data-screen="reports"]'); await pg.waitForTimeout(400);
await pg.click('[data-act="reptab"][data-t="cash"]'); await pg.waitForTimeout(500);
const pch = pg.locator('.pchart');
let t = await pch.textContent();
must(/Davr grafigi/.test(t) && /Noyabr 2026/.test(t),
     'Davr grafigi sarlavhasida tanlangan oy: ' + (t.match(/Noyabr[^A-Z]{0,20}/) || [''])[0].trim());
const bars = await pch.locator('.chscroll svg path').count();
must(bars === 4, 'To‘rtta ustun chizilgan (4 ta yozuv bor): ' + bars);
const titles = await pch.locator('.chscroll svg title').evaluateAll(e => e.map(x => x.textContent));
must(titles.some(x => /^3-noy · Kirim 2 000 000/.test(x)), '3-noyabr kirim 2 000 000');
// bir kunda ikkalasi ham bo'lsa, bitta izohda ikkalasi yoziladi
must(titles.some(x => /^3-noy ·/.test(x) && /Kirim 2 000 000/.test(x) && /Chiqim 400 000/.test(x)),
     '3-noyabr izohida kirim ham, chiqim ham bor');
must(titles.some(x => /^17-noy · Chiqim 900 000/.test(x)), '17-noyabr chiqim 900 000');
must(titles.some(x => /^28-noy · Kirim 500 000/.test(x)), '28-noyabr kirim 500 000');
const xlabels = await pg.$$eval('.pchart .chscroll svg text', e => e.map(x => x.textContent));
must(xlabels.length === 30 && xlabels[0] === '1' && xlabels[29] === '30', 'Noyabrning 30 kuni ham yorliqlangan: ' + xlabels.length + ' ta');
must(JSON.stringify(xlabels.slice(0, 7)) === JSON.stringify(['1','2','3','4','5','6','7']), 'Sanalar ketma-ket: ' + xlabels.slice(0,7).join(','));
const axl = await pg.$$eval('.pchart .chaxis text', e => e.map(x => x.textContent));
must(axl.length === 3 && axl[0] === '0', 'Qiymat o‘qi alohida va surilmaydi: ' + axl.join(' / '));
const sc = await pg.locator('.pchart #chscroll').evaluate(e => ({ w: e.scrollWidth, c: e.clientWidth, left: e.scrollLeft }));
must(sc.w > sc.c, 'Grafik ekrandan keng — suriladi (' + sc.w + ' > ' + sc.c + ')');
must(sc.left > 0, 'Ochilganda oxirgi kunlarga surilgan (scrollLeft=' + sc.left + ')');
await pg.screenshot({ path: (process.argv[2] || '.') + '/z-kunlar.png' });

// tarix grafigi alohida: 3 oyga o'tsa faqat O'SHA karta o'zgaradi
await pg.click('.hchart [data-act="chmon"][data-n="3"]'); await pg.waitForTimeout(400);
must(/Oxirgi 3 oy/.test(await pg.locator('.hchart').textContent()), 'Tarix 3 oyga o‘tdi');
must(await pg.locator('.hchart #chscroll').count() === 0, 'Tarix grafigi oylik — kunlik emas');
must(await pg.locator('.pchart #chscroll').count() === 1, 'Davr grafigi o‘zgarmadi — baribir kunlik');

// davr filtri «Yil» bo'lsa davr grafigi ham oylik bo'ladi
await pg.click('.perbar [data-act="repper"][data-p="year"]'); await pg.waitForTimeout(500);
must(await pg.locator('.pchart #chscroll').count() === 0, 'Yil tanlansa davr grafigi oylik bo‘ladi');
must(/2026/.test(await pg.locator('.pchart').textContent()), 'Davr grafigi sarlavhasi yilga moslashdi');
// «Hafta» tanlansa — faqat 7 kun
await pg.click('.perbar [data-act="repper"][data-p="month"]'); await pg.waitForTimeout(500);

// bo'sh oyda grafik umuman chiqmasligi
await pg.click('[data-act="pick-ym"]'); await pg.waitForTimeout(300);
await pg.click('[data-act="pick-month"][data-ym="2026-07"]'); await pg.waitForTimeout(400);
must(await pg.locator('.pchart #chscroll').count() === 0, 'Ma‘lumotsiz oyda davr grafigi chiqmaydi');
must(/grafik uchun ma‘lumot yo‘q/.test(await pg.locator('.pchart').textContent()), 'O‘rniga tushunarli xabar chiqadi');

must(errs.length === 0, 'JS xatosi yo‘q' + (errs.length ? ': ' + errs[0] : ''));
await b.close();
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
