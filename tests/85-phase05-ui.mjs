import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';
const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const media=process.env.BIRGA_05_SCREENSHOTS;
const browser=await chromium.launch();
try{
  const p=await browser.newPage({viewport:{width:390,height:900},serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await p.route('**/config.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await p.route(/app\.[a-f0-9]+\.js/,async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.phase05={
        export(){
          state.transactions=Array.from({length:2501},(_,id)=>({id:String(id),type:'expense',amount:1,date:today()}));
          openProfessionalExport();
        }
      };
      function nativeInit(){`);
    await r.fulfill({response,body});
  });
  await p.goto(base+'/?account-deletion=1');
  await p.getByText('Hisobni o‘chirish so‘rovi ushbu buildda yoqilmagan.').waitFor();
  if(media){await mkdir(media,{recursive:true});await p.screenshot({path:join(media,'account-deletion.png')});}
  await p.evaluate(()=>window.phase05.export());
  await p.locator('select[name=format]').selectOption('PDF');
  assert.equal(await p.locator('[data-export-pdf]').isVisible(),true);
  assert.equal(await p.locator('#modal [type=submit]').isDisabled(),true);
  assert.match(await p.locator('[data-export-preview]').innerText(),/PDF/);
  if(media)await p.screenshot({path:join(media,'pdf-limit.png')});
  await p.locator('select[name=format]').selectOption('CSV');
  assert.equal(await p.locator('#modal [type=submit]').isEnabled(),true);
  assert.deepEqual(errors,[]);
  console.log('PASS — disabled deletion in isolated build, PDF preflight, CSV fallback');
}finally{await browser.close();}
