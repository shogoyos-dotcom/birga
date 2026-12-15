import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';

const base=process.env.BIRGA_URL||'http://127.0.0.1:8099', media=process.env.BIRGA_BUSINESS_SCREENSHOTS;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:940},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('birga_appearance_v1',JSON.stringify({theme:'emerald',motion:false})));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      const move=(id,itemId,type,qty,price,date,txId=null)=>({id,itemId,type,qty,price,date,txId});
      window.bizTest={
        setup(){
          SB_UID='fixture-user'; state.currency='UZS'; state.settings.lang='uz'; state.budget={monthly:500};
          today=()=> '2026-12-08';
          state.isSample=false;
          state.accounts=[{id:'wallet',name:'Kassa',opening:1000}];
          state.categories=[{id:'rent',name:'Ijara',type:'expense'},{id:'c_sotuv',name:'Savdo tushumi',type:'income'}];
          state.transactions=[
            {id:'expense',type:'expense',amount:10,date:'2026-12-08',accountId:'wallet',categoryId:'rent',note:'Servis'},
            {id:'weekly-a',type:'expense',amount:20,date:'2026-11-07',accountId:'wallet',categoryId:'rent',note:'Yetkazma'},
            {id:'weekly-b',type:'expense',amount:20,date:'2026-11-14',accountId:'wallet',categoryId:'rent',note:'Yetkazma'},
            {id:'weekly-c',type:'expense',amount:20,date:'2026-11-21',accountId:'wallet',categoryId:'rent',note:'Yetkazma'},
            {id:'sale-tx',type:'income',amount:96,date:'2026-12-03',accountId:'wallet',categoryId:'c_sotuv'}
          ];
          state.items=[{id:'first',name:'Chiroq',unit:'dona',min:10},{id:'zero',name:'Kabel',unit:'dona',min:1},
            {id:'idle',name:'Tosh',unit:'dona'},{id:'forecast',name:'Qalam',unit:'dona',min:2}];
          state.stock=[move('a','first','in',10,5,'2026-10-02'),move('b','first','in',10,8,'2026-12-01'),
            move('ordinary','first','out',5,20,'2026-12-02'),move('sale','first','out',8,12,'2026-12-03','sale-tx'),
            move('back','first','in',2,6.125,'2026-12-04'),
            move('z-buy','zero','in',1,7,'2026-11-01'),move('z-sale','zero','out',1,4,'2026-12-07'),
            move('i-buy','idle','in',2,3,'2026-08-04'),move('f-buy','forecast','in',50,1,'2026-11-04')];
          for(const [index,date] of ['2026-11-10','2026-11-17','2026-11-24','2026-12-01','2026-12-08'].entries()){
            const id='f-sale-'+index;
            state.stock.push(move(id,'forecast','out',5,2,date,id));
            state.transactions.push({id,type:'income',amount:10,date,accountId:'wallet',categoryId:'c_sotuv'});
          }
          state.groups=[{id:'group',name:'Sinov ombori',currency:'USD',members:[{id:'a',name:'Aziza',user_id:SB_UID,role:'viewer',can_stock:true}],
            expenses:[],settlements:[],items:[{id:'foreign',name:'Xorijiy tovar'}],stock:[move('g-in','foreign','in',4,9,'2026-12-01')]}];
          go('reports');
        },
        report(args){return BUSINESS_ASSISTANT.report(...args);},
        markOperating(){SMART_TOOLS.update(data=>{data.operating={expense:JSON.stringify(['2026-12-08',10,'rent','wallet'])};});},
        answer(q,report){return BUSINESS_ASSISTANT.answer(q,report);},
        finance(args){return FINANCE_ASSISTANT.answer(...args);},
        labels(){
          const mark=(id,kind,of)=>{
            const m=state.stock.find(m=>m.id===id);
            return {kind,of,signature:JSON.stringify([m.itemId,m.type,m.date,m.qty,m.price])};
          };
          return {ordinary:mark('ordinary','ordinary'),back:mark('back','return','sale'),'z-sale':mark('z-sale','sale')};
        },
        hash:()=>new Promise(resolve=>sha256Hex(canonJson(stateForDisk()),resolve)),
        permissions(allowed){state.groups[0].members[0].can_stock=allowed;render();},
        offline(){onlineNow=()=>false;},
        switchAccount(){applySession({user:{id:'another-fixture'}});},
        measure(count){
          const initial=state.stock;
          try{
            state.stock=Array.from({length:count},(_,i)=>move('bench'+i,'first',i%2?'out':'in',1,2,'2026-12-08'));
            const start=performance.now();
            const result=BUSINESS_ASSISTANT.report('local',{from:'2026-12-01',to:today()},today(),7,30,{});
            return {elapsed:performance.now()-start,count:result.unknown};
          }finally{state.stock=initial;}
        }
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await page.goto(base);
  await page.waitForFunction(()=>window.bizTest);
  await page.evaluate(()=>window.bizTest.setup());
  const hash=()=>page.evaluate(()=>window.bizTest.hash());
  const baseline=await hash();
  assert.match(baseline,/^[a-f0-9]{64}$/);
  const range={from:'2026-12-01',to:'2026-12-08'}, day='2026-12-08';
  const report=(scope='local',period=range,horizon=7,tags={})=>page.evaluate(args=>window.bizTest.report(args),[scope,period,day,horizon,30,tags]);
  const unclassified=await report();
  assert.equal(unclassified.rows.find(row=>row.id==='first').sale,96);
  assert.equal(unclassified.unknown,2);
  assert.equal(unclassified.totals.operating,null);
  await page.evaluate(()=>window.bizTest.markOperating());
  const tags=await page.evaluate(()=>window.bizTest.labels());
  const confirmed=await report('local',range,7,tags);
  const lamp=confirmed.rows.find(row=>row.id==='first');
  assert.deepEqual([lamp.qty,lamp.inbound,lamp.outbound,lamp.sold,lamp.returned],[9,12,13,8,2]);
  assert.deepEqual([lamp.sale,lamp.cogs,lamp.gross,lamp.stock],[72,36.75,35.25,68.25]);
  for(const question of ['Bu oy qancha foyda qildim?','Какая прибыль в этом месяце?','How much profit did I make this month?']){
    const answer=await page.evaluate(args=>window.bizTest.answer(...args),[question,confirmed]);
    assert.equal(answer.items[0][1],confirmed.totals.gross);
  }
  assert.equal(await page.evaluate(report=>window.bizTest.answer('Create a stock order now',report),confirmed),null);
  assert.equal(confirmed.totals.operating,10);
  assert.equal(confirmed.totals.net,confirmed.totals.gross-10);
  assert.ok(lamp.alerts.includes('Kam qoldiq'));
  assert.ok(confirmed.rows.find(row=>row.id==='zero').alerts.includes('Tugagan'));
  assert.ok(confirmed.rows.find(row=>row.id==='zero').alerts.includes('Tannarxdan arzon'));
  assert.ok(confirmed.rows.find(row=>row.id==='idle').alerts.includes('Uzoq vaqt sotilmagan'));
  assert.equal(lamp.forecast,null);
  assert.ok(Math.abs(lamp.margin-100*35.25/72)<1e-9);
  assert.ok(confirmed.rows.find(row=>row.id==='first').turnover>0);
  const projections=[];
  for(const length of [7,14,30]){
    const result=await report('local',{from:'2026-11-01',to:day},length,tags);
    projections.push(result.rows.find(row=>row.id==='forecast').forecast.projected);
  }
  assert.ok(projections[0]>0&&projections[2]>projections[1]&&projections[1]>projections[0]);
  const group=await report('group');
  assert.deepEqual([group.currency,group.totals.stock,group.totals.net],['USD',36,null]);
  await page.evaluate(()=>window.bizTest.permissions(false));
  assert.equal((await report('group')).error,'permission');
  await page.evaluate(()=>{window.bizTest.permissions(true);window.bizTest.offline();});
  assert.equal((await report('group')).stale,true);
  const finance=(...args)=>page.evaluate(args=>window.bizTest.finance(args),args);
  assert.equal((await finance('Bu oy qancha sarfladim?','range','2026-11-01','2026-11-30',day)).items[0].value,60);
  assert.equal((await finance('Takroriy xarajatlar','range','2026-11-01','2026-11-30',day)).items[0].value,60);
  assert.equal((await finance('What is my balance','range','2026-11-01','2026-11-30',day)).current,true);
  await page.locator('[data-act=business-assistant]').click();
  await page.locator('.business-assistant').waitFor();
  await page.locator('.business-assistant input[name=onlyIdle]').check();
  assert.deepEqual(await page.locator('[data-biz-items] summary').allTextContents(),['Kabel · 0 dona','Tosh · 2 dona']);
  await page.locator('.business-assistant input[name=onlyIdle]').uncheck();
  await page.locator('.business-assistant summary').filter({hasText:'Harakatning tahliliy turi'}).click();
  await page.locator('[data-biz-move=ordinary]').selectOption('ordinary');
  await page.locator('[data-biz-move=back]').selectOption('return:sale');
  await page.locator('[data-biz-move=z-sale]').selectOption('sale');
  await page.locator('.business-assistant input[name=question]').fill('Bu oy qancha foyda qildim?');
  await page.locator('.business-assistant button[type=submit]').click();
  await page.locator('[data-biz-answer]').getByText('Yalpi foyda').waitFor();
  const width=await page.locator('[data-biz-board]').evaluate(board=>{
    const metric=board.querySelector('.kv strong').getBoundingClientRect();
    return {board:board.clientWidth,total:board.scrollWidth,amountRight:metric.right,viewport:innerWidth};
  });
  assert.ok(width.total<=width.board+1&&width.amountRight<=width.viewport,JSON.stringify(width));
  if(media){
    await mkdir(media,{recursive:true});
    await page.locator('[data-biz-board]').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(media,'biznes-dashboard.png')});
    await page.locator('[data-biz-answer]').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(media,'biznes-javob.png')});
  }
  for(const count of [50000,100000]){
    const result=await page.evaluate(count=>window.bizTest.measure(count),count);
    assert.equal(result.count,count/2);
    assert.ok(result.elapsed<5000,`${count} entries took ${result.elapsed}ms`);
    console.log(`${count} stock moves: ${result.elapsed.toFixed(1)} ms`);
  }
  assert.equal(await hash(),baseline);
  await page.locator('.business-assistant select[name=scope]').selectOption('group');
  await page.locator('[data-biz-board]').getByText('Sinov ombori · USD').waitFor();
  await page.evaluate(()=>window.bizTest.permissions(false));
  await page.locator('.business-assistant').waitFor({state:'hidden'});
  await page.evaluate(()=>window.bizTest.permissions(true));
  await page.locator('[data-act=business-assistant]').click();
  await page.evaluate(()=>window.bizTest.switchAccount());
  await page.locator('.business-assistant').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('PASS — confirmed sales, FIFO cost, returns, alerts, forecast, permissions, offline and financial SHA-256');
}finally{await browser.close();}
