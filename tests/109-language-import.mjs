// All storage belongs to disposable contexts. Only a copy of the test fixture is imported.
import assert from 'node:assert/strict';
import {chromium} from './browser.mjs';
import {entries} from './upgrade-fixture.mjs';
import {readdirSync,readFileSync} from 'node:fs';
const browser=await chromium.launch();
const origin=new URL(process.env.BIRGA_URL||'http://127.0.0.1:8099').origin;
assert.equal(new URL(origin).hostname,'127.0.0.1');
const root=new URL('../',import.meta.url);
const langs=['hi','ar','ja','ur','pt-BR'];
const make=async(lang,pin)=>{
 const data=structuredClone(entries);
 data.birga_v1.settings.lang=lang;
 if(pin)data.birga_lock={kind:'pin',len:4,salt:'demo',hash:'qa'};
 const page=await browser.newPage({serviceWorkers:'block',storageState:{cookies:[],origins:[{origin,localStorage:Object.entries(data).map(([name,v])=>({name,value:JSON.stringify(v)}))}]}});
 page.setDefaultTimeout(7000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 return page;
};
try{
 const configPage=await browser.newPage({serviceWorkers:'block'});
 // Verify the delivered file before executing a page. Never log configuration data.
 const served=await configPage.request.get(origin+'/config.js',{maxRedirects:0});
 assert.ok(served.ok() && (await served.text()).replaceAll('\r','')===readFileSync(new URL('config.debug.js',root),'utf8').replaceAll('\r',''),
   'Only a server with the offline QA configuration may run this test');
 await configPage.close();
 for (const lang of langs){
 const page=await make(lang,true);
 const pack=JSON.parse(readFileSync(new URL(readdirSync(root).find(x=>x.startsWith('locale-'+lang+'.')),root)));
 const label=pack['PIN kodni kiriting'];assert.ok(label);
 await page.addInitScript(()=>{window.labels=[];new MutationObserver(()=>{const e=document.getElementById('lksub');if(e?.innerText && !window.labels.includes(e.innerText)) window.labels.push(e.innerText)}).observe(document,{subtree:true,childList:true})});
 await page.goto(origin);
 await page.waitForSelector('#lksub');
 assert.deepEqual(await page.evaluate(()=>window.labels),[label]);
 assert.equal(await page.locator('html').getAttribute('lang'),lang);
 if(lang==='ar'){
   for(let attempt=0;attempt<3;attempt++){
     for(const digit of '1234')await page.click('#lockscreen button[data-k="'+digit+'"]');
     await page.waitForSelector('#lksub.bad');
   }
   await page.locator('#lksub').filter({hasText:pack['Noto‘g‘ri. Urinishlar soni']}).waitFor();
 }
 console.log('PASS first PIN prompt in',lang);
 await page.close();
 }
 const from=await make('ar'),to=await make('en');
 const open=async p=>{await p.goto(origin);await p.click('#tab-profil');await p.click('#open-settings');await p.click('[data-act=data-io]');await p.waitForSelector('#ioout');};
 await open(from);const blob=await from.inputValue('#ioout');
 await open(to);const prev=JSON.parse(await to.inputValue('#ioout'));
 assert.equal(prev.data.settings.lang,'en');
 const dialogs=[];
 let dismissed;
 const firstPrompt=new Promise(resolve=>{dismissed=resolve});
 let cancel=true;
 to.on('dialog',async d=>{dialogs.push([d.type(),d.message().split('\n')[0].slice(0,75)]);if(cancel){await d.dismiss();dismissed()}else await d.accept()});
 await to.fill('#modal [name=in]',blob);
 await to.locator('#modal [name=in]').evaluate(node=>node.form.requestSubmit());
 await Promise.race([firstPrompt,to.waitForTimeout(3000)]);
 assert.deepEqual(dialogs,[['confirm','Warning! All current data will be replaced.']]);
 assert.equal(await to.evaluate(()=>JSON.parse(localStorage.getItem('birga_v1')).settings.lang),'en');
 cancel=false;
 await to.locator('#modal [name=in]').evaluate(node=>node.form.requestSubmit());
 await to.waitForSelector('html[lang=ar][dir=rtl] .balance-hero');
 assert.match(dialogs[2][1],/^Are you sure\?/);
 assert.equal(dialogs.length,4);
 assert.equal(dialogs[3][0],'alert');
 assert.match(dialogs[3][1],/^Imported:/);
 assert.doesNotMatch(dialogs[3][1],/Joylandi|ta kategoriya|ta hisob/);
 await to.reload();await to.waitForSelector('html[lang=ar][dir=rtl] .balance-hero');
 const after=await to.evaluate(()=>JSON.parse(localStorage.getItem('birga_v1')));
 assert.equal(after.settings.lang,'ar');
 for(const key of ['accounts','transactions','stock','items'])assert.deepEqual(after[key],prev.data[key],key);
 console.log('PASS import of previously unloaded Arabic on English UI, RTL and records after restart');
}finally{await browser.close()}
