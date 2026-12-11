import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';

const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const media=process.env.BIRGA_TOOLS_SCREENSHOTS;
const b=await chromium.launch();
try{
  const p=await b.newPage({viewport:{width:390,height:940},serviceWorkers:'block',acceptDownloads:true});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.on('dialog',async dialog=>{errors.push(dialog.message());await dialog.dismiss();});
  await p.addInitScript(()=>{
    localStorage.setItem('birga_appearance_v1',JSON.stringify({theme:'emerald',motion:false}));
  });
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await p.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await p.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.toolsTest={
        setup(){
          SB_UID='fixture-user';today=()=> '2026-12-08';state.currency='UZS';state.settings.lang='uz';state.isSample=false;
          state.accounts=[{id:'wallet',name:'Kassa',opening:100}];
          state.categories=[{id:'fee',name:'Обслуживание',kind:'expense'}];
          state.transactions=[{id:'old',date:today(),type:'expense',categoryId:'fee',accountId:'wallet',note:'=2+2',amount:80}];
          state.budget={monthly:100};
          state.items=[{id:'lamp',name:'Chiroq',unit:'dona',min:2}];
          state.stock=[{id:'stock',itemId:'lamp',type:'in',qty:1,price:8,date:today()}];
          state.groups=[];
          SMART_TOOLS.update(data=>{
            data.limits={fee:100};
            data.reminders=[{id:'fixture',name:'Internet',due:today(),anchor:8,frequency:'monthly',categoryId:'fee',amount:20}];
          });
          go('reports');
        },
        debts:SMART_TOOLS.debts,
        advance:SMART_TOOLS.advance,
        level:SMART_TOOLS.level,
        budget:SMART_TOOLS.budget,
        print:PROFESSIONAL_EXPORT.report,
        csv:PROFESSIONAL_EXPORT.csv,
        labels:()=>SMART_TOOLS.read(),
        financial:()=>new Promise(resolve=>sha256Hex(canonJson(stateForDisk()),resolve)),
        transactions:()=>state.transactions.map(tx=>[tx.id,tx.amount]),
        purchaseFixture(){
          const stock=state.stock;
          const transactions=state.transactions;
          state.stock=[{id:'purchase',itemId:'lamp',type:'in',qty:13,price:6,date:'2026-11-01'}];
          state.transactions=transactions.slice();
          for(const [index,date] of ['2026-11-10','2026-11-24','2026-12-02'].entries()){
            const id='sale-'+index;
            state.stock.push({id,itemId:'lamp',txId:id,type:'out',qty:4,price:10,date});
            state.transactions.push({id,type:'income',categoryId:'c_sotuv',amount:40,date});
          }
          window.restorePurchase=()=>{state.stock=stock;state.transactions=transactions;};
        },
        native(){
          const old=nat;
          nat=function(name){
            if(name==='Camera')return {getPhoto:async()=>({base64String:'fixture'})};
            if(name==='Barcode')return {decode:async()=>({value:'00123456',format:'EAN_8'})};
            return old(name);
          };
        },
        notice(){
          window.scheduled=[];
          const old=nat;
          nat=function(name){
            if(name==='LocalNotifications')return {
              requestPermissions:async()=>({display:'granted'}),
              checkPermissions:async()=>({display:'granted'}),
              getPending:async()=>({notifications:[]}),
              cancel:async()=>{},
              schedule:async input=>{window.scheduled.push(...input.notifications);}
            };
            return old(name);
          };
        },
        bench(){
          const old=state.transactions;
          try{
            state.transactions=Array.from({length:100000},(_,id)=>({id:String(id),date:today(),type:'expense',amount:1,categoryId:'fee'}));
            const start=performance.now();
            const rows=PROFESSIONAL_EXPORT.report('cash','local',{from:today(),to:today()},'fee','UZS');
            return {total:rows.at(-2).at(-1),elapsed:performance.now()-start};
          }finally{state.transactions=old;}
        }
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await p.goto(base);
  await p.waitForFunction(()=>window.toolsTest);
  await p.evaluate(()=>window.toolsTest.setup());
  const q=()=>p.evaluate(()=>window.toolsTest.transactions());
  const before=await p.evaluate(()=>window.toolsTest.financial());
  const debt=await p.evaluate(()=>window.toolsTest.debts({a:-4,b:-3,c:-2,d:5,e:4}));
  assert.equal(debt.length,3);
  const balances={a:-4,b:-3,c:-2,d:5,e:4};
  for(const transfer of debt){balances[transfer.from]+=transfer.amount;balances[transfer.to]-=transfer.amount;}
  assert.deepEqual(Object.values(balances),[0,0,0,0,0]);
  assert.deepEqual(await p.evaluate(()=>window.toolsTest.debts({a:-1,b:1})),[{from:'a',to:'b',amount:1}]);
  assert.equal(await p.evaluate(()=>window.toolsTest.debts({a:-1,b:2})),null);
  assert.equal(await p.evaluate(()=>window.toolsTest.advance('2028-02-29','monthly',31)),'2028-03-31');
  assert.deepEqual(await p.evaluate(()=>[49,50,80,100].map(n=>window.toolsTest.level(n,100))),[0,50,80,100]);
  const menu=()=>p.locator('[data-act=smart-tools-menu]').click();
  const open=async action=>{await menu();await p.locator('[data-smart-tools] [data-act='+action+']').click();};
  const close=()=>p.locator('#modal .close-x').click();
  await open('smart-budget');
  await p.getByText('Haqiqiy xarajat',{exact:true}).waitFor();
  assert.equal(await p.locator('input[name=monthly]').inputValue(),'100');
  if(media){
    await mkdir(media,{recursive:true});
    await p.screenshot({path:join(media,'smart-budget.png')});
  }
  await close();
  await open('tool-reminders');
  await p.locator('[data-reminder=snooze]').click();
  assert.equal((await p.evaluate(()=>window.toolsTest.labels())).reminders[0].snooze,'2026-12-09');
  assert.deepEqual(await q(),[['old',80]]);
  await close();
  await open('tool-barcode');
  await p.evaluate(()=>window.toolsTest.native());
  await p.locator('[data-scan-camera]').click();
  await p.getByText('Tovar topilmadi.').waitFor();
  assert.equal(await p.locator('[name=barcode]').inputValue(),'00123456');
  await p.locator('[name=item]').selectOption('lamp');
  await p.locator('[data-scan-link]').click();
  await p.getByText('Tovar topildi.').waitFor();
  assert.deepEqual((await p.evaluate(()=>window.toolsTest.labels())).barcodes.local.lamp,['00123456']);
  if(media)await p.screenshot({path:join(media,'barcode.png')});
  await p.locator('[data-scan-result] button').first().click();
  await p.locator('#mitem').waitFor();
  await close();
  await open('operating-expenses');
  await p.locator('[data-op]').first().check();
  await close();
  await open('professional-export');
  const range={from:'2026-12-01',to:'2026-12-08'};
  const rows=await p.evaluate(range=>window.toolsTest.print('cash','local',range,'fee','UZS'),range);
  assert.deepEqual(rows.at(-2),['','Chiqim','','',80]);
  assert.match(await p.evaluate(()=>window.toolsTest.csv([['=2+2','\ttext','  +x','Русский','O‘zbek']])),/'=2\+2/);
  if(media)await p.screenshot({path:join(media,'hisobot-eksporti.png')});
  for(const format of ['CSV','XLSX','PDF']){
    await p.locator('[name=format]').selectOption(format);
    const [download]=await Promise.all([p.waitForEvent('download',{timeout:7000}).catch(async error=>{
      throw Error(format+' download failed: '+await p.locator('[data-export-preview]').innerText(),{cause:error});
    }),p.locator('.tools-form button[type=submit]').click()]);
    const bytes=await readFile(await download.path());
    if(format==='CSV')assert.match(bytes.toString('utf8'),/Обслуживание.+80/s);
    if(format==='XLSX'){assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.match(bytes.toString('utf8'),/<t xml:space="preserve">=2\+2<\/t>/);}
    if(format==='PDF'){
      assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');
      const xref=Number(bytes.toString('latin1').match(/startxref\n(\d+)\n%%EOF/)[1]);
      assert.equal(bytes.subarray(xref,xref+4).toString(),'xref');
    }
  }
  await close();
  await p.evaluate(()=>window.toolsTest.notice());
  await open('smart-notifications');
  await p.locator('[data-notice=payment]').check();
  await p.locator('.tools-form button[type=submit]').click();
  await p.waitForFunction(()=>window.scheduled.length);
  assert.match(await p.evaluate(()=>window.scheduled[0].body),/to‘lovlar/);
  assert.doesNotMatch(await p.evaluate(()=>window.scheduled[0].body),/Internet|20/);
  await close();
  await p.evaluate(()=>window.toolsTest.purchaseFixture());
  await open('smart-purchase');
  await p.locator('[data-purchase-rows]').getByText('Chiroq').waitFor();
  assert.match(await p.locator('[data-purchase-rows]').innerText(),/Tavsiya etilgan buyurtma/);
  await close();
  await p.evaluate(()=>window.restorePurchase());
  assert.equal(await p.evaluate(()=>window.toolsTest.financial()),before);
  await open('tool-reminders');
  await p.locator('[data-reminder=pay]').click();
  await p.locator('#tseg').waitFor();
  assert.deepEqual(await q(),[['old',80]]);
  await p.locator('#modal button[type=submit]').click();
  await p.locator('#modal').waitFor({state:'hidden'});
  await p.waitForFunction(()=>window.toolsTest.labels().reminders[0].due==='2027-01-08').catch(async error=>{
    const state=await p.evaluate(()=>[window.toolsTest.labels(),window.toolsTest.transactions()]);
    throw Error(JSON.stringify({state,errors}),{cause:error});
  });
  assert.equal((await q()).filter(row=>row[0].startsWith('payment-')).length,1);
  const perf=await p.evaluate(()=>window.toolsTest.bench());
  assert.equal(perf.total,100000);
  assert.ok(perf.elapsed<5000);
  assert.deepEqual(errors,[]);
  console.log(`PASS — debt, budgets, confirmed recurring payments, barcode, notifications, exports and SHA-256; 100000 rows in ${perf.elapsed.toFixed(1)} ms`);
}finally{await b.close();}
