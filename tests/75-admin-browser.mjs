import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';
const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const screenshot=process.env.BIRGA_ADMIN_SCREENSHOTS;
const browser=await chromium.launch();
try{
  const context=await browser.newContext({viewport:{width:1420,height:1000},acceptDownloads:true});
  await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/admin/index.html');
  assert.equal(await page.locator('#workspace').isVisible(),false);
  assert.equal(await page.locator('#login').isVisible(),true);
  await page.route('**/admin/config.json',route=>route.fulfill({json:{url:'https://example-test.supabase.co',anonKey:'sb_publishable_test'}}));
  await page.evaluate(()=>{
    let verified=false;
    window.supabase={createClient(_url,_key,options){
      if(options.auth.persistSession)throw Error('Unexpected persisted session');
      return {
        auth:{signInWithPassword:async()=>({error:null}),mfa:{
          listFactors:async()=>({data:{totp:[{id:'fixture',status:'verified'}]}}),
          challengeAndVerify:async({code})=>{verified=code==='123456';return {error:verified?null:{message:'Invalid code'}};}
        }},
        rpc:async(_name,{op})=>{
          if(!verified)return {error:{message:'Denied'}};
          if(op==='session')return {data:{role:'analyst'}};
          return {data:{registered:0,growth:[],metrics:[],subscriptions:[],plans:[],trials:{active:0,ended:0},rtdn:{processed:0,pending:0}}};
        }
      };
    }};
  });
  await page.locator('[name=email]').fill('admin@example.invalid');
  await page.locator('[name=password]').fill('test-only-password');
  await page.locator('#credentials button').click();
  await page.locator('#mfa').waitFor();
  assert.equal(await page.locator('#workspace').isVisible(),false);
  await page.locator('[name=code]').fill('000000');
  await page.locator('#mfa button').click();
  await page.locator('#login-status').filter({hasText:'Kirish imkoni'}).waitFor();
  assert.equal(await page.locator('#workspace').isVisible(),false);
  await page.locator('[name=code]').fill('123456');
  await page.locator('#mfa button').click();
  await page.locator('#workspace').waitFor();
  assert.equal(await page.locator('#nav button').count(),7);
  await page.goto(base+'/admin/index.html?demo=1');
  await page.locator('#page .card').first().waitFor();
  assert.match(await page.locator('#kicker').innerText(),/sinov/);
  async function shot(name){if(screenshot){await mkdir(screenshot,{recursive:true});await page.screenshot({path:join(screenshot,name+'.png')});}}
  await shot('admin-dashboard');
  await page.locator('#nav button').nth(2).click();
  const pending=page.waitForEvent('download');
  await page.locator('#export').click();
  assert.equal((await pending).suggestedFilename(),'allwallet-business.csv');
  await shot('admin-moliya');
  await page.locator('#nav button').nth(6).click();
  await page.locator('#page select').first().selectOption('notification');
  await page.locator('#page textarea').fill(JSON.stringify({title:'<img src=x onerror=alert(1)>',message:'Xavfsizlik sinovi'}));
  await page.getByRole('button',{name:'Oldindan ko‘rish'}).click();
  assert.equal(await page.locator('#page img').count(),0);
  assert.match(await page.locator('#page [role=status]').textContent(),/<img/);
  await page.getByRole('button',{name:'Qoralamani saqlash'}).click();
  await page.getByRole('button',{name:'Qoralamani tasdiqlash'}).click();
  await page.getByText('Qoralama tasdiqlangan',{exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#nav button').first().click();
  await page.locator('#theme').click();
  await page.locator('#language').selectOption('ru');
  assert.equal(await page.locator('#heading').textContent(),'Обзор');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await shot('admin-mobil');
  assert.deepEqual(errors,[]);
  console.log('HAMMASI O‘TDI — admin desktop/mobile, uch tilli interfeys, draft preview, XSS va CSV');
}finally{await browser.close();}
