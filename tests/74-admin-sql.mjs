import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';

const host=process.env.PGHOST;
if (!['127.0.0.1','localhost','/var/tmp'].includes(host)) {
  console.log('SKIPPED — isolated PostgreSQL required');
  process.exit(0);
}
const env={...process.env,PGDATABASE:'postgres',PGOPTIONS:'-c client_min_messages=warning'};
const db='birga_admin_test_'+process.pid;
const argumentsFor=(sql,database=db)=>['-v','ON_ERROR_STOP=1','-Atq','-d',database,'-c',sql];
const sql=(source,database=db)=>execFileSync('psql',argumentsFor(source,database),{env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const file=path=>execFileSync('psql',['-v','ON_ERROR_STOP=1','-Atq','-d',db,'-f',path],{env,stdio:['ignore','pipe','pipe']});
const uid=['owner','admin','analyst','ordinary'].reduce((o,k,i)=>({...o,[k]:'00000000-0000-4000-8000-00000000000'+(i+1)}),{});
const auth=(role,aal='aal2')=>"set role authenticated; set request.jwt.claim.sub='"+uid[role]+"'; set request.jwt.claims='"+JSON.stringify({aal,user_metadata:{role:'owner'}})+"'; ";
const query=(op,args={})=>"select birga_admin_rpc('"+op+"', '"+JSON.stringify(args).replaceAll("'","''")+"'::jsonb);";
const as=(role,op,args,aal)=>JSON.parse(sql(auth(role,aal)+query(op,args)));
function concurrent(value){
  return new Promise((resolve,reject)=>{
    const child=spawn('psql',argumentsFor(value),{env});let output='',errors='';
    child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>errors+=chunk);
    child.on('error',reject);child.on('close',code=>code===0?resolve(JSON.parse(output)):reject(new Error(errors)));
  });
}
sql('create database '+db,'postgres');
try{
  file('rls/supabase-stub.sql');
  sql("alter table auth.users add column created_at timestamptz not null default now(); create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;");
  sql("create table public.subscriptions (user_id uuid,purchase_token text,verified boolean,state text,tier text,trial_ends_at timestamptz,trial_used boolean,paid_until timestamptz); create table public.purchase_tokens (base_plan_id text,verified boolean,state text,token text,user_id uuid); create table public.rtdn_events (received_at timestamptz,processed_at timestamptz); create table public.wallet_fixture (note text); insert into public.wallet_fixture values ('private-financial-record');");
  file('../schema-04-4-admin.sql');
  sql('insert into birga_admin.members(uid,role) values '+['owner','admin','analyst'].map(role=>"('"+uid[role]+"','"+role+"')").join(','));
  const fingerprint=()=>createHash('sha256').update(sql('select row_to_json(w) from public.wallet_fixture w')).digest('hex');
  const before=fingerprint();
  assert.throws(()=>as('ordinary','session'),/Admin access denied/);
  assert.throws(()=>as('owner','session',{},'aal1'),/Admin access denied/);
  assert.throws(()=>as('analyst','audit'),/Admin access denied/);
  assert.throws(()=>as('analyst','save_draft'),/Admin access denied/);
  assert.throws(()=>as('admin','rollback'),/Admin access denied/);
  assert.throws(()=>sql(auth('owner')+'select * from birga_admin.members;'),/permission denied/);
  assert.throws(()=>sql(auth('owner')+'select * from public.wallet_fixture;'),/permission denied/);
  assert.throws(()=>sql(auth('ordinary')+"insert into birga_admin.members values ('"+uid.ordinary+"','owner',true);"),/permission denied/);
  const dashboard=as('analyst','dashboard',{from:'2026-12-08',to:'2026-12-08'});
  assert.equal(dashboard.registered,0);
  assert.deepEqual(dashboard.metrics,[]);
  sql("insert into public.subscriptions values ('"+uid.owner+"','current',true,'active','premium',now()+interval '2 days',true,now()+interval '1 day'),('"+uid.admin+"','expired',true,'active','business',null,false,now()-interval '1 day'),('"+uid.ordinary+"','unchecked',false,'active','business',now()+interval '1 day',true,now()+interval '1 day'); insert into public.purchase_tokens values ('premium-monthly',true,'active','current','"+uid.owner+"'),('premium-monthly',true,'active','old','"+uid.owner+"'),('business-monthly',true,'active','expired','"+uid.admin+"');");
  const paid = as('analyst','dashboard',{from:'2026-12-08',to:'2026-12-08'});
  assert.deepEqual(paid.plans,[{base_plan_id:'premium-monthly',value:1}]);
  assert.equal(paid.trials.active,1);
  assert.equal(paid.subscriptions.find(record=>record.tier==='business').entitled,0);
  const source=JSON.stringify(dashboard);
  for(const marker of ['private-financial-record','purchase_token','raw_user_meta_data','email'])assert.ok(!source.includes(marker));
  const blocked=as('admin','save_draft',{kind:'flags',expected:0,body:{billing:true}});
  assert.equal(blocked.error,'invalid_draft');
  assert.equal(as('admin','save_draft',{kind:'tiers',expected:0,body:{free:{groups:-1}}}).error,'invalid_draft');
  const draft={kind:'notification',expected:0,body:{title:'<script>alert(1)</script>',message:'Draft only'}};
  const race=await Promise.all([concurrent(auth('admin')+query('save_draft',draft)),concurrent(auth('owner')+query('save_draft',draft))]);
  assert.equal(race.filter(x=>x.status==='draft').length,1);
  assert.equal(race.filter(x=>x.error==='version_conflict').length,1);
  const id=race.find(x=>x.id).id;
  assert.throws(()=>as('admin','review_notification',{kind:'notification',expected:id}),/Admin access denied/);
  assert.equal(as('owner','review_notification',{kind:'notification',expected:id}).status,'reviewed');
  assert.equal(as('owner','history',{kind:'notification'})[0].reviewed,true);
  assert.equal(as('owner','rollback',{kind:'notification',expected:id,version:id}).status,'draft');
  assert.equal(as('owner','history',{kind:'notification'}).length,2);
  assert.ok(as('owner','audit').some(row=>row.operation==='save_draft'));
  assert.equal(fingerprint(),before);
  sql("update birga_admin.rate set requests=60,minute=date_trunc('minute',statement_timestamp()) where actor='"+uid.analyst+"';");
  assert.equal(as('analyst','session').error,'rate_limited');
  file('../schema-04-4-admin-rollback.sql');
  assert.throws(()=>as('owner','session'),/does not exist/);
  assert.equal(fingerprint(),before);
  console.log('HAMMASI O‘TDI — PostgreSQL MFA, ACL, RLS, parallel drafts, audit, rollback, SHA-256');
}finally{sql('drop database '+db,'postgres');}
