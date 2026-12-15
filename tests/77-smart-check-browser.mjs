import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,waitForInputValue} from './browser.mjs';
const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const media=process.env.BIRGA_SMART_SCREENSHOTS;
const b=await chromium.launch();
try {
  const p=await b.newPage({viewport:{width:390,height:940},serviceWorkers:'block'});
  if(media)await p.addInitScript(()=>{
    localStorage.setItem('birga_appearance_v1',JSON.stringify({theme:'emerald',motion:false}));
  });
  const failures=[];
  p.on('pageerror',error=>failures.push(error.message));
  await p.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await p.route('**/config.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await p.route(/app\.[a-f0-9]+\.js/,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.smartTest = {
        scan: SMART_CHECK.scan,
        open(headerless=false){
          var fixture = {id:'smart-group',name:'Sinov guruhi',currency:'UZS',
            members:[{id:'a',name:'Aziza',role:'owner'},{id:'b',name:'Bahrom',role:'editor'}],expenses:[]};
          if(headerless)fixture.members=[
            {id:'a',name:'Sardor',role:'owner'},{id:'b',name:'Izzat',role:'editor'},{id:'c',name:'Ali',role:'editor'}];
          SB_UID='fixture-user'; grp = () => fixture; canEdit=()=>true; onlineNow=()=>!window.testOffline;
          nat=name=>name==='Camera'?{getPhoto:async()=>{throw Error('denied');}}:null;
          BE.add=async (table,rows)=>{
            window.batches=(window.batches||[]).concat([structuredClone(rows)]);
            fixture.expenses=rows.map(rowToEntry);
            return window.batches.length===1?{error:{code:'network'}}:{error:{code:'23505'}};
          };
          loadGroups=async()=>true;
          openSmartCheck(fixture.id);
        }
      };
      function nativeInit(){`);
    await route.fulfill({response,body});
  });
  await p.goto(base);
  await p.waitForFunction(()=>window.smartTest);
  // A fixed raster avoids differences in the host's monospace font and canvas rendering.
  const data=await readFile(new URL('./fixtures/qa-receipt-smart-check.png',import.meta.url));
  const dir=media||undefined;
  if(dir)await mkdir(dir,{recursive:true});
  const fingerprint=async()=>createHash('sha256').update(await p.evaluate(()=>localStorage.getItem('birga_v1')||'')).digest('hex');
  const before=await fingerprint();
  await p.evaluate(()=>window.smartTest.open());
  await p.locator('[data-sc-act=camera]').click();
  await p.locator('#sc-status').filter({hasText:'Ruxsatni tekshiring'}).waitFor();
  await p.locator('#sc-lang').selectOption('en',{force:true});
  await p.locator('#sc-gallery').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:data});
  await p.locator('#sc-image').waitFor();
  try {
    await waitForInputValue(p.locator('[data-sc-line="0"][data-sc-key=name]'),'Soup',60000);
  } catch(error) {
    const status=await p.locator('#sc-status').textContent();
    const merchant=await p.locator('[data-sc=merchant]').inputValue();
    throw new Error(`Synthetic receipt OCR: ${status}; merchant=${JSON.stringify(merchant)}`,{cause:error});
  }
  for (const [key, expected] of Object.entries({qty:'2', price:'50000', amount:'100000'})) {
    assert.equal((await p.locator('[data-sc-line="0"][data-sc-key='+key+']').inputValue()).replace(/\s/g,''),expected);
  }
  if(dir)await p.screenshot({path:join(dir,'avtomatik-ocr.png')});
  await p.locator('[data-sc=merchant]').fill('Birga Cafe');
  await p.locator('[data-sc=currency]').fill('UZS');
  await p.locator('[data-sc=total]').fill('110000');
  await p.locator('[data-sc=service]').fill('10');
  // OCR can omit the percent sign. Review the charge type explicitly.
  await p.locator('[data-sc=serviceType]').selectOption('percent');
  await p.locator('[data-sc=serviceBasis]').selectOption('after');
  await p.locator('[data-sc=serviceMode]').selectOption('proportional');
  await p.locator('[data-sc=discount]').fill('');
  await p.locator('[data-sc=tax]').fill('');
  await p.locator('[data-sc=taxMode]').selectOption('included');

  await p.locator('[data-sc-line="0"][data-sc-key=name]').fill('Soup');
  await p.locator('[data-sc-line="0"][data-sc-key=qty]').fill('2');
  await p.locator('[data-sc-line="0"][data-sc-key=price]').fill('50000');
  await p.locator('[data-sc-line="0"][data-sc-key=amount]').fill('100000');
  await p.locator('[data-sc-act=all]').click();
  await p.locator('[data-paid=a]').fill('70000');
  await p.locator('[data-paid=b]').fill('40000');
  assert.match(await p.locator('#sc-summary').innerText(),/110 000/);
  await p.locator('.smart-check button[type=submit]').click();
  assert.equal(await p.evaluate(()=>window.batches?.length||0),0);
  assert.equal(await fingerprint(),before);
  if(dir){await p.locator('#sc-summary').scrollIntoViewIfNeeded();await p.screenshot({path:join(dir,'ulush-va-tasdiq.png')});}
  await p.locator('#sc-confirm').check();
  await p.evaluate(()=>{window.testOffline=true;});
  await p.locator('.smart-check button[type=submit]').click();
  await p.locator('#sc-status').filter({hasText:'Internet yo‘q'}).waitFor();
  assert.equal(await p.evaluate(()=>window.batches?.length||0),0);
  await p.evaluate(()=>{window.testOffline=false;});
  await p.locator('.smart-check button[type=submit]').click();
  await p.locator('#sc-status').filter({hasText:'Saqlash tasdiqlanmadi'}).waitFor();
  await p.reload();
  await p.waitForFunction(()=>window.smartTest);
  await p.evaluate(()=>{window.batches=[JSON.parse(localStorage.getItem('birga_smart_pending_v1:fixture-user:smart-group')).rows];window.smartTest.open();});
  await p.locator('#sc-status').filter({hasText:'Tasdiqlangan qoralama topildi'}).waitFor();
  await p.locator('#sc-confirm').check();

  await p.locator('.smart-check button[type=submit]').click();
  await p.locator('#modal').waitFor({state:'hidden'});
  const batches=await p.evaluate(()=>window.batches);
  assert.equal(batches.length,2);
  assert.deepEqual(batches[0],batches[1]);
  assert.equal(batches[0].length,2);
  assert.equal(batches[0].reduce((sum,row)=>sum+row.amount,0),110000);
  assert.ok(batches[0].every(row=>row.receipt===null));
  assert.equal(await fingerprint(),before);
  await p.evaluate(()=>window.smartTest.open(true));
  await p.locator('#sc-lang').selectOption('en',{force:true});
  const headerless=await readFile(new URL('./fixtures/qa-receipt-without-merchant.png',import.meta.url));
  await p.locator('#sc-gallery').setInputFiles({name:'headerless.png',mimeType:'image/png',buffer:headerless});
  await waitForInputValue(p.locator('[data-sc-line="1"][data-sc-key=name]'),'Choy',60000);
  assert.equal(await p.locator('[data-sc=merchant]').inputValue(),'');
  for (const [index,expected] of [['Osh','2','45000','90000'],['Choy','1','12000','12000']].entries()){
    for(const [i,key] of ['name','qty','price','amount'].entries()){
      assert.equal((await p.locator('[data-sc-line="'+index+'"][data-sc-key="'+key+'"]').inputValue()).replace(/\s/g,''),expected[i]);
    }
  }
  assert.equal((await p.locator('[data-sc=total]').inputValue()).replace(/\s/g,''),'102000');
  await p.locator('[data-sc-act=person][data-line="0"][data-member=a]').click();
  await p.locator('[data-sc-act=person][data-line="0"][data-member=b]').click();
  await p.locator('[data-sc-act=all][data-line="1"]').click();
  await p.locator('[data-sc=currency]').fill('UZS');
  await p.locator('[data-paid=a]').fill('102000');
  assert.match(await p.locator('#sc-summary').innerText(),/Sardor.*49 000/);
  assert.match(await p.locator('#sc-summary').innerText(),/Izzat.*49 000/);
  assert.match(await p.locator('#sc-summary').innerText(),/Ali.*4 000/);
  assert.equal(await p.evaluate(()=>window.batches.length),2);
  if(dir){await p.locator('#sc-summary').scrollIntoViewIfNeeded();await p.screenshot({path:join(dir,'sarlavhasiz-chek.png')});}
  await p.evaluate(()=>window.smartTest.open(true));
  await p.locator('#sc-lang').selectOption('en',{force:true});
  const som=await readFile(new URL('./fixtures/qa-receipt-som.png',import.meta.url));
  await p.locator('#sc-gallery').setInputFiles({name:'som.png',mimeType:'image/png',buffer:som});
  await waitForInputValue(p.locator('[data-sc-line="1"][data-sc-key=name]'),'Choy',15000).catch(async error=>{throw new Error((await p.locator('#sc-status').textContent())+' '+(await p.locator('#sc-warnings pre').textContent()),{cause:error});});
  for (const [index,expected] of [['Osh','2','45000','90000'],['Choy','1','12000','12000']].entries()){
    for(const [i,key] of ['name','qty','price','amount'].entries()){
      assert.equal((await p.locator('[data-sc-line="'+index+'"][data-sc-key="'+key+'"]').inputValue()).replace(/\s/g,''),expected[i]);
    }
  }
  assert.equal(await p.locator('[data-sc=currency]').inputValue(),'UZS');
  assert.equal((await p.locator('[data-sc=total]').inputValue()).replace(/\s/g,''),'102000');
  if(dir)await p.screenshot({path:join(dir,'som-chek.png')});
  assert.deepEqual(failures,[]);
  console.log('HAMMASI O‘TDI — real local OCR, camera denial, review, offline, one atomic batch and stable retry, original SHA-256');
}finally{await b.close();}
