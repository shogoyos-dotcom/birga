import assert from 'node:assert/strict';
import {chromium} from './browser.mjs';

const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:900},serviceWorkers:'block'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await page.route('**/config.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.openQaCash=function(){
        var group={id:'qa',name:'QA Ombor',currency:'UZS',members:[{user_id:'qa-owner',role:'owner'}],
          items:[{id:'item',name:'15×15',unit:'dona'}],stock:[{id:'qa-move',itemId:'item',qty:2,price:500000,date:'2026-01-01'}]};
        BE.list=table=>{
          const query={eq:()=>query,order:()=>query,
            maybeSingle:async()=>({data:{id:'qa-move',reversed_by:null}}),
            range:async()=>({data:[{id:'payment',amount:window.qaPaid?1000000:400000}]})};
          return query;
        };
        state.groups=[group];SB_UID='qa-owner';onlineNow=()=>true;
        window.tryQaMove=(paid,id)=>cashRequest(group.id,'move',{p_group:group.id,p_paid:paid},'p_move',id);
        BE.rpc=async function(fn,args){
          if((fn==='group_cash_page'||fn==='group_cash_summary')){
            var paid=window.qaPaid?1000000:400000;
            return {data:{balances:{UZS:-paid},count:1,moves:[{id:'qa-move',kind:'purchase',currency:'UZS',paid,total:1000000,created_at:'2026-01-01'}]}};
          }
          if(fn==='group_cash_create_move'){
            window.moveAttempts=(window.moveAttempts||[]).concat([args]);
            if(window.moveAttempts.length===1)return {error:{code:'network'}};
            return {data:args.p_move};
          }
          window.cashAttempts=(window.cashAttempts||[]).concat([args]);
          if(window.cashAttempts.length===1)return {error:{code:'network'}};
          window.qaPaid=true;
          return {data:args.p_payment};
        };
        openGroupCash(group.id);
      };
      function nativeInit(){`);
    await route.fulfill({response,body});
  });
  await page.goto(base);
  await page.waitForFunction(()=>window.openQaCash);
  const before=await page.evaluate(()=>localStorage.getItem('birga_v1'));
  await page.evaluate(()=>window.openQaCash());
  const panel=page.locator('#group-cash-panel');
  await panel.getByText('Qarz qoldig‘i 600 000 UZS',{exact:true}).waitFor();
  assert.equal(await panel.getByText('-400 000',{exact:true}).count(),1);
  if(process.env.BIRGA_SMART_SCREENSHOTS)await page.screenshot({path:process.env.BIRGA_SMART_SCREENSHOTS+'/guruh-kassasi.png'});
  await panel.locator('input:visible').fill('600000');
  await panel.getByRole('button',{name:'To‘lovni tasdiqlash'}).click();
  await panel.getByText('Saqlash tasdiqlanmadi. Shu qoralamani qayta yuborish mumkin.').waitFor();
  await page.evaluate(()=>window.openQaCash());
  await panel.locator('input:visible').fill('600000');
  await panel.getByRole('button',{name:'To‘lovni tasdiqlash'}).click();
  await panel.getByText('-1 000 000',{exact:true}).waitFor();
  const attempts=await page.evaluate(()=>window.cashAttempts);
  assert.deepEqual(attempts[0],attempts[1]);
  assert.equal(await page.evaluate(()=>localStorage.getItem('birga_v1')),before);
  assert.equal(await page.evaluate(()=>window.tryQaMove(400000,'purchase-a').catch(()=>false)),false);
  await page.evaluate(()=>window.tryQaMove(300000,'purchase-b'));
  await page.evaluate(()=>window.openQaCash());
  await panel.getByRole('button',{name:/Qoralamani qayta tekshirish.*400 000/}).click();
  await panel.getByRole('button',{name:/Qoralamani qayta tekshirish/}).waitFor({state:'hidden'});
  const moves=await page.evaluate(()=>window.moveAttempts);
  assert.deepEqual(moves.map(move=>move.p_paid),[400000,300000,400000]);
  assert.equal(moves[0].p_move,moves[2].p_move);
  assert.notEqual(moves[0].p_move,moves[1].p_move);
  console.log('PASS — cash UI, existing debt, durable payment retry and unchanged personal state');
}finally{await browser.close();}
