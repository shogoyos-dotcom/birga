import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

if (!['127.0.0.1','localhost'].includes(process.env.PGHOST)) {
  console.log('SKIPPED — isolated PostgreSQL required');
  process.exit(0);
}
const db='birga_smart_test_'+process.pid;
const env={...process.env,PGOPTIONS:'-c client_min_messages=warning'};
const query=(args,database=db)=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-Atq','-d',database,...args],{env,encoding:'utf8'}).trim();
const sql=(source,database)=>query(['-c',source],database);
const file=path=>query(['-f',fileURLToPath(new URL(path,import.meta.url))]);
const ids=Array.from({length:8},(_,i)=>'00000000-0000-4000-8000-00000000000'+(i+1));
const [owner,editor,g,a,b,first,second,old]=ids;
const insert=(x,y,payer=b)=>`insert into entries(id,group_id,type,title,amount,category,paid_by,occurred_on,splits,receipt,created_by) values
 ('${x}','${g}','expense','Test receipt',70000,null,'${a}','2026-12-08','[{"member_id":"${a}","share":35000},{"member_id":"${b}","share":35000}]',null,'${owner}'),
 ('${y}','${g}','expense','Test receipt',40000,null,'${payer}','2026-12-08','[{"member_id":"${a}","share":20000},{"member_id":"${b}","share":20000}]',null,'${owner}');`;
const auth=`set role authenticated; set request.jwt.claim.sub='${owner}'; `;
const fingerprint=filter=>createHash('sha256').update(sql(`select row_to_json(e) from entries e where ${filter} order by id`)).digest('hex');
sql('create database '+db,'postgres');
try{
  file('./rls/supabase-stub.sql');
  file('../schema.sql');
  file('./rls/grants.sql');
  for(const migration of ['schema-02-security.sql','schema-03-indekslar.sql','schema-03-delta.sql']){
    file('../'+migration);
  }
  sql(`insert into auth.users(id) values ('${owner}'),('${editor}');
    insert into groups (id,name,created_by) values ('${g}','Fixture','${owner}');
    insert into members(id,group_id,name,user_id,role) values
      ('${a}','${g}','A','${owner}','owner'),('${b}','${g}','B','${editor}','editor');
    insert into entries(id,group_id,title,amount,created_by) values ('${old}','${g}','Baseline',5000,'${owner}');
    grant select,insert on entries to authenticated;`);
  const before=fingerprint(`id='${old}'`);
  assert.throws(()=>sql(auth+insert(first,second,'10000000-0000-4000-8000-000000000000')));
  assert.equal(sql('select count(*) from entries'),'1');
  sql(auth+insert(first,second));
  const after=fingerprint('true');
  assert.throws(()=>sql(auth+insert(first,second)));
  assert.equal(fingerprint('true'),after);
  assert.equal(fingerprint(`id='${old}'`),before);
  assert.equal(sql(`select sum(amount),count(distinct paid_by) from entries where id in ('${first}','${second}')`),'110000|2');
  assert.equal(sql(`select sum((part->>'share')::bigint) from entries e cross join jsonb_array_elements(e.splits) part where e.id in ('${first}','${second}')`),'110000');
  console.log('PASS — PostgreSQL atomic multi-payer insert, rollback, retry and financial SHA-256');
}finally{sql('drop database '+db,'postgres');}
