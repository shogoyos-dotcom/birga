/* Run only on the job's disposable AVD. Keep WebView debugging disabled.
   Android UI Automator reads accessible controls, adb input drives the actual UI. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {entries,verifySnapshot} from './upgrade-fixture.mjs';

assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.env.ANDROID_AVD_HOME,process.env.RUNNER_TEMP+'/allwallet-avd');
const pkg='uz.birga.hamyon.debug',dir=process.env.QA_DIR;
const adb=(args,input)=>execFileSync('adb',['-s','emulator-5554',...args],{input,timeout:45000,maxBuffer:10e6});
const shell=(...args)=>adb(['shell',...args]).toString().trim();
assert.equal(shell('getprop','ro.kernel.qemu')||shell('getprop','ro.boot.qemu'),'1');
assert.equal(adb(['emu','avd','name']).toString().trim().split(/\s/)[0],'allwallet_qa_36_16k');
assert.equal(shell('settings','get','global','airplane_mode_on'),'1');
const [width,height]=shell('wm','size').match(/\d+x\d+/g).at(-1).split('x').map(Number);
const current=process.argv[2],old=process.argv[3];
const code=current==='signed/514/allwallet-debug.apk'?514:Number(readFileSync('android/app/build.gradle','utf8').match(/versionCode\s+(\d+)/)[1]);

function shot(label){
  const data=adb(['exec-out','screencap','-p']);
  assert.ok(data.length>10000 && data.readUInt32BE(0)===0x89504e47,'No PNG for '+label);
  writeFileSync(dir+'/'+label+'.png',data);
  execFileSync('python3',['-c','import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nassert min(im.size)>300 and len(set(im.getdata()))>500 and im.convert("L").entropy()>1, "blank screenshot"',dir+'/'+label+'.png']);
}
const stop=()=>shell('am','force-stop',pkg);
function install(apk,expected,replace=false){
  assert.match(adb(['install',...(replace?['-r']:[]),apk]).toString(),/Success/);
  assert.ok(shell('dumpsys','package',pkg).includes('versionCode='+expected+' '));
  console.log('PASS',replace?'install -r':'fresh install',expected);
}
function sql(text){
  const db=shell('run-as',pkg,'ls','databases').split(/\s+/).find(x=>/^birga(?:SQLite)?\.db$/.test(x));
  assert.ok(db,'No AllWallet SQLite database');
  return adb(['shell','-T','run-as',pkg,'sqlite3','-batch','-bail','databases/'+db],text+'\n').toString().trim();
}
const quote=v=>"'"+v.replaceAll("'","''")+"'";
function snapshot(label){
  const data=Object.fromEntries(Object.keys(entries).map(k=>[k,JSON.parse(sql('select v from kv where k='+quote(k)+';'))]));
  return verifySnapshot(data,label);
}
function tree(){
  shell('uiautomator','dump','/sdcard/allwallet-qa.xml');
  const xml=shell('cat','/sdcard/allwallet-qa.xml');
  writeFileSync(dir+'/last.xml',xml);
  return [...xml.matchAll(/<node\b([^>]+)>/g)].map(([,s])=>{
    const fields=Object.fromEntries([...s.matchAll(/([a-z-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]));
    const [x,y,r,b]=(fields.bounds.match(/\d+/g)||[]).map(Number);
    return {text:(fields.text+' '+fields['content-desc']).trim().replace(/\s+/g,' '),x:Math.floor((x+r)/2),y:Math.floor((y+b)/2),w:r-x,h:b-y,kind:fields.class};
  }).filter(n=>n.h>1&&n.w>1);
}
async function find(pattern,{scroll=false,tab=false,tries=4,aboveNav=false}={}){
  for(let i=0;i<tries;i++){
    const nodes=tree();
    const match=nodes.find(n=>(!tab||n.y>height*.73)&&pattern.test(n.text));
    // WebView exposes content underneath the fixed bottom tabs. A tap on
    // such a node would change tabs instead of opening the preview.
    const nav=aboveNav && nodes.find(n=>n.y>height*.73 && /^Asosiy/i.test(n.text));
    const bottom=nav ? nav.y-nav.h/2-12 : height*.82;
    const covered=match && aboveNav && match.y>=bottom;
    if(match && !covered)return match;
    if(scroll){
      const x=Math.floor(width*.6);
      shell('input','swipe',x,Math.floor(height*.70),x,Math.floor(height*(covered ? .44 : .35)),520);
    }
    await wait(700);
  }
  throw Error('Missing visible control '+pattern);
}
async function tap(node){shell('input','tap',node.x,node.y);await wait(900)}
async function start(label,seeded){
  console.log(shell('am','start','-W','-n',pkg+'/uz.birga.hamyon.MainActivity'));
  await wait(4500);
  await find(/Pulim.*naqd/i);
  await find(/^Asosiy/i,{tab:true});
  if(seeded)await find(/530\s?000/);
  shot(label);
  console.log('PASS dashboard',label);
}
async function navigate(){
  for(const [name,proof] of [['Amaliyotlar',/Hammasi|Qidirish/],['Ombor',/36\s?000/],['Guruhlar',/QA Group|Jami xarajat/],['Hisobotlar',/AI Business/],['Profil',/QA 515/]]){
    await tap(await find(new RegExp('^'+name,'i'),{tab:true}));
    await find(proof);
    shot(name);
    console.log('PASS navigation',name);
  }
}
async function guides(){
  await tap(await find(/Profil/i,{tab:true}));
  await tap(await find(/Sozlamalar/i));
  for(const [language,guide,chapter] of [['日本語','利用ガイド',/AllWallet でできること/],['한국어','사용 설명서',/AllWallet 소개/],['简体中文','使用指南',/认识 AllWallet/]]){
    const preview=await find(/^Tarjima namunalari/i,{scroll:true,tries:10,aboveNav:true});
    shot('settings-'+language);
    await tap(preview);
    await find(/Sinov katalogi/i);
    shot('preview-'+language);
    await tap(await find(/हिन्दी|हिंदी/));
    await tap(await find(new RegExp(language),{scroll:true,tries:7}));
    await find(new RegExp(language));
    await tap(await find(new RegExp('^'+guide)));
    await find(chapter);
    shot('contents-'+language);
    await tap(await find(/^18\..*FIFO/i,{scroll:true,tries:10}));
    await find(/160[, .]?000/,{scroll:true});
    await find(/60[, .]?000\s*UZS/,{scroll:true});
    shot('FIFO-'+language);
    await tap(await find(/^(Yopish|✕)/));
    console.log('PASS offline guide',guide);
  }
}

try{
  assert.equal(shell('pm','list','packages',pkg),'','Refusing an existing install');
  install(old||current,old?514:code);
  await start('fresh',false);
  stop();
  // Insert only in a fresh guest with app stopped. The ordinary kv store is
  // separate from the encrypted credential database, which this test never opens.
  const inserts=Object.entries(entries).map(([key,value])=>'insert into kv(k,v,at) values('+quote(key)+','+quote(JSON.stringify(value))+',1);');
  sql(['begin immediate;',...inserts,'commit;'].join('\n'));
  await start('seeded',true);
  stop();
  const before=snapshot('SQLite before');
  if(old){
    install(current,code,true);
    assert.deepEqual(snapshot('SQLite after install -r'),before);
  }
  await start('home',true);
  await navigate();
  stop();
  await start('restart',true);
  stop();
  assert.deepEqual(snapshot('SQLite restart'),before);
  console.log('PASS restart and SQLite. Upgrade tested:',!!old);
  if(code!==514){
    await start('offline',true);
    await guides();
    stop();
    await start('after-guides',true);
    stop();
    assert.deepEqual(snapshot('SQLite after guides'),before);
  }
  console.log('PASS native runtime and SQLite. Upgrade tested:',!!old);
}catch(e){
  try{shot('diagnostic')}catch{}
  throw e;
}
