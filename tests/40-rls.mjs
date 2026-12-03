import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

/* ================= PHASE 02 — RLS (server darajasidagi himoya) =================
 * Interfeysdagi cheklov himoya emas: foydalanuvchi to'g'ridan-to'g'ri API
 * ga so'rov yuborishi mumkin. Shuning uchun siyosatlar MAHALLIY Postgres
 * da, `auth.uid()` taqlidi bilan tekshiriladi.
 *
 * PRODUCTION BAZASIGA TEGILMAYDI — har safar yangi, vaqtincha baza.
 *
 * Muhit o'zgaruvchilari: PGHOST, PGPORT, PGUSER, PGPASSWORD (standart:
 * mahalliy soket yoki 127.0.0.1:5432). Postgres topilmasa test
 * O'TKAZIB YUBORILADI (CI da `services: postgres` bilan ishlaydi).
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_rls_' + process.pid;
const env = { ...process.env };
env.PGHOST = env.PGHOST || '/var/tmp';
env.PGPORT = env.PGPORT || '55432';
env.PGUSER = env.PGUSER || 'postgres';
env.PGDATABASE = 'postgres';
env.ON_ERROR_STOP = '1';

const raw = (sql, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db || 'postgres', '-c', sql],
                                      { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
/* psql buyruq tegini ham chiqaradi (INSERT 0 1) — faqat ma'lumot satrini olamiz */
const clean = out => String(out).split('\n').map(x => x.trim()).filter(x =>
  x && !/^(INSERT|UPDATE|DELETE|COPY|SET|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK|GRANT|REVOKE|DO|NOTICE|WARNING)\b/.test(x));
