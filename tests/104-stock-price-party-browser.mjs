import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from './browser.mjs';

const base=new URL(process.env.BIRGA_URL||'http://127.0.0.1:8099');
const dir=process.env.BIRGA_PHASE061F2_SCREENSHOTS;
const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:390,height:900},serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
  await page.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.qaF2=(mode,period)=>{
        closeModal();
        state.items=[{id:'a',name:'QA A',unit:'dona'},{id:'b',name:'QA B',unit:'dona'}];
        state.stock=[
          {id:'a-in',itemId:'a',type:'in',qty:2,price:10000,date:'2026-01-01',party:'Café  QA'},
          {id:'b-in',itemId:'b',type:'in',qty:2,price:15000,date:'2026-01-02',party:'Cafe\\u0301 QA'},
          {id:'a-out',itemId:'a',type:'out',qty:1,price:15000,date:'2026-01-03',party:'Bek'},
          {id:'a-out-2',itemId:'a',type:'out',qty:1,price:17000,date:'2026-01-04',party:'  bek  '},
          {id:'refund',itemId:'a',type:'in',qty:1,price:15000,date:'2026-02-01',cashReverses:'a-out'}
        ];
        const group=mode==='group'?{id:'qa',name:'QA Group'}:null;
        omborGroup=()=>group;
        omborCanEdit=()=>true;
        curItems=()=>state.items;
        curStock=()=>state.stock;
        state.settings.repPeriod=period||'month';
        state.settings.repFrom='2026-01-01';
        state.settings.repTo='2026-02-01';
        if(mode==='customer')go('moves',{ym:'2026-01',mc:'Bek',mi:'a'});
        else if(mode==='supplier')go('moves',{ym:'2026-01',ms:'CAFÉ QA'});
        else openStockModal(null,'a','in');
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await page.goto(base.href);
  await page.waitForFunction(()=>window.qaF2);
  const before=await page.evaluate(()=>localStorage.getItem('birga_v1'));
  if(dir)await mkdir(dir,{recursive:true});
  const checkPrice=async()=>{
    for(const mode of ['local','group']){
      await page.evaluate(mode=>window.qaF2(mode),mode);
      const form=page.locator('#modal form');
      const field=name=>form.locator('[name='+name+']');
      await field('qty').fill('2');
      if(mode==='group'){
        await field('cashKind').selectOption('purchase');
        await field('cashMode').selectOption('full');
      }
      assert.equal(await field('total').inputValue(),'20 000');
      await field('itemId').selectOption('b');
      assert.equal(await field('price').inputValue(),'15 000');
      assert.equal(await field('total').inputValue(),'30 000');
      if(mode==='group'){
        assert.equal(await field('cashPaid').inputValue(),'30 000');
        if(dir){
          const done=page.getByRole('button',{name:'Tayyor',exact:true});
          if(await done.isVisible())await done.click();
          await form.screenshot({path:dir+'/tovar-almashuvi.png'});
          await form.locator('#cash-paid').screenshot({path:dir+'/toliq-tolov.png'});
        }
        await field('cashMode').selectOption('manual');
        await field('cashPaid').fill('25000');
        await field('itemId').selectOption('a');
        assert.match(await field('cashPaid').inputValue(),/^25 ?000$/);
        assert.equal(await field('cashPaid').evaluate(el=>el.validity.customError),true);
      }
      await field('price').fill('12345');
      await field('itemId').selectOption('b');
      await form.locator('#mseg button[data-t=out]').click();
      assert.match(await field('price').inputValue(),/^12 ?345$/);
      assert.equal(await field('total').inputValue(),'24 690');
      await page.evaluate(mode=>window.qaF2(mode),mode);
      await field('qty').fill('2');
      if(mode==='group'){
        await field('cashKind').selectOption('purchase');
        await field('cashMode').selectOption('full');
      }
      await form.locator('#mseg button[data-t=out]').click();
      assert.equal(await field('price').inputValue(),'17 000');
      assert.equal(await field('total').inputValue(),'34 000');
      if(mode==='group')assert.equal(await field('cashPaid').inputValue(),'34 000');
    }
  };
  const checkParties=async()=>{
    for(const [period,sales,profit] of [['month','32 000','12 000'],['year','17 000','7 000'],['range','17 000','7 000']]){
      await page.evaluate(p=>window.qaF2('customer',p),period);
      const metric=label=>page.locator('#screen .kv').filter({hasText:label}).innerText();
      assert.match(await metric('Sotuv (rasxod)'),new RegExp(sales+' so.m'));
      assert.match(await metric('Foyda (FIFO)'),new RegExp(profit+' so.m'));
      assert.equal(await page.locator('#mvcli option').filter({hasText:/^bek$/i}).count(),1);
      if(dir&&period==='month')await page.locator('#screen').screenshot({path:dir+'/bek-filtri.png'});
    }
    await page.evaluate(()=>window.qaF2('supplier','month'));
    assert.equal(await page.locator('#mvsup option').filter({hasText:/caf/i}).count(),1);
    assert.match(await page.locator('#screen .kv').filter({hasText:'Jami prihod'}).innerText(),/50 000/);
  };
  const results=[];
  for(const check of [checkPrice,checkParties]){
    try{await check(); console.log('PASS',check.name);}
    catch(error){results.push(error);console.error('FAIL',check.name,error.message);}
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('birga_v1')),before);
  if(results.length)throw new AggregateError(results);
}finally{await browser.close();}
