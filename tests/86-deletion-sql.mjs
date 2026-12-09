import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
if (!['localhost','127.0.0.1','::1'].includes(process.env.PGHOST)||process.env.PGUSER!=='postgres') {
  console.log('SKIP — loopback PostgreSQL fixture required');
  process.exit(0);
}
const database='birga_deletion_'+process.pid;
function sql(db, text, expected=0) {
  const result=spawnSync('psql',['-X','-Atq','-v','ON_ERROR_STOP=1','-d',db],{input:text,encoding:'utf8'});
  assert.equal(result.status,expected,result.stderr);
  return result.stdout.trim();
}
sql('postgres',`create database ${database};`);
try {
  sql(database,`do $$ begin
    if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
    if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
    if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;
  end $$;`);
  sql(database,readFileSync(new URL('../schema-05-deletion-staging.sql',import.meta.url),'utf8'));
  const id='11111111-1111-4111-8111-111111111111';
  sql(database,`set role authenticated; insert into account_deletion_requests (user_id) values ('${id}');`,3);
  sql(database,'set role anon; select * from account_deletion_requests;',3);
  sql(database,`set role service_role;
    insert into account_deletion_requests (user_id) values ('${id}');
    insert into account_deletion_requests (user_id) values ('${id}') on conflict do nothing;`);
  assert.equal(sql(database,'select count(*) from account_deletion_requests;'),'1');
  console.log('PASS — deletion request queue RLS and repeat request on synthetic database');
}finally{sql('postgres',`drop database ${database};`);}
