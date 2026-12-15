import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from './browser.mjs';

const base=new URL(process.env.BIRGA_URL || 'http://127.0.0.1:8099');
const baseline=process.env.ALLWALLET_ENT_TIME_BASELINE;
const minute=60000, hour=60*minute, day=24*hour;
const epoch=Date.UTC(2026,10,4,10);
const iso=ms=>new Date(ms).toISOString();
const financial={
  version:1,currency:'UZS',me:{id:'me',name:'Synthetic QA'},
  accounts:[{id:'cash',name:'Naqd',opening:4000}],
  transactions:[{id:'qa-in',accountId:'cash',type:'income',amount:2500,date:'2026-11-04'}],
  categories:[],groups:[],items:[{id:'qa-item',name:'Label',unit:'dona'}],
  stock:[{id:'qa-stock',itemId:'qa-item',type:'in',qty:2.5,price:400,date:'2026-11-04'}],
  budget:{monthly:0},settings:{theme:'dark'},entryTx:{},
};
const browser=await chromium.launch();
const context=await browser.newContext({serviceWorkers:'block'});
async function waitUntil(read,description){
  const deadline=Date.now()+5000;
  do{
    if(await read())return;
    await delay(25);
  }while(Date.now()<deadline);
  assert.fail(description);
}
try{
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!==base.origin)return r.abort();
    if(url.pathname==='/config.js')return r.fulfill({body:'',contentType:'application/javascript'});
    return r.continue();
  });
  await context.addInitScript(({epoch,financial})=>{
    const wall=Number(sessionStorage.getItem('qa-ent-wall') ?? epoch);
    window.qaTime={wall,mono:10000};
    Date.now=()=>window.qaTime.wall;
    Object.defineProperty(performance,'now',{value:()=>window.qaTime.mono});
    if(!sessionStorage.getItem('qa-ent-initialized')){
      localStorage.setItem('birga_v1',JSON.stringify(financial));
      localStorage.setItem('birga_appearance_v1',JSON.stringify({theme:'mint',motion:false}));
      sessionStorage.setItem('qa-ent-initialized','1');
    }
  },{epoch,financial});
  await context.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const original=baseline?await readFile(baseline,'utf8'):await response.text();
    const marker='function appStart(){';
    assert.ok(original.includes(marker));
    const body=original.replace(marker,`
      var qaOnline=false, qaRow=null, qaHeld=[], qaRequests=0, qaRenderReady=false;
      window.entQA={
        ready:()=>qaRenderReady,
        use:(uid,online=false)=>{
          SB_UID=uid;
          qaOnline=online;
          onlineNow=()=>qaOnline;
          BE.live=()=>true;
          BE.hasRpc=()=>true;
          BE.rpc=fn=>{
            if(fn!=='sub_state')return Promise.resolve({data:[]});
            qaRequests++;
            const row=qaRow;
            if(row==='hold')return new Promise(resolve=>qaHeld.push(resolve));
            return Promise.resolve(row?{data:[row]}:{error:{message:'Unavailable'}});
          };
          retrySession=()=>{};
          loadGroups=()=>{};
          ENT.load(uid); render();
        },
        time:(wall,mono)=>{
          if(wall!==null){qaTime.wall=wall;sessionStorage.setItem('qa-ent-wall',String(wall));}
          if(mono!==null)qaTime.mono=mono;
        },
        refresh:(row)=>{
          qaRow=row;
          return new Promise(resolve=>ENT.refresh(ok=>{render();resolve(ok);}));
        },
        finish:(row)=>qaHeld.shift()({data:[row]}),
        network:(on,row)=>{
          qaOnline=on;qaRow=row;
          dispatchEvent(new Event(on?'online':'offline'));
        },
        plans:()=>go('plans'),
        settings:()=>go('settings'),
        render:()=>render(),
        snapshot:()=>({
          paid:ENT.paidTier(),remaining:ENT.paidRemaining(),tier:ENT.tier(),
          trial:ENT.trial().active,server:ENT.srvNow(),stale:ENT.stale(),issue:ENT.clockIssue?.(),
          theme:document.documentElement.dataset.glass,requests:qaRequests,
        }),
      };
      function appStart(){qaRenderReady=true;`);
    await r.fulfill({response,body});
  });
  const page=await context.newPage();
  const open=async()=>{
    await page.goto(base.href);
    await waitUntil(()=>page.evaluate(()=>window.entQA?.ready()),'QA app did not start');
  };
  const use=(uid='qa-a',online=false)=>page.evaluate(([u,o])=>entQA.use(u,o),[uid,online]);
  const time=(wall=null,mono=null)=>page.evaluate(([w,m])=>entQA.time(w,m),[wall,mono]);
  const snapshot=()=>page.evaluate(()=>entQA.snapshot());
  const refresh=row=>page.evaluate(row=>entQA.refresh(row),row);
  const paint=()=>page.evaluate(()=>entQA.render());
  const row=(fields={})=>({now:iso(epoch),tier:'premium',state:'active',verified:true,paid_until:iso(epoch+30*day),...fields});
  const seed=async(fields={},uid='qa-a')=>{
    await time(epoch,10000);
    await use(uid,true);
    assert.equal(await refresh(row(fields)),true);
  };
  const fingerprint=async()=>{
    const original=await page.evaluate(()=>localStorage.getItem('birga_v1'));
    return createHash('sha256').update(original).digest('hex');
  };
  let checks=0;
  const pass=label=>{checks++;console.log('PASS',label);};
  await open();
  const before=await fingerprint();
  assert.equal(before,createHash('sha256').update(JSON.stringify(financial)).digest('hex'));

  await seed({paid_until:iso(epoch+120*minute)});
  await time(epoch+90*minute,10000);
  await paint();
  await open();
  await use();
  assert.equal((await snapshot()).remaining,30*minute);
  await time(epoch+90*minute-1000,10000+31*minute);
  await paint();
  let result=await snapshot();
  assert.deepEqual([result.paid,result.remaining,result.theme],['free',0,'emerald'],
    '90 minutes cached plus 31 new monotonic minutes must end a 120-minute subscription');
  pass('cached 90 minutes + monotonic 31 minutes');
  if(!baseline){
    for(const tier of ['premium','business']){
      await seed({tier});
      assert.equal((await snapshot()).paid,tier);
      pass(tier);
    }
    for(const state of ['free','pending','hold','paused','expired','refunded','revoked','trial']){
      await seed({state});
      result=await snapshot();
      assert.deepEqual([result.paid,result.remaining,result.theme],['free',0,'emerald']);
      pass(state);
    }
    for(const state of ['grace','cancelled']){
      await seed({state});
      assert.equal((await snapshot()).paid,'premium');
      pass(state);
    }
    await seed({verified:'true'});
    assert.equal((await snapshot()).remaining,0);
    pass('verified must be boolean true');
    await seed({state:'trial',tier:'free',verified:false,trial_tier:'business',trial_ends_at:iso(epoch+day)});
    result=await snapshot();
    assert.deepEqual([result.paid,result.tier,result.trial,result.theme],['free','business',true,'emerald']);
    pass('trial benefits exclude themes');
    await seed();
    const cdp=await context.newCDPSession(page);
    await cdp.send('Emulation.setTimezoneOverride',{timezoneId:'Asia/Tashkent'});
    assert.equal((await snapshot()).paid,'premium');
    await cdp.detach();
    pass('timezone changes preserve the server epoch');

    await seed();
    await time(epoch-hour,11000); await paint();
    assert.equal((await snapshot()).issue,true);
    assert.equal((await snapshot()).remaining,0);
    pass('wall clock rollback');
    await time(epoch,12000); await paint();
    assert.equal((await snapshot()).paid,'free');
    await open(); await use();
    assert.equal((await snapshot()).paid,'free');
    pass('restored clock and restart require confirmation');
    await page.evaluate(()=>entQA.plans());
    await page.getByText('Obunani tekshirish uchun internetga ulaning.',{exact:true}).waitFor();
    await page.evaluate(()=>entQA.network(true,null));
    await waitUntil(async()=>(await snapshot()).requests===1,'Reconnect did not request subscription state');
    assert.equal((await snapshot()).paid,'free');
    pass('network return with failed server reply');
    await page.evaluate(r=>entQA.network(true,r),row());
    await waitUntil(async()=>(await snapshot()).paid==='premium','Server confirmation did not restore Premium');
    assert.equal((await snapshot()).theme,'mint');
    pass('server reconfirmation restores saved theme');

    await seed();
    await time(epoch+6*day+23*hour,11000); await paint();
    result=await snapshot();
    assert.equal(result.remaining,hour);
    await open(); await use();
    assert.equal((await snapshot()).remaining,hour);
    await open(); await use();
    assert.equal((await snapshot()).remaining,hour);
    pass('6 days 23 hours and repeated offline restarts');
    await time(epoch+7*day,10000);
    assert.equal((await snapshot()).remaining,0);
    pass('exactly seven days');
    await time(epoch+8*day,10000);
    assert.equal((await snapshot()).paid,'free');
    pass('eight days');
    await time(epoch,11000);
    assert.equal((await snapshot()).paid,'free');
    pass('forward wall change then restoration');

    await seed({paid_until:iso(epoch+30*minute)});
    await time(epoch+31*minute,10000);
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    assert.equal((await snapshot()).theme,'emerald');
    assert.equal((await snapshot()).remaining,0);
    pass('sleep and visibility recheck expire paid period before seven days');
    await seed({paid_until:iso(epoch+200)});
    await page.evaluate(()=>entQA.settings());
    await page.locator('[data-act=glass-preview][data-v=gold]').click();
    await time(epoch+201,10201);
    await page.locator('html[data-glass="emerald"]').waitFor({state:'attached'});
    await page.locator('#modal [data-act=glass-apply]').getByText('Tariflar va obuna').waitFor();
    pass('timer locks an already open preview without input');

    await seed();
    await use(null);
    assert.equal((await snapshot()).remaining,0);
    await use('qa-b');
    assert.equal((await snapshot()).paid,'free');
    await use();
    assert.equal((await snapshot()).paid,'premium');
    pass('sign-out and per-UID cache isolation');
    for(const bad of ['{bad',JSON.stringify({v:3,uid:'qa-a',age:'1'})]){
      await page.evaluate(value=>localStorage.setItem('birga_ent_qa-a',value),bad);
      await use();
      assert.equal((await snapshot()).remaining,0);
      assert.equal((await snapshot()).issue,true);
    }
    await seed();
    await page.evaluate(()=>{
      const key='birga_ent_qa-a';
      const data=JSON.parse(localStorage.getItem(key));
      data.paidUntil=Number.MAX_SAFE_INTEGER;
      localStorage.setItem('birga_ent_qa-malformed',JSON.stringify({...data,uid:'qa-malformed'}));
    });
    await use('qa-malformed');
    assert.equal((await snapshot()).remaining,0);
    pass('broken and malformed caches');
    await seed();
    await use('qa-b',true);
    assert.equal(await refresh(row({now:'invalid'})),false);
    assert.equal(await refresh(row({now:1})),false);
    assert.equal(await refresh(row({now:'2026-02-30T00:00:00Z'})),false);
    assert.equal(await refresh(row({paid_until:'invalid'})),false);
    assert.equal(await refresh(row({uid:'qa-a'})),false);
    assert.equal((await snapshot()).remaining,0);
    pass('invalid timestamps and wrong owner');
    await seed();
    const count=(await snapshot()).requests;
    const delayed=page.evaluate(()=>entQA.refresh('hold'));
    await waitUntil(async()=>(await snapshot()).requests===count+1,'Delayed request did not start');
    await time(epoch+hour,10000+hour);
    await page.evaluate(r=>entQA.finish(r),row({paid_until:iso(epoch+30*minute)}));
    assert.equal(await delayed,true);
    assert.equal((await snapshot()).remaining,0);
    pass('late reply time is counted against expiry');
    await use('qa-a',true);
    const previousRequests=(await snapshot()).requests;
    const old=page.evaluate(()=>entQA.refresh('hold'));
    await waitUntil(async()=>(await snapshot()).requests===previousRequests+1,'Previous account request did not start');
    await use('qa-b',true);
    assert.equal(await refresh(row({tier:'free',state:'free',verified:false})),true);
    await page.evaluate(r=>entQA.finish(r),row({tier:'business'}));
    assert.equal(await old,false);
    assert.equal((await snapshot()).paid,'free');
    pass('late reply is discarded after account switch');
    assert.equal(await fingerprint(),before);
    assert.ok(checks>=25);
    pass('financial IDs, counts, amounts, stock and SHA-256 unchanged');
  }
}finally{
  await browser.close();
}
