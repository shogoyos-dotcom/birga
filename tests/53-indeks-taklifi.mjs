import { execFileSync } from 'node:child_process';

/* ======= PHASE 03.2 — SIYOSAT VA INDEKS TAKLIFI (schema-03-indekslar.sql)
 *
 * Taklif FAQAT tezlik uchun. Shuning uchun test eng avvalo RUXSATLAR
 * O'ZGARMAGANINI isbotlaydi: bir xil matritsa taklifdan oldin, keyin
 * va qaytargandan keyin AYNAN bir xil natija berishi shart.
 *
 * MA'LUMOTGA TEGILMAYDI — yozuvlar soni va nazorat summasi ham
 * solishtiriladi. Hammasi vaqtincha mahalliy bazada; PRODUCTION
 * BAZASIGA ULANILMAYDI.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_ix_' + process.pid;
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
const psqlFile = (file, db, vars) => {
  const a = ['-v', 'ON_ERROR_STOP=1', '-At', '-q'];
  Object.keys(vars || {}).forEach(k => { a.push('-v', k + '=' + vars[k]); });
  a.push('-d', db, '-f', file);
  return execFileSync('psql', a, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
};

try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — indeks taklifi testi O‘TKAZIB YUBORILDI.');
  console.log('  Mahalliy ishga tushirish: tests/rls/README.md ga qarang.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };

try {
  /* Tartib MUHIM: Supabase ning huquqlari (grants.sql) avval, PHASE 02
     ning `revoke` lari esa ularning USTIGA tushadi — jonli serverda ham
     shunday. Teskari qilsa `anon` ga EXECUTE qaytib qolardi. */
  psqlFile('rls/supabase-stub.sql', DB);
  psqlFile('../schema.sql', DB);
  psqlFile('rls/grants.sql', DB);
  psqlFile('../schema-02-security.sql', DB);
  must(true, 'schema.sql + grants + schema-02-security.sql qo‘llandi');

  /* ---------- odamlar va ma'lumot ---------- */
  const U = {
    owner:   'a1111111-1111-1111-1111-111111111111',
    editor:  'a2222222-2222-2222-2222-222222222222',
    viewer:  'a3333333-3333-3333-3333-333333333333',
    stocker: 'a4444444-4444-4444-4444-444444444444',
    outsider:'a5555555-5555-5555-5555-555555555555'
  };
  Object.values(U).forEach(id => psql("insert into auth.users(id) values ('" + id + "')", DB));
  const gid = psql("insert into groups(name, created_by) values ('Matritsa guruhi','" + U.owner + "') returning id", DB);
  const mk = (uid, role, name, can) =>
    psql("insert into members(group_id,user_id,role,name,can_stock) values ('" + gid + "','" + uid
         + "','" + role + "','" + name + "'," + can + ") returning id", DB);
  mk(U.owner, 'owner', 'Ega', 'true');
  mk(U.editor, 'editor', 'Tahrirlovchi', 'true');
  const mViewer = mk(U.viewer, 'viewer', 'Ko‘ruvchi', 'false');
  mk(U.stocker, 'viewer', 'Omborchi', 'true');
  const eid = psql("insert into entries(group_id,title,amount,created_by) values ('" + gid + "','Kechki ovqat',100000,'" + U.owner + "') returning id", DB);
  const iid = psql("insert into stock_items(group_id,name) values ('" + gid + "','Shakar') returning id", DB);
  const sid = psql("insert into stock_moves(group_id,item_id,type,qty,price) values ('" + gid + "','" + iid + "','in',10,1000) returning id", DB);
  const stid = psql("insert into settlements(group_id,amount,from_member,to_member) select '" + gid + "',5000,id,id from members where group_id='" + gid + "' limit 1 returning id", DB);
  const nid = psql("insert into group_notes(group_id,body) values ('" + gid + "','Zametka') returning id", DB);

  /* ---------- hamma ruxsatni bitta satrga yig'adigan matritsa ---------- */
  const asUser = (uid, sql, role) => {
    const pre = 'set role ' + (role || (uid ? 'authenticated' : 'anon')) + '; '
              + "select set_config('request.jwt.claim.sub', " + (uid ? "'" + uid + "'" : "''") + ', false); ';
    return psql(pre + sql, DB);
  };
  const cnt = (uid, t, role) => { try { return asUser(uid, 'select count(*) from ' + t + ';', role); } catch (e) { return 'ERR'; } };
  const wr  = (uid, sql) => { try { asUser(uid, sql); return 'ok'; } catch (e) { return 'denied'; } };

  const TABLES = ['groups', 'members', 'entries', 'settlements', 'stock_items', 'stock_moves', 'group_notes'];
  function matrix() {
    const out = [];
    /* o'qish: har odam har jadvalda nechta qator ko'radi */
    ['owner', 'editor', 'viewer', 'stocker', 'outsider'].forEach(k => {
      TABLES.forEach(t => out.push('r:' + k + ':' + t + '=' + cnt(U[k], t)));
    });
    TABLES.forEach(t => out.push('r:anon:' + t + '=' + cnt(null, t, 'anon')));
    /* yozish: ruxsat bor-yo'qligi VA haqiqatan o'zgardimi */
    const W = [
      ['ins-entry',  "insert into entries(group_id,title,amount) values ('" + gid + "','X',1);"],
      ['upd-entry',  "update entries set amount = 777 where id = '" + eid + "';"],
      ['del-entry',  "delete from entries where amount = 777;"],
      ['ins-move',   "insert into stock_moves(group_id,item_id,type,qty,price) values ('" + gid + "','" + iid + "','out',1,1);"],
      ['upd-move',   "update stock_moves set qty = 99 where id = '" + sid + "';"],
      ['ins-item',   "insert into stock_items(group_id,name) values ('" + gid + "','Yangi');"],
      ['upd-group',  "update groups set name = 'Bosib oldim' where id = '" + gid + "';"],
      ['upd-role',   "update members set role = 'owner' where id = '" + mViewer + "';"],
      ['ins-note',   "insert into group_notes(group_id,body) values ('" + gid + "','Y');"],
      ['upd-note',   "update group_notes set body = 'Z' where group_id = '" + gid + "';"],
      ['ins-settle', "insert into settlements(group_id,amount,from_member,to_member) select '" + gid + "',1,id,id from members where group_id='" + gid + "' limit 1;"]
    ];
    ['owner', 'editor', 'viewer', 'stocker', 'outsider'].forEach(k => {
      W.forEach(([nom, sql]) => {
        out.push('w:' + k + ':' + nom + '=' + wr(U[k], sql));
        /* Har yozuvdan keyin holat asliga qaytariladi, shunda matritsa
           tartibidan qat'i nazar natija bir xil bo'ladi. Tozalash
           ID BO'YICHA: avval `body in ('Y','Z')` bilan edi va
           `upd-note` nomini 'Z' ga o'zgartirgach ASL zametkani
           o'chirib yuborardi — natijada ikkinchi matritsa 0 ko'rsatardi. */
        psql("delete from entries where group_id = '" + gid + "' and id <> '" + eid + "'", DB);
        psql("update entries set amount = 100000 where id = '" + eid + "'", DB);
        psql("delete from stock_moves where group_id = '" + gid + "' and id <> '" + sid + "'", DB);
        psql("update stock_moves set qty = 10 where id = '" + sid + "'", DB);
        psql("delete from stock_items where group_id = '" + gid + "' and id <> '" + iid + "'", DB);
        psql("update groups set name = 'Matritsa guruhi' where id = '" + gid + "'", DB);
        psql("update members set role = 'viewer' where id = '" + mViewer + "'", DB);
        psql("delete from group_notes where group_id = '" + gid + "' and id <> '" + nid + "'", DB);
        psql("update group_notes set body = 'Zametka' where id = '" + nid + "'", DB);
        psql("delete from settlements where group_id = '" + gid + "' and id <> '" + stid + "'", DB);
      });
    });
    /* RPC lari: taklif ularga tegmasligi kerak */
    ['claim_member', 'invite_link', 'add_member', 'new_invite_token'].forEach(fn => {
      out.push('x:anon:' + fn + '=' + psql(
        "select coalesce(has_function_privilege('anon', p.oid, 'execute')::text,'yoq') from pg_proc p "
        + "join pg_namespace n on n.oid = p.pronamespace where n.nspname='public' and p.proname='" + fn + "' limit 1", DB));
    });
    return out.join('\n');
  }

  const hashData = () => psql(
    "select md5(string_agg(t, '|' order by t)) from ("
    + "  select 'g=' || count(*)::text t from groups"
    + "  union all select 'm=' || count(*)::text from members"
    + "  union all select 'e=' || count(*)::text || ':' || coalesce(sum(amount),0)::text from entries"
    + "  union all select 's=' || count(*)::text from settlements"
    + "  union all select 'i=' || count(*)::text from stock_items"
    + "  union all select 'v=' || count(*)::text || ':' || coalesce(sum(qty),0)::text from stock_moves"
    + "  union all select 'n=' || count(*)::text from group_notes) z", DB);

  const before = matrix();
  must(before.split('\n').length >= 90, 'Ruxsat matritsasi yig‘ildi (' + before.split('\n').length + ' ta tekshiruv)');

  /* ---------- tezlik uchun sun'iy ma'lumot ---------- */
  /* Nazorat summasi SHUNDAN KEYIN olinadi: aks holda «ma'lumot
     o'zgardi» degan yolg'on xato chiqardi (sababi — taklif emas,
     shu seed). Matritsaning tozalashi esa faqat O'Z guruhiga tegadi. */
  psqlFile('../tools/yuklama/seed.sql', DB,
           { groups: 30, members: 8, entries: 12000, moves: 6000, receipts: 0, receipt_kb: 1 });
  const dataBefore = hashData();
  const uid1 = '00000000-0000-0000-0000-000000000001';
  const timeOf = () => {
    const out = raw("set role authenticated; select set_config('request.jwt.claim.sub','" + uid1 + "',false); "
      + 'explain (analyze, format json) select jsonb_agg(to_jsonb(e)) from entries e;', DB);
    const m = /"Execution Time":\s*([0-9.]+)/.exec(out);
    return m ? Number(m[1]) : NaN;
  };
  timeOf();                       /* isitib olamiz */
  const msBefore = Math.min(timeOf(), timeOf(), timeOf());

  /* ---------- taklifni qo'llaymiz ---------- */
  psqlFile('../schema-03-indekslar.sql', DB);
  must(true, 'schema-03-indekslar.sql qo‘llandi');
  psqlFile('../schema-03-indekslar.sql', DB);
  must(true, 'ikkinchi marta ham qo‘llandi (idempotent)');

  timeOf();
  const msAfter = Math.min(timeOf(), timeOf(), timeOf());
  console.log('  o‘qish vaqti: ' + msBefore.toFixed(1) + ' ms → ' + msAfter.toFixed(1) + ' ms');
  must(msAfter < msBefore / 2, 'O‘qish kamida IKKI BAROBAR tezlashdi ('
       + msBefore.toFixed(1) + ' → ' + msAfter.toFixed(1) + ' ms)');

  /* ---------- eng muhim: ruxsatlar O'ZGARMADI ---------- */
  const after = matrix();
  if (after !== before) {
    const a = before.split('\n'), b = after.split('\n');
    a.forEach((l, i) => { if (l !== b[i]) console.log('  farq: ' + l + '  →  ' + b[i]); });
  }
  must(after === before, 'RUXSATLAR AYNAN BIR XIL qoldi (taklifdan keyin)');
  must(hashData() === dataBefore, 'MA‘LUMOT o‘zgarmadi (soni va yig‘indisi bir xil)');

  /* ---------- `for all` siyosati SELECT ga endi tegmaydi ---------- */
  const forAll = psql("select count(*) from pg_policies where schemaname='public' "
    + "and cmd='ALL' and tablename in ('entries','settlements','stock_items','stock_moves','group_notes','members')", DB);
  must(forAll === '0', 'Jadvallarda `for all` siyosati qolmadi (SELECT da member_role() chaqirilmaydi)');

  const ixs = psql("select string_agg(indexname, ',' order by indexname) from pg_indexes "
    + "where schemaname='public' and indexname in "
    + "('members_user_group_idx','entries_sync_idx','stock_moves_sync_idx','settlements_sync_idx',"
    + "'group_notes_sync_idx','entries_group_date_idx','stock_moves_group_date_idx')", DB);
  must((ixs || '').split(',').length === 7, 'Yettita yangi indeks yaratildi');

  /* delta sinxron so'rovi yangi indeksdan o'tadimi */
  const dplan = raw("set role authenticated; select set_config('request.jwt.claim.sub','" + uid1 + "',false); "
    + 'explain (analyze) select jsonb_agg(to_jsonb(e)) from entries e '
    + "where coalesce(e.updated_at, e.created_at) > now() - interval '60 seconds';", DB);
  must(/Index Scan|Bitmap Index Scan/.test(dplan) && !/Seq Scan on entries/.test(dplan),
       'Delta sinxron so‘rovi INDEKS dan o‘tadi (jadvalni to‘liq o‘qimaydi)');

  /* ---------- qaytarish ---------- */
  psqlFile('../schema-03-rollback.sql', DB);
  must(true, 'schema-03-rollback.sql qo‘llandi');
  const back = matrix();
  must(back === before, 'Qaytargandan keyin ham ruxsatlar BIR XIL');
  must(hashData() === dataBefore, 'Qaytarish ham ma‘lumotga tegmadi');
  const left = psql("select count(*) from pg_indexes where schemaname='public' and indexname in "
    + "('members_user_group_idx','entries_sync_idx','stock_moves_sync_idx','settlements_sync_idx',"
    + "'group_notes_sync_idx','entries_group_date_idx','stock_moves_group_date_idx')", DB);
  must(left === '0', 'Qaytarishda yangi indekslar olib tashlandi');
  const sel = psql("select count(*) from pg_policies where schemaname='public' "
    + "and policyname='e_select' and qual like '%is_member%'", DB);
  must(sel === '1', '`e_select` asl `is_member()` shakliga qaytdi');

  /* ---------- xavfsizlik taklifi buzilmadi ---------- */
  must(psql("select has_function_privilege('anon', 'public.claim_member(uuid,text)', 'execute')::text", DB) === 'false',
       'PHASE 02 himoyasi joyida: `anon` claim_member() ni CHAQIRA OLMAYDI');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI (' + 0 + ' xato)'));
process.exit(fails ? 1 : 0);
