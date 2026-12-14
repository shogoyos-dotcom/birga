/* Run only on the job's disposable AVD. Keep WebView debugging disabled.
   Android UI Automator reads accessible controls, adb input drives the actual UI. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {release,installedPair} from './upgrade-config.mjs';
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
function snapshot(label){
  const data=Object.fromEntries(Object.keys(entries).map(k=>[k,JSON.parse(sql('select v from kv where k='+quote(k)+';'))]));
  return verifySnapshot(data,label);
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
    const [x,y,r,b]=(fields.bounds.match(/\d+/g)||[]).map(Number);
    return {text:(fields.text+' '+fields['content-desc']).trim().replace(/\s+/g,' '),x:Math.floor((x+r)/2),y:Math.floor((y+b)/2),w:r-x,h:b-y,kind:fields.class};
  }).filter(n=>n.h>1&&n.w>1);
}
async function find(pattern,{dialog=false,scroll=false,tab=false,tries=4,aboveNav=false}={}){
  for(let i=0;i<tries;i++){
    const nodes=await tree();
    const match=nodes.find(n=>(!dialog||n.kind.endsWith('.Dialog'))&&(!tab||n.y>height*.73)&&pattern.test(n.text));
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
  for(const [name,proof] of [['Amaliyotlar',/Hammasi|Qidirish/],['Ombor',/36\s?000/],['Guruhlar',/QA Group|Jami xarajat/],['Hisobotlar',/AI Business/],['Profil',new RegExp(profile)]]){
    await tap(await find(new RegExp('^'+name,'i'),{tab:true}));
    await find(proof);
    shot(name);
    console.log('PASS navigation',name);
  }
}
const guideLocales=Object.keys(release.guides);
function readChapter(locale){
  assert.ok(guideLocales.includes(locale));
  return sql('select v from kv where k='+quote('allwallet.guide.'+locale+'.chapter')+';');
}
async function guides(restore){
  await tap(await find(/Profil/i,{tab:true}));
  await tap(await find(/Sozlamalar/i));
  for(const [locale,{name:language,title:guide}] of Object.entries(release.guides)){
    const prefix=restore?'restored-':'';
    const first=readFileSync('docs/user-guide/'+locale+'.md','utf8').match(/^## 01\. (.+)$/m)[1];
    const preview=await find(/^Tarjima namunalari/i,{scroll:true,tries:10,aboveNav:true});
    if(!restore)shot('settings-'+locale);
    await tap(preview);
    await find(/Sinov katalogi/i);
    if(!restore)shot('preview-'+locale);
    await tap(await find(/हिन्दी|हिंदी/));
    await tap(await find(new RegExp(language),{scroll:true,tries:7}));
    await find(new RegExp(language));
    await tap(await find(new RegExp('^'+guide)));
    let contents;
    if(!restore){
      await find(new RegExp('^01\\.\\s*'+first.split(' ').slice(0,2).join(' ').replace('?','\\?')));
      contents=shot('contents-'+locale);
      assert.equal(readChapter(locale),'','Expected a first visit');
      await tap(await find(/^18\..*FIFO/i,{scroll:true,tries:10}));
      for(let i=0;i<10 && readChapter(locale)!=='17';i++)await wait(400);
    }
    // After a process restart, go directly from the preview to the saved
    // chapter without tapping an index item. A list containing 18 is not proof.
    assert.equal(readChapter(locale),'17','Expected FIFO at index 17');
    const heading=await find(/18\..*FIFO/i,{dialog:true});
    assert.ok(heading.text.includes(guide));
    const fifo=shot(prefix+'FIFO-'+locale);
    if(restore){
      // Compare the actual modal body and exclude the OS bars / app behind it.
      execFileSync('python3',['-c',
        'import sys\nfrom PIL import Image,ImageChops,ImageStat\n'+
        'a,b=[Image.open(p).convert("RGB") for p in sys.argv[1:]]\n'+
        'assert a.size==b.size\nw,h=a.size\nroi=(5,h*.4,w-5,h*.86)\n'+
        'err=ImageStat.Stat(ImageChops.difference(a,b).crop(roi)).mean\n'+
        'assert max(err)<4,err',
        dir+'/FIFO-'+locale+'.png',dir+'/restored-FIFO-'+locale+'.png']);
    }else assert.ok(!contents.equals(fifo),'Chapter view did not change');
    console.log('SQLite and visible FIFO chapter 18',locale,restore?'restored':'selected');
    await tap(await find(/^(Yopish|✕)/));
    console.log('PASS offline guide',locale,guide,restore?'restored':'selected');
  }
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
  stop();
  const before=snapshot('SQLite before');
  if(upgrading){
    install(current,code,true);
    assert.deepEqual(snapshot('SQLite after install -r'),before);
  }
  await start('home',true);
  await navigate();
  stop();
  await start('restart',true);
  stop();
  assert.deepEqual(snapshot('SQLite restart'),before);
  console.log('PASS restart and SQLite. Upgrade tested:',upgrading);
  {
    await start('offline',true);
    await guides(false);
    stop();
    await start('after-guides',true);
    await guides(true);
    stop();
    assert.deepEqual(snapshot('SQLite after guides'),before);
    for(const locale of guideLocales)assert.equal(readChapter(locale),'17');
    console.log('PASS selected FIFO chapters visibly restored after restart');
  }
  console.log('PASS native runtime and SQLite. Upgrade tested:',upgrading);
}catch(e){
  try{shot('diagnostic')}catch{}
  throw e;
}
