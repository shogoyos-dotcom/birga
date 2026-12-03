import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

/* ================= PHASE 02.1 — MIGRATSIYA VA ROLLBACK =================
 * • migratsiyani QAYTA ishga tushirish xavfsizmi (idempotentlik)
 * • moliyaviy ma'lumot: ID, qiymat, son va canonical JSON hash —
 *   migratsiyadan oldin, keyin, qayta yurgizgandan keyin va
 *   ikkala rollbackdan keyin
 * • pgcrypto `extensions` sxemasida bo'lgan holat (Supabase dagidek)
 * • eski ilova va yangi ilova migratsiyadan keyin qanday ishlaydi
 *
 * PRODUCTION BAZAGA TEGILMAYDI — har safar yangi, vaqtincha baza.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_mig_' + process.pid;
const env = { ...process.env };
env.PGHOST = env.PGHOST || '/var/tmp';
env.PGPORT = env.PGPORT || '55432';
env.PGUSER = env.PGUSER || 'postgres';
env.PGDATABASE = 'postgres';

const raw = (sql, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db || 'postgres', '-c', sql],
                                      { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const clean = out => String(out).split('\n').map(x => x.trim()).filter(x =>
  x && !/^(INSERT|UPDATE|DELETE|COPY|SET|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK|GRANT|REVOKE|DO|NOTICE|WARNING)\b/.test(x));
const psql = (sql, db) => { const l = clean(raw(sql, db)); return l.length ? l[l.length - 1] : ''; };
const psqlFile = (f, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db, '-f', f],
                                         { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — migratsiya testi O‘TKAZIB YUBORILDI.');
  console.log('  tests/rls/README.md ga qarang.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };

try {
  psqlFile('rls/supabase-stub.sql', DB);
  /* Supabase da pgcrypto `extensions` sxemasida turadi — aynan shu
     holatni yasaymiz: bizning funksiyalarimiz unga TAYANMASLIGI kerak */
  psql('create schema if not exists extensions', DB);
  try { psql('create extension if not exists pgcrypto with schema extensions', DB); } catch (e) {}
  psqlFile('../schema.sql', DB);
  psqlFile('rls/grants.sql', DB);
  must(true, 'Boshlang‘ich sxema + Supabase huquq modeli qo‘llandi');
  must(psql("select count(*) from pg_extension e join pg_namespace n on n.oid=e.extnamespace "
          + "where e.extname='pgcrypto' and n.nspname='extensions'", DB) === '1',
       'pgcrypto `extensions` sxemasida (Supabase dagidek)');

  /* ---- moliyaviy ma'lumot ---- */
  const U = { owner: '11111111-1111-1111-1111-111111111111',
              editor: '22222222-2222-2222-2222-222222222222',
              guest: '33333333-3333-3333-3333-333333333333' };
  Object.values(U).forEach(id => psql("insert into auth.users(id) values ('" + id + "')", DB));
  const gid = psql("insert into groups(name, created_by) values ('Pul guruhi','" + U.owner + "') returning id", DB);
  const mOwner = psql("insert into members(group_id,user_id,role,name) values ('" + gid + "','" + U.owner + "','owner','Ega') returning id", DB);
  const mEd = psql("insert into members(group_id,user_id,role,name) values ('" + gid + "','" + U.editor + "','editor','Tahrirlovchi') returning id", DB);
  const mFree = psql("insert into members(group_id,role,name,claim_token) values ('" + gid + "','viewer','Bo''sh o''rin','ESKI-TOKEN-1') returning id", DB);
  const it = psql("insert into stock_items(group_id,name) values ('" + gid + "','Shakar') returning id", DB);
  psql("insert into entries(group_id,title,amount,paid_by,occurred_on,splits) values "
     + "('" + gid + "','Kechki ovqat',450000,'" + mOwner + "','2026-11-06',"
     + "'[{\"member_id\":\"" + mOwner + "\",\"share\":225000},{\"member_id\":\"" + mEd + "\",\"share\":225000}]'::jsonb)", DB);
  psql("insert into entries(group_id,title,amount,paid_by,occurred_on) values ('" + gid + "','Kanselyariya',720000,'" + mEd + "','2026-11-08')", DB);
  psql("insert into settlements(group_id,from_member,to_member,amount,occurred_on) values ('" + gid + "','" + mEd + "','" + mOwner + "',225000,'2026-11-09')", DB);
  psql("insert into stock_moves(group_id,item_id,type,qty,price,occurred_on) values ('" + gid + "','" + it + "','in',100,12000,'2026-11-05')", DB);
  psql("insert into stock_moves(group_id,item_id,type,qty,price,occurred_on) values ('" + gid + "','" + it + "','out',40,17500,'2026-11-07')", DB);

  /* ---- canonical JSON + hash ---- */
  const canonSql = `select coalesce(jsonb_pretty(jsonb_build_object(
      'groups',(select jsonb_agg(to_jsonb(x) order by x.id) from (select id,name,currency,created_by from groups) x),
      'members',(select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,name,role,user_id,can_stock from members) x),
      'entries',(select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,type,title,amount,category,paid_by,occurred_on,splits from entries) x),
      'settlements',(select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,from_member,to_member,amount,occurred_on from settlements) x),
      'stock_items',(select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,name,unit,min_qty,cat from stock_items) x),
      'stock_moves',(select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,item_id,type,qty,price,occurred_on,note,party from stock_moves) x)
    )), '')`;
  const dump = () => clean(raw(canonSql, DB)).join('\n');
  const hash = () => createHash('sha256').update(dump()).digest('hex').slice(0, 16);
  const counts = () => psql("select (select count(*) from entries)||'/'||(select count(*) from settlements)"
    + "||'/'||(select count(*) from stock_moves)||'/'||(select count(*) from stock_items)"
    + "||'/'||(select count(*) from members)||'/'||(select count(*) from groups)", DB);

  const h0 = hash(), c0 = counts();
  must(h0.length === 16 && c0 === '2/1/2/1/3/1', 'Boshlang‘ich holat: ' + c0 + ' · hash ' + h0);

  /* ================= 1. MIGRATSIYA ================= */
  psqlFile('../schema-02-security.sql', DB);
  must(hash() === h0, 'Migratsiyadan keyin canonical hash O‘ZGARMADI: ' + hash());
  must(counts() === c0, 'Yozuvlar soni o‘zgarmadi: ' + counts());
  must(psql("select count(*) from member_invites", DB) === '1', 'Token `member_invites` ga ko‘chdi');
  must(psql("select token from member_invites where member_id='" + mFree + "'", DB) === 'ESKI-TOKEN-1',
       'Token qiymati aynan o‘sha');
  must(psql("select count(*) from members where claim_token is not null", DB) === '0', '`members.claim_token` bo‘sh');

  /* ================= 2. QAYTA ISHGA TUSHIRISH (idempotentlik) ========= */
  let twice = 'ok';
  try { psqlFile('../schema-02-security.sql', DB); } catch (e) { twice = String(e.stderr || e).slice(0, 200); }
  must(twice === 'ok', 'Migratsiyani IKKINCHI marta yurgizish xatosiz: ' + twice);
  must(hash() === h0, 'Qayta yurgizgandan keyin ham hash bir xil');
  must(psql("select count(*) from member_invites", DB) === '1', 'Token ikki marta ko‘chmadi');

  /* ================= 3. TOKEN YARATISH pgcrypto SIZ ================= */
  const asUser = (uid, sql) => psql("set role authenticated; "
    + "select set_config('request.jwt.claim.sub','" + uid + "',false); " + sql, DB);
  const newM = asUser(U.owner, "select (add_member('" + gid + "','Yangi odam')).id;");
  must(/^[0-9a-f-]{36}$/.test(newM), 'add_member() pgcrypto siz ishladi: ' + newM.slice(0, 8));
  const tok = asUser(U.owner, "select invite_link('" + newM + "');");
  must(/^[0-9a-f]{64}$/.test(tok), 'Token 64 belgili olti burchakli (244 bit): ' + tok.slice(0, 12) + '…');
  const tok2 = asUser(U.owner, "select (add_member('" + gid + "','Yana bir')).id;");
  must(asUser(U.owner, "select invite_link('" + tok2 + "');") !== tok, 'Har safar boshqa token');

  /* ================= 4. ESKI ILOVA MIGRATSIYADAN KEYIN ================= */
  /* eski ilova a'zoni to'g'ridan-to'g'ri, token bilan qo'shmoqchi */
  const old = (() => { try {
    return asUser(U.owner, "insert into members(group_id,name,role,claim_token) values ('"
      + gid + "','Eski usul','viewer','ESKI-ILOVA-TOKEN') returning id;");
  } catch (e) { return 'denied'; } })();
  must(psql("select count(*) from members where claim_token is not null", DB) === '0',
       'Eski ilova yozgan token SAQLANMADI (' + (old === 'denied' ? 'rad etildi' : 'tozalandi') + ')');
  /* lekin eski taklif havolasi ishlayveradi */
  must(psql("select count(*) from invite_preview('" + mFree + "','ESKI-TOKEN-1')", DB) === '1',
       'Yuborilgan ESKI taklif havolasi ishlayveradi');
  must(/^[0-9a-f-]{36}$/.test(asUser(U.guest, "select (claim_member('" + mFree + "','ESKI-TOKEN-1')).id;")),
       'Eski havola bilan guruhga qo‘shilish ishlaydi');
  /* ======= 4.1 YAKUNIY TAYYORLIK MATRITSASI (PHASE 03.6) =============
   * Uchta kombinatsiya ham ishlashi SHART. Bu yerda SERVER tomoni
   * tekshiriladi; ilova tomonini `45-rpc-fallback.mjs` tekshiradi.
   */
  const mxSum = psql("select coalesce(sum(amount),0)::text from entries", DB);

  /* (a) ESKI ILOVA + YANGI SQL: a'zo YARATILADI (yo'qolmaydi), faqat
         tokeni tozalanadi — ya'ni eski ilova ishlayveradi */
  must(psql("select count(*) from members where name='Eski usul'", DB) === '1',
       '(a) eski ilova + yangi SQL: a‘zo baribir yaratildi');
  must(asUser(U.owner, "select count(*) from entries where group_id='" + gid + "'")
       === psql("select count(*) from entries where group_id='" + gid + "'", DB),
       '(a) eski ilova guruh amaliyotlarini oldingidek o‘qiydi');
  /* eski ilova yangi a'zoga taklif havolasini `invite_link` siz ham
     olishga urinadi — qatorda token yo'q, ya'ni BO'SH qaytadi va
     ilova xato beradi (jim ishlamaydigan havola bermaydi) */
  must(asUser(U.owner, "select coalesce(max(claim_token),'BOSH') from members where name='Eski usul'")
       === 'BOSH',
       '(a) eski yo‘l bilan token O‘QILMAYDI — havola jim buzuq bo‘lmaydi');

  /* (b) YANGI ILOVA + ESKI SQL: RPC lar yo'q. Server aynan
         `undefined_function` (42883) qaytarishi kerak — ilovaning
         `isMissingFn()` i faqat shunda eski yo'lga qaytadi. */
  const OLD = DB + '_old';
  psql('drop database if exists ' + OLD);
  psql('create database ' + OLD);
  try {
    psqlFile('rls/supabase-stub.sql', OLD);
    psqlFile('../schema.sql', OLD);
    psqlFile('rls/grants.sql', OLD);
    psql("insert into auth.users(id) values ('" + U.owner + "')", OLD);
    const ogid = psql("insert into groups(name, created_by) values ('Eski guruh','"
      + U.owner + "') returning id", OLD);
    const code = (sql) => { try { psql(sql, OLD); return 'ok'; }
      catch (e) { const m = String(e.stderr || e).match(/ERROR:\s*([^\n]*)/); return m ? m[1] : 'xato'; } };
    const e1 = code("select add_member('" + ogid + "','X')");
    const e2 = code("select invite_link('" + mFree + "')");
    must(/does not exist/i.test(e1), '(b) yangi ilova + eski SQL: add_member yo‘q — ' + e1.slice(0, 50));
    must(/does not exist/i.test(e2), '(b) invite_link ham yo‘q — ' + e2.slice(0, 50));
    /* lekin ESKI yo'l (to'g'ridan-to'g'ri insert) ishlayveradi */
    must(psql("insert into members(group_id,name,role,claim_token) values ('"
            + ogid + "','Eski yo''l','viewer','T-1') returning 1", OLD) === '1',
         '(b) eski yo‘l eski SQL da ishlayveradi — ilova yiqilmaydi');
  } finally { psql('drop database if exists ' + OLD); }

  /* (c) YANGI ILOVA + YANGI SQL: `add_member` har safar TO'LIQ qator
         qaytaradi. Bo'sh tana qaytmasligi muhim — ilova bo'sh javobda
         qayta INSERT qilmaydi, ya'ni a'zo umuman yaratilmay qolardi. */
  const r1 = asUser(U.owner, "select count(*) from add_member('" + gid + "','Matritsa')");
  must(r1 === '1', '(c) add_member aynan bitta qator qaytardi: ' + r1);
  must(asUser(U.owner,
    "select count(*) from add_member('" + gid + "','Matritsa 2') where id is not null") === '1',
    '(c) qaytgan qatorda `id` bor — javob bo‘sh emas');
  /* TAKRORIY SO'ROV: bitta odam ikki marta qabul qilsa — noyob indeks */
  const twiceClaim = (() => { try {
    asUser(U.guest, "select (claim_member('" + mFree + "','ESKI-TOKEN-1')).id;"); return 'ok';
  } catch (e) { return 'rad'; } })();
  must(twiceClaim === 'rad' || psql("select count(*) from members where group_id='" + gid
        + "' and user_id='" + U.guest + "'", DB) === '1',
       '(c) takroriy qabul qilish bitta a‘zolikdan ortiq yozmaydi');
  must(psql("select coalesce(sum(amount),0)::text from entries", DB) === mxSum,
       '(c) matritsa moliyaviy ma‘lumotga tegmadi: ' + mxSum);


  const hAfterJoin = hash();

  /* ================= 5. XAVFSIZ ROLLBACK ================= */
  psqlFile('../schema-02-rollback-xavfsiz.sql', DB);
  must(hash() === hAfterJoin, 'Xavfsiz rollback: moliyaviy hash o‘zgarmadi');
  must(psql("select count(*) from member_invites", DB) !== '0', 'Xavfsiz rollback: tokenlar hamon yashirin');
  must(psql("select count(*) from members where claim_token is not null", DB) === '0',
       'Xavfsiz rollback: `claim_token` hamon bo‘sh (zaiflik QAYTMADI)');
  must(psql("select count(*) from pg_indexes where indexname='members_one_per_user'", DB) === '0',
       'Xavfsiz rollback: cheklov indeksi olib tashlandi');
  must(psql("select count(*) from pg_trigger where tgname='entries_group_tg'", DB) === '0',
       'Xavfsiz rollback: guruhlararo trigger olib tashlandi');
  must(psql("select has_function_privilege('anon','public.add_member(uuid, text)','execute')", DB) === 'f',
       'Xavfsiz rollback: EXECUTE huquqlari hamon cheklangan');

  /* ================= 6. TO‘LIQ ROLLBACK ================= */
  const hBeforeFull = hash(), cBeforeFull = counts();
  psqlFile('../schema-02-rollback.sql', DB);
  must(hash() === hBeforeFull, 'To‘liq rollback: canonical hash o‘zgarmadi: ' + hash());
  must(counts() === cBeforeFull, 'To‘liq rollback: yozuvlar soni o‘zgarmadi: ' + counts());
  must(psql("select count(*) from information_schema.tables where table_name='member_invites'", DB) === '0',
       'To‘liq rollback: `member_invites` olib tashlandi');
  must(Number(psql("select count(*) from members where claim_token is not null", DB)) >= 1,
       'To‘liq rollback: tokenlar `members` ga qaytdi — ESKI ZAIFLIK HAM QAYTADI (hujjatda yozilgan)');
  must(psql("select count(*) from pg_trigger where tgname='members_block_token_tg'", DB) === '0',
       'To‘liq rollback: token qo‘riqchisi olib tashlandi');

  /* ================= 7. ROLLBACKDAN KEYIN YANA MIGRATSIYA ============ */
  const hBefore2 = hash();
  psqlFile('../schema-02-security.sql', DB);
  must(hash() === hBefore2, 'Rollbackdan keyin qayta migratsiya: hash o‘zgarmadi');
  must(psql("select count(*) from members where claim_token is not null", DB) === '0',
       'Qayta migratsiya tokenlarni yana yashirdi');
  must(Number(psql("select count(*) from member_invites", DB)) >= 1, 'Tokenlar yana ko‘chdi');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
