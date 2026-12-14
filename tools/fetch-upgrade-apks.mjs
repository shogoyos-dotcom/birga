// Download the two actual published assets, with no access to signing secrets.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {release,sourceCommit,verifyRef} from '../tests/upgrade-config.mjs';

const repo=process.env.GITHUB_REPOSITORY;
assert.equal(repo,'shogoyos-dotcom/birga');
const gitHub=(...args)=>execFileSync('gh',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const targetCommit=sourceCommit();
for(const [app,sha] of [[release.baseline,release.baseline.commit],[release.target,targetCommit]]){
  // A maintainer signs the CI artifact outside Actions. Only the target may
  // be pending publication. Missing assets must fail the gate after the wait.
  let info;
  for(let i=0;i<=24;i++){
    try{
      info=JSON.parse(gitHub('release','view',app.tag,'--json','assets,isDraft,isPrerelease'));
      break;
    }catch(error){
      if(app===release.baseline || i===24)throw Error('Required QA release unavailable: '+app.tag);
      if(!i)console.log('Waiting for signed pre-release',app.tag);
      await wait(20000);
    }
  }
  assert.ok(info.isPrerelease && !info.isDraft);
  const ref=gitHub('api','repos/'+repo+'/git/ref/tags/'+app.tag,'--jq','.object.sha');
  const expected=verifyRef(app,sha,ref,info.assets.find(a=>a.name==='allwallet-debug.apk'));
  gitHub('release','download',app.tag,'-p','allwallet-debug.apk','-p','allwallet-debug.apk.sha256','-D',dirname(app.apk));
  const actual=createHash('sha256').update(readFileSync(app.apk)).digest('hex');
  assert.equal(actual,expected);
  assert.deepEqual(readFileSync(app.apk+'.sha256','utf8').trim().split(/\s+/),[actual,'allwallet-debug.apk']);
  console.log(app.tag,sha,actual);
}
