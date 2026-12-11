import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from './browser.mjs';

const base=process.env.BIRGA_URL||'http://127.0.0.1:8099';
const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:390,height:900},serviceWorkers:'block'});
  await page.addInitScript(()=>localStorage.setItem('birga_appearance_v1',JSON.stringify({theme:'emerald',motion:false})));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await page.route('**/config.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.route(/app\.[a-f0-9]+\.js/,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('function nativeInit(){',`
      window.voiceTest={
        open(){
          nat=name=>name==='Voice'?{
            availability:async()=>({local:true,system:true}),
            record:async()=>{
              if(window.voiceError)throw Error(window.voiceError);
              if(window.testPhrases){
                if(!window.testPhrases.length)return new Promise(()=>{});
                return {text:window.testPhrases.shift()};
              }
              return {text:'Bugun savdodan ikki million besh yuz ming tushdi'};
            },
            cancel:async()=>{},stop:async()=>{}
          }:null;
          openTxModal();
        }
      };
      function nativeInit(){`);
    await route.fulfill({response,body});
  });
  await page.goto(base);
  await page.waitForFunction(()=>window.voiceTest);
  const hash=async()=>createHash('sha256').update(await page.evaluate(()=>localStorage.getItem('birga_v1')||'')).digest('hex');
  const before=await hash();
  await page.evaluate(()=>window.voiceTest.open());
  await page.locator('[data-act=voice-draft]').click();
  assert.equal(await page.locator('[data-voice=system]').isDisabled(),true);
  await page.evaluate(()=>{window.voiceError='permission_denied';});
  await page.locator('[data-voice=local]').click();
  await page.getByText('Mikrofonga ruxsat berilmadi.').waitFor();
  await page.locator('[name=remote]').check();
  await page.evaluate(()=>{window.voiceError='network';});
  await page.locator('[data-voice=system]').click();
  await page.getByText('Internet aloqasi uzildi.').waitFor();
  await page.evaluate(()=>{window.voiceError=null;});
  await page.locator('[data-voice=local]').click();
  await page.locator('.voice-preview').filter({hasText:'2 500 000'}).waitFor();
  assert.equal(await hash(),before);
  if(process.env.BIRGA_VOICE_SCREENSHOTS){
    await mkdir(process.env.BIRGA_VOICE_SCREENSHOTS,{recursive:true});
    await page.screenshot({path:join(process.env.BIRGA_VOICE_SCREENSHOTS,'ovozli-qoralama.png')});
  }
  await page.getByText('Qoralamani tekshirish',{exact:true}).click();
  await page.locator('#tseg [data-t=income][aria-pressed=true]').waitFor();
  assert.equal(await page.locator('input[name=amount]').inputValue(),'2 500 000');
  assert.equal(await page.locator('select[name=accountId]').inputValue(),'');
  assert.equal(await hash(),before);
  await page.evaluate(()=>{
    window.testPhrases=['Chiqim','Summa bir yuz ellik ming','Izoh taksi','Summani 160 mingga tuzat'];
    window.voiceTest.open();
  });
  await page.locator('.inline-voice [data-vfield=start]').click();
  await page.waitForFunction(()=>document.querySelector('#modal input[name=amount]')?.value==='160 000');
  assert.equal(await page.locator('input[name=note]').inputValue(),'taksi');
  assert.equal(await page.locator('#tseg [data-t=expense]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-vfield=pause]').click();
  await page.locator('[data-vfield=resume]').waitFor();
  if(process.env.BIRGA_VOICE_SCREENSHOTS)await page.screenshot({path:join(process.env.BIRGA_VOICE_SCREENSHOTS,'ovoz-amaliyotda.png')});
  await page.locator('[data-vfield=undo]').click();
  assert.equal(await page.locator('input[name=amount]').inputValue(),'150 000');
  assert.equal(await page.locator('input[name=note]').inputValue(),'taksi');
  assert.equal(await hash(),before);
  console.log('PASS — mock microphone denial, explicit consent, network failure, and draft integrity');
} finally {await browser.close();}
