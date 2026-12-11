import assert from 'node:assert/strict';
import { chromium } from './browser.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.route('**/supabase*.js', r => r.abort());
  await page.route('**/cbu.uz/**', r => r.abort());
  await page.route('**/config.js', r => r.fulfill({body: '', contentType: 'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/, async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('function nativeInit(){',
      'Object.assign(window, {openModal, handleBack, parseQty, simulateKeyboard: value => {keyboardVisible = value;}, simulatePending: () => {ST.pending = () => 1;}}); function nativeInit(){');
    await route.fulfill({ response, body });
  });
  await page.goto(process.env.BIRGA_URL || 'http://127.0.0.1:8099');
  const input = page.locator('#modal input');
  const exit = page.locator('#exitask');
  await page.evaluate(() => {
    window.openModal('Test', '<form><input name="qty" inputmode="decimal"></form>');
  });
  await input.fill('1234.500');
  assert.equal(await input.inputValue(), '1 234,500');
  assert.equal(await page.evaluate(() => parseQty(document.querySelector('#modal input').value)), 1234.5);
  await input.evaluate(el => el.setSelectionRange(2, 2));
  await input.press('Backspace');
  assert.equal(await input.inputValue(), '234,500');
  await page.evaluate(() => handleBack());
  assert.equal(await page.locator('.calc-sheet').isVisible(), false);
  assert.equal(await exit.isVisible(), false);
  assert.equal(await input.isVisible(), true);
  await page.evaluate(() => handleBack());
  assert.equal(await exit.isVisible(), true);
  await page.locator('#exno').click();
  assert.equal(await input.isVisible(), true);
  await page.evaluate(() => handleBack());
  await page.locator('#exyes').click();
  assert.equal(await input.isVisible(), false);

  await page.evaluate(() => {
    window._keyboardHidden = false;
    simulateKeyboard(true);
    handleBack({ hide: async () => { window._keyboardHidden = true; } });
  });
  assert.equal(await page.evaluate(() => window._keyboardHidden), true);
  assert.equal(await exit.isVisible(), false);
  await page.evaluate(() => {
    simulateKeyboard(false);
    simulatePending();
    handleBack();
  });
  assert.equal(await exit.isVisible(), false);
  console.log('HAMMASI O‘TDI — miqdor, qoralama, klaviatura, SQLite navbati');
} finally {
  await browser.close();
}
