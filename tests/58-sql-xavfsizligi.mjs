import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

/* ====== PHASE 03.3 — SQL TAKLIFLARINING XAVFSIZLIGI ================
 * `schema-03-indekslar.sql` va `schema-03-delta.sql` — foydalanuvchi
 * QO'LDA ishga tushiradigan fayllar. Shuning uchun ularda xato
 * bo'lsa, baza YARIM holatda qolmasligi kerak.
 *
 * Tekshiriladi:
 *   1) hammasi bitta TRANZAKSIYADA: ataylab buzilgan nusxa
 *      qo'llanganda birorta o'zgarish QOLMAYDI;
 *   2) RPC EXECUTE huquqlari: PUBLIC, `anon` va `authenticated`;
 *   3) SECURITY DEFINER funksiyalarida `search_path` qotirilgan
 *      (aks holda `search_path` ni almashtirib o'zining jadvalini
 *      qo'yish mumkin — klassik hujum);
 *   4) RLS siyosatlari migratsiyadan oldin va keyin BIR XIL
 *      natija beradi (ruxsat matritsasi `53-indeks-taklifi.mjs` da,
 *      bu yerda siyosatlarning STRUKTURASI);
 *   5) moliyaviy yozuvlar kanonik hash bilan: migratsiya ham,
 *      rollback ham summalarga TEGMAYDI.
 *
 * Vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_sqlsec_' + process.pid;
const env = { ...process.env };
env.PGHOST = env.PGHOST || '/var/tmp';
env.PGPORT = env.PGPORT || '55432';
env.PGUSER = env.PGUSER || 'postgres';
env.PGDATABASE = 'postgres';
env.PGOPTIONS = '-c client_min_messages=warning';

const raw = (sql, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db || 'postgres', '-c', sql],
                                      { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const clean = out => String(out).split('\n').map(x => x.trim()).filter(x =>
  x && !/^(INSERT|UPDATE|DELETE|COPY|SET|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK|GRANT|REVOKE|DO|NOTICE|WARNING)\b/.test(x));
const psql = (sql, db) => { const l = clean(raw(sql, db)); return l.length ? l[l.length - 1] : ''; };
const file = (f, db, vars) => {
  const a = ['-v', 'ON_ERROR_STOP=1', '-At', '-q'];
  Object.keys(vars || {}).forEach(k => a.push('-v', k + '=' + vars[k]));
  a.push('-d', db, '-f', f);
  return execFileSync('psql', a, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
};
const tryFile = (f, db) => { try { file(f, db); return 'ok'; } catch (e) { return 'err'; } };

try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — SQL xavfsizligi testi O‘TKAZIB YUBORILDI.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };
const U1 = 'ca111111-1111-1111-1111-111111111111';
const G  = 'cb111111-0000-0000-0000-000000000001';

/* siyosatlar «qoliplari» — strukturani solishtirish uchun */
const policies = () => psql(
  "select string_agg(tablename || ':' || policyname || ':' || cmd, '|' order by tablename, policyname) "
  + "from pg_policies where schemaname='public'", DB);
/* moliyaviy kanonik hash — `tools/backend/hisob.sh` dagidek */
const money = () => psql(
  "select md5(string_agg(t,'|' order by t)) from ("
  + " select 'e='||count(*)::text||':'||coalesce(sum(amount),0)::text t from entries"
  + " union all select 's='||count(*)::text||':'||coalesce(sum(amount),0)::text from settlements"
  + " union all select 'v='||count(*)::text||':'||coalesce(sum(qty),0)::text||':'||coalesce(sum(price),0)::text from stock_moves"
  + ") z", DB);
/* SECURITY DEFINER funksiyalarida `search_path` bormi */
const definersNoPath = () => psql(
  "select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p "
  + "join pg_namespace n on n.oid = p.pronamespace "
  + "where n.nspname = 'public' and p.prosecdef "
  + "and not exists (select 1 from unnest(coalesce(p.proconfig,'{}'::text[])) c "
  + "                 where c like 'search\\_path=%')", DB);
/* kimga EXECUTE berilgan */
const grants = who => psql(
  "select coalesce(string_agg(p.proname || '=' "
  + "  || has_function_privilege('" + who + "', p.oid, 'execute')::text, ',' order by p.proname), '') "
  + "from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
  + "where n.nspname='public' and p.prokind='f'", DB);

