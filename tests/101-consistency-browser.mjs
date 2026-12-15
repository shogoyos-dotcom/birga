import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,waitForInputValue} from './browser.mjs';
const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const dir=process.env.BIRGA_PHASE061E4_SCREENSHOTS;
const browser=await chromium.launch();
try{
  const context=await browser.newContext({viewport:{width:390,height:930},serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await context.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  let count=201,paid=0,drop=false,failCheck=false;
  const ids=new Set();
  let others=[];
  function seed(n){
    count=n;
    others=Array.from({length:n-1},(_,i)=>({id:'other-'+i,kind:'purchase',currency:'UZS',
      paid:0,total:1,debt:0,reversed_by:'archived',created_at:'2026-01-02'}));
  }
  seed(count);
  await context.route('**/qa-cash',async r=>{
    const {fn,args}=r.request().postDataJSON();
    if(fn==='group_cash_post_payment'){
      if(!ids.has(args.p_payment)){ids.add(args.p_payment);paid+=args.p_amount;}
      if(drop){drop=false;await r.abort();return;}
      await r.fulfill({json:{data:args.p_payment}});return;
    }
    const move={id:'move',group_id:'qa',kind:'purchase',currency:'UZS',paid,total:600000,debt:600000-paid,created_at:'2026-01-01'};
    if(fn==='lookup'){
      assert.equal(args.p_group,'qa');assert.equal(args.p_move,'move');
      if(failCheck){failCheck=false;await r.abort();return;}
      await r.fulfill({json:{data:move}});return;
    }
    const moves=args.p_open_only?[move]:[...others,move].slice(args.p_offset,args.p_offset+200);
    await r.fulfill({json:{data:{balances:{UZS:-paid},count:args.p_open_only?1:count,moves}}});
  });
  await context.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.qaE4=(view,option)=>{
        const members=['Ali','Bek'].map((name,i)=>({id:'qa'+i,name,user_id:'qa'+i,role:'owner'}));
        state.groups=[{id:'qa',name:'QA',currency:'UZS',members,expenses:[],items:[],stock:[]}];
        SB_UID='qa0';onlineNow=()=>!window.offline;
        BE.rpc=(fn,args)=>fetch('/qa-cash',{method:'POST',body:JSON.stringify({fn,args})}).then(r=>r.json());
        BE.list=(table)=>{
          const filters={};
          const query={eq:(key,value)=>{filters[key]=value;return query;},
            maybeSingle:async()=>{
              if(table!=='group_cash_moves')throw Error('unexpected table');
              return BE.rpc('lookup',{p_group:filters.group_id,p_move:filters.id});
            },
            order:()=>query,range:async()=>{
              if(table!=='group_cash_payments')throw Error('unexpected table');
              const response=await BE.rpc('lookup',{p_group:filters.group_id,p_move:filters.move_id});
              return {data:response.data.paid?[{id:'payment',amount:response.data.paid}]:[]};
            }};
          return query;
        };
        saveExpenseTo=(_group,_old,data)=>{window.qaSaved=data;};
        nat=name=>name==='Voice'?{availability:async()=>({local:true}),record:async()=>window.qaWords?.length
          ?{text:window.qaWords.shift()}:new Promise(()=>{}),cancel:async()=>{}}:null;
        if(view==='cash')openGroupCash('qa',option.offset,option.filter);
        else if(view==='voice')openExpenseModal('qa');
        else {
          closeModal();
          const buy={id:'a',itemId:'item',type:'in',qty:1,price:10000,date:'2026-01-01',createdAt:'2026-01-01T08:00:00Z'};
          const sale={...buy,id:'b',type:'out',price:15000,createdAt:'2026-01-01T09:00:00Z'};
          const back={...buy,id:'c',cashReverses:'b',price:15000,createdAt:'2026-01-01T10:00:00Z'};
          const items=[{id:'item',name:'QA tovar',unit:'dona'}],stock=option.refund?[back,sale,buy]:[sale,buy];
          if(option.group)Object.assign(state.groups[0],{items,stock});
          else{state.items=items;state.stock=stock;}
          omborScope=()=>option.group?'qa':'local';
          state.settings.repPeriod=option.period||'month';
          preferredTheme=view==='home'?'':'emerald';
          go(view,{ym:'2026-01',rt:'stock',id:'item',d:'2026-01-01'});
        }
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  const a=await context.newPage(),b=await context.newPage();
  const loaded=async page=>{await page.goto(base);await page.waitForFunction(()=>window.qaE4);};
  await Promise.all([loaded(a),loaded(b)]);
  const open=(page,view,options={})=>page.evaluate(([v,o])=>window.qaE4(v,o),[view,options]);
  const hash=async()=>createHash('sha256').update(await a.evaluate(()=>localStorage.getItem('birga_v1')||'')).digest('hex');
  const before=await hash();
  const capture=async(target,name)=>{await target.waitFor({state:'visible'});if(dir)await target.screenshot({path:dir+'/'+name+'.png'});};
  if(dir)await mkdir(dir,{recursive:true});
  const run=async(name,test)=>{try{await test();console.log('PASS',name);}catch(e){console.error('FAIL',name,e.stack);process.exitCode=1;}};
  await run('offline-draft-outside-page',async()=>{
    for(const n of [201,401,1001]){
      seed(n);paid=0;ids.clear();
      await a.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('birga_cash_'))localStorage.removeItem(k);window.offline=true;});
      await open(a,'cash',{offset:n-1});
      await a.getByRole('textbox',{name:'Haqiqiy to‘lov'}).fill('200000');
      await a.getByRole('button',{name:'To‘lovni tasdiqlash'}).click();
      await a.getByText(/Saqlash tasdiqlanmadi/).waitFor();
      const draft=await a.evaluate(()=>JSON.parse(localStorage.getItem('birga_cash_pending_v1:qa0:qa:payment:move:paid:0')).id);
      if(n===201){
        const status=a.getByText(/Internet yo‘q.*Saqlash tasdiqlanmadi/);
        assert.equal(await a.getByRole('textbox',{name:'Haqiqiy to‘lov'}).inputValue(),'200 000');
        await capture(status.locator('../..'),'oflayn-qoralama');
      }
      await a.reload();await a.waitForFunction(()=>window.qaE4);
      await open(a,'cash');
      const retry=p=>p.getByRole('button',{name:/Qoralamani qayta tekshirish.*200 000/});

      if(n===401){failCheck=true;await retry(a).click();await a.getByRole('button',{name:/Saqlash tasdiqlanmadi/}).waitFor();await open(a,'cash');}
      if(n===1001){drop=true;await retry(a).click();await a.getByRole('button',{name:/Saqlash tasdiqlanmadi/}).waitFor();await open(a,'cash');}
      await open(b,'cash',{filter:true});
      await retry(b).waitFor();
      if(n===401)await Promise.all([retry(a).click(),retry(b).click()]);
      else{
        await retry(a).click();
        await retry(a).waitFor({state:'hidden'});
        assert.deepEqual([...ids],[draft]);
        await retry(b).click();
      }
      await Promise.all([retry(a).waitFor({state:'hidden'}),retry(b).waitFor({state:'hidden'})]);
      assert.deepEqual([...ids],[draft]);assert.equal(paid,200000);
      await open(b,'cash',{filter:true});
      const debt=b.getByText('Qarz qoldig‘i 400 000 UZS',{exact:true});
      if(n===201)await capture(debt.locator('..'),'qarz-400000');
    }
  });
  await run('stale-draft-notice',async()=>{
    paid=0;
    await open(a,'cash',{filter:true});
    await a.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('birga_cash_'))localStorage.removeItem(k);window.offline=true;});
    await a.getByRole('textbox',{name:'Haqiqiy to‘lov'}).fill('200000');
    await a.getByRole('button',{name:'To‘lovni tasdiqlash'}).click();
    await a.getByText(/Saqlash tasdiqlanmadi/).waitFor();
    await a.evaluate(()=>{window.offline=false;});
    paid=100000;
    await open(a,'cash');
    const beforeIds=ids.size;
    await a.getByRole('button',{name:/Qoralamani qayta tekshirish.*200 000/}).click();
    await a.getByText(/Kassa holati o‘zgardi/).waitFor();
    assert.equal(ids.size,beforeIds);
  });
  await run('fifo-and-reversal-screens',async()=>{
    for(const group of [false,true]){
      await open(a,'ombor',{group});
      await a.locator('#modal').waitFor({state:'hidden'});
      const value=a.locator('#screen .kv').filter({hasText:'Ombor qiymati'});
      const profit=a.locator('#screen .kv').filter({hasText:'Foyda (FIFO)'});
      const sales=a.locator('#screen .kv').filter({hasText:'Sotuv (rasxod)'});
      assert.match(await value.innerText(),/0 so.m/);
      assert.match(await profit.innerText(),/5 000/);
      if(group)await capture(profit.locator('..'),'fifo-foyda');
      await open(a,'ombor',{group,refund:true});
      assert.match(await sales.innerText(),/0 so.m/);
      assert.match(await value.innerText(),/10 000/);
      assert.match(await profit.innerText(),/0 so.m/);
      if(group)await capture(value.locator('..'),'ombor-qiymati');
      await open(a,'moves',{group,refund:true});
      await a.getByText('Xaridordan qaytish',{exact:false}).first().waitFor({timeout:3000});
      assert.match(await sales.innerText(),/0 so.m/);
      if(group)await capture(a.locator('#screen'),'bekor-qilingan-sotuv');
      await open(a,'item',{group,refund:true});
      assert.match(await a.locator('#screen .kv').filter({hasText:'Sotuv summasi'}).innerText(),/0 so.m/);
      for(const period of ['month','year']){
        await open(a,'reports',{group,refund:true,period});
        const net=a.locator('#screen .kv').filter({hasText:'Tovar chiqimi (sotuv)'});
        assert.match(await net.innerText(),/0 so.m/);
      }
      await open(a,'day',{group,refund:true});
      assert.match(await a.getByText('Sotuv',{exact:true}).locator('..').innerText(),/0 so.m/);
      await open(a,'home',{group,refund:true});
      assert.match(await a.getByRole('button',{name:/Bu oy sotuv/}).innerText(),/0 so.m/);
    }
  });
  await run('voice-apostrophe-screens',async()=>{
    for(const payerName of ['Bex','Bek']){
      await open(a,'voice');
      await a.evaluate(name=>{window.qaSaved=null;window.qaWords=["Chiqim 150 ming, To'lovchi "+name+', Qatnashchilar Ali, Bek'];},payerName);
      const payer=a.locator('#modal [name=paidBy]');
      await a.locator('.inline-voice [data-vfield=start]').click();
      await waitForInputValue(payer,payerName==='Bex'?'':'qa1',3000);
      if(payerName==='Bex'){
        const warning=a.locator('[data-voice-payer]');
        assert.match(await warning.innerText(),/Bex/);
        await a.locator('#modal button[type=submit]').click();
        assert.equal(await a.evaluate(()=>window.qaSaved),null);
        await capture(warning.locator('..'),'nomalum-tolovchi');
      }else{
        const split=a.locator('#splitbox');
        assert.equal(await split.locator('.pcheck:checked').count(),2);
        assert.match(await split.innerText(),/75 000/);
        await capture(split,'ovozli-taqsimot');
        await a.locator('#modal button[type=submit]').click();
        assert.deepEqual(await a.evaluate(()=>[window.qaSaved?.paidBy,window.qaSaved?.splits.map(x=>x.share)]),['qa1',[75000,75000]]);
      }
    }
  });
  assert.equal(await hash(),before);
}finally{await browser.close();}
