import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from './browser.mjs';
const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:900},serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',
      `window.openQaTx=()=>openTxModal();
      window.openQaStock=()=>{
        state.items=[{id:'qa-item',name:'QA tovar',unit:'dona',min:0}];
        openStockModal();
      };
      window.openQaIncome=()=>{
        var group={id:'qa-voice',name:'QA',currency:'UZS',
          members:[{id:'qa-member',name:'Ali',user_id:'qa-user',role:'owner'}],expenses:[],items:[],stock:[]};
        state.groups=[group]; SB_UID='qa-user';
        saveExpenseTo=(_group,_existing,data,done)=>{window.qaSaved=data;done();};
        openExpenseModal(group.id,null,VOICE.parse('Kirim 150 ming\\nTo‘lovchi Ali\\nQatnashchilar Ali','group'));
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await page.goto(base);
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('birga_v1')||'{}').transactions||[]);
  const before=(await entries()).length;
  const amount=page.locator('#modal input[name=amount]');
  const submit=page.locator('#modal button[type=submit]');
  for(const [index,value] of ['150 000,00','150000.00','150 000'].entries()){
    await page.evaluate(()=>window.openQaTx());
    await amount.fill(value);
    if(index===1)await page.locator('#modal [data-key=done]').click();
    await submit.click();
    await page.locator('#modal').waitFor({state:'hidden'});
  }
  assert.deepEqual((await entries()).slice(before).map(row=>row.amount),[150000,150000,150000]);
  await page.evaluate(()=>window.openQaTx());
  for(const value of ['1.2.3','1,2,3','1/0','20+','(10','150,50','9007199254740992']){
    await amount.fill(value);
    await submit.click();
    assert.equal(await amount.isVisible(),true);
    assert.equal((await entries()).length,before+3);
  }
  if(process.env.BIRGA_PHASE061E1_SCREENSHOTS){
    const dir=process.env.BIRGA_PHASE061E1_SCREENSHOTS;
    await mkdir(dir,{recursive:true});
    await page.screenshot({path:dir+'/summa-xatosi.png'});
  }
  await page.evaluate(()=>window.openQaStock());
  const qty=page.locator('#modal [name=qty]');
  const total=page.locator('#modal [name=total]');
  await qty.fill('200000');
  await total.fill('1100000');
  let reason='';
  page.once('dialog',dialog=>{reason=dialog.message();dialog.dismiss();});
  await submit.click();
  assert.match(reason,/Narx butun son/);
  assert.equal(await total.inputValue(),'1 100 000');
  const stock=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('birga_v1')||'{}').stock||[]);
  const size=(await stock()).length;
  await total.fill('1000000');
  assert.equal(await page.locator('#modal [name=price]').inputValue(),'5');
  await submit.click();
  await page.locator('#modal').waitFor({state:'hidden'});
  const saved=(await stock()).slice(size);
  assert.equal(saved.length,1);
  assert.equal(saved[0].price*saved[0].qty,1000000);
  assert.equal((await entries()).length,before+3);
  await page.evaluate(()=>window.openQaIncome());
  assert.equal(await page.locator('#etseg [data-et=income]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#modal [name=paidBy]').inputValue(),'qa-member');
  assert.equal(await page.evaluate(()=>window.qaSaved),undefined);
  await page.locator('#modal [name=date]').fill('2026-12-11');
  await submit.click();
  const groupEntry=await page.evaluate(()=>window.qaSaved);
  assert.equal(groupEntry.type,'income');
  assert.equal(groupEntry.amount,150000);
  assert.equal((await entries()).length,before+3);
  console.log('PASS — direct save, Done, and invalid amount rejection without financial writes');
}finally{await browser.close();}