try {
  file('rls/supabase-stub.sql', DB);
  file('../schema.sql', DB);
  file('rls/grants.sql', DB);
  file('../schema-02-security.sql', DB);
  must(true, 'schema.sql + grants + schema-02-security.sql qo‘llandi');

  psql("insert into auth.users(id) values ('" + U1 + "')", DB);
  psql("insert into groups(id,name,created_by) values ('" + G + "','Ofis','" + U1 + "')", DB);
  psql("insert into members(group_id,user_id,role,name,can_stock) values ('" + G + "','" + U1 + "','owner','Ega',true)", DB);
  psql("insert into entries(group_id,title,amount) values ('" + G + "','Kanselyariya',480000),('" + G + "','Kartridj',125000)", DB);
  psql("insert into stock_items(id,group_id,name) values ('cd111111-0000-0000-0000-000000000001','" + G + "','Shakar')", DB);
  psql("insert into stock_moves(group_id,item_id,type,qty,price) values ('" + G + "','cd111111-0000-0000-0000-000000000001','in',10,1000)", DB);

  const pol0 = policies(), money0 = money();
  const idxCount0 = psql("select count(*) from pg_indexes where schemaname='public'", DB);
  must(!!money0 && money0.length === 32, 'Boshlang‘ich moliyaviy hash olindi');

  /* ============ 1. ATOMARLIK ============
     Fayllarning ataylab BUZILGAN nusxasi qo'llanadi: oxirgi
     `commit;` dan oldin xato SQL qo'shiladi. Agar fayl
     tranzaksiyada bo'lsa — birorta o'zgarish qolmasligi kerak. */
  const tmp = mkdtempSync(join(tmpdir(), 'birga-sqlsec-'));
  for (const name of ['schema-03-indekslar.sql', 'schema-03-delta.sql']) {
    const src = readFileSync(join('..', name), 'utf8');
    must(/^\s*begin;/m.test(src) && /commit;\s*$/m.test(src.trim()),
         name + ': `begin;` va `commit;` bor');
    const broken = src.replace(/commit;\s*$/m,
      "select 1/0;   -- ATAYLAB XATO (test)\ncommit;\n");
    const bf = join(tmp, 'broken-' + name);
    writeFileSync(bf, broken, 'utf8');
    must(tryFile(bf, DB) === 'err', name + ': buzilgan nusxa XATO berdi (kutilgani)');
  }
  must(policies() === pol0,
       'ATOMARLIK: buzilgan migratsiyadan keyin siyosatlar O‘ZGARMADI');
  must(psql("select count(*) from pg_indexes where schemaname='public'", DB) === idxCount0,
       'ATOMARLIK: indekslar ham o‘zgarmadi');
  must(psql("select count(*) from pg_tables where schemaname='public' and tablename in ('change_log','group_rev','change_log_floor')", DB) === '0',
       'ATOMARLIK: delta jadvallari YARATILMADI');
  must(psql("select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace "
          + "where n.nspname='public' and p.proname in ('sync_rev','sync_delta','my_groups','change_log_prune')", DB) === '0',
       'ATOMARLIK: yangi funksiyalar ham qolmadi');
  must(money() === money0, 'ATOMARLIK: moliyaviy yozuvlar tegilmadi');

  /* ============ 2. ROST MIGRATSIYA ============ */
  file('../schema-03-indekslar.sql', DB);
  file('../schema-03-delta.sql', DB);
  must(true, 'Ikkala taklif ham qo‘llandi');
  must(money() === money0, 'Migratsiyadan keyin moliyaviy hash BIR XIL');

  /* ============ 3. SECURITY DEFINER va `search_path` ============ */
  const bad = definersNoPath();
  must(bad === '', '`search_path` qotirilmagan SECURITY DEFINER funksiya yo‘q'
       + (bad ? ' (topildi: ' + bad + ')' : ''));
  const defs = psql("select string_agg(p.proname, ',' order by p.proname) from pg_proc p "
    + "join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef", DB);
  must(defs.indexOf('my_groups') >= 0 && defs.indexOf('log_change') >= 0,
       'Yangi SECURITY DEFINER funksiyalar ro‘yxatda: ' + defs);

  /* ============ 4. EXECUTE HUQUQLARI ============ */
  const pub = {}, an = {}, au = {};
  grants('public').split(',').forEach(x => { const [k, v] = x.split('='); pub[k] = v === 'true'; });
  grants('anon').split(',').forEach(x => { const [k, v] = x.split('='); an[k] = v === 'true'; });
  grants('authenticated').split(',').forEach(x => { const [k, v] = x.split('='); au[k] = v === 'true'; });

  /* Hech kim chaqirmasligi kerak */
  ['log_change', 'change_log_prune'].forEach(fn => {
    must(pub[fn] === false && an[fn] === false && au[fn] === false,
         '`' + fn + '()`: PUBLIC, anon va authenticated — HECH BIRI chaqira olmaydi');
  });
  /* Faqat kirgan foydalanuvchi */
  ['sync_rev', 'sync_delta', 'claim_member', 'invite_link', 'add_member'].forEach(fn => {
    must(an[fn] === false, '`' + fn + '()`: `anon` chaqira OLMAYDI');
    must(au[fn] === true,  '`' + fn + '()`: `authenticated` chaqira oladi');
  });
  /* `new_invite_token` — faqat server ichida */
  must(an['new_invite_token'] === false && au['new_invite_token'] === false,
       '`new_invite_token()`: na anon, na authenticated chaqira olmaydi');
  /* Yordamchilar: ruxsat beriladi, lekin ular FAQAT o'z ma'lumotini qaytaradi */
  ['my_groups', 'my_stock_groups'].forEach(fn => {
    must(au[fn] === true, '`' + fn + '()`: `authenticated` chaqira oladi (o‘z guruhlari)');
  });
  must(psql("set role authenticated; select set_config('request.jwt.claim.sub','',false); "
          + "select coalesce(array_length(my_groups(),1),0)", DB) === '0',
       'Kirmagan odamga `my_groups()` BO‘SH massiv qaytaradi');

  /* ============ 5. JURNALGA YOZISH HUQUQI ============ */
  const w = (sql) => { try { psql("set role authenticated; "
      + "select set_config('request.jwt.claim.sub','" + U1 + "',false); " + sql, DB); return 'ok'; }
      catch (e) { return 'denied'; } };
  must(w("insert into change_log(group_id,tbl,row_id,op) values ('" + G + "','entries','" + G + "','d');") === 'denied',
       '`change_log` ga qo‘lda yozib bo‘lmaydi');
  must(w("update group_rev set rev=0;") === 'denied', '`group_rev` ni qo‘lda o‘zgartirib bo‘lmaydi');
  must(psql("select count(*) from pg_policies where schemaname='public' "
          + "and tablename in ('change_log','group_rev','change_log_floor') and cmd <> 'SELECT'", DB) === '0',
       'Jurnal jadvallarida SELECT dan boshqa siyosat YO‘Q');

  /* ============ 6. ROLLBACK ============ */
  file('../schema-03-delta-rollback.sql', DB);
  file('../schema-03-rollback.sql', DB);
  must(policies() === pol0, 'ROLLBACK: siyosatlar asl holiga qaytdi');
  must(money() === money0, 'ROLLBACK: moliyaviy yozuvlar tegilmadi');
  must(psql("select count(*) from pg_tables where schemaname='public' "
          + "and tablename in ('change_log','group_rev','change_log_floor')", DB) === '0',
       'ROLLBACK: jurnal jadvallari olib tashlandi');
  must(definersNoPath() === '', 'ROLLBACK dan keyin ham `search_path` siz definer yo‘q');
  must(psql("select has_function_privilege('anon','public.claim_member(uuid,text)','execute')::text", DB) === 'false',
       'ROLLBACK PHASE 02 himoyasini QAYTARMADI (anon hamon chaqira olmaydi)');

  /* ============ 7. IKKI MARTA QO'LLASH ============ */
  file('../schema-03-indekslar.sql', DB);
  file('../schema-03-delta.sql', DB);
  file('../schema-03-indekslar.sql', DB);
  file('../schema-03-delta.sql', DB);
  must(true, 'Ikkala fayl ham ikki marta qo‘llanadi (idempotent)');
  must(money() === money0, 'Takroriy qo‘llashda ham moliyaviy hash bir xil');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
