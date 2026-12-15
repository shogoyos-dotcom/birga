import {normalizeNumbers} from './localization-quality.mjs';
import assert from 'node:assert/strict';
import {release} from './upgrade-config.mjs';
import {setTimeout as wait} from 'node:timers/promises';

// Chromium only. Native UI Automator and SQLite are tested separately.
export async function screens(evaluate,shot,locales){
  async function visible(selector){
    for(let i=0;i<60;i++){
      if(await evaluate(s=>!!document.querySelector(s)?.getClientRects().length,selector))return;
      await wait(300);
    }
    throw Error('Control not visible: '+selector);
  }
  async function click(selector){
    await visible(selector);
    await evaluate(s=>{
      const el=document.querySelector(s);
      el.scrollIntoView({block:'center',behavior:'instant'});
      if(el.disabled)throw Error('disabled '+s);
      el.click();
    },selector);
    await wait(350);
  }
  await visible('#tabbar [aria-current=page][data-screen=home]');
  await visible('#screen .balance-hero .big');
  assert.equal(await evaluate(()=>document.querySelector('#screen .balance-hero .big').innerText.replace(/\D/g,'')),'530000');
  await shot('home');
  const checks={tx:'[data-act=filter]',ombor:'.kv',groups:'.topbar h1',reports:'[data-act=reptab]',profil:'[data-screen=settings]'};
  for(const [screen,expected] of Object.entries(checks)){
    await click('#tabbar [data-screen='+screen+']');
    await visible('#tabbar [aria-current=page][data-screen='+screen+']');
    await visible('#screen '+expected);
    if(screen==='groups')assert.match(await evaluate(()=>document.querySelector('#screen h1').innerText),/Guruhlar/);
    if(screen==='ombor')assert.equal(await evaluate(()=>document.querySelectorAll('#screen .kv b')[1].innerText.replace(/\D/g,'')),'36000');
    await shot(screen);
  }
  await click('#screen [data-screen=settings]');
  for(const locale of locales){
    await click('[data-act=locale-preview]');
    await evaluate(code=>{
      const sel=document.querySelector('[data-locale-preview]');
      sel.value=code;
      sel.dispatchEvent(new Event('change',{bubbles:true}));
    },locale);
    await click('[data-locale-guide][lang="'+locale+'"]');
    await visible('.sheet[lang="'+locale+'"] [data-guide-content] li');
    assert.equal(await evaluate(()=>document.querySelectorAll('[data-guide-content] li').length),41);
    const {query,title}=release.guides[locale];
    assert.equal(await evaluate(()=>document.querySelector('.sheet h2').innerText),title);
    await evaluate(term=>{
      const input=document.querySelector('[data-guide-search]');
      input.value=term;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    },query);
    assert.ok(await evaluate(()=>document.querySelectorAll('[data-guide-content] li').length<41));
    await click('[data-guide-index="17"]');
    const body=await evaluate(()=>document.querySelector('[data-guide-content]').innerText);
    assert.match(body,/^18\..*FIFO/iu);
    const numeric=normalizeNumbers(body);
    assert.match(numeric,/(?<!\d)160[\s,.]?000(?!\d)/u);
    await shot('fifo-'+locale);
    await click('[data-guide-index="18"]');
    await visible('[data-guide-content] h3');
    assert.match(await evaluate(()=>document.querySelector('[data-guide-content] h3').textContent),/^19\./);
    await click('.sheet .close-x');
  }
  await click('#tabbar [data-screen=home]');
  await visible('#screen .balance-hero .big');
  console.log('PASS dashboard, navigation and guides',locales);
}
