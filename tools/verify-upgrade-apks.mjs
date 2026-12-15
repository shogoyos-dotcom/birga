import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {release,installedPair,sourceCommit,checkOfflineConfig} from '../tests/upgrade-config.mjs';

const mode=process.argv[2];
const buildTools=process.env.ANDROID_HOME+'/build-tools/36.0.0/';
const exec=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8'});
const offline=readFileSync('config.debug.js','utf8');
console.log('Requested QA',mode,sourceCommit(),Object.keys(release.guides));
for(const apk of installedPair(mode)){
  const slot=apk===release.baseline.apk?'baseline':'target';
  const app=release[slot];
  const digest=createHash('sha256').update(readFileSync(apk)).digest('hex');
  assert.equal(digest,readFileSync(apk+'.sha256','utf8').trim().split(/\s+/)[0]);
  if(mode==='upgrade' && app.sha256)assert.equal(digest,app.sha256);
  const info=exec(buildTools+'aapt','dump','badging',apk).split('\n')[0];
  assert.ok(info.startsWith("package: name='"+release.packageId+"' versionCode='"+app.code+"' versionName='"+app.version+"-debug' "),info);
  const cert=exec(buildTools+'apksigner','verify','--print-certs',apk);
  writeFileSync(process.env.QA_DIR+'/'+slot+'.cert.log',cert);
  const signers=[...cert.matchAll(/^Signer #\d+ certificate SHA-256 digest: ([a-f0-9]+)$/gm)].map(m=>m[1]);
  assert.equal(signers.length,1);
  if(mode==='upgrade')assert.equal(signers[0],release.certificate);
  const expected=slot==='baseline' ? exec('git','show',app.commit+':config.debug.js') : offline;
  checkOfflineConfig(exec('unzip','-p',apk,'assets/public/config.js'),expected);
  console.log(slot,app.tag,mode==='clean'?sourceCommit():app.commit||sourceCommit(),digest,apk);
  console.log(info);
  console.log('Signer #1 certificate SHA-256 digest:',signers[0]);
}
