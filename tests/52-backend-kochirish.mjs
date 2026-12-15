import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/* ========== BACKEND PORTABILITY — SERVER ALMASHTIRISH =================
 * Supabase Cloud → self-hosted Supabase yoki boshqa PostgreSQL ga
 * o'tishda ma'lumot AYNAN saqlanishi kerak. Shu test IZOLYATSIYALANGAN
 * mahalliy bazada butun zanjirni yuritadi:
 *
 *   «eski server» → tools/backend/zaxira.sh → «yangi server»
 *   → tools/backend/tiklash.sh → solishtirish
 *
 * Tekshiriladi: foydalanuvchi ID lari, moliyaviy yozuvlar, bog'lanishlar
 * (FK), RLS siyosatlari, RPC funksiyalari va ularning huquqlari.
 *
 * PRODUCTION BAZAGA TEGILMAYDI — har safar yangi, vaqtincha baza.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const OLD = 'birga_bp_old_' + process.pid;
const NEW = 'birga_bp_new_' + process.pid;
const env = { ...process.env };
env.PGHOST = env.PGHOST || '/var/tmp';
env.PGPORT = env.PGPORT || '55432';
env.PGUSER = env.PGUSER || 'postgres';
env.PGDATABASE = 'postgres';
const conn = db => `postgresql://${env.PGUSER}@localhost/${db}?host=${env.PGHOST}&port=${env.PGPORT}`;

const raw = (sql, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db || 'postgres', '-c', sql],
                                      { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const clean = out => String(out).split('\n').map(x => x.trim()).filter(x =>
  x && !/^(INSERT|UPDATE|DELETE|COPY|SET|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK|GRANT|REVOKE|DO|NOTICE|WARNING)\b/.test(x));
const psql = (sql, db) => { const l = clean(raw(sql, db)); return l.length ? l[l.length - 1] : ''; };
const psqlAll = (sql, db) => clean(raw(sql, db)).join('\n');
const psqlFile = (f, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db, '-f', f],
                                         { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const sh = (script, args) => execFileSync('bash', [script, ...args],
                                          { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — backend ko‘chirish testi O‘TKAZIB YUBORILDI.');
  console.log('  tests/rls/README.md ga qarang.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

const DIR = mkdtempSync(join(tmpdir(), 'birga-bp-'));
const cleanup = () => {
  try { psql('drop database if exists ' + OLD); } catch (e) {}
  try { psql('drop database if exists ' + NEW); } catch (e) {}
  rmSync(DIR, { recursive: true, force: true });
};

try {
  /* ================= 1. «ESKI SERVER» ================= */
  psql('drop database if exists ' + OLD);
  psql('create database ' + OLD);
  psqlFile('rls/supabase-stub.sql', OLD);
  psqlFile('../schema.sql', OLD);
  psqlFile('rls/grants.sql', OLD);
  must(true, '«Eski server» sxemasi qo‘yildi (jadvallar, RLS, RPC)');

  /* moliyaviy ma'lumot — ID lari aniq */
  const U = { ega: '11111111-1111-1111-1111-111111111111',
              xodim: '22222222-2222-2222-2222-222222222222',
              mehmon: '33333333-3333-3333-3333-333333333333' };
  Object.values(U).forEach(id => psql(`insert into auth.users(id) values ('${id}')`, OLD));
  const gid = psql(`insert into groups(name, created_by) values ('Ofis', '${U.ega}') returning id`, OLD);
  const mEga = psql(`insert into members(group_id,user_id,role,name) values ('${gid}','${U.ega}','owner','Ega') returning id`, OLD);
  const mXod = psql(`insert into members(group_id,user_id,role,name) values ('${gid}','${U.xodim}','editor','Xodim') returning id`, OLD);
  const it = psql(`insert into stock_items(group_id,name,unit) values ('${gid}','Qog''oz','pachka') returning id`, OLD);
  psql(`insert into entries(group_id,title,amount,paid_by,occurred_on,splits) values `
     + `('${gid}','Kanselyariya',480000,'${mEga}','2026-11-05',`
     + `'[{"member_id":"${mEga}","share":240000},{"member_id":"${mXod}","share":240000}]'::jsonb)`, OLD);
  psql(`insert into entries(group_id,title,amount,paid_by,occurred_on) values ('${gid}','Internet',320000,'${mXod}','2026-11-12')`, OLD);
  psql(`insert into settlements(group_id,from_member,to_member,amount,occurred_on) values ('${gid}','${mXod}','${mEga}',240000,'2026-11-20')`, OLD);
  psql(`insert into stock_moves(group_id,item_id,type,qty,price,occurred_on) values ('${gid}','${it}','in',40,12000,'2026-11-05')`, OLD);
  psql(`insert into stock_moves(group_id,item_id,type,qty,price,occurred_on) values ('${gid}','${it}','out',12,19000,'2026-11-09')`, OLD);

  const before = sh('../tools/backend/hisob.sh', [conn(OLD)]);
  const hashOf = t => (t.match(/HASH \| ([0-9a-f]{32})/) || [])[1];
  const uidsOf = t => (t.match(/UIDS \| ([^\n]*)/) || [])[1];
  must(!!hashOf(before), 'Boshlang‘ich canonical hash olindi: ' + (hashOf(before) || '').slice(0, 12));
  must(/entries     \| 2 \| sum=800000/.test(before), 'Moliyaviy sonlar to‘g‘ri: ' + (before.match(/entries[^\n]*/) || [])[0]);

  /* ================= 2. ZAXIRA ================= */
  const out = join(DIR, 'zaxira');
  sh('../tools/backend/zaxira.sh', [conn(OLD), out]);
  must(existsSync(join(out, 'public.dump')), 'Ma‘lumot zaxirasi yaratildi');
  must(existsSync(join(out, 'auth.dump')), 'AUTH (foydalanuvchi ID lari) zaxiralandi');
  const pol = readFileSync(join(out, 'rls-siyosatlar.txt'), 'utf8');
  must(pol.split('\n').filter(Boolean).length >= 10, 'RLS siyosatlari yozib olindi: '
       + pol.split('\n').filter(Boolean).length + ' ta');
  const fns = readFileSync(join(out, 'rpc-funksiyalar.txt'), 'utf8');
  must(/is_member/.test(fns) && /claim_member/.test(fns), 'RPC funksiyalari yozib olindi');
  must(/HASH \|/.test(readFileSync(join(out, 'hisob.txt'), 'utf8')), 'Hash zaxira ichida saqlandi');

  /* zaxira ESKI bazaga tegmadi */
  must(sh('../tools/backend/hisob.sh', [conn(OLD)]) === before,
       'Zaxira olish eski bazani O‘ZGARTIRMADI');

  /* ================= 3. QURUQ YURISH — hech narsa yozilmaydi ===== */
  psql('drop database if exists ' + NEW);
  psql('create database ' + NEW);
  psqlFile('rls/supabase-stub.sql', NEW);
  const dry = sh('../tools/backend/tiklash.sh', [conn(NEW), out]);
  must(/QURUQ YURISH/.test(dry), '«--tasdiq» siz quruq yurish');
  must(psql("select count(*) from pg_tables where schemaname='public'", NEW) === '0',
       'Quruq yurishda NISHON bazaga hech narsa yozilmadi');

  /* ================= 4. «YANGI SERVER» GA TIKLASH ================= */
  const res = sh('../tools/backend/tiklash.sh', [conn(NEW), out, '--tasdiq']);
  must(/AYNAN bir xil/.test(res), 'Tiklash o‘zi solishtirdi va mos keldi');

  const after = sh('../tools/backend/hisob.sh', [conn(NEW)]);
  must(hashOf(after) === hashOf(before),
       'Canonical hash AYNAN bir xil: ' + (hashOf(after) || '').slice(0, 12));
  must(uidsOf(after) === uidsOf(before),
       'Foydalanuvchi ID lari saqlandi: ' + (uidsOf(after) || '').slice(0, 40) + '…');

  /* ---- bog'lanishlar (FK) uzilmaganmi ---- */
  must(psql(`select count(*) from entries e join members m on m.id=e.paid_by `
          + `join groups g on g.id=e.group_id`, NEW) === '2',
       'Amaliyot ↔ a‘zo ↔ guruh bog‘lanishi joyida');
  must(psql(`select count(*) from stock_moves s join stock_items i on i.id=s.item_id`, NEW) === '2',
       'Ombor harakati ↔ tovar bog‘lanishi joyida');
  must(psql(`select count(*) from members where user_id='${U.ega}'`, NEW) === '1',
       'A‘zo o‘z UID iga bog‘langan holda keldi');
  must(psql(`select (splits->0->>'member_id') from entries where title='Kanselyariya'`, NEW) === mEga,
       'Ulushlardagi a‘zo ID si ham o‘zgarmadi');

  /* ---- RLS va RPC ---- */
  const polNew = psqlAll(`select regexp_replace(policyname||' | '||tablename||' | '||cmd||' | '||
                            coalesce(qual,'-')||' | '||coalesce(with_check,'-'), '\\s+', ' ', 'g')
                            from pg_policies where schemaname='public' order by tablename, policyname`, NEW);
  must(polNew.trim() === pol.trim(), 'RLS siyosatlari AYNAN ko‘chdi');
  must(psql("select count(*) from pg_tables t join pg_class c on c.relname=t.tablename "
          + "where t.schemaname='public' and not c.relrowsecurity", NEW) === '0',
       'Hamma jadvalda RLS YOQIQ');
  const fnsNew = psqlAll(`select p.proname||' | '||pg_get_function_identity_arguments(p.oid)||' | '||
                            case when p.prosecdef then 'definer' else 'invoker' end
                            from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                           where n.nspname='public' order by 1`, NEW);
  must(fnsNew.trim() === fns.trim(), 'RPC funksiyalari AYNAN ko‘chdi');

  /* ---- yangi serverda ilova ishlaydimi: RLS haqiqiy foydalanuvchi bilan ---- */
  const asUser = (uid, sql) => psql(`set role authenticated; `
    + `select set_config('request.jwt.claim.sub','${uid}',false); ` + sql, NEW);
  must(asUser(U.ega, `select count(*) from entries`) === '2',
       'Ega yangi serverda o‘z guruhini KO‘RADI');
  must(asUser(U.mehmon, `select count(*) from entries`) === '0',
       'Begona odam yangi serverda ham HECH NARSA ko‘rmaydi (RLS ishlayapti)');

  /* ===== 5. XAVFSIZLIK MIGRATSIYASI QO'LLANGAN BAZA HAM KO'CHADI =====
   * `huquqlar.sql` hamma funksiyaga EXECUTE beradi (Supabase sukuti),
   * ya'ni PHASE 02 ning qat'iy cheklovlari bo'shashib qolishi mumkin
   * edi. Tiklash buni payqab, migratsiyani qayta yuritadi.
   */
  psqlFile('../schema-02-security.sql', OLD);
  const secBefore = sh('../tools/backend/hisob.sh', [conn(OLD)]);
  const out2 = join(DIR, 'zaxira2');
  sh('../tools/backend/zaxira.sh', [conn(OLD), out2]);

  const NEW2 = NEW + '_2';
  psql('drop database if exists ' + NEW2);
  psql('create database ' + NEW2);
  psqlFile('rls/supabase-stub.sql', NEW2);
  try{
    sh('../tools/backend/tiklash.sh', [conn(NEW2), out2, '--tasdiq']);
    must(hashOf(sh('../tools/backend/hisob.sh', [conn(NEW2)])) === hashOf(secBefore),
         'Migratsiyalangan baza ham AYNAN ko‘chdi');
    must(psql("select count(*) from pg_tables where schemaname='public' and tablename='member_invites'", NEW2) === '1',
         'Taklif tokenlari jadvali ham ko‘chdi');
    const acl = psqlAll(`select p.proname||'='||has_function_privilege('anon',p.oid,'execute')
                           from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                          where n.nspname='public' and p.proname in
                                ('claim_member','invite_link','add_member','new_invite_token')
                          order by 1`, NEW2);
    must(/claim_member=false/.test(acl) && /invite_link=false/.test(acl)
         && /add_member=false/.test(acl) && /new_invite_token=false/.test(acl),
         'Qat‘iy EXECUTE cheklovlari BO‘SHASHMADI: ' + acl.replace(/\n/g, ' '));
    must(psql("select count(*) from members where claim_token is not null", NEW2) === '0',
         'Tokenlar yangi serverda ham yashirin');
  } finally { try{ psql('drop database if exists ' + NEW2); }catch(e){} }

  /* ---- eski server tegilmadi ---- */
  must(sh('../tools/backend/hisob.sh', [conn(OLD)]) === secBefore,
       'ESKI serverning moliyaviy ma‘lumoti butun jarayonda o‘zgarmadi');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
