import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from './browser.mjs';

const base=new URL(process.env.BIRGA_URL||'http://127.0.0.1:8099');
const dir=process.env.BIRGA_PHASE061F1_SCREENSHOTS;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:900},serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
  await page.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.qaF1=(tab, period)=>{
        closeModal();
        state.items=[{id:'item',name:'QA tovar',unit:'dona'}];
        const purchase={id:'buy',itemId:'item',type:'in',qty:1,price:10000,date:'2026-01-01',party:'QA Supplier'};
        const sale={...purchase,id:'sale',type:'out',date:'2026-01-02',price:15000,party:'Bek'};
        state.stock=[purchase,sale,{...sale,id:'refund',cashReverses:'sale',type:'in',date:'2026-01-03'}];
        state.settings.repPeriod=period||'month';
        state.settings.repFrom='2026-01-01';state.settings.repTo='2026-01-03';
        if(tab==='price')openStockModal(null,'item','in');
        else go('moves',{ym:'2026-01',mc:'Bek',mi:'item'});
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await page.goto(base.href);
  await page.waitForFunction(()=>window.qaF1);
  const before=await page.evaluate(()=>localStorage.getItem('birga_v1'));
  if(dir)await mkdir(dir,{recursive:true});
  for(const period of ['month','year','range']){
    await page.evaluate(p=>window.qaF1('moves',p),period);
    assert.equal(await page.locator('#mvcli').inputValue(),'Bek');
    assert.equal(await page.locator('#mvsup option').filter({hasText:'Bek'}).count(),0);
    assert.match(await page.locator('#screen .kv').filter({hasText:'Sotuv (rasxod)'}).innerText(),/0 so.m/);
    assert.match(await page.locator('#screen .kv').filter({hasText:'Foyda (FIFO)'}).innerText(),/0 so.m/);
    if(dir&&period==='month')await page.locator('#screen').screenshot({path:dir+'/mijoz-filtri.png'});
  }
  await page.evaluate(()=>window.qaF1('price'));
  const form=page.locator('#modal form');
  assert.equal(await form.locator('[name=price]').inputValue(),'10 000');
  if(dir)await form.screenshot({path:dir+'/xarid-narxi.png'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('birga_v1')),before);
  console.log('PASS — customer report and stock form preserve the original purchase price');
}finally{await browser.close();}
