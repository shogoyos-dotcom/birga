import assert from 'node:assert/strict';
import {release,checkRelease,installedPair,verifyRef,checkQaDiff,escapeLabel} from './upgrade-config.mjs';

const brazil=new RegExp(escapeLabel('Português (Brasil)'));
assert.ok(brazil.test('Português (Brasil)'));
assert.ok(!brazil.test('Português Brasil'));
const heading='01. A+B [FIFO] (R$) ? {2} | ^ * \\';
assert.ok(new RegExp('^'+escapeLabel(heading)+'$').test(heading));
assert.equal(escapeLabel("l'utilisateur"),"l'utilisateur");

const {baseline,target,cleanApk}=release;
const {commit,sha256}=baseline;
const asset={name:'allwallet-debug.apk',digest:'sha256:'+sha256};
assert.equal(verifyRef(baseline,commit,commit,asset),sha256);
assert.throws(()=>verifyRef(baseline,commit,'f'.repeat(40),asset));
assert.throws(()=>verifyRef(baseline,commit,commit,{...asset,digest:'sha256:'+'0'.repeat(64)}));
assert.throws(()=>checkRelease({...release,target:{...target,tag:baseline.tag}}));
assert.throws(()=>checkRelease({...release,target:{...target,code:baseline.code}}));
checkQaDiff(['tests/upgrade-native.mjs']);
for(const path of ['src/index.html','android/app/build.gradle','tools/build.py','docs/user-guide/th.md']){
  assert.throws(()=>checkQaDiff([path]),/Not a QA-only change/);
}
assert.throws(()=>checkRelease({...release,target:{...target,commit,sha256:undefined}}));
assert.throws(()=>installedPair(),/Explicit/);
for(const missing of [baseline.apk,target.apk]){
  assert.throws(()=>installedPair('upgrade',file=>file!==missing),/Required upgrade APK missing/);
}
assert.deepEqual(installedPair('upgrade',()=>true),[target.apk,baseline.apk]);
assert.deepEqual(installedPair('clean',()=>true),[cleanApk]);
console.log('PASS release contract: upgrade requires both APKs, pinned baseline and matching tag, commit and digest');
