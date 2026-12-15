import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
export const release=JSON.parse(read('upgrade-release.json'));
const gradle=read('../android/app/build.gradle');
const exec=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8'}).trim();
// Android accessibility labels contain literal punctuation such as (Brasil).
export const escapeLabel=text=>text.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&');

export function checkRelease({baseline,target,packageId,certificate,guides},build=gradle){
  assert.equal(packageId,'uz.birga.hamyon.debug');
  assert.match(certificate,/^[a-f0-9]{64}$/);
  assert.match(baseline.sha256,/^[a-f0-9]{64}$/);
  assert.match(baseline.commit,/^[a-f0-9]{40}$/);
  assert.ok(Number.isSafeInteger(baseline.code) && target.code>baseline.code);
  assert.notEqual(target.tag,baseline.tag);
  if(target.commit!==undefined || target.sha256!==undefined){
    assert.match(target.commit||'',/^[a-f0-9]{40}$/);
    assert.match(target.sha256||'',/^[a-f0-9]{64}$/);
    assert.notEqual(target.commit,baseline.commit);
  }
  for(const [name,app] of Object.entries({baseline,target})){
    assert.match(app.version,/^\d+\.\d+\.\d+$/);
    // A corrective QA binary must use a distinct tag, even on the same Android version.
    if(app.revision!==undefined)assert.ok(Number.isSafeInteger(app.revision)&&app.revision>=2);
    assert.equal(app.tag,'allwallet-v'+app.version+'-debug'+(app.revision?'-r'+app.revision:''));
    assert.equal(app.apk,'signed/'+name+'/allwallet-debug.apk');
  }
  assert.equal(Number(build.match(/^\s*versionCode (\d+)/m)?.[1]),target.code);
  assert.equal(build.match(/^\s*versionName "([^"]+)"/m)?.[1],target.version);
  assert.ok(Object.keys(guides).length);
  for(const [locale,labels] of Object.entries(guides)){
    assert.match(locale,/^[a-z]{2,3}(?:-[A-Z]{2})?$/);
    for(const field of ['name','title','query','wallet','tx','form','amount','close','settings','home','profile','add','guideAction']){
      assert.ok(typeof labels[field]==='string' && labels[field].trim(),locale+' missing '+field);
    }
  }
}
checkRelease(release);
// The baseline was compiled with its own offline settings (before the
// 20-language flag). Do not relax the byte comparison or accept a live URL.
export function checkOfflineConfig(actual,expected){
  const normalize=text=>text.replaceAll('\r','');
  assert.match(expected,/^\s*apiUrl:\s*""\s*,?\s*$/m);
  assert.match(expected,/^\s*anonKey:\s*""\s*,?\s*$/m);
  assert.ok(normalize(actual)===normalize(expected),'Expected the offline config of the matching release');
}
export function installedPair(mode,exists=existsSync){
  assert.ok(['clean','upgrade'].includes(mode),'Explicit clean or upgrade mode required');
  const files=mode==='clean'?[release.cleanApk]:[release.target.apk,release.baseline.apk];
  for(const apk of files)assert.ok(exists(apk),'Required '+mode+' APK missing: '+apk);
  return files;
}
export function verifyRef(app,sha,ref,asset){
  assert.match(sha,/^[a-f0-9]{40}$/);
  assert.equal(ref,sha,app.tag+' points to a different commit');
  assert.equal(asset.name,'allwallet-debug.apk');
  assert.match(asset.digest,/^sha256:[0-9a-f]{64}$/);
  if(app.sha256)assert.equal(asset.digest,'sha256:'+app.sha256);
  return asset.digest.slice(7);
}
export function sourceCommit(){
  const commit=exec('git','rev-parse','HEAD');
  if(process.env.GITHUB_SHA)assert.equal(commit,process.env.GITHUB_SHA);
  return commit;
}

// A follow-up that changes only QA may retest a published binary. Never
// substitute a previous APK for changed app code, resources or build inputs.
export function checkQaDiff(paths){
  const allowed=new Set(['tests/upgrade-native.mjs','tests/upgrade-chapter.py',
    'tests/upgrade-release.json','tests/upgrade-config.mjs','tests/105-upgrade-contract.mjs',
    '.github/workflows/android-apk.yml','.github/workflows/tests.yml','tools/fetch-upgrade-apks.mjs','tools/verify-upgrade-apks.mjs',
    'tests/107-language-flows.mjs','tests/108-locale-atomic.mjs','tests/109-language-import.mjs',
    'docs/HANDOFF.md','docs/STATUS.md','docs/localization/QA-06.1G.md',
    'screenshots/phase06.1F.5/README.md']);
  for(const path of paths)assert.ok(allowed.has(path),'Not a QA-only change: '+path);
}
export function binaryCommit(){
  const head=sourceCommit();
  if(!release.target.commit || release.target.commit===head)return head;
  const pin=release.target.commit;
  // A test harness fix can follow a QA-only pin. Check every intervening
  // commit, not only the net tree, so a reverted app edit cannot slip through.
  const chain=exec('git','rev-list','--first-parent','-3',head).split('\n');
  const distance=chain.indexOf(pin);
  assert.ok(distance===1||distance===2,'Expected a pinned build followed only by QA');
  for(let i=0;i<distance;i++){
    assert.equal(exec('git','rev-parse',chain[i]+'^@'),chain[i+1],'QA must not merge other work');
    checkQaDiff(exec('git','diff','--no-renames','--name-only','-z',chain[i+1],chain[i]).split('\0').filter(Boolean));
  }
  console.log('QA-only commit',head,'rechecking unmodified release',pin);
  return pin;
}
