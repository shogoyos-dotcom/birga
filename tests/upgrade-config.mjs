import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
export const release=JSON.parse(read('upgrade-release.json'));
const gradle=read('../android/app/build.gradle');
const exec=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8'}).trim();
export function checkRelease({baseline,target,packageId,certificate,guides},build=gradle){
  assert.equal(packageId,'uz.birga.hamyon.debug');
  assert.match(certificate,/^[a-f0-9]{64}$/);
  assert.match(baseline.sha256,/^[a-f0-9]{64}$/);
  assert.match(baseline.commit,/^[a-f0-9]{40}$/);
  assert.ok(Number.isSafeInteger(baseline.code) && target.code>baseline.code);
  assert.notEqual(target.tag,baseline.tag);
  for(const [name,app] of Object.entries({baseline,target})){
    assert.match(app.version,/^\d+\.\d+\.\d+$/);
    assert.equal(app.tag,'allwallet-v'+app.version+'-debug');
    assert.equal(app.apk,'signed/'+name+'/allwallet-debug.apk');
  }
  assert.equal(Number(build.match(/^\s*versionCode (\d+)/m)?.[1]),target.code);
  assert.equal(build.match(/^\s*versionName "([^"]+)"/m)?.[1],target.version);
  assert.ok(Object.keys(guides).length);
}
checkRelease(release);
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
