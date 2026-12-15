/* Tezlik o'lchagich — PHASE 03.
 *
 *   npx http-server -p 8099 -s .
 *   cd tests && node ../tools/perf.mjs            # 1000/10000/50000 amaliyot
 *   LABEL=oldin OUT=../tests/logs/phase03/tezlik-oldin.md node ../tools/perf.mjs
 *
 * Faqat O'LCHAYDI — ilovaga hech narsa yozmaydi, test ma'lumoti
 * localStorage ga qo'yiladi va brauzer konteksti bilan birga yo'qoladi.
 */
import { chromium } from '../tests/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const BASE = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
const LABEL = process.env.LABEL || 'joriy';
const OUT = process.env.OUT || '';
const SIZES = (process.env.SIZES || '1000,10000,50000').split(',').map(Number);
const RUNS = Number(process.env.RUNS || 3);

/* ---- test ma'lumoti: faqat o'ylab topilgan ---- */
const makeState = n => {
  const ym = y => y + '-' + String(1 + (y % 12)).padStart(2, '0');
  const tx = [], items = [], stock = [];
  const cats = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  for (let i = 0; i < n; i++) {
    const year = 2024 + (i % 3);
    const mo = String(1 + (i % 12)).padStart(2, '0');
    const da = String(1 + (i % 28)).padStart(2, '0');
    tx.push({ id: 't' + i, accountId: i % 2 ? 'a1' : 'a2', categoryId: cats[i % 6],
              amount: 10000 + (i % 977) * 137, type: i % 4 === 0 ? 'income' : 'expense',
              note: '', date: year + '-' + mo + '-' + da });
  }
  const nItems = Math.max(5, Math.min(200, Math.round(n / 50)));
  for (let k = 0; k < nItems; k++) items.push({ id: 'i' + k, name: 'Tovar ' + k, unit: 'dona', min: 5, cat: 'Turkum ' + (k % 7) });
  const nMoves = Math.min(n, 5000);
  for (let k = 0; k < nMoves; k++) {
    const it = 'i' + (k % nItems);
    const year = 2024 + (k % 3);
    stock.push({ id: 's' + k, itemId: it, type: k % 3 === 0 ? 'out' : 'in',
                 qty: 1 + (k % 50), price: 1000 + (k % 400) * 25,
                 date: year + '-' + String(1 + (k % 12)).padStart(2, '0') + '-' + String(1 + (k % 28)).padStart(2, '0'),
                 note: '', party: 'Hamkor ' + (k % 9), txId: null });
  }
  return {
    version: 1, currency: 'UZS', me: { id: 'me', name: 'O‘lchov' },
    accounts: [{ id: 'a1', name: 'Naqd', opening: 5000000 }, { id: 'a2', name: 'Karta', opening: 9000000 }],
    categories: cats.map((c, i) => ({ id: c, name: 'Kategoriya ' + i, kind: i % 3 === 0 ? 'income' : 'expense' })),
    transactions: tx, budget: { monthly: 7000000 }, groups: [],
    items: items, stock: stock, entryTx: {}, settings: {}
  };
};

/* Xotirani o'lchash uchun: `--expose-gc` bo'lmasa `usedJSHeapSize` da
   yig'ilib qolgan axlat ham sanaladi va raqam GC vaqtiga bog'liq
   bo'lib qoladi (o'lchovda 13,6 ↔ 28 MB bo'lib sakrardi). Shuning
   uchun o'qishdan oldin GC majburan chaqiriladi. */
