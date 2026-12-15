// QA languages must drive real screens. Preview rows are checked separately by 88.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from './browser.mjs';
import {entries} from './upgrade-fixture.mjs';

const codes='uz ru en hi es pt-BR id ar ja tr fr ur bn vi de ko zh-CN it th fil'.split(' ');
const tabs={home:'Asosiy',tx:'Amaliyotlar',ombor:'Ombor',groups:'Guruhlar',reports:'Hisobotlar',profil:'Profil'};
const base=new URL(process.env.BIRGA_URL||'http://127.0.0.1:8099');
assert.equal(base.hostname,'127.0.0.1');
const injection='Kirim <img id="qa-inject" src=x onerror="window.injected=1"> & “Barchasi”';
const data=structuredClone(entries), s=data.birga_v1;
s.accounts[0].name='Kirim';
s.categories=[
  {id:'c_food',kind:'expense',name:'Oziq-ovqat'},
  {id:'qa-cat',kind:'expense',name:'Oziq-ovqat'},
  {id:'qa-in',kind:'income',name:injection}
];
s.transactions[0].note=injection;
s.items[0].name='Barchasi';
s.groups[0].name='Ombor';
s.groups[0].expenses[0].type='expense';
Object.assign(s.groups[0].members[0],{user_id:'qa',role:'owner'});
s.groups[0].members[1].name='Kirim';

