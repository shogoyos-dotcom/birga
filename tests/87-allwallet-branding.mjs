import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';

const base = new URL(process.env.BIRGA_URL || 'http://127.0.0.1:8099');
const media = process.env.ALLWALLET_SCREENSHOTS;
const themes = ['emerald', 'mint', 'gold', 'royal', 'amethyst', 'titanium', 'pearl', 'ocean'];
const oldBrand = /Birga Hamyon|Бирга Хам[её]н/i;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport:{width:390, height:880}, serviceWorkers:'block'});
  await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  await page.route('**/config.js', r => r.fulfill({body:'', contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/, async r => {
    const response = await r.fetch();
    const hook = 'function nativeInit(){';
    const source = await response.text();
    assert.ok(source.includes(hook));
    const body = source.replace(hook, `window.rebrandLogin = openSignIn;
    ENT.paidTier=()=> 'premium';
    ENT.paidRemaining=()=>86400000;
    window.rebrandPreview = ({language, theme}) => {
      state.settings.lang = language;
      setAppearance(theme, false);
    };
    ${hook}`);
    await r.fulfill({response, body});
  });
  await page.goto(base.href);
  assert.equal(await page.evaluate(() => typeof window.rebrandPreview), 'function');
  assert.equal(await page.title(), 'AllWallet');
  if (media) await mkdir(media, {recursive:true});
  for (const language of ['uz', 'ru', 'en']) {
    for (const theme of themes) {
      await page.evaluate(input => window.rebrandPreview(input), {language, theme});
      const brand = page.locator('.glass-brand');
      await brand.waitFor();
      assert.equal((await brand.textContent()).trim(), 'AllWallet');
      assert.ok(await brand.locator('img').evaluate(async image => {
        await image.decode();
        return image.naturalWidth;
      }));
      assert.equal(await page.locator('html').getAttribute('data-glass'), theme);
      assert.doesNotMatch(await page.locator('body').innerText(), oldBrand);
      if (media && ((language === 'uz' && theme === 'emerald') || (language === 'en' && theme === 'pearl') || (language === 'ru' && theme === 'royal'))) {
        await page.screenshot({path:join(media, theme+'-'+language+'.png')});
      }
    }
  }
  await page.evaluate(() => window.rebrandLogin());
  const loginLogo = page.locator('#modal img[src="allwallet-192.png"]');
  await loginLogo.waitFor();
  await loginLogo.evaluate(image => image.decode());
  if (media) await page.screenshot({path:join(media, 'login-en.png')});
  await page.goto(new URL('/admin/', base).href);
  const adminLogo = page.locator('.brand img[src="allwallet-logo.png"]');
  await adminLogo.waitFor();
  await adminLogo.evaluate(image => image.decode());
  assert.equal(await page.title(), 'AllWallet Admin');
  if (media) await page.screenshot({path:join(media, 'admin.png')});
  const manifest = await (await page.request.get(new URL('/manifest.webmanifest', base).href)).json();
  assert.equal(manifest.name, 'AllWallet');
  assert.equal(manifest.short_name, 'AllWallet');
  for (const icon of manifest.icons) assert.ok((await page.request.get(new URL(icon.src, base).href)).ok());
  const source = name => readFile(new URL('../'+name, import.meta.url), 'utf8');
  const capacitor = JSON.parse(await source('capacitor.config.json'));
  assert.equal(capacitor.appId, 'uz.birga.hamyon');
  assert.match(await source('android/app/build.gradle'), /applicationId "uz\.birga\.hamyon"[\s\S]*applicationIdSuffix "\.debug"/);
  for (const file of ['privacy.html', 'account-deletion.html']){
    const html = await source('docs/play-assets/'+file);
    assert.doesNotMatch(html, oldBrand);
    for (const lang of ['uz','ru','en']) assert.ok(html.includes('id="'+lang+'" lang="'+lang+'"'));
  }
  assert.ok('AllWallet: Finance & Business'.length <= 30);
  console.log('PASS — AllWallet branding, eight themes, uz/ru/en, PWA icons, package IDs and public drafts');
} finally {
  await browser.close();
}