const b = await chromium.launch({
  args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const rows = [];
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

for (const n of SIZES) {
  const state = makeState(n);
  const one = async () => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const pg = await ctx.newPage();
    let reqs = 0;
    pg.on('request', () => reqs++);
    await pg.route('**/supabase*.js', r => r.abort());
    await pg.route('**/cbu.uz/**', r => r.abort());
    await pg.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
    /* Katta hajm localStorage kvotasiga sig'masligi mumkin — bu ham natija */
    const fit = await pg.evaluate(s => {
      try { localStorage.setItem('birga_v1', JSON.stringify(s)); return true; }
      catch (e) { return false; }
    }, state);
    if (!fit) { await ctx.close(); return null; }

    /* --- 1. birinchi ochilish: navigatsiyadan #screen to'lgunicha --- */
    reqs = 0;
    const t0 = Date.now();
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => {
      const s = document.getElementById('screen');
      return s && s.children.length > 0;
    }, null, { timeout: 120000 });
    const firstOpen = Date.now() - t0;
    const reqCount = reqs;

    /* qayta renderlarni sanaymiz */
    await pg.evaluate(() => {
      window.__rerenders = 0;
      const el = document.getElementById('screen');
      new MutationObserver(() => { window.__rerenders++; }).observe(el, { childList: true });
    });

    const nav = async (screen, tab) => {
      const t = Date.now();
      await pg.click('[data-act="nav"][data-screen="' + screen + '"]');
      await pg.waitForFunction(() => document.getElementById('screen').children.length > 0,
                               null, { timeout: 120000 });
      if (tab) {
        await pg.click('[data-act="reptab"][data-t="' + tab + '"]');
        await pg.waitForTimeout(30);
      }
      await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      return Date.now() - t;
    };

    const dash = await nav('home');
    const reports = await nav('reports', 'all');
    const cash = await nav('reports', 'cash');
    const ombor = await nav('ombor');
    const groups = await nav('groups');
    const tx = await nav('tx');

    const dom = await pg.evaluate(() => document.getElementsByTagName('*').length);
    const rer = await pg.evaluate(() => window.__rerenders || 0);
    const heap = await pg.evaluate(() => {
      try { if (window.gc) window.gc(); } catch (e) {}
      return performance.memory ? performance.memory.usedJSHeapSize : 0;
    });
    /* FIFO ning o'zi: ombor ekranini qayta chizish vaqti */
    const fifo = await nav('ombor');

    await ctx.close();
    return { firstOpen, dash, reports, cash, ombor, groups, tx, fifo, dom, rer, heap, reqCount };
  };

  const runs = [];
  for (let i = 0; i < RUNS; i++) { const r = await one(); if (r) runs.push(r); }
  if (!runs.length) {
    console.log(n + ' ta amaliyot: localStorage KVOTASIGA SIG‘MADI');
    rows.push({ n, quota: true });
    continue;
  }
  const pick = k => med(runs.map(r => r[k]));
  rows.push({ n,
    firstOpen: pick('firstOpen'), dash: pick('dash'), reports: pick('reports'),
    cash: pick('cash'), ombor: pick('ombor'), groups: pick('groups'), tx: pick('tx'),
    fifo: pick('fifo'), dom: pick('dom'), rer: pick('rer'),
    heap: Math.round(pick('heap') / 1048576 * 10) / 10, reqs: pick('reqCount') });
  console.log(n + ' ta amaliyot:', JSON.stringify(rows[rows.length - 1]));
}

await b.close();

const fmt = v => String(v);
let md = '# Tezlik o‘lchovi — ' + LABEL + '\n\n';
md += 'Har raqam — ' + RUNS + ' ta yurgizishning **medianasi**, millisekundda.\n';
md += 'Chromium, 390×844, service worker bloklangan, tarmoq mahalliy.\n';
md += 'Xotira — GC dan **keyin** o‘lchangan `usedJSHeapSize`.\n\n';
md += '| Amaliyot soni | Birinchi ochilish | Dashboard | Hisobot ▸ Umumiy | Hisobot ▸ Kassa | Ombor (FIFO) | Guruhlar | Amaliyotlar | DOM elementlari | Qayta render | Xotira (MB) | Tarmoq so‘rovi |\n';
md += '|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n';
for (const r of rows) {
  if (r.quota) {
    md += '| ' + r.n.toLocaleString('ru-RU') + ' | localStorage kvotasiga **sig‘madi** (≈5 MB chegara) ||||||||||\n';
    continue;
  }
  md += '| ' + r.n.toLocaleString('ru-RU') + ' | ' + fmt(r.firstOpen) + ' | ' + fmt(r.dash) + ' | '
     + fmt(r.reports) + ' | ' + fmt(r.cash) + ' | ' + fmt(r.fifo) + ' | ' + fmt(r.groups) + ' | '
     + fmt(r.tx) + ' | ' + fmt(r.dom) + ' | ' + fmt(r.rer) + ' | ' + fmt(r.heap) + ' | ' + fmt(r.reqs) + ' |\n';
}
console.log('\n' + md);
if (OUT) { mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, md); console.log('yozildi: ' + OUT); }