function financeHash({settings,...records}){
  return createHash('sha256').update(JSON.stringify(records)).digest('hex');
}
const initialHash=financeHash(s);
const browser=await chromium.launch();
try{
  // Seed only once. A reload that loses any entry must fail, never silently re-seed.
  const page=await browser.newPage({
    serviceWorkers:'block',viewport:{width:390,height:830},
    storageState:{cookies:[],origins:[{origin:base.origin,localStorage:Object.entries(data).map(
      ([name,value])=>({name,value:JSON.stringify(value)})
    )}]}
  });
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==base.origin)return route.abort();
    if(url.pathname==='/config.js')return route.fulfill({contentType:'application/javascript',body:'window.ALLWALLET_QA_LANGUAGES=true;'});
    if(!/\/app\.[a-f0-9]+\.js$/.test(url.pathname))return route.continue();
    const response=await route.fetch();
    // Read the source catalog, never the result of calling tr() on expected text.
    // Only group operations use the fake user and the read-only cash response.
    const body=(await response.text()).replace('function nativeInit(){',`
      window.flowQA={
        catalog(code){
          if(code==='uz'||code==='ru'||code==='en')return Object.fromEntries(Object.entries(I18N).map(([k,v])=>[k,code==='uz'?k:v[code==='ru'?0:1]]));
          return readyLanguages.get(code);
        },
        modalClose:closeModal,
        current(){return state;},
        async readCopy(raw){
          const bk=readBackup(raw);
          const canonical=canonJson(bk.data);
          return {...bk,canonical,computed:await new Promise(resolve=>sha256Hex(canonical,resolve))};
        },
        login(){
          SB_UID='qa';
          BE.rpc=async(fn,args)=>{
            if(fn!=='group_cash_page'||args.p_group!=='g')throw Error('Unexpected operation '+fn);
            return {data:{balances:{UZS:-400000},count:1,moves:[{
              id:'qa-gm',kind:'purchase',currency:'UZS',total:1000000,paid:400000,created_at:'2026-12-10'
            }]}};
          };
        }
      };function nativeInit(){`);
    return route.fulfill({response,body});
  });
  const ui=q=>page.locator(q);
  // A delayed rates refresh replaces the tabs. Locator.click resolves the live
  // control again if it detaches, unlike calling click() on a stale node.
  const tap=q=>ui(q).click();
  async function nav(name){
    const tab='#tabbar [data-screen="'+name+'"]';
    await tap(tab);
    await ui(tab+'[aria-current="page"]').waitFor();
  }
  const close=()=>page.evaluate(()=>window.flowQA.modalClose());
  async function snapshot(code){
    const current=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))])),Object.keys(data));
    assert.equal(current.birga_v1.settings.lang,code);
    assert.deepEqual(await page.evaluate(()=>window.flowQA.current()),current.birga_v1,code+' working data vs stored snapshot');
    assert.equal(financeHash(current.birga_v1),initialHash,code+' finances');
    current.birga_v1.settings.lang=s.settings.lang;
    assert.deepEqual(current,data,code+' stored profile, preferences, theme, queue and pending draft');
    assert.equal(await page.evaluate(()=>!!document.getElementById('qa-inject')||!!window.injected),false);
  }
  async function settings(){
    await nav('profil');
    await tap('#screen [data-act=nav][data-screen=settings]');
  }
  async function textIs(selector,value){
    assert.ok(value,'missing key for '+selector);
    const el=ui(selector);
    assert.equal((await el.textContent()).trim(),value,selector);
  }
  async function assertHome(code,catalog,dir){
    const view=await page.evaluate(()=>{
      const html=document.documentElement;
      return [html.lang,html.dir,...[...document.querySelectorAll('#tabbar .tab')].map(b=>b.textContent.trim())];
    });
    assert.deepEqual(view,[code,dir,...Object.values(tabs).map(k=>catalog[k])],code+' navigation');
    assert.equal(await ui('#fab').getAttribute('aria-label'),catalog['Qo‘shish']);
    const card=ui('#screen .glass-quick button').first();
    assert.ok((await card.textContent()).trim().startsWith(catalog['Kirim']),code+' income card');
    assert.ok((await ui('#screen').textContent()).includes(injection),code+' literal note');
    await textIs('#screen .card-h [data-screen=tx]',catalog['Barchasi']);
    await layout('.balance-hero','balance');
  }
  async function backup(code){
    await tap('[data-act=data-io]');
    const raw=await ui('#ioout').inputValue();
    // Observe exactly what the button selects, without reading or writing a system clipboard.
    const copied=await page.evaluate(()=>{
      const native=document.execCommand;
      let selection;
      document.execCommand=action=>{
        if(action!=='copy')throw Error('Unexpected '+action);
        const box=document.getElementById('ioout');
        selection=box.value.slice(box.selectionStart,box.selectionEnd);
        return true;
      };
      try{document.querySelector('[data-act=copy-io]').click();return selection;}
      finally{document.execCommand=native;}
    });
    assert.equal(copied,raw,'copy must select the entire backup');
    const envelope=JSON.parse(copied);
    const expected=structuredClone(s);
    expected.groups=[];
    expected.settings.lang=code;
    assert.deepEqual(envelope.data,expected,'translated backup would corrupt the wallet');
    const verified=await page.evaluate(raw=>flowQA.readCopy(raw),copied);
    assert.ok(verified.wrapped);
    assert.deepEqual(verified.data,expected);
    assert.equal(verified.sha,createHash('sha256').update(verified.canonical).digest('hex'));
    assert.equal(verified.computed,envelope.sha256);
    await close();
  }
  async function tx(code,t){
    await tap('#fab');
    await textIs('#modal h2',t['Yangi amaliyot']);
    await textIs('#tseg [data-t=income]',t.Kirim);
    await textIs('#tseg [data-t=expense]',t.Chiqim);
    assert.equal(await ui('#modal .close-x').getAttribute('aria-label'),t.Yopish);
    assert.equal(await ui('#modal [name=note]').getAttribute('placeholder'),t.ixtiyoriy);
    await textIs('#modal option[value=a]','Kirim');
    await textIs('#tcat option[value=c_food]',t['Oziq-ovqat']);
    await textIs('#tcat option[value=qa-cat]','Oziq-ovqat');
    await tap('#tseg [data-t=income]');
    await textIs('#tcat option[value=qa-in]',injection);
    assert.equal(await ui('#tcat').inputValue(),'qa-in');
    await tap('#tseg [data-t=expense]');
    await textIs('#tcat option[value=c_food]',t['Oziq-ovqat']);
    const field=ui('#modal [name=amount]');
    await field.focus();
    assert.equal(await ui('.calc-sheet').getAttribute('aria-label'),t.Kalkulyator);
    await field.fill('1 2');
    await tap('.calc-sheet [data-key=done]');
    await textIs('.calc-sheet [role=status]',t['Son yoki ifodani tekshiring.']);
    await field.fill('150 000,00');
    await tap('.calc-sheet [data-key=done]');
    assert.equal((await field.inputValue()).replace(/\s+/g,''),'150000',code);
    await close();
  }
  async function layout(selector,phase){
    const issues=await ui(selector).evaluate(async(el,phase)=>{
      await document.fonts.ready;
      await Promise.all(el.getAnimations({subtree:true})
        .filter(a=>Number.isFinite(a.effect.getComputedTiming().endTime))
        .map(a=>a.finished.catch(()=>{})));
      const all=[el,...el.querySelectorAll('*')];
      const sizes=all.map(n=>parseFloat(getComputedStyle(n).fontSize));
      const original=all.map(n=>n.style.fontSize);
      all.forEach((n,i)=>n.style.fontSize=(sizes[i]*1.5)+'px');
      const visible=selector=>[...el.querySelectorAll(selector)].filter(n=>n.offsetHeight>0);
      const row=phase==='nav'?'.tab':phase==='calc'?'[data-key]':'.sheet-h h2,.close-x,#tseg button';
      const boxes=phase==='balance'?[]:visible(row).map(n=>n.getBoundingClientRect());
      const bad=[];
      if(phase==='balance'){
        const art=el.querySelector('.glass-wallet').getBoundingClientRect();
        const rtl=getComputedStyle(el).direction==='rtl';
        for(const node of el.querySelectorAll('.big,.sub,.eyebrow,.glass-eye')){
          const r=node.getBoundingClientRect();
          if(rtl ? r.left<art.right : r.right>art.left)bad.push('wallet crosses '+node.className);
          if(node.scrollWidth>node.clientWidth+2)bad.push('truncated '+node.className);
        }
      }
      if(el.scrollWidth>el.clientWidth+2)bad.push('overflow '+el.scrollWidth+'/'+el.clientWidth);
      if(phase==='nav'&&boxes.length!==6)bad.push('Missing tab');
      for(const [i,a] of boxes.entries()){
        if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)bad.push('clipped '+i);
        for(const b of boxes.slice(i+1)){
          if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)bad.push('overlap '+i);
        }
      }
      if(phase==='calc'&&boxes[0].left>=boxes[1].left)bad.push('mirrored keypad');
      if(phase==='nav'&&boxes[0].left<=boxes[1].left)bad.push('unmirrored navigation');
      for(const n of phase==='balance'?[]:visible(row)){
        if(n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2)bad.push('truncated '+n.textContent.trim());
      }
      all.forEach((n,i)=>n.style.fontSize=original[i]);
      return bad;
    },phase);
    assert.deepEqual(issues,[],phase+' 150% / '+page.viewportSize().width);
  }
  async function deep(code,t,rtl){
    if(rtl){
      for(const width of [320,390,460]){
        await page.setViewportSize({width,height:830});
        await layout('#tabbar','nav');
        await layout('.balance-hero','balance');
        await tap('#fab');
        await layout('#modal .sheet','form');
        await ui('#modal [name=amount]').focus();
        await layout('#modal .calc-sheet','calc');
        await close();
      }
      await page.setViewportSize({width:390,height:830});
    }
    await nav('ombor');
    await tap('#fab');
    await textIs('#mitem option[value=i]','Barchasi');
    await textIs('#mseg [data-t=in]',t['Prihod (kirim)']);
    await textIs('#mseg [data-t=out]',t['Rasxod (chiqim)']);
    await ui('#modal [name=qty]').fill('1,13');
    await ui('#modal [name=price]').fill('2 550');
    assert.equal((await ui('#modal [name=total]').inputValue()).replace(/\s+/g,''),'2882');
    await tap('#mseg [data-t=out]');
    assert.ok((await ui('#mpl').textContent()).includes(t['Sotish narxi']),code+' price');
    await close();
    await nav('reports');
    await textIs('#screen h1',t.Hisobotlar);
    for(const [action,selector] of [['finance','data-fin-question'],['business','data-biz-example']]){
      await tap('[data-act='+action+'-assistant]');
      const chip=ui('['+selector+']').first();
      const label=await chip.textContent();
      assert.ok(label.length>2,code+' '+action);
      await chip.click();
      assert.equal(await ui('#modal [name=question]').inputValue(),label);
      await close();
    }
    await page.evaluate(()=>window.flowQA.login());
    await nav('groups');
    await textIs('[data-act=open-group] .t','Ombor');
    await tap('[data-act=open-group]');
    await textIs('[data-act=group-cash]',t['Guruh kassasi']);
    await tap('[data-act=group-cash]');
    const article=ui('#group-cash-panel article');
    await article.waitFor({state:'attached'}).catch(async err=>{
      throw Error(code+' missing cash details: '+await ui('#modal').textContent(),{cause:err});
    });
    assert.ok((await article.textContent()).includes(t['Qarz qoldig‘i']),code+' debt');
    await textIs('#group-cash-panel article details summary',t['Harakatni bekor qilish']);
    await textIs('#group-cash-panel article details button',t['Bekor qilishni tasdiqlash']);
    assert.ok((await ui('#group-cash-panel').textContent()).includes(t['Qoralamani qayta tekshirish']));
    await close();
    await tap('#fab');
    await textIs('#modal [name=paidBy] option[value=b]','Kirim');
    await textIs('#mseg [data-m=equal]',t.Teng);
    await textIs('#mseg [data-m=exact]',t.Aniq);
    await tap('#etseg [data-et=income]');
    await textIs('#paidlbl',t['Kim qabul qildi']);
    await tap('#etseg [data-et=expense]');
    await textIs('#paidlbl',t['Kim to‘ladi']);
    await tap('[data-act=smart-check]');
    assert.ok(['uz','ru','en'].includes(await ui('#sc-lang').inputValue()),code+' OCR');
    await textIs('[data-sc-act=camera]',t.Kamera);
    await textIs('[data-sc-act=gallery]',t.Galereya);
    await textIs('[data-sc-act=person][data-member=b]','Kirim');
    await tap('[data-sc-act=add]');
    await textIs('[data-sc-line="1"][data-sc-key=name] >> xpath=..',t['Taom nomi']);
    await close();
  }
  await page.goto(base.href);
  await ui('.balance-hero').waitFor();
  for(const code of codes){
    const rtl=code==='ar'||code==='ur';
    const dir=rtl?'rtl':'ltr';
    await settings();
    assert.deepEqual(await ui('[data-act=set-lang]').evaluateAll(els=>els.map(e=>e.dataset.l).sort()),[...codes].sort());
    const button='[data-act=set-lang][data-l="'+code+'"]';
    await ui(button).click();
    await ui('html[lang="'+code+'"][dir='+dir+'] '+button+'[aria-pressed=true]').waitFor();
    const catalog=await page.evaluate(c=>window.flowQA.catalog(c),code);
    await textIs('#screen h1',catalog.Sozlamalar);
    if(code==='ja'||code==='ar')await backup(code);
    await textIs('[data-act=user-guide]',catalog['Foydalanish qo‘llanmasi']);
    await tap('[data-act=user-guide]');
    assert.equal(await ui('#modal .sheet').getAttribute('lang'),code);
    assert.equal(await ui('#modal .sheet').getAttribute('dir'),dir);
    assert.equal(await ui('[data-guide-index="17"]').textContent(),await page.evaluate(c=>window.ALLWALLET_GUIDES[c][17][0],code));
    assert.equal(await ui('[data-guide-content] li').count(),41);
    await close();
    await nav('home');
    await assertHome(code,catalog,dir);
    await tx(code,catalog);
    await snapshot(code);
    await page.reload();
    await ui('.balance-hero').waitFor();
    await assertHome(code,catalog,dir);
    if(['hi','ar','ur','ja','bn','pt-BR','zh-CN','th'].includes(code))await deep(code,catalog,rtl);
    await snapshot(code);
    assert.deepEqual(errors,[],code);
  }
  console.log('PASS',codes.length,'Settings languages, real forms, cold start, RTL, synthetic drafts and financial SHA-256',initialHash);
}finally{await browser.close()}
