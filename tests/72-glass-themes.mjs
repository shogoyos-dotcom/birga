import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from './browser.mjs';

const themes = ['emerald','mint','gold','royal','amethyst','titanium','pearl','ocean'];
const base = process.env.BIRGA_URL || 'http://127.0.0.1:8099';
const images = process.env.BIRGA_DESIGN_SCREENSHOTS;
const date = new Date().toISOString().slice(0, 10);
const fixture = {
  version: 1, currency: 'UZS', me: { id: 'me', name: 'Sinov profili' },
  settings: { theme: 'dark' }, accounts: [{ id: 'cash', name: 'Naqd', opening: 7500000 }],
  categories: [{ id: 'in', name: 'Kirim', kind: 'income' }, { id: 'out', name: 'Chiqim', kind: 'expense' }],
  transactions: [
    { id: 'income', accountId: 'cash', categoryId: 'in', amount: 5200000, type: 'income', date, note: 'Savdo tushumi' },
    { id: 'expense', accountId: 'cash', categoryId: 'out', amount: 3950000, type: 'expense', date, note: 'Ombor xarajatlari' },
  ],
  items: [{ id: 'brick', name: '15×15', unit: 'dona' }],
  stock: [{ id: 'stock', itemId: 'brick', type: 'in', qty: 100, price: 5000, date }],
  groups: [], budget: { monthly: 0 },
};

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}
const digest = value => createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 884 }, deviceScaleFactor: images ? 2 : 1,
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    if (url.pathname.endsWith('/config.js')) return route.fulfill({body:'', contentType:'application/javascript'});
    return route.continue();
  });
  await context.addInitScript(data => {
    if (!sessionStorage.getItem('theme-fixture')) {
      localStorage.setItem('birga_v1', JSON.stringify(data));
      sessionStorage.setItem('theme-fixture', '1');
    }
  }, fixture);
  await context.route(/app\.[a-f0-9]+\.js/,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('function appStart(){',
      'ENT.paidTier=()=> "premium"; ENT.paidRemaining=()=>86400000; function appStart(){');
    await route.fulfill({response,body});
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.locator('#screen .balance-hero').waitFor();
  const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('birga_v1')));
  const initialHash = digest(await snapshot());
  async function settings() {
    await page.locator('#tabbar [data-screen="profil"]').click();
    await page.locator('#screen [data-screen="settings"]').first().click();
    await page.locator('.glass-gallery').waitFor();
  }
  async function apply(theme) {
    await page.locator('[data-act="glass-preview"][data-v="'+theme+'"]').click();
    assert.equal(await page.locator('.glass-large').count(), 1);
    await page.locator('#modal [data-act="glass-apply"]').click();
    assert.equal(await page.locator('html').getAttribute('data-glass'), theme);
    assert.equal(await page.locator('[data-act="glass-preview"][data-v="'+theme+'"]').getAttribute('aria-pressed'), 'true');
  }
  async function shot(theme, name) {
    if (!images) return;
    const dir = join(images,theme);
    await mkdir(dir,{recursive:true});
    await page.screenshot({path:join(dir,name+'.png'), animations:'disabled'});
  }
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  async function checkContrast(theme, screens) {
    const scores = await page.evaluate(screens => {
      const root = getComputedStyle(document.documentElement);
      const context = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      function luminance(color) {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const rgb = Array.from(context.getImageData(0, 0, 1, 1).data).slice(0,3);
        return rgb.map(value => value / 255).map(value => value <= .04045 ? value / 12.92 :
          Math.pow((value + .055) / 1.055, 2.4)).reduce((total, curr, i) =>
          total + curr * [.2126,.7152,.0722][i], 0);
      }
      return screens.map(([selector, tokens]) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error('Missing contrast target ' + selector);
        const text = luminance(getComputedStyle(element).color);
        return [selector, Math.min(...tokens.map(token => {
          const base = luminance(root.getPropertyValue(token).trim());
          return (Math.max(text, base) + .05) / (Math.min(text, base) + .05);
        }))];
      });
    }, screens);
    for (const [selector, score] of scores) assert.ok(score >= 4.5, theme + ' ' + selector + ' contrast ' + score.toFixed(2));
  }
  for (const theme of themes) {
    await settings();
    assert.equal(await page.locator('.glass-gallery > button').count(), 8);
    await apply(theme);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('birga_appearance_v1')));
    assert.equal(stored.theme,theme);
    await shot(theme,'sozlamalar');
    await page.locator('#tabbar [data-screen="home"]').click();
    assert.equal(await page.locator('#screen .glass-gallery').count(),0);
    assert.equal(await page.locator('.balance-hero .glass-wallet').count(),1);
    assert.equal(await page.locator('#tabbar [data-screen]').count(),6);
    assert.equal(await page.locator('#screen .row .glass-icon-avatar svg').count(),2);
    assert.equal(await page.locator('.balance-hero .glass-wallet > svg').count(),1);
    await checkContrast(theme, [
      ['.balance-hero .big',['--g0','--g1']],
      ['.glass-quick b',['--surface','--surface-2']],
      ['.row .end .a.pos',['--surface','--surface-2']],
      ['.row .end .a.neg',['--surface','--surface-2']],
      ['#tabbar [data-screen="home"]',['--surface','--surface-2']],
    ]);
    if (theme === 'pearl') assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme),'light');
    await shot(theme,'dashboard');
    await page.locator('#tabbar [data-screen="ombor"]').click();
    await page.locator('#fab').click();
    await page.locator('#mseg').waitFor();
    await page.locator('#modal [name="qty"]').fill('100000');
    assert.equal(await page.locator('#modal [name="qty"]').inputValue(),'100 000');
    await page.locator('#modal [name="price"]').fill('5');
    await page.locator('#modal [name="price"]').focus();
    await checkContrast(theme, [
      ['#modal [name="qty"]',['--surface','--surface-2']],
      ['#modal [name="total"]',['--surface','--surface-2']],
    ]);
    await shot(theme,'prihod-rasxod');
    if (theme === 'mint' && images) {
      await page.locator('#modal [data-act="glass-cancel"]').click();
      await page.locator('#exitask').waitFor();
      await shot(theme,'qoralama-tasdiqi');
      await page.locator('#exyes').click();
    } else {
      await page.locator('#modal .close-x').click();
    }
    if (theme === 'pearl' && images) {
      await page.locator('#tabbar [data-screen="reports"]').click();
      await shot(theme,'hisobotlar');
    }
    assert.equal(digest(await snapshot()),initialHash);
  }

  for (const width of [320,360,390,412,460]) {
    await page.setViewportSize({width,height:884});
    await page.locator('#tabbar [data-screen="home"]').click();
    assert.ok(await fits(), 'Dashboard '+width);
    await settings();
    assert.ok(await fits(),'Settings '+width);
  }
  await context.setOffline(true);
  await apply('emerald');
  await page.locator('#tabbar [data-screen="home"]').click();
  const eye = page.locator('[data-act="glass-balance"]');
  await eye.click();
  assert.match(await page.locator('.balance-hero .big').innerText(),/••••••/u);
  await context.setOffline(false);
  await page.reload();
  await page.locator('.balance-hero .glass-wallet').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-glass'),'emerald');
  assert.equal(digest(await snapshot()),initialHash);
  assert.deepEqual(errors, []);
  console.log('HAMMASI O‘TDI — 8 mavzu, 5 kenglik, oflayn tanlash, saqlash va moliyaviy SHA-256');
} finally {
  await browser.close();
}
