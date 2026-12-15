// A real QA shell, never the configured deployment. No external account or network.
import {chromium} from './browser.mjs';
import {entries} from './upgrade-fixture.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {extname} from 'node:path';
const root=new URL('../',import.meta.url);
const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=createServer((req,res)=>{
  const name=req.url.split('?')[0].slice(1)||'index.html';
  if(!/^(?:index\.html|(?:sw|config)\.js|manifest\.webmanifest|(?:icon|allwallet)-[\w-]+\.png|app\.[\da-f]{10}\.(?:js|css)|locale-[a-zA-Z-]+\.[a-f\d]{10}\.json)$/.test(name))return res.writeHead(404).end();
  const file=name==='config.js'?'config.debug.js':name;
  try{
    const bytes=readFileSync(new URL(file,root));
    res.writeHead(200,{'Content-Type':types[extname(name)],'Cache-Control':'no-store'}).end(bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch();
const click=(page,id)=>page.locator('#'+id).click();
async function settings(page){
  await click(page,'tab-profil');
  await click(page,'open-settings');
  await page.waitForSelector('#set-lang-hi');
}
// Playwright 1.49 waitForFunction evaluates a string in the page. Keep the
// production CSP enabled and poll the actual DOM from the test runner.
async function until(page,condition,arg){
  const deadline=Date.now()+12000;
  do{
    if(await page.evaluate(condition,arg))return;
    await page.waitForTimeout(60);
  }while(Date.now()<deadline);
  throw Error('Timed out waiting for '+condition.name+' '+(arg||''));
}
const lang=(page,code)=>until(page,function translated(c){
  return document.documentElement.lang===c&&document.querySelector('#screen').textContent.length>20;
},code);
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('birga_v1')));
async function context(sw){
  const ctx=await browser.newContext({serviceWorkers:sw?'allow':'block',viewport:{width:320,height:680}});
  await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  return ctx;
}
try{
  const ctx=await context(false),page=await ctx.newPage();
  let release,wait=new Promise(resolve=>release=resolve),late=0;
  await page.route(/\/locale-(?:ar|ja|de|fr)\./,async route=>{
    const url=route.request().url();
    if(url.includes('locale-fr.'))return route.abort();
    if(url.includes('locale-de.')){
      const result=await route.fetch(), rows=await result.json();
      rows.Kirim='invalid';
      return route.fulfill({response:result,json:rows});
    }
    await wait;await route.continue();late++;
  });
  await page.goto(origin);
  await page.evaluate(values=>{
    for(const [k,v] of Object.entries(values))localStorage.setItem(k,JSON.stringify(v));
  },entries);
  await page.reload();
  await settings(page);
  const first=await state(page);
  await page.evaluate(()=>['ar','ja','en'].forEach(c=>document.getElementById('set-lang-'+c).click()));
  await lang(page,'en');release();
  await until(page,function packsDelivered(){
    return performance.getEntriesByType('resource').filter(r=>r.name.includes('/locale-')).length>=2;
  });
  await page.waitForTimeout(100);
  assert.equal(late,2);
  const expected=structuredClone(first);expected.settings.lang='en';
  assert.deepEqual(await state(page),expected);
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  for(const code of ['de','fr']){
    await click(page,'set-lang-'+code);
    const warning=page.locator('#language-warning');
    await warning.waitFor();
    assert.match(await warning.textContent(),/Could not load/);
    await warning.click();
    assert.deepEqual(await state(page),expected);
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
  }
  await click(page,'tab-tx');await click(page,'fab');
  await page.fill('#modal [name=note]','Kirim <b>Ombor</b>');
  await page.locator('#modal [name=amount]').fill('123');
  const readForm=()=>page.locator('#modal form').evaluate(f=>[...new FormData(f)]);
  const original=await readForm(),title=await page.textContent('#modal h2');
  const tab=await ctx.newPage();
  await tab.goto(origin);await settings(tab);
  await click(tab,'set-lang-ar');await lang(page,'ar');
  assert.equal(await page.getAttribute('html','dir'),'rtl');
  assert.notEqual(await page.textContent('#modal h2'),title);
  assert.deepEqual(await readForm(),original);
  await click(tab,'set-lang-en');await lang(page,'en');
  assert.equal(await page.getAttribute('html','dir'),'ltr');
  assert.deepEqual(await readForm(),original);
  assert.deepEqual(await state(page),expected);
  await tab.close();
  await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem('birga_v1'));data.settings.lang='de';localStorage.setItem('birga_v1',JSON.stringify(data));});
  await page.reload();await page.waitForSelector('#language-warning');
  assert.equal((await state(page)).settings.lang,'de','A bad pack cannot rewrite stored preferences at boot');
  await ctx.close();
  console.log('PASS late responses, digest failure, network error, cold start, open cross-tab form and exact snapshot');
  const offline=await context(true),p=await offline.newPage();
  await p.goto(origin);
  await until(p,function controlled(){return !!navigator.serviceWorker.controller;});
  const cached=await p.evaluate(async()=>{
    const c=await caches.open('birga-'+window.BIRGA_BUILD);
    return (await c.keys()).filter(r=>r.url.includes('/locale-')).length;
  });
  assert.equal(cached,17);
  await offline.setOffline(true);
  await settings(p);
  for(const code of ['ur','pt-BR']){
    await click(p,'set-lang-'+code);await lang(p,code);
    const nav=await p.textContent('#tab-home');
    assert.notEqual(nav.trim(),'Asosiy');
    await p.reload({waitUntil:'domcontentloaded'});await lang(p,code);
    assert.equal(await p.textContent('#tab-home'),nav);
    assert.equal((await state(p)).settings.lang,code);
    await settings(p);
  }
  console.log('PASS service worker cached all 17 packages; unused Urdu and Brazilian Portuguese selected and restarted offline');
}finally{
  await browser.close();
  server.closeAllConnections?.();
  server.close();
}
