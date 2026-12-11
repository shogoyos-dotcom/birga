import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,waitForInputValue} from './browser.mjs';

const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const dir=process.env.BIRGA_PHASE061E3_SCREENSHOTS;
const browser=await chromium.launch();
try{
  const context=await browser.newContext({viewport:{width:390,height:900},serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await context.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  const ids=new Set();
  let dropReply=false,paid=0;
  await context.route('**/qa-cash',async r=>{
    const {fn,args}=r.request().postDataJSON();
    if(fn==='group_cash_post_payment'){
      if(!ids.has(args.p_payment)){ids.add(args.p_payment);paid+=args.p_amount;}
      if(dropReply){dropReply=false;await r.abort();return;}
      await r.fulfill({json:{data:args.p_payment}});return;
    }
    await r.fulfill({json:{data:{balances:{UZS:-paid},count:1,moves:[
      {id:'move',kind:'purchase',currency:'UZS',paid,total:600000,created_at:'2026-01-01'}
    ]}}});
  });
  await context.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.qaOpen=(view,spoken)=>{
        const members=['Ali','Bek','Aziz'].map((name,i)=>({id:'qa'+i,name,user_id:'qa'+i,role:'owner'}));
        state.groups=[{id:'qa',name:'QA',currency:'UZS',members,expenses:[],items:[],stock:[]}];
        SB_UID='qa0';onlineNow=()=>!window.qaOffline;
        BE.rpc=(fn,args)=>fetch('/qa-cash',{method:'POST',body:JSON.stringify({fn,args})}).then(r=>r.json());
        saveExpenseTo=(_group,_existing,data)=>{window.qaSaved=data;};
        nat=name=>name==='Voice'?{availability:async()=>({local:true}),record:async()=>window.qaWord
          ?{text:window.qaWord.splice(0,1)[0]}:new Promise(()=>{}),cancel:async()=>{}}:null;
        BE.list=table=>{
          const query={eq:()=>query,order:()=>query,
            maybeSingle:async()=>({data:{id:'move',reversed_by:null}}),
            range:async()=>({data:[{id:'payment',amount:(await BE.rpc('group_cash_page',{p_group:'qa',p_offset:0,p_open_only:false})).data.moves[0].paid}]})};
          return query;
        };
        if(view==='cash')openGroupCash('qa');
        else if(view.startsWith('fifo')){
          const item={id:'item',name:'QA tovar',unit:'kg'};
          const moves=[
            {id:'in-a',itemId:'item',type:'in',qty:1.13,price:2550,date:'2026-01-01'},
            {id:'in-b',itemId:'item',type:'in',qty:1.13,price:2550,date:'2026-01-02'}
          ];
          if(spoken)moves.push({id:'out',itemId:'item',type:'out',qty:2.26,price:2550,date:'2026-02-01'});
          const group=state.groups[0];
          if(view==='fifo-group'){group.items=[item];group.stock=moves;}
          else{state.items=[item];state.stock=moves;}
          omborScope=()=>view==='fifo-group'?'qa':'local';
          go('ombor');
        }else openExpenseModal('qa',null,spoken?VOICE.parse(spoken,'group'):null);
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  const a=await context.newPage(),b=await context.newPage();
  const open=async(page,view,spoken)=>page.evaluate(([view,spoken])=>window.qaOpen(view,spoken),[view,spoken]);
  for(const page of [a,b]){await page.goto(base);await page.waitForFunction(()=>window.qaOpen);}
  const sha=async()=>createHash('sha256').update(await a.evaluate(()=>localStorage.getItem('birga_v1')||'')).digest('hex');
  const before=await sha();
  if(dir)await mkdir(dir,{recursive:true});
  const test=async(name,fn)=>{try{await fn();console.log('PASS',name);}catch(error){console.error('FAIL',name,error.message);process.exitCode=1;}};
  await test('legacy-stale-tab',async()=>{
    const id='00000000-0000-4000-8000-000000000123';
    await a.evaluate(id=>localStorage.setItem('birga_cash_pending_v1:qa0:qa:payment:move',
      JSON.stringify({id,signature:JSON.stringify({p_group:'qa',p_move:'move',p_amount:200000})})),id);
    await open(a,'cash');await open(b,'cash');
    const retry=page=>page.getByRole('button',{name:/Qoralamani qayta tekshirish.*200 000/});
    const pay=async(page,amount)=>{
      await page.getByRole('textbox',{name:'Haqiqiy to‘lov'}).fill(amount);
      await page.getByRole('button',{name:'To‘lovni tasdiqlash'}).click();
    };
    await b.getByText('Qarz qoldig‘i 600 000 UZS').waitFor();
    await a.evaluate(()=>{window.qaOffline=true;});await retry(a).click();
    await a.getByRole('button',{name:/Saqlash tasdiqlanmadi/}).waitFor();
    await a.reload();await a.waitForFunction(()=>window.qaOpen);await open(a,'cash');
    dropReply=true;await retry(a).click();
    await a.getByRole('button',{name:/Saqlash tasdiqlanmadi/}).waitFor();
    await open(a,'cash');await retry(a).click();
    await a.getByText('Qarz qoldig‘i 400 000 UZS').waitFor();
    await pay(b,'200000');
    await b.getByText(/Qarz qoldig‘i (200|400) 000 UZS/).waitFor();
    assert.deepEqual([...ids],[id]);
    assert.equal(paid,200000);
    if(dir)await b.screenshot({path:dir+'/kassa-400000.png'});
    await pay(b,'200000');
    await b.getByText('Qarz qoldig‘i 200 000 UZS').waitFor();
    assert.equal(ids.size,2);
  });
  await test('voice-comma-splits',async()=>{
    for(const [spoken,shares] of [['Ali va Bek',[75000,75000]],['Ali, Bek',[75000,75000]],
      ['Ali, Bek va Aziz',[50000,50000,50000]],['Ali, Bek, Aziz',[50000,50000,50000]]]){
      await open(a,'voice','Chiqim 150 ming\nTo‘lovchi Ali\nQatnashchilar '+spoken+'\nSana bugun');
      await a.locator('#modal button[type=submit]').click();
      assert.deepEqual(await a.evaluate(()=>window.qaSaved?.splits.map(row=>row.share)),shares);
    }
  });
  await test('voice-unknown-payer',async()=>{
    await open(a,'voice');
    await a.evaluate(()=>{window.qaSaved=null;window.qaWord=['To‘lovchi Bex'];});
    const payer=a.locator('#modal [name=paidBy]');
    assert.equal(await payer.inputValue(),'qa0');
    await a.locator('#modal [name=amount]').fill('150000');
    await a.locator('.inline-voice [data-vfield=start]').click();
    await waitForInputValue(payer,'',2500);
    await a.locator('[data-voice-payer]').getByText(/Bex/).waitFor();
    await a.locator('#modal button[type=submit]').click();
    assert.equal(await a.evaluate(()=>window.qaSaved),null);
    if(dir)await a.screenshot({path:dir+'/to-lovchini-aniqlash.png'});
    await payer.selectOption('qa1');
    await a.locator('#modal button[type=submit]').click();
    assert.equal(await a.evaluate(()=>window.qaSaved?.paidBy),'qa1');
    await open(a,'voice','Chiqim 150 ming\nTo‘lovchi Bex\nQatnashchilar Ali, Bek\nSana bugun');
    assert.equal(await payer.inputValue(),'');
    assert.match(await a.locator('[data-voice-payer]').innerText(),/Bex/);
  });
  await test('fifo-personal-and-group-reports',async()=>{
    for(const view of ['fifo-personal','fifo-group']){
      await open(a,view,false);
      const value=a.locator('#screen .kv').filter({hasText:'Ombor qiymati'});
      assert.match(await value.innerText(),/5 764/);
      await open(a,view,true);
      const profit=a.locator('#screen .kv').filter({hasText:'Foyda (FIFO)'});
      assert.match(await profit.innerText(),/[−-]1/);
    }
    if(dir)await a.screenshot({path:dir+'/fifo-foyda.png'});
  });
  assert.equal(await sha(),before);
}finally{await browser.close();}
