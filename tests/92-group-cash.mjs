import assert from 'node:assert/strict';
import {execFile,execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file,import.meta.url),'utf8');
const setup = [
  read('./rls/supabase-stub.sql'),
  read('../schema.sql'),
  read('./rls/grants.sql'),
  read('../schema-06-1E-group-cash.sql'),
  read('../schema-06-1E1-group-cash-page.sql')
];
const owner='00000000-0000-4000-8000-000000000001';
const viewer='00000000-0000-4000-8000-000000000002';
const outside='00000000-0000-4000-8000-000000000003';
const group='00000000-0000-4000-8000-000000000010';
const item='00000000-0000-4000-8000-000000000011';
const buy='00000000-0000-4000-8000-000000000020';
const sale='00000000-0000-4000-8000-000000000021';
const payment='00000000-0000-4000-8000-000000000022';
const auth=id=>`set role authenticated; set request.jwt.claim.sub='${id}';`;
const purchase=`group_cash_create_move('${group}','${buy}','${item}','purchase',2,500000,400000,'2026-01-01',null,null)`;
const settle=`group_cash_post_payment('${group}','${buy}','${payment}',600000)`;
const scenario=`
begin;
insert into auth.users(id) values ('${owner}'),('${viewer}'),('${outside}');
insert into groups(id,name,created_by) values ('${group}','Synthetic group','${owner}');
insert into members(group_id,user_id,role,name,can_stock) values
  ('${group}','${owner}','owner','QA Owner',true),('${group}','${viewer}','viewer','QA Viewer',true);
insert into stock_items(id,group_id,name) values ('${item}','${group}','QA item');
${auth(owner)}
do $$
begin
  perform ${purchase};
  perform ${purchase};
  if (group_cash_summary('${group}')->'balances'->>'UZS')::bigint <> -400000 then raise exception 'partial balance'; end if;
  if (select total-initial_paid from group_cash_moves where id='${buy}') <> 600000 then raise exception 'debt'; end if;
  perform ${settle};
  perform ${settle};
  if (group_cash_summary('${group}')->'balances'->>'UZS')::bigint <> -1000000 then raise exception 'settlement balance'; end if;
  perform group_cash_create_move('${group}','${sale}','${item}','sale',1,250000,250000,'2026-01-01',null,null);
  if (group_cash_summary('${group}')->'balances'->>'UZS')::bigint <> -750000 then raise exception 'sale balance'; end if;
  if (select count(*) from stock_moves) <> 2 or (select count(*) from group_cash_payments) <> 3 then raise exception 'duplicate rows'; end if;
  if exists(select 1 from entries) then raise exception 'personal split side effect'; end if;
  begin
    perform group_cash_post_payment('${group}','${buy}',gen_random_uuid(),1);
    raise exception 'overpayment allowed';
  exception when invalid_parameter_value then null;
  end;
  begin
    update stock_moves set price=1 where id='${buy}';
    raise exception 'managed move changed';
  exception when object_not_in_prerequisite_state then null;
  end;
  perform group_cash_reverse_move('${group}','${sale}','${outside}',250000,'2026-01-02');
  perform group_cash_reverse_move('${group}','${sale}','${outside}',250000,'2026-01-02');
  if (group_cash_summary('${group}')->'balances'->>'UZS')::bigint <> -1000000 then raise exception 'reversal balance'; end if;
  if (select count(*) from stock_moves) <> 3 then raise exception 'duplicate reversal'; end if;
end $$;
do $$
declare oldest uuid := '00000000-0000-4000-8000-000000000041';
declare oldestDebt jsonb;
begin
  perform group_cash_create_move('${group}',oldest,'${item}','purchase',1,1000,0,'2026-02-01',null,null);
  for i in 1..201 loop
    perform group_cash_create_move('${group}',gen_random_uuid(),'${item}','purchase',1,100,100,'2026-02-02',null,null);
  end loop;
  if jsonb_array_length(group_cash_page('${group}',200,false)->'moves') <> 5 then raise exception 'older page missing'; end if;
  oldestDebt := group_cash_page('${group}',0,true)->'moves';
  if jsonb_array_length(oldestDebt)<>1 or (oldestDebt->0->>'id')::uuid<>oldest then raise exception 'old debt missing'; end if;
  perform group_cash_post_payment('${group}',oldest,gen_random_uuid(),1000);
  if jsonb_array_length(group_cash_page('${group}',0,true)->'moves')<>0 then raise exception 'old debt still open'; end if;
end $$;
savepoint partial_refund;
do $$
declare original uuid := gen_random_uuid();
declare undo uuid := gen_random_uuid();
begin
  perform group_cash_create_move('${group}',original,'${item}','sale',1,15000,15000,'2026-04-01',null,null);
  perform group_cash_reverse_move('${group}',original,undo,6000,'2026-05-01');
  if (select total-initial_paid from group_cash_moves where id=undo) <> 9000 then raise exception 'partial refund outstanding'; end if;
  if (select reversed_by from group_cash_moves where id=original) <> undo then raise exception 'original sale not linked'; end if;
  if not exists(select 1 from stock_moves where id=undo and type='in' and cash_reverses=original and price=15000) then raise exception 'stock refund must keep its full nominal value'; end if;
  if (select sum(amount) from group_cash_payments where move_id=undo) <> 6000 then raise exception 'cash must reflect actual refund'; end if;
end $$;
rollback to partial_refund;
release savepoint partial_refund;
savepoint fractional_purchase;
do $$
declare fractional uuid := gen_random_uuid();
begin
  perform group_cash_create_move('${group}',fractional,'${item}','purchase',1.13,2550,2882,'2026-02-03',null,null);
  if (select total-initial_paid from group_cash_moves where id=fractional) <> 0 then raise exception 'fractional purchase left debt'; end if;
end $$;
rollback to fractional_purchase;
release savepoint fractional_purchase;
reset role;
${auth(viewer)}
do $$
begin
  if (select count(*) from stock_moves) <> 205 then raise exception 'stock grant lost'; end if;
  if exists(select 1 from group_cash_moves) or exists(select 1 from group_cash_payments) then raise exception 'stock grant exposed cash'; end if;
  begin perform ${settle}; raise exception 'viewer wrote cash'; exception when insufficient_privilege then null; end;
end $$;
reset role;
${auth(outside)}
do $$ begin
  if exists(select 1 from stock_moves) or exists(select 1 from group_cash_moves) then raise exception 'cross-account leak'; end if;
  begin perform ${purchase}; raise exception 'outsider wrote cash'; exception when insufficient_privilege then null; end;
end $$;
reset role;
commit;
`;

