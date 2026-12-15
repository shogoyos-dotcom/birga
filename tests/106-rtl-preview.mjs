// Offline RTL review on a disposable browser profile only. The active app
// language stays Uzbek. Test 88 separately checks unmodified catalog hashes.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';
import {entries,verifySnapshot} from './upgrade-fixture.mjs';
// Always exercise these native-script searches, even when the release rotates guides.
const rtlSearch={ar:'الربح',ur:'منافع'};

const base=new URL(process.env.BIRGA_URL||'http://127.0.0.1:8099');
assert.equal(base.hostname,'127.0.0.1');
const out=process.env.ALLWALLET_RTL_SHOTS;
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch();
const sample='Ali Bek · −150 000 UZS · -35.50 USD · 15.12.2026 · FIFO · DELETE';
const debts={ar:['مستحق لك','مستحق عليك'],ur:['آپ کو واپس ملنے والی رقم','آپ کے ذمے واجب الادا رقم']};
async function check(page,code,width,scale){
  const modal=page.locator('#modal .sheet');
  const guide=modal.locator('[data-guide-content]');
  const search=modal.locator('[data-guide-search]');
  async function size(){
    await modal.evaluate(async (el,factor)=>{
      // Scale the actual computed size of every label, including px buttons.
      // Read all sizes before writing to avoid cumulative scaling.
      await document.fonts.ready;
      const nodes=[el,...el.querySelectorAll('*')];
      for(const n of nodes)n.style.removeProperty('font-size');
      const sizes=nodes.map(n=>parseFloat(getComputedStyle(n).fontSize));
      nodes.forEach((n,i)=>n.style.fontSize=(sizes[i]*factor)+'px');
    },scale);
    await page.waitForTimeout(300);
  }
  async function layout(section){
    await size();
    const issues=await modal.evaluate(el=>{
      const bad=[];
      const rect=node=>node.getBoundingClientRect();
      const buttons=[...el.querySelectorAll('[data-guide-index],.close-x')];
      for(const node of [el,...el.querySelectorAll('.sheet-h,.sheet-b,h2,h3,ul,li,p,input,button,[data-guide-content],[data-locale-content]')]){
        if(node.clientWidth && node.scrollWidth>node.clientWidth+2)bad.push(node.tagName+' overflow '+node.scrollWidth+'/'+node.clientWidth);
      }
      for(const [i,node] of buttons.entries()){
        const a=rect(node);
        if(a.left<-.5||a.right>innerWidth+.5)bad.push('clipped');
        if(getComputedStyle(node).direction!=='rtl'&&node.dataset.guideIndex!=null)bad.push('button direction');
        for(const next of buttons.slice(i+1)){
          if(next.matches('.close-x')||node.matches('.close-x'))continue;
          const b=rect(next);
          if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)bad.push('overlap');
        }
      }
      const x=rect(el.querySelector('.close-x')),title=rect(el.querySelector('h2'));
      if(Math.min(x.right,title.right)>Math.max(x.left,title.left)+1)bad.push('title overlap');
      return bad.slice(0,3);
    });
    assert.deepEqual(issues,[],[code,width,scale,section].join('/'));
  }
  async function shot(section){
    if(out&&scale===1.5)await page.screenshot({path:join(out,[code,width,section].join('-')+'.png')});
  }
  await page.locator('[data-act=locale-preview]').click();
  await modal.locator('[data-locale-preview]').selectOption(code);
  const catalog=modal.locator('[data-locale-content]');
  await catalog.getByText(debts[code][0],{exact:true}).waitFor();
  assert.equal(await catalog.getAttribute('dir'),'rtl');
  for(const [i,key] of ['Sizga qaytariladi','Siz qaytarasiz'].entries()){
    const row=catalog.locator('li').filter({has:page.locator('small').getByText(key,{exact:true})});
    assert.equal(await row.locator('span').textContent(),debts[code][i]);
  }
  await layout('preview');
  const line=catalog.locator('span').filter({hasText:sample});
  await line.scrollIntoViewIfNeeded();
  assert.equal(await line.textContent(),debts[code][0]+' · '+sample);
  assert.deepEqual(await line.locator('bdi').allTextContents(),['Ali Bek','−150 000 UZS','-35.50 USD','15.12.2026','FIFO','DELETE']);
  assert.ok(await line.locator('bdi').evaluateAll(runs=>runs.every(n=>{
    const r=document.createRange();
    r.selectNodeContents(n);
    const x=n.getBoundingClientRect();
    if(x.left<0||x.right>innerWidth||getComputedStyle(n).direction!=='ltr')return false;
    if(!n.classList.contains('guide-number'))return true;
    let last=-1;
    for(let i=0;i<n.textContent.length;i++){
      r.setStart(n.firstChild,i);r.setEnd(n.firstChild,i+1);
      const left=r.getBoundingClientRect().left;
      if(left<=last)return false;
      last=left;
    }
    return true;
  })));
  await shot('values');
  await page.context().setOffline(true);
  await modal.locator('[data-locale-guide]').click();
  assert.equal(await modal.getAttribute('dir'),'rtl');
  assert.equal(await search.evaluate(n=>getComputedStyle(n).direction),'rtl');
  if(scale===1.5){
    assert.match(await guide.locator('h3').innerText(),/^39\./);
    await guide.locator('[data-guide-index="-1"]').click();
  }
  assert.equal(await guide.locator('li').count(),41);
  await layout('contents');await shot('contents');
  await search.fill(rtlSearch[code]);
  await guide.locator('[data-guide-index="17"]').click();
  await layout('FIFO');
  const text=await guide.textContent();
  for(const amount of ['160 000','100 000','60 000'])assert.ok(text.includes(amount),amount);
  await guide.locator('p').last().scrollIntoViewIfNeeded();
  await shot('FIFO');
  await guide.locator('[data-guide-index="18"]').click();
  assert.match(await guide.locator('h3').innerText(),/^19\./);
  await guide.locator('[data-guide-index="17"]').click();
  await guide.locator('[data-guide-index="-1"]').click();
  await search.fill('DELETE');
  await guide.locator('[data-guide-index="38"]').click();
  await layout('DELETE');
  assert.ok((await guide.locator('bdi').allTextContents()).includes('DELETE'));
  await guide.getByText('DELETE',{exact:true}).first().scrollIntoViewIfNeeded();
  await shot('delete');
  await modal.locator('.close-x').click();
  await page.context().setOffline(false);
}
try{
  for(const width of [320,390,460]){
    const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block',reducedMotion:'reduce'});
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base.origin)return route.abort();
      if(url.pathname==='/config.js')return route.fulfill({body:'',contentType:'application/javascript'});
      if(/\/app\.[a-f\d]+\.js$/.test(url.pathname)){
        // Add the synthetic bidi fixture after package validation, before rendering.
        const res=await route.fetch();
        const hook='entries=await loadLanguage(locale.code);';
        const body=await res.text();
        assert.ok(body.includes(hook));
        return route.fulfill({response:res,body:body.replace(hook,hook+
          'if(locale.dir==="rtl")entries={...entries,"Sana (QA)":entries["Sizga qaytariladi"]+" · "+'+JSON.stringify(sample)+'};')});
      }
      return route.continue();
    });
    await page.goto(base.href);
    await page.waitForSelector('.balance-hero');
    await page.evaluate(data=>{
      for(const [key,value] of Object.entries(data)){
        if(localStorage.getItem(key)!=null)throw Error('Expected new test origin');
        localStorage.setItem(key,JSON.stringify(value));
      }
    },entries);
    await page.reload();
    await page.locator('#tabbar [data-screen=profil]').click();
    await page.locator('#screen [data-screen=settings]').click();
    for(const scale of [1,1.5])for(const locale of Object.keys(debts)){
      await check(page,locale,width,scale);
      assert.equal(await page.locator('[data-act=set-lang][data-l=uz]').getAttribute('aria-pressed'),'true');
    }
    verifySnapshot(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))])),Object.keys(entries)),'RTL '+width);
    await page.close();
  }
  console.log('PASS RTL preview + offline guides, 320/390/460, 100/150%, amounts, dates, debt, language and financial hashes');
}finally{await browser.close();}
