/* Run only on the job's disposable AVD. Keep WebView debugging disabled.
   Android UI Automator reads accessible controls, adb input drives the actual UI. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {release,installedPair,escapeLabel} from './upgrade-config.mjs';
import {normalizeNumbers} from './localization-quality.mjs';
import {entries,verifySnapshot,profile} from './upgrade-fixture.mjs';

assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.env.ANDROID_AVD_HOME,process.env.RUNNER_TEMP+'/allwallet-avd');
const pkg=release.packageId,dir=process.env.QA_DIR;
const adb=(args,input)=>execFileSync('adb',['-s','emulator-5554',...args],{input,timeout:45000,maxBuffer:10e6});
const shell=(...args)=>adb(['shell',...args]).toString().trim();
assert.equal(shell('getprop','ro.kernel.qemu')||shell('getprop','ro.boot.qemu'),'1');
assert.equal(adb(['emu','avd','name']).toString().trim().split(/\s/)[0],'allwallet_qa_36_16k');
assert.equal(shell('settings','get','global','airplane_mode_on'),'1');
const [width,height]=shell('wm','size').match(/\d+x\d+/g).at(-1).split('x').map(Number);
const mode=process.argv[2];
const [current,old]=installedPair(mode);
const upgrading=mode==='upgrade';
const code=release.target.code;

function shot(label){
  const data=adb(['exec-out','screencap','-p']);
  assert.ok(data.length>10000 && data.readUInt32BE(0)===0x89504e47,'No PNG for '+label);
  writeFileSync(dir+'/'+label+'.png',data);
  execFileSync('python3',['-c','import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nassert min(im.size)>300 and len(set(im.getdata()))>500 and im.convert("L").entropy()>1, "blank screenshot"',dir+'/'+label+'.png']);
  return data;
}
const stop=()=>shell('am','force-stop',pkg);
function install(apk,expected,replace=false){
  assert.match(adb(['install',...(replace?['-r']:[]),apk]).toString(),/Success/);
  const installed=shell('dumpsys','package',pkg);
  assert.ok(installed.includes('versionCode='+expected+' '));
  const version=expected===code?release.target.version:release.baseline.version;
  assert.ok(installed.includes('versionName='+version+'-debug'));
  console.log('PASS',replace?'install -r':'fresh install',expected);
}
function sql(text){
  const db=shell('run-as',pkg,'ls','databases').split(/\s+/).find(x=>/^birga(?:SQLite)?\.db$/.test(x));
  assert.ok(db,'No AllWallet SQLite database');
  return adb(['shell','-T','run-as',pkg,'sqlite3','-batch','-bail','databases/'+db],text+'\n').toString().trim();
}
const quote=v=>"'"+v.replaceAll("'","''")+"'";
function snapshot(label,locale){
  const data=Object.fromEntries(Object.keys(entries).map(k=>[k,JSON.parse(sql('select v from kv where k='+quote(k)+';'))]));
  return verifySnapshot(data,label,locale);
}
let dumpNumber=0;
async function tree(){
  // API 36 can kill UiAutomation with status 137 in Binder teardown.
  // Retry the read only, never a tap, and never reuse a previous dump.
  let xml;
  for(let attempt=0;attempt<3;attempt++){
    const path='/sdcard/allwallet-qa-'+(++dumpNumber)+'.xml';
    try{
      shell('uiautomator','dump',path);
      xml=shell('cat',path);
      if(xml.includes('</hierarchy>'))break;
    }catch(error){
      if(error.status!==137 || attempt===2)throw error;
      console.warn('UiAutomation dump exited 137, checking the foreground app before retry');
      assert.ok(shell('dumpsys','activity','activities').split('\n').some(line=>/ResumedActivity|topResumedActivity/.test(line) && line.includes(pkg)), 'Lost the foreground app');
    }
    await wait(1200);
  }
  assert.ok(xml?.includes('</hierarchy>'),'No complete UI hierarchy');
  writeFileSync(dir+'/last.xml',xml);
  return [...xml.matchAll(/<node\b([^>]+)>/g)].map(([,s])=>{
    const fields=Object.fromEntries([...s.matchAll(/([a-z-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]));
    const [x,y,r,b]=(fields.bounds.match(/-?\d+/g)||[]).map(Number);
    return {id:fields['resource-id'],text:(fields.text+' '+fields['content-desc']).replace(/[\u061c\u200e\u200f\u2066-\u2069]/g,'').trim().replace(/\s+/g,' '),x:Math.floor((x+r)/2),y:Math.floor((y+b)/2),w:r-x,h:b-y,kind:fields.class};
  }).filter(n=>n.h>1&&n.w>1);
}
const russian={name:'Русский',profile:'Профиль',settings:'Настройки',home:'Главная',wallet:'Мои деньги — наличные'};
const uzbek={profile:'Profil',settings:'Sozlamalar',home:'Asosiy',wallet:'Pulim — naqd'};
const labels={uz:uzbek,ru:russian,...release.guides};
const literal=s=>new RegExp('^'+escapeLabel(s),'iu');
const number=(value,n)=>new RegExp('(?:^|\\D)'+String(n).split('').join('[\\s,.٬]?')+'(?!\\d)').test(normalizeNumbers(value));

async function find(pattern,{id,dialog=false,scroll=false,tab=false,tries=5,aboveNav=false,button=false}={}){
  for(let i=0;i<tries;i++){
    const nodes=await tree();
    const candidates=nodes.filter(n=>(!dialog||n.kind.endsWith('.Dialog'))&&(!button||n.kind.endsWith('Button'))&&(!tab||n.y>height*.73));
    const byId=id && candidates.find(n=>n.id===id);
    const match=byId || candidates.find(n=>pattern.test(n.text));
    // Fixed bottom navigation can cover controls that WebView still reports.
    const nav=aboveNav && nodes.find(n=>n.id==='tabbar' && n.y>height*.73);
    const bottom=nav ? nav.y-nav.h/2-7 : height*.82;
    const covered=match && aboveNav && match.y>=bottom;
    if(match && !covered)return match;
    if(scroll){
      const x=Math.floor(width*.6);
      shell('input','swipe',x,Math.floor(height*.70),x,Math.floor(height*(covered ? .46 : .34)),490);
    }
    await wait(550);
  }
  throw Error('Missing visible control '+(id||'')+' '+pattern);
}
async function tap(node){shell('input','tap',node.x,node.y);await wait(800)}
async function tab(screen,label){
  const name=literal(label);
  const node=await find(name,{tab:true,id:'tab-'+screen});
  assert.match(node.text,name);
  await tap(node);
}
async function dashboard(locale,seeded,label){
  const ui=labels[locale];
  for(let i=0;i<5;i++){
    const nodes=await tree();
    if(nodes.some(n=>literal(ui.wallet).test(n.text)) &&
       nodes.some(n=>n.y>height*.73 && literal(ui.home).test(n.text)) &&
       (!seeded || nodes.some(n=>number(n.text,530000)))){
      shot(label);
      console.log('PASS dashboard',label,locale,ui.wallet,seeded?'530000':'fresh');
      return;
    }
    await wait(850);
  }
  throw Error('Dashboard label, navigation or amount missing: '+locale);
}
async function start(label,seeded,locale='uz'){
  console.log(shell('am','start','-W','-n',pkg+'/uz.birga.hamyon.MainActivity'));
  await wait(4200);
  await dashboard(locale,seeded,label);
}
async function navigate(){
  for(const [screen,name,proof,file] of [
    ['tx','Операции',/Все|Поиск/,'Amaliyotlar'],
    ['ombor','Склад',/36\s?000/,'Ombor'],
    ['groups','Группы',/QA Group|Всего расходов/,'Guruhlar'],
    ['reports','Отчёты',/AI Business/,'Hisobotlar'],
    ['profil',russian.profile,new RegExp(escapeLabel(profile)),'Profil']
  ]){
    await tab(screen,name);
    await find(proof);
    shot(file);
    console.log('PASS navigation',name);
  }
}
async function settings(locale){
  await tab('profil',labels[locale].profile);
  await tap(await find(literal(labels[locale].settings),{id:'open-settings'}));
}
async function selectLanguage(locale,previous){
  await settings(previous);
  const ui=labels[locale];
  const chip=await find(literal(ui.name),{id:'set-lang-'+locale,scroll:true,aboveNav:true,tries:12});
  assert.match(chip.text,literal(ui.name));
  shot('settings-'+locale);
  await tap(chip);
  // Wait for the real native save to finish, not just a change of button state.
  for(let i=0;i<15;i++){
    const state=JSON.parse(sql("select v from kv where k='birga_v1';"));
    if(state.settings.lang===locale){
      await tab('home',ui.home);
      await dashboard(locale,true,'dashboard-'+locale);
      console.log('PASS settings language',previous,'->',locale,ui.name);
      return;
    }
    await wait(400);
  }
  throw Error('Language not persisted: '+locale);
}
async function transaction(locale){
  const ui=labels[locale];
  await tab('tx',ui.tx);
  const search=await find(literal(ui.tx),{id:'txsearch'});
  assert.ok(search.y<height*.73,'Expected transaction content above the navigation tabs');
  await tap(await find(literal(ui.add),{id:'fab',tab:true}));
  await find(literal(ui.form),{dialog:true});
  await find(literal(ui.amount));
  shot('form-'+locale);
  await tap(await find(literal(ui.close),{id:'close-sheet'}));
  console.log('PASS offline navigation and transaction form',locale,ui.form,ui.amount);
}
function readChapter(locale){
  assert.ok(Object.hasOwn(release.guides,locale));
  return sql('select v from kv where k='+quote('allwallet.guide.'+locale+'.chapter')+';');
}
async function guide(locale,restore){
  const ui=labels[locale],prefix=restore?'restored-':'';
  await settings(locale);
  const button=await find(literal(ui.guideAction),{id:'open-guide',scroll:true,tries:12,aboveNav:true,button:true});
  assert.match(button.text,literal(ui.guideAction));
  await tap(button);
  let contents;
  if(!restore){
    const first=readFileSync('docs/user-guide/'+locale+'.md','utf8').match(/^## 01\. (.+)$/m)[1];
    await find(literal('01. '+first),{button:true});
    contents=shot('contents-'+locale);
    assert.equal(readChapter(locale),'','Expected a first visit');
    await tap(await find(/^18\..*FIFO/i,{scroll:true,tries:12,button:true}));
    for(let i=0;i<10 && readChapter(locale)!=='17';i++)await wait(400);
  }
  // Reopen the actual guide in the selected language. Never press an index
  // item on the restore path, where a list containing chapter 18 is no proof.
  assert.equal(readChapter(locale),'17','Expected FIFO at index 17');
  const heading=await find(/18\..*FIFO/i,{dialog:true});
  assert.ok(heading.text.includes(ui.title),heading.text);
  const fifo=shot(prefix+'FIFO-'+locale);
  if(restore){
    execFileSync('python3',['tests/upgrade-chapter.py',dir+'/FIFO-'+locale+'.png',
      dir+'/restored-FIFO-'+locale+'.png'],{stdio:'inherit'});
  }else assert.ok(!contents.equals(fifo),'Chapter view did not change');
  console.log('SQLite and visible FIFO chapter 18',locale,restore?'restored':'selected');
  await tap(await find(literal(ui.close),{id:'close-sheet'}));
  console.log('PASS offline guide',locale,ui.title,restore?'restored':'selected');
}

try{
  assert.equal(shell('pm','list','packages',pkg),'','Refusing an existing install');
  install(upgrading?old:current,upgrading?release.baseline.code:code);
  await start('fresh',false);
  stop();
  // Insert only in a fresh guest with app stopped. The ordinary kv store is
  // separate from the encrypted credential database, which this test never opens.
  const inserts=Object.entries(entries).map(([key,value])=>'insert into kv(k,v,at) values('+quote(key)+','+quote(JSON.stringify(value))+',1);');
  sql(['begin immediate;',...inserts,'commit;'].join('\n'));
  await start('seeded',true);
  await find(/36\s?000/);
  const initial=snapshot('SQLite seeded','uz');
  await selectLanguage('ru','uz');
  stop();
  const before=snapshot('SQLite before','ru');
  assert.equal(initial.finance,before.finance);
  assert.notEqual(initial.all,before.all);
  if(upgrading){
    install(current,code,true);
    assert.deepEqual(snapshot('SQLite after install -r','ru'),before);
  }
  await start('home',true,'ru');
  await navigate();
  stop();
  await start('restart',true,'ru');
  assert.deepEqual(snapshot('SQLite restart','ru'),before);
  console.log('PASS restart and SQLite. Upgrade tested:',upgrading);
  let previous='ru';
  for(const locale of Object.keys(release.guides)){
    await selectLanguage(locale,previous);
    const changed=snapshot('SQLite selected '+locale,locale);
    assert.equal(changed.finance,before.finance);
    assert.notEqual(changed.all,before.all);
    await transaction(locale);
    await guide(locale,false);
    stop();
    await start('restart-'+locale,true,locale);
    await guide(locale,true);
    assert.deepEqual(snapshot('SQLite restored '+locale,locale),changed);
    await tab('home',labels[locale].home);
    previous=locale;
  }
  await dashboard(previous,true,'after-guides');
  stop();
  snapshot('SQLite after guides',previous);
  for(const locale of Object.keys(release.guides))assert.equal(readChapter(locale),'17');
  console.log('PASS selected FIFO chapters visibly restored after restart');
  console.log('PASS native runtime and SQLite. Upgrade tested:',upgrading);
}catch(e){
  try{shot('diagnostic')}catch{}
  throw e;
}
