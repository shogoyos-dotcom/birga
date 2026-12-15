import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chromium} from './browser.mjs';

const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const browser=await chromium.launch();
try{
  const context=await browser.newContext({viewport:{width:390,height:900},serviceWorkers:'block',
    permissions:['clipboard-read','clipboard-write']});
  const page=await context.newPage();
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const baseline=process.env.BIRGA_REGRESSION_BASE;
    const script=baseline?execFileSync('git',['show',baseline+':app.426d953e5c.js'],{encoding:'utf8',maxBuffer:4000000}):await response.text();
    const body=script.replace('function nativeInit(){',`
      window.qaWallet=()=>openTxModal();
      window.qaStock=edit=>{
        state.items=[{id:'qa-item',name:'QA tovar',unit:'dona'}];
        openStockModal(edit?state.stock.at(-1):null,'qa-item','in');
      };
      window.qaLedger=()=>JSON.stringify([state.stock,state.transactions]);
      window.qaUnknown=()=>{
        const members=['Ali','Bek','Aziz'].map((name,i)=>({id:'qa'+i,name,user_id:'qa'+i,role:'owner'}));
        state.groups=[{id:'qa',name:'QA',currency:'UZS',members,expenses:[],items:[],stock:[]}];
        SB_UID='qa0';
        saveExpenseTo=()=>{window.qaSaved=true;};
        openExpenseModal('qa',null,VOICE.parse('Chiqim 150 ming\\nTo‘lovchi Ali\\nQatnashchilar Ali va Bex\\nSana bugun','group'));
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await page.goto(base);
  await page.waitForFunction(()=>window.qaWallet);
  const modal=page.locator('#modal'), save=modal.locator('button[type=submit]');
  const ledger=()=>page.evaluate(()=>window.qaLedger());
  const before=await ledger();
  await page.evaluate(()=>window.qaWallet());
  const amount=modal.locator('[name=amount]');
  const paste=async value=>{
    await page.evaluate(value=>navigator.clipboard.writeText(value),value);
    await amount.click();
    await amount.press('Control+a');
    await amount.press('Control+v');
  };
  for(const value of ['1 2','100 000 00','1 00 000']){
    await paste(value);
    await modal.locator('[data-key="="]').click();
    assert.equal(await amount.inputValue(),value);
    await modal.locator('[data-key=done]').click();
    assert.equal(await amount.inputValue(),value);
    await modal.locator('[name=date]').focus();
    assert.equal(await amount.inputValue(),value);
    await save.click();
    assert.equal(await ledger(),before);
  }
  await amount.fill('');
  await amount.pressSequentially('150000');
  assert.equal(await amount.inputValue(),'150 000');
  await page.evaluate(()=>window.qaStock(false));
  await modal.locator('[name=qty]').fill('10');
  await modal.locator('[name=kassa]').check();
  const price=modal.locator('[name=price]');
  await save.click();
  assert.equal(await ledger(),before);
  await price.fill('10');
  await save.click();
  await modal.waitFor({state:'hidden'});
  const created=await ledger();
  const [moves,transactions]=JSON.parse(created);
  assert.equal(moves.at(-1).txId,transactions.at(-1).id);
  assert.equal(transactions.at(-1).amount,100);
  await page.evaluate(()=>window.qaStock(true));
  for(const value of ['','0','-10']){
    await price.fill(value);
    await save.click();
    assert.equal(await ledger(),created);
    assert.equal(await price.inputValue(),value);
  }
  if(process.env.BIRGA_PHASE061E2_SCREENSHOTS)await page.screenshot({path:process.env.BIRGA_PHASE061E2_SCREENSHOTS+'/kassa-tahriri.png'});
  await modal.locator('[name=qty]').fill('1,13');
  await price.fill('2550');
  assert.equal(await modal.locator('[name=total]').inputValue(),'2 882');
  await page.evaluate(()=>window.qaUnknown());
  assert.match(await modal.locator('[data-voice-people]').innerText(),/Bex/);
  assert.equal(await modal.locator('.pcheck:checked').count(),1);
  await save.click();
  assert.equal(await page.evaluate(()=>window.qaSaved),undefined);
  if(process.env.BIRGA_PHASE061E2_SCREENSHOTS)await page.screenshot({path:process.env.BIRGA_PHASE061E2_SCREENSHOTS+'/ovoz-noaniq-ism.png'});
  console.log('PASS — paste, equals, Done, blur, save, linked stock and unmatched voice member');
}finally{await browser.close();}