if(process.env.BIRGA_PGLITE_PATH){
  const {PGlite}=await import(pathToFileURL(process.env.BIRGA_PGLITE_PATH));
  const db=new PGlite();
  try{
    for(const sql of [...setup,scenario])await db.exec(sql);
    const rollback=read('../schema-06-1E-group-cash-rollback.sql');
    await db.exec(read('../schema-06-1E1-group-cash-page-rollback.sql'));
    await assert.rejects(db.exec(rollback),/Cash records exist/);
    await db.exec('rollback');
    assert.equal((await db.query('select count(*) from group_cash_moves')).rows[0].count,205);
  }finally{await db.close();}
}else{
  assert.ok(!process.env.PGSERVICE && !process.env.PGHOSTADDR && /^127\.0\.0\.1$|^localhost$|^::1$/.test(process.env.PGHOST||''),'Set PGHOST to the isolated loopback fixture');
  const db='allwallet_cash_test_'+process.pid;
  const run=(name,input)=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-q','-d',name],{input,encoding:'utf8',stdio:['pipe','pipe','pipe']});
  run('postgres','create database '+db);
  try{
    for(const sql of [...setup,scenario])run(db,sql);
    const move='00000000-0000-4000-8000-000000000030';
    const independent=['00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000032'];
    run(db,`${auth(owner)}select group_cash_create_move('${group}','${move}','${item}','purchase',1,1000000,0,'2026-01-03',null,null);`);
    const post=(id,amount)=>new Promise((resolve,reject)=>{
      const sql=`${auth(owner)}select group_cash_post_payment('${group}','${move}','${id}',${amount});`;
      execFile('psql',['-X','-v','ON_ERROR_STOP=1','-q','-d',db,'-c',sql],
        (error,stdout,stderr)=>error?reject(new Error(stderr)):resolve(stdout));
    });
    const outcomes=await Promise.allSettled(independent.map(id=>post(id,700000)));
    assert.equal(outcomes.filter(result=>result.status==='fulfilled').length,1);
    assert.match(outcomes.find(result=>result.status==='rejected').reason.message,/payment_exceeds_balance/);
    const shared='00000000-0000-4000-8000-000000000033';
    await Promise.all([post(shared,300000),post(shared,300000)]);
    const result=execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-At','-d',db,'-c',
      `select count(*),sum(amount) from group_cash_payments where move_id='${move}'`],{encoding:'utf8'}).trim();
    assert.equal(result,'2|1000000');
  }finally{run('postgres','drop database '+db);}

}
const source=read('../src/index.html');
const fifoStart=source.indexOf('function fifoOrder(');
const engine=vm.createContext({});
vm.runInContext(source.slice(fifoStart,source.indexOf('function monthStock(',fifoStart)),engine);
const ledger=[
  {id:'A',date:'2026-01-01',type:'in',qty:0.5,price:100},
  {id:'B',date:'2026-01-01',type:'in',qty:1.5,price:200},
  {id:'sale',date:'2026-01-02',type:'out',qty:1,price:300},
  {id:'reverse',date:'2026-01-03',type:'in',qty:1,price:300,cashReverses:'sale'}
];
const reverted=engine.fifoMoves(ledger);
assert.equal(reverted.leftQty,2);
assert.equal(reverted.leftValue,350);
assert.equal(reverted.sale,0);
assert.equal(reverted.perMove.reverse.cost,-150);
assert.equal(reverted.perMove.reverse.sale,-300);
console.log('PASS — group cash partial purchase, settlement, sale, idempotency and RLS');