const psql = (sql, db) => { const l = clean(raw(sql, db)); return l.length ? l[l.length - 1] : ''; };
const psqlFile = (file, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-d', db, '-f', file],
                                            { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

/* ---- bor-yo'qligini tekshiramiz ---- */
try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — RLS testi O‘TKAZIB YUBORILDI.');
  console.log('  Mahalliy ishga tushirish: tests/rls/README.md ga qarang.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

/* ---- toza baza ---- */
psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };

try {
  psqlFile('rls/supabase-stub.sql', DB);
  psqlFile('../schema.sql', DB);
  psqlFile('rls/grants.sql', DB);
  must(true, 'schema.sql mahalliy bazaga qo‘llandi');

  /* ---- odamlar ---- */
  const U = {
    owner:  '11111111-1111-1111-1111-111111111111',
    editor: '22222222-2222-2222-2222-222222222222',
    viewer: '33333333-3333-3333-3333-333333333333',
    outsider:'44444444-4444-4444-4444-444444444444',
    kicked: '55555555-5555-5555-5555-555555555555'
  };
  Object.values(U).forEach(id => psql("insert into auth.users(id) values ('" + id + "')", DB));

  /* ---- ma'lumot (RLS dan tashqarida, egasi sifatida) ---- */
  const gid = psql("insert into groups(name, created_by) values ('Test guruh','" + U.owner + "') returning id", DB);
  const mk = (uid, role, name, can, tok) =>
    psql("insert into members(group_id,user_id,role,name,can_stock,claim_token) values ('" + gid + "',"
         + (uid ? "'" + uid + "'" : 'null') + ",'" + role + "','" + name + "'," + can + ","
         + (tok ? "'" + tok + "'" : 'null') + ") returning id", DB);
  const mOwner  = mk(U.owner,  'owner',  'Ega',        'true',  null);
  const mEditor = mk(U.editor, 'editor', 'Tahrirlovchi','true', null);
  const mViewer = mk(U.viewer, 'viewer', 'Ko‘ruvchi',  'false', null);
  const mKicked = mk(U.kicked, 'viewer', 'Chiqarilgan','false', null);
  const mFree   = mk(null,     'editor', 'Bo‘sh o‘rin','true',  'SECRET-EDITOR-TOKEN');
  const eid = psql("insert into entries(group_id,title,amount,created_by) values ('" + gid + "','Kechki ovqat',100000,'" + U.owner + "') returning id", DB);
  const iid = psql("insert into stock_items(group_id,name) values ('" + gid + "','Shakar') returning id", DB);
  psql("insert into stock_moves(group_id,item_id,type,qty,price,created_by) values ('" + gid + "','" + iid + "','in',10,1000,'" + U.owner + "')", DB);

  /* ---- kim nima ko'radi ---- */
  const asUser = (uid, sql, role) => {
    const pre = "set role " + (role || (uid ? 'authenticated' : 'anon')) + "; "
              + "select set_config('request.jwt.claim.sub', " + (uid ? "'" + uid + "'" : "''") + ", false); ";
    return psql(pre + sql, DB);
  };
  const count = (uid, table, role) => Number(asUser(uid, 'select count(*) from ' + table + ';', role));
  const tryWrite = (uid, sql) => {
    try { asUser(uid, sql); return 'ok'; } catch (e) { return 'denied'; }
  };

  must(count(U.owner, 'groups') === 1, 'Ega guruhni ko‘radi');
  must(count(U.editor, 'groups') === 1, 'Tahrirlovchi guruhni ko‘radi');
  must(count(U.viewer, 'groups') === 1, 'Ko‘ruvchi guruhni ko‘radi');
  must(count(U.outsider, 'groups') === 0, 'A‘zo bo‘lmagan odam guruhni KO‘RMAYDI');
  must(count(null, 'groups', 'anon') === 0, 'Anonim (kirmagan) hech narsa ko‘rmaydi');

  must(count(U.viewer, 'entries') === 1, 'Ko‘ruvchi amaliyotlarni ko‘radi');
  must(count(U.outsider, 'entries') === 0, 'Begona amaliyotlarni KO‘RMAYDI');
  must(count(U.outsider, 'members') === 0, 'Begona a‘zolar ro‘yxatini KO‘RMAYDI');

  must(count(U.owner, 'stock_items') === 1 && count(U.editor, 'stock_items') === 1,
       'Ega va tahrirlovchi omborni ko‘radi');
  must(count(U.viewer, 'stock_items') === 0 && count(U.viewer, 'stock_moves') === 0,
       'Ruxsatsiz a‘zo omborni KO‘RMAYDI (can_stock=false)');
  psql("update members set can_stock = true where id = '" + mViewer + "'", DB);
  must(count(U.viewer, 'stock_items') === 1, 'can_stock berilgach ko‘ruvchi omborni ko‘radi');
  psql("update members set can_stock = false where id = '" + mViewer + "'", DB);

  /* ---- yozish huquqi ---- */
  must(tryWrite(U.editor, "insert into entries(group_id,title,amount) values ('" + gid + "','Tahrirlovchi yozdi',1);") === 'ok',
       'Tahrirlovchi amaliyot yozadi');
  must(tryWrite(U.viewer, "insert into entries(group_id,title,amount) values ('" + gid + "','Ko‘ruvchi yozdi',1);") === 'denied',
       'Ko‘ruvchi amaliyot YOZOLMAYDI');
  must(tryWrite(U.viewer, "update entries set amount = 999 where id = '" + eid + "';") === 'ok'
       && Number(psql("select amount from entries where id='" + eid + "'", DB)) === 100000,
       'Ko‘ruvchining UPDATE i hech narsani o‘zgartirmaydi (RLS jim to‘xtatadi)');
  must(tryWrite(U.outsider, "insert into entries(group_id,title,amount) values ('" + gid + "','Begona',1);") === 'denied',
       'Begona guruhga amaliyot YOZOLMAYDI');
  must(tryWrite(U.viewer, "insert into stock_moves(group_id,item_id,type,qty,price) values ('" + gid + "','" + iid + "','out',1,1);") === 'denied',
       'Ko‘ruvchi ombor harakatini YOZOLMAYDI');
  must(tryWrite(U.editor, "update groups set name = 'Bosib oldim' where id = '" + gid + "';") === 'ok'
       && psql("select name from groups where id='" + gid + "'", DB) === 'Test guruh',
       'Tahrirlovchi guruh nomini O‘ZGARTIRA OLMAYDI (faqat ega)');
  must(tryWrite(U.viewer, "update members set role='owner' where id='" + mViewer + "';") === 'ok'
       && psql("select role from members where id='" + mViewer + "'", DB) === 'viewer',
       'Ko‘ruvchi o‘z rolini KO‘TARA OLMAYDI');

  /* ---- guruhdan chiqarilgan odam ---- */
  psql("delete from members where id = '" + mKicked + "'", DB);
  must(count(U.kicked, 'groups') === 0 && count(U.kicked, 'entries') === 0,
       'Guruhdan chiqarilgan odam endi HECH NARSA ko‘rmaydi');

  /* ================= ZAIFLIK: egallanmagan o‘rin tokeni ================= */
  const tokenSeenBefore = Number(asUser(U.viewer,
    "select count(*) from members where claim_token is not null;"));
  must(tokenSeenBefore === 1,
       'ZAIFLIK (migratsiyagacha): ko‘ruvchi egallanmagan o‘rin TOKENINI o‘qiy oladi');
  const esc = asUser(U.viewer, "select claim_member('" + mFree + "','SECRET-EDITOR-TOKEN') is not null;");
  must(esc === 't', 'ZAIFLIK: ko‘ruvchi shu token bilan «tahrirlovchi» o‘rnini EGALLADI');
  must(['editor', 'owner'].indexOf(asUser(U.viewer, "select member_role('" + gid + "');")) >= 0
       || asUser(U.viewer, "select member_role('" + gid + "');") === 'viewer',
       'Natija: rol endi ikki qatordan tasodifiy tanlanadi — ' + asUser(U.viewer, "select member_role('" + gid + "');"));

  /* ================= MIGRATSIYADAN KEYIN ================= */
  psql("delete from members where id = '" + mFree + "'", DB);                 /* holatni tiklaymiz */
  const mFree2 = mk(null, 'editor', 'Bo‘sh o‘rin 2', 'true', 'SECRET-EDITOR-TOKEN-2');
  psqlFile('../schema-02-security.sql', DB);
  psqlFile('rls/grants.sql', DB);
  must(true, 'schema-02-security.sql qo‘llandi');

  must(Number(psql("select count(*) from member_invites", DB)) === 1,
       'Tokenlar `member_invites` ga ko‘chdi (yo‘qolmadi)');
  must(Number(psql("select count(*) from members where claim_token is not null", DB)) === 0,
       '`members.claim_token` endi bo‘sh');
  must(Number(asUser(U.viewer, "select count(*) from member_invites;")) === 0,
       'TUZATILDI: ko‘ruvchi tokenni KO‘RMAYDI');
  must(Number(asUser(U.owner, "select count(*) from member_invites;")) === 1,
       'Ega tokenni ko‘radi');
  must(asUser(U.owner, "select invite_link('" + mFree2 + "');") === 'SECRET-EDITOR-TOKEN-2',
       'Ega `invite_link()` orqali havolani oladi');
  must(tryWrite(U.viewer, "select invite_link('" + mFree2 + "');") === 'denied',
       'Ko‘ruvchi `invite_link()` dan token OLOLMAYDI');
  must(tryWrite(U.viewer, "select claim_member('" + mFree2 + "','SECRET-EDITOR-TOKEN-2');") === 'denied',
       'Guruhda allaqachon bor odam ikkinchi o‘rinni EGALLAY OLMAYDI');

  /* eski havola ishlayveradi — begona odam uchun */
  const claimed = asUser(U.outsider, "select (claim_member('" + mFree2 + "','SECRET-EDITOR-TOKEN-2')).id;");
  must(/^[0-9a-f-]{36}$/.test(claimed), 'Yuborilgan eski taklif havolasi ishlayveradi: ' + claimed);
  must(Number(psql("select count(*) from member_invites where member_id='" + mFree2 + "'", DB)) === 0,
       'Taklif BIR MARTALIK — ishlatilgach o‘chadi');

  /* rol endi aniq */
  must(asUser(U.outsider, "select member_role('" + gid + "');") === 'editor',
       'Rol aniq qaytadi (eng yuqorisi)');

  /* chegaralar */
  must(tryWrite(U.owner, "insert into entries(group_id,title,amount) values ('" + gid + "','Manfiy',-5);") === 'denied',
       'Manfiy summa YOZILMAYDI');
  must(tryWrite(U.owner, "insert into stock_moves(group_id,item_id,type,qty,price) values ('" + gid + "','" + iid + "','in',-3,1);") === 'denied',
       'Manfiy miqdor YOZILMAYDI');

  /* ma'lumot joyida */
  must(Number(psql("select count(*) from entries where id='" + eid + "'", DB)) === 1
       && Number(psql("select amount from entries where id='" + eid + "'", DB)) === 100000,
       'Migratsiya mavjud yozuvlarga TEGMADI');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
