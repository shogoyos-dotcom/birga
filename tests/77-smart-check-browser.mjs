import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';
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
        open(){
          var fixture = {id:'smart-group',name:'Sinov guruhi',currency:'UZS',
            members:[{id:'a',name:'Aziza',role:'owner'},{id:'b',name:'Bahrom',role:'editor'}],expenses:[]};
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
  const synthetic=await p.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=1100;canvas.height=480;
    const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1100,480);ctx.fillStyle='black';ctx.font='bold 55px monospace';
    ['BIRGA CAFE','2026-12-08 12:15','Soup 2 x 50000 = 100000','Service: 10%','Total: 110000 UZS']
      .forEach((line,i)=>ctx.fillText(line,50,72+79*i));
    return canvas.toDataURL('image/png');
  });
  const data=Buffer.from(synthetic.split(',')[1],'base64');
  const dir=media||undefined;
  if(dir)await mkdir(dir,{recursive:true});
  const fingerprint=async()=>createHash('sha256').update(await p.evaluate(()=>localStorage.getItem('birga_v1')||'')).digest('hex');
  const before=await fingerprint();
  await p.evaluate(()=>window.smartTest.open());
  await p.locator('[data-sc-act=camera]').click();
  await p.locator('#sc-status').filter({hasText:'Ruxsatni tekshiring'}).waitFor();
  await p.locator('#sc-gallery').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:data});
  await p.locator('#sc-image').waitFor();
  await p.locator('[data-sc-act=rotate]').click();
  for(let i=0;i<3;i++)await p.locator('[data-sc-act=rotate]').click();
  if(dir)await p.screenshot({path:join(dir,'rasm-tahriri.png')});
  await p.locator('[data-sc-act=scan]').click();
  await p.locator('[data-sc-act=scan]:enabled').waitFor({timeout:60000});
  assert.match(await p.locator('[data-sc=merchant]').inputValue(),/BIRGA CAFE/i,await p.locator('#sc-status').innerText());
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
  assert.deepEqual(failures,[]);
  console.log('HAMMASI O‘TDI — real local OCR, camera denial, review, offline, one atomic batch and stable retry, original SHA-256');
}finally{await b.close();}
