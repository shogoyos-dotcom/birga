import assert from 'node:assert/strict';
import {release,checkRelease,installedPair,verifyRef,checkQaDiff,escapeLabel,checkOfflineConfig} from './upgrade-config.mjs';

import {entries,verifySnapshot} from './upgrade-fixture.mjs';

const brazil=new RegExp(escapeLabel('Português (Brasil)'));
assert.ok(brazil.test('Português (Brasil)'));
assert.ok(!brazil.test('Português Brasil'));
const heading='01. A+B [FIFO] (R$) ? {2} | ^ * \\';
assert.ok(new RegExp('^'+escapeLabel(heading)+'$').test(heading));
assert.equal(escapeLabel("l'utilisateur"),"l'utilisateur");

const {baseline,target,cleanApk}=release;
const offline='window.BIRGA_CONFIG = {\n  apiUrl: "",\n  anonKey: ""\n};\n';
const multilingual=offline+'window.ALLWALLET_QA_LANGUAGES = true;\n';
checkOfflineConfig(offline,offline);
checkOfflineConfig(multilingual.replaceAll('\n','\r\n'),multilingual);
assert.throws(()=>checkOfflineConfig(offline,multilingual));
assert.throws(()=>checkOfflineConfig(multilingual,offline));
for(const key of ['apiUrl','anonKey']){
  const configured=offline.replace(key+': ""',key+': "not-empty"');
  assert.throws(()=>checkOfflineConfig(configured,configured));
}
const revised={...target,revision:2,tag:'allwallet-v'+target.version+'-debug-r2'};
checkRelease({...release,target:revised});
for(const revision of [1,3,2.5,undefined])assert.throws(()=>checkRelease({...release,target:{...revised,revision}}));
const changed=structuredClone(entries);
changed.birga_v1.settings.lang='ru';
const reference=verifySnapshot(changed,'contract ru','ru');
assert.throws(()=>verifySnapshot(changed,'wrong locale','ar'),/stored records changed/);
changed.birga_v1.settings.lang='ar';
const arabic=verifySnapshot(changed,'contract ar','ar');
assert.equal(arabic.finance,reference.finance);
assert.notEqual(arabic.all,reference.all);
changed.birga_appearance_v1.theme='emerald';
assert.throws(()=>verifySnapshot(changed,'unexpected theme','ar'),/stored records changed/);
const incomplete=structuredClone(release);
delete Object.values(incomplete.guides)[0].wallet;
assert.throws(()=>checkRelease(incomplete),/missing wallet/);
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
