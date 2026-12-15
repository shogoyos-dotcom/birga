import {normalizeNumbers} from './localization-quality.mjs';
import assert from 'node:assert/strict';
import {release} from './upgrade-config.mjs';

// Chromium only. Native UI Automator and SQLite are tested separately.
const digits=text=>normalizeNumbers(text).replace(/\D/g,'');
const normalized=text=>text.replace(/[\u061c\u200e\u200f\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
async function label(page,selector,expected){
  const node=page.locator(selector);
  await node.waitFor();
  assert.equal(normalized(await node.innerText()),normalized(expected),selector+' label in '+expected);
}
async function dashboard(page,locale){
  await page.waitForSelector('html[lang="'+locale+'"] #tabbar [aria-current=page][data-screen=home]');
  await page.waitForSelector('#screen .balance-hero .big');
  assert.equal(digits(await page.locator('#screen .balance-hero .big').innerText()),'530000');
  const wallet=locale==='ru'?'Мои деньги — наличные':release.guides[locale].wallet;
  assert.ok(normalized(await page.locator('#screen').innerText()).includes(normalized(wallet)),locale+' wallet');
  assert.equal(await page.locator('html').getAttribute('dir'),['ar','ur'].includes(locale)?'rtl':'ltr');
}
export async function settings(page){
  await page.click('#tabbar [data-screen=profil]');
  await page.click('#screen [data-screen=settings]');
}
export async function screens(page,shot,snapshot){
  await dashboard(page,'ru');
  await shot('home');
  const checks={tx:'[data-act=filter]',ombor:'.kv',groups:'.topbar h1',reports:'[data-act=reptab]',profil:'[data-screen=settings]'};
  for(const [screen,expected] of Object.entries(checks)){
    await page.click('#tabbar [data-screen='+screen+']');
    await page.waitForSelector('#tabbar [aria-current=page][data-screen='+screen+']');
    await page.waitForSelector('#screen '+expected);
    if(screen==='groups')assert.match(await page.locator('#screen h1').first().innerText(),/Группы/);
    if(screen==='ombor')assert.equal(digits(await page.locator('#screen .kv b').nth(1).innerText()),'36000');
    await shot(screen);
  }
  await page.click('#screen [data-screen=settings]');
  for(const [locale,ui] of Object.entries(release.guides)){
    const chip='[data-act=set-lang][data-l="'+locale+'"]';
    await label(page,chip,ui.name);
    await page.click(chip);
    await page.waitForSelector('html[lang="'+locale+'"] '+chip+'[aria-pressed=true]');
    const selected=await snapshot('browser selected '+locale,locale);
    // Only localhost serves the APK-equivalent language files. Disconnect
    // after the switch and again after reload, before opening any guide.
    await page.context().setOffline(true);
    await page.click('#tab-home');
    await dashboard(page,locale);
    await shot('home-'+locale);
    await label(page,'#tab-tx',ui.tx);
    await page.click('#tab-tx');
    await page.waitForSelector('#txsearch');
    assert.equal(await page.locator('#fab').getAttribute('aria-label'),ui.add);
    await page.click('#fab');
    await label(page,'.sheet h2',ui.form);
    assert.equal(await page.locator('.sheet').getAttribute('aria-label'),ui.form);
    assert.ok(normalized(await page.locator('.sheet').innerText()).includes(normalized(ui.amount)),locale+' amount label');
    await shot('form-'+locale);
    await page.click('#close-sheet');
    await settings(page);
    await label(page,'#open-guide',ui.guideAction);
    await page.click('#open-guide');
    await page.waitForSelector('.sheet[lang="'+locale+'"] [data-guide-content] li');
    assert.equal(await page.locator('[data-guide-content] li').count(),41);
    await label(page,'.sheet h2',ui.title);
    await page.fill('[data-guide-search]',ui.query);
    assert.ok(await page.locator('[data-guide-content] li').count()<41);
    await page.click('[data-guide-index="17"]');
    const body=await page.locator('[data-guide-content]').innerText();
    assert.match(body,/^18\..*FIFO/iu);
    assert.match(normalizeNumbers(body),/(?<!\d)160[\s,.]?000(?!\d)/u);
    await shot('fifo-'+locale);
    await page.click('[data-guide-index="18"]');
    assert.match(await page.locator('[data-guide-content] h3').innerText(),/^19\./);
    await page.click('#close-sheet');
    await page.context().setOffline(false);
    await page.reload();
    await dashboard(page,locale);
    await page.context().setOffline(true);
    await settings(page);
    await label(page,'#open-guide',ui.guideAction);
    await page.click('#open-guide');
    await label(page,'.sheet h2',ui.title);
    assert.match(await page.locator('[data-guide-content] h3').innerText(),/^19\./);
    await page.click('#close-sheet');
    assert.deepEqual(await snapshot('browser restored '+locale,locale),selected);
    await page.context().setOffline(false);
  }
  await page.click('#tab-home');
  console.log('PASS dashboard, navigation, translated forms and offline guides',Object.keys(release.guides));
}
