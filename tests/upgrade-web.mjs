import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from './browser.mjs';
import {entries,verifySnapshot} from './upgrade-fixture.mjs';
import {screens,settings} from './upgrade-screens.mjs';
const base=new URL(process.env.BIRGA_URL||'http://127.0.0.1:8099');
assert.equal(base.hostname,'127.0.0.1');
import {release,sourceCommit} from './upgrade-config.mjs';
const old=release.baseline.commit;
const target=sourceCommit();
assert.notEqual(target,old);
console.log('Browser releases',release.baseline.tag,old,release.target.tag,target);
const read=file=>execFileSync('git',['show',old+':'+file],{maxBuffer:8e6,encoding:'utf8'});
const html=read('index.html');
const baselineConfig=read('config.debug.js');
const targetConfig=readFileSync(new URL('../config.debug.js',import.meta.url),'utf8');
for(const config of [baselineConfig,targetConfig]){
  assert.match(config,/apiUrl:\s*""/);
  assert.match(config,/anonKey:\s*""/);
}
const oldGradle=read('android/app/build.gradle');
assert.equal(Number(oldGradle.match(/^\s*versionCode (\d+)/m)[1]),release.baseline.code);
assert.ok(oldGradle.includes('versionName "'+release.baseline.version+'"'));
const browser=await chromium.launch();
try{
  let baseline=true;
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:840}});
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),file=url.pathname.slice(1);
    if(url.origin!==base.origin)return r.abort();
    if(file==='config.js')return r.fulfill({contentType:'application/javascript',body:baseline?baselineConfig:targetConfig});
    if(baseline&&file==='index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(baseline&&/^app\.[a-f0-9]{10}\.(js|css)$/.test(file))return r.fulfill({contentType:file.endsWith('js')?'application/javascript':'text/css',body:read(file)});
    return r.continue();
  });
  const snapshot=async (label,locale)=>verifySnapshot(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))])),Object.keys(entries)),label,locale);
  await page.goto(base.origin+'/index.html');
  await page.waitForSelector('#screen .balance-hero');
  const prev=await page.evaluate(()=>window.BIRGA_BUILD);
  await page.evaluate(data=>{
    for(const [key,value] of Object.entries(data)){
      if(localStorage.getItem(key)!=null)throw Error('Expected empty storage: '+key);
      localStorage.setItem(key,JSON.stringify(value));
    }
  },entries);
  await page.reload();
  await page.waitForSelector('#screen .balance-hero');
  const initial=await snapshot('browser seeded','uz');
  await settings(page);
  await page.click('[data-act=set-lang][data-l=ru]');
  await page.waitForSelector('[data-act=set-lang][data-l=ru][aria-pressed=true]');
  assert.equal(await page.locator('#tabbar [data-screen=home]').innerText(),'Главная');
  const before=await snapshot('browser '+release.baseline.code,'ru');
  assert.equal(initial.finance,before.finance);
  assert.notEqual(initial.all,before.all);
  baseline=false;
  await page.reload();
  await page.waitForSelector('#screen .balance-hero');
  assert.notEqual(await page.evaluate(()=>window.BIRGA_BUILD),prev);
  assert.deepEqual(await snapshot('browser upgraded','ru'),before);
  const shot=async label=>{if(process.env.AW_SHOTS)await page.screenshot({path:process.env.AW_SHOTS+'/'+label+'.png'});};
  await screens(page,shot,snapshot);
  await page.reload();
  await page.waitForSelector('#screen .balance-hero');
  assert.equal((await snapshot('browser restarted',Object.keys(release.guides).at(-1))).finance,before.finance);
  console.log('PASS localhost upgrade');
}finally{await browser.close()}
