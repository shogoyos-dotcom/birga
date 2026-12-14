import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {entries,verifySnapshot} from './upgrade-fixture.mjs';
import {screens} from './upgrade-screens.mjs';

assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.env.ANDROID_AVD_HOME,process.env.RUNNER_TEMP+'/allwallet-avd');
const pkg='uz.birga.hamyon.debug';
const adb=(...args)=>execFileSync('adb',['-s','emulator-5554',...args],{timeout:60000,maxBuffer:8e6});
const shell=(...args)=>adb('shell',...args).toString().trim();
assert.equal(shell('getprop','ro.kernel.qemu')||shell('getprop','ro.boot.qemu'),'1');
assert.equal(adb('emu','avd','name').toString().trim().split(/\s/)[0],'allwallet_qa_36_16k');
const dir=process.env.QA_DIR;
const current=process.argv[2],upgrade=!!process.argv[3];
let socket,n=0;
const stop=()=>{socket?.close();shell('am','force-stop',pkg)};
async function evaluate(fn,arg){
  const id=++n;
  const expression='('+String(fn)+')('+JSON.stringify(arg)+')';
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{socket.removeEventListener('message',receive);reject(Error('WebView timeout '+id))},20000);
    function receive(event){
      const data=JSON.parse(event.data);
      if(data.id!==id)return;
      clearTimeout(timer);
      socket.removeEventListener('message',receive);
      if(data.error||data.result?.exceptionDetails)return reject(Error(data.error?.message||data.result?.exceptionDetails?.exception?.description||'Evaluation failed'));
      resolve(data.result.result.value);
    }
    socket.addEventListener('message',receive);
    socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));
  });
}
async function start(){
  console.log(shell('am','start','-W','-n',pkg+'/uz.birga.hamyon.MainActivity'));
  const pid=shell('pidof',pkg);
  assert.match(pid,/^[0-9]+$/);
  adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid);
  let tab;
  for(let i=0;i<50&&!tab;i++){
    await wait(1000);
    try{
      const list=await (await fetch('http://127.0.0.1:9222/json/list',{signal:AbortSignal.timeout(3000)})).json();
      tab=list.find(x=>/^https?:\/\/localhost\//.test(x.url)&&x.webSocketDebuggerUrl);
    }catch{}
  }
  assert.ok(tab,'No live localhost WebView target');
  const path=new URL(tab.webSocketDebuggerUrl).pathname;
  socket=new WebSocket('ws://127.0.0.1:9222'+path);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=()=>reject(Error('WebView socket failed'))});
  for(let i=0;i<60;i++){
    if(await evaluate(()=>!!document.querySelector('#screen .balance-hero .big')?.getClientRects().length && !!document.querySelector('#tabbar [data-screen=home][aria-current=page]')))break;
    await wait(500);
  }
  assert.equal(await evaluate(()=>window.Capacitor?.getPlatform()),'android');
  assert.ok(await evaluate(()=>!window.BIRGA_CONFIG?.apiUrl&&document.querySelector('#screen .balance-hero')?.getClientRects().length));
  assert.equal(await evaluate(()=>navigator.onLine),false,'Guest must be offline');
  console.log('Dashboard loaded',await evaluate(()=>window.BIRGA_BUILD));
}
async function shot(label){
  await wait(700);
  const data=adb('exec-out','screencap','-p');
  assert.ok(data.length>10000 && data.readUInt32BE(0)===0x89504e47,'No PNG for '+label);
  writeFileSync(dir+'/'+label+'.png',data);
  execFileSync('python3',['-c','import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nassert min(im.size)>300 and len(set(im.getdata()))>500 and im.convert("L").entropy()>1, "blank screenshot"',dir+'/'+label+'.png']);
}
async function storage(){
  return evaluate(async keys=>{
    const result=await window.Capacitor.Plugins.CapacitorSQLite.query({database:'birga',readonly:false,
      statement:'select k,v from kv where k in ('+keys.map(()=>'?').join(',')+');',values:keys});
    return Object.fromEntries((result.values||[]).filter(row=>row.k).map(row=>[row.k,JSON.parse(row.v)]));
  },Object.keys(entries));
}
function install(apk,code,replace=false){
  const msg=adb('install',...(replace?['-r']:[]),apk).toString();
  assert.match(msg,/Success/);
  assert.ok(shell('dumpsys','package',pkg).includes('versionCode='+code+' '));
  console.log('PASS',replace?'install -r':'fresh install',code);
}
try{
  assert.equal(shell('pm','list','packages',pkg),'','Refusing an existing install');
  const code=current==='signed/514/allwallet-debug.apk'?514:Number(readFileSync('android/app/build.gradle','utf8').match(/versionCode\s+(\d+)/)[1]);
  install(upgrade?process.argv[3]:current,upgrade?514:code);
  await start();
  assert.equal(await evaluate(()=>document.documentElement.dataset.glass),'emerald');
  await shot('clean');
  assert.deepEqual(await storage(),{});
  // Insert only on a fresh CI emulator, using the installed WebView's SQLite bridge.
  await evaluate(async data=>{
    const set=Object.entries(data).map(([k,v])=>({statement:'insert into kv(k,v,at) values(?,?,?);',values:[k,JSON.stringify(v),Date.now()]}));
    await window.Capacitor.Plugins.CapacitorSQLite.executeSet({database:'birga',transaction:true,readonly:false,set});
  },entries);
  stop();
  await start();
  const before=verifySnapshot(await storage(),'SQLite before');
  await shot('seeded');
  if(upgrade){
    stop();
    install(current,code,true);
    await start();
    assert.deepEqual(verifySnapshot(await storage(),'SQLite after install -r'),before);
  }
  await screens(evaluate,shot,code>=515?['ja','ko','zh-CN']:['fr']);
  stop();
  await start();
  assert.deepEqual(verifySnapshot(await storage(),'SQLite restart'),before);
  assert.equal(await evaluate(()=>document.querySelector('#screen .balance-hero .big').innerText.replace(/\D/g,'')),'530000');
  await shot('restart');
  console.log('PASS native runtime, restart, stored data. Upgrade tested:',upgrade);
}finally{socket?.close()}
