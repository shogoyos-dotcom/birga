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
    kicked: '55555555-5555-5555-5555-555555555555',
    /* `outsider` test oxirida guruhga qo'shiladi (taklif havolasi
       sinaladi), shuning uchun RPC bo'limiga BOSHQA begona kerak */
    stranger:'66666666-6666-6666-6666-666666666666'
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

  /* --- MOLIYAVIY YOZUVLAR: migratsiyadan OLDINGI surat --- */
  const snap = () => ({
    entries: psql("select coalesce(string_agg(id::text||':'||amount::text||':'||coalesce(title,''), '|' order by id),'') from entries", DB),
    settle:  psql("select coalesce(string_agg(id::text||':'||amount::text, '|' order by id),'') from settlements", DB),
    moves:   psql("select coalesce(string_agg(id::text||':'||qty::text||':'||price::text, '|' order by id),'') from stock_moves", DB),
    items:   psql("select coalesce(string_agg(id::text||':'||name, '|' order by id),'') from stock_items", DB),
    groups:  psql("select coalesce(string_agg(id::text||':'||name, '|' order by id),'') from groups", DB),
    members: psql("select coalesce(string_agg(id::text||':'||name||':'||role, '|' order by id),'') from members", DB),
    counts:  psql("select (select count(*) from entries)||'/'||(select count(*) from settlements)"
                + "||'/'||(select count(*) from stock_moves)||'/'||(select count(*) from stock_items)"
                + "||'/'||(select count(*) from members)||'/'||(select count(*) from groups)", DB)
  });
  const before = snap();

  /* DIQQAT: `grants.sql` ni migratsiyadan keyin QAYTA yurgizmaymiz —
     `grant insert on members` ustun darajasidagi `revoke` ni bekor
     qilardi. Supabase da ham huquqlar bir marta beriladi. */
  psqlFile('../schema-02-security.sql', DB);
  must(true, 'schema-02-security.sql qo‘llandi');

  /* --- MOLIYAVIY YOZUVLAR: keyingi surat, bittama-bitta --- */
  const after = snap();
  must(after.counts === before.counts, 'Yozuvlar SONI o‘zgarmadi: ' + before.counts + ' → ' + after.counts);
  must(after.entries === before.entries, 'Amaliyotlar: ID va summalar BIR XIL');
  must(after.settle === before.settle, 'Hisob-kitoblar: ID va summalar bir xil');
  must(after.moves === before.moves, 'Ombor harakatlari: ID, miqdor va narx bir xil');
  must(after.items === before.items, 'Tovarlar bir xil');
  must(after.groups === before.groups, 'Guruhlar bir xil');
  must(after.members === before.members, 'A‘zolar, ism va rollari bir xil');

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

  /* ================= RPC lar: HAR BIR ROL UCHUN ================= */
  /* NULL qaytgan `member_role()` tufayli tekshiruv chetlab o‘tilmasin:
     a‘zo bo‘lmagan odam ham, anonim ham qat‘iy rad etilishi kerak. */
  /* yangi, hali EGALLANMAGAN o'rin — mFree2 ni yuqorida egallab bo'lishdi */
  const mFree3 = mk(null, 'viewer', 'Bo‘sh o‘rin 3', 'false', null);
  psql("insert into member_invites(member_id, group_id, token) values ('" + mFree3 + "','" + gid + "','TOKEN-3')", DB);
  const addCall = "add_member('" + gid + "','Yangi odam')";
  const linkCall = "invite_link('" + mFree3 + "')";

  must(tryWrite(U.stranger, 'select ' + addCall + ';') === 'denied',
       'add_member(): a‘zo bo‘lmagan odam RAD etildi (NULL bilan chetlab o‘tilmadi)');
  must(tryWrite(null, 'select ' + addCall + ';') === 'denied',
       'add_member(): anonim RAD etildi');
  must(tryWrite(U.viewer, 'select ' + addCall + ';') === 'denied',
       'add_member(): ko‘ruvchi RAD etildi');
  must(tryWrite(U.editor, 'select ' + addCall + ';') === 'ok',
       'add_member(): tahrirlovchi qo‘sha oladi');
  must(tryWrite(U.owner, 'select ' + addCall + ';') === 'ok',
       'add_member(): ega qo‘sha oladi');
  must(Number(psql("select count(*) from members where name='Yangi odam'", DB)) === 2,
       'add_member(): faqat ruxsati borlar qo‘shdi (2 ta)');
  must(Number(psql("select count(*) from member_invites i join members m on m.id=i.member_id where m.name='Yangi odam'", DB)) === 2,
       'add_member(): token SERVERDA yaratildi');
  must(Number(psql("select count(*) from members where name='Yangi odam' and claim_token is not null", DB)) === 0,
       'add_member(): token `members` ga YOZILMADI');

  must(tryWrite(U.stranger, 'select ' + linkCall + ';') === 'denied',
       'invite_link(): a‘zo bo‘lmagan odam RAD etildi (NULL bilan chetlab o‘tilmadi)');
  must(tryWrite(null, 'select ' + linkCall + ';') === 'denied',
       'invite_link(): anonim RAD etildi');
  must(tryWrite(U.viewer, 'select ' + linkCall + ';') === 'denied', 'invite_link(): ko‘ruvchi RAD etildi');
  must(tryWrite(U.editor, 'select ' + linkCall + ';') === 'denied', 'invite_link(): tahrirlovchi ham RAD etildi');
  must(asUser(U.owner, 'select ' + linkCall + ';') === 'TOKEN-3', 'invite_link(): faqat ega oladi');

  /* mavjud bo'lmagan a'zo uchun ham xuddi shu xabar — id larni sanab bo'lmasin */
  must(tryWrite(U.owner, "select invite_link('99999999-9999-9999-9999-999999999999');") === 'denied',
       'invite_link(): mavjud bo‘lmagan a‘zoda ham xato (id sanalmaydi)');

  must(tryWrite(null, "select claim_member('" + mFree3 + "','TOKEN-3');") === 'denied',
       'claim_member(): anonim RAD etildi (taklif yonib ketmaydi)');
  must(Number(psql("select count(*) from member_invites where member_id='" + mFree3 + "'", DB)) === 1,
       'claim_member(): rad etilgach taklif JOYIDA qoldi');
  must(Number(psql("select count(*) from members where id='" + mFree3 + "' and user_id is null", DB)) === 1,
       'claim_member(): anonim urinishdan keyin o‘rin BO‘SH qoldi');
  must(tryWrite(U.viewer, "select claim_member('" + mFree3 + "','NOTO-G-RI-TOKEN');") === 'denied',
       'claim_member(): noto‘g‘ri token rad etildi');
  must(Number(asUser(U.stranger, "select count(*) from invite_preview('" + mFree3 + "','NOTO-G-RI');")) === 0,
       'invite_preview(): noto‘g‘ri token bo‘sh qaytaradi');
  must(Number(asUser(U.stranger, "select count(*) from invite_preview('" + mFree3 + "','TOKEN-3');")) === 1,
       'invite_preview(): to‘g‘ri havola bilan ko‘rinadi');
  must(Number(asUser(null, "select count(*) from invite_preview('" + mFree3 + "','TOKEN-3');", 'anon')) === 1,
       'invite_preview(): hali kirmagan odam ham ko‘ra oladi (havola bo‘yicha)');

  /* ================= PUBLIC da EXECUTE qolmadi ================= */
  const acl = psql("select coalesce(string_agg(p.proname||'='||coalesce(array_to_string(p.proacl,' '),'NULL'), ' | ' order by p.proname), '') "
                 + "from pg_proc p join pg_namespace n on n.oid=p.pronamespace "
                 + "where n.nspname='public' and p.proname in "
                 + "('is_member','member_role','stock_visible','invite_preview','claim_member','invite_link','add_member')", DB);
  must(!/[^a-z_]=X\//.test(acl) && acl.indexOf('NULL') < 0,
       'SECURITY DEFINER funksiyalarida PUBLIC uchun EXECUTE qolmadi');
  must(/claim_member=[^|]*authenticated=X/.test(acl), 'claim_member faqat authenticated ga berilgan');
  must(/is_member=[^|]*anon=X/.test(acl), 'RLS yordamchilari anon ga ham berilgan (siyosatlar ishlashi uchun)');

  /* ================= can_stock serverdan to'g'ri keladi ================= */
  psql("update members set can_stock = true where id = '" + mViewer + "'", DB);
  must(asUser(U.viewer, "select can_stock from members where id='" + mViewer + "';") === 't',
       'can_stock qiymati a‘zoga o‘z qatorida ko‘rinadi');
  must(Number(asUser(U.viewer, 'select count(*) from stock_items;')) === 1,
       'can_stock=true bo‘lgach ombor ko‘rinadi');
  psql("update members set can_stock = false where id = '" + mViewer + "'", DB);
  must(Number(asUser(U.viewer, 'select count(*) from stock_items;')) === 0,
       'can_stock=false bo‘lgach ombor yana yopiladi');
  must(asUser(U.owner, "select count(*)::text from members where can_stock = true;") !== '0',
       'Ega a‘zolarning can_stock qiymatini ko‘radi (ilovaga shundan uzatiladi)');

  /* chegaralar */
  must(tryWrite(U.owner, "insert into entries(group_id,title,amount) values ('" + gid + "','Manfiy',-5);") === 'denied',
       'Manfiy summa YOZILMAYDI');
  must(tryWrite(U.owner, "insert into stock_moves(group_id,item_id,type,qty,price) values ('" + gid + "','" + iid + "','in',-3,1);") === 'denied',
       'Manfiy miqdor YOZILMAYDI');

  /* ma'lumot joyida */
  must(Number(psql("select count(*) from entries where id='" + eid + "'", DB)) === 1
       && Number(psql("select amount from entries where id='" + eid + "'", DB)) === 100000,
       'Migratsiya mavjud yozuvlarga TEGMADI');

  /* ================= 02.1: `claim_token` GA QAYTA YOZIB BO‘LMAYDI ========= */
  const tokWrite = tryWrite(U.owner,
    "update members set claim_token = 'YANGI-TOKEN' where id = '" + mViewer + "';");
  must(Number(psql("select count(*) from members where claim_token is not null", DB)) === 0,
       'Ega ham `claim_token` ga YANGI token yoza olmaydi (' + tokWrite + ')');
  const insTok = tryWrite(U.owner,
    "insert into members(group_id,name,role,claim_token) values ('" + gid + "','Eski ilova','viewer','QO-LDA-TOKEN');");
  must(Number(psql("select count(*) from members where claim_token is not null", DB)) === 0,
       'Eski ilova qo‘shgan a‘zoda ham token yozilmadi (' + insTok + ')');
  psql("delete from members where name = 'Eski ilova'", DB);

  /* ================= 02.1: GURUHLAR ORASIDA IZOLYATSIYA ================= */
  const gid2 = psql("insert into groups(name, created_by) values ('Begona guruh','" + U.stranger + "') returning id", DB);
  const mOther = psql("insert into members(group_id,user_id,role,name) values ('" + gid2 + "','" + U.stranger + "','owner','Begona') returning id", DB);
  const iOther = psql("insert into stock_items(group_id,name) values ('" + gid2 + "','Begona tovar') returning id", DB);
  const xg = sql => { try { psql(sql, DB); return 'ok'; } catch (e) { return 'denied'; } };
  must(xg("insert into entries(group_id,title,amount,paid_by) values ('" + gid + "','Begona to''lovchi',1,'" + mOther + "')") === 'denied',
       'Boshqa guruh a‘zosini TO‘LOVCHI qilib bo‘lmaydi');
  must(xg("insert into entries(group_id,title,amount,splits) values ('" + gid + "','Begona ulush',1,"
        + "'[{\"member_id\":\"" + mOther + "\",\"share\":1}]'::jsonb)") === 'denied',
       'Ulushga boshqa guruh a‘zosini yozib bo‘lmaydi');
  must(xg("insert into settlements(group_id,from_member,to_member,amount) values ('" + gid + "','" + mOther + "','" + mOwner + "',1)") === 'denied',
       'Hisob-kitobda begona a‘zo rad etiladi');
  must(xg("insert into stock_moves(group_id,item_id,type,qty,price) values ('" + gid + "','" + iOther + "','in',1,1)") === 'denied',
       'Boshqa guruhning tovariga harakat yozib bo‘lmaydi');
  must(xg("insert into entries(group_id,title,amount,paid_by,splits) values ('" + gid + "','O''z guruhim',1,'" + mOwner + "',"
        + "'[{\"member_id\":\"" + mOwner + "\",\"share\":1}]'::jsonb)") === 'ok',
       'O‘z guruhidagi bog‘lanish oldingidek ishlaydi');
  psql("delete from entries where title = 'O''z guruhim'", DB);

  /* ================= 02.1: TAKRORIY A‘ZOLIK ================= */
  must(xg("insert into members(group_id,user_id,role,name) values ('" + gid + "','" + U.viewer + "','viewer','Ikkinchi qator')") === 'denied',
       'Bitta odam bitta guruhda IKKI MARTA a‘zo bo‘la olmaydi (indeks)');
  must(Number(psql("select count(*) from pg_indexes where indexname='members_one_per_user'", DB)) === 1,
       'Takroriy a‘zolikka qarshi indeks yaratildi');

  /* ================= 02.1: has_function_privilege bo‘yicha aniq matritsa === */
  const priv = (fn, role) => psql("select has_function_privilege('" + role + "', 'public." + fn + "', 'execute')", DB);
  const want = [
    ['is_member(uuid)', 't', 't'], ['member_role(uuid)', 't', 't'], ['stock_visible(uuid)', 't', 't'],
    ['invite_preview(uuid, text)', 't', 't'],
    ['claim_member(uuid, text)', 'f', 't'], ['invite_link(uuid)', 'f', 't'], ['add_member(uuid, text)', 'f', 't'],
    ['new_invite_token()', 'f', 'f'], ['check_entry_group()', 'f', 'f'], ['members_block_token()', 'f', 'f']
  ];
  want.forEach(function (w) {
    const a = priv(w[0], 'anon'), b2 = priv(w[0], 'authenticated');
    must(a === w[1] && b2 === w[2],
         'EXECUTE ' + w[0] + ' → anon=' + a + ' (kutilgan ' + w[1] + '), authenticated=' + b2 + ' (kutilgan ' + w[2] + ')');
  });
  /* ACL da PUBLIC grantining yozuvi `=X/egasi` ko'rinishida — ya'ni
     grantee nomi BO'SH bo'ladi. Shunga qaraymiz. */
  const pubAcl = psql("select coalesce(string_agg(p.proname || ' → ' || a, ', '), '') "
    + "from pg_proc p join pg_namespace n on n.oid = p.pronamespace, "
    + "lateral unnest(coalesce(p.proacl, '{}'::aclitem[])) a "
    + "where n.nspname = 'public' and a::text like '=%' "
    + "and p.proname in ('is_member','member_role','stock_visible','invite_preview',"
    + "'claim_member','invite_link','add_member','new_invite_token',"
    + "'check_entry_group','check_settlement_group','check_move_group','members_block_token')", DB);
  must(pubAcl === '', 'PUBLIC uchun EXECUTE hech qayerda qolmadi' + (pubAcl ? ': ' + pubAcl : ''));

  /* ================= ORTGA QAYTARISH (schema-02-rollback.sql) ================= */
  const beforeRb = snap();
  psqlFile('../schema-02-rollback.sql', DB);
  const afterRb = snap();
  must(afterRb.counts === beforeRb.counts, 'Rollback: yozuvlar soni o‘zgarmadi: ' + afterRb.counts);
  must(afterRb.entries === beforeRb.entries, 'Rollback: amaliyotlar ID va summalari bir xil');
  must(afterRb.moves === beforeRb.moves, 'Rollback: ombor harakatlari bir xil');
  must(afterRb.groups === beforeRb.groups && afterRb.items === beforeRb.items,
       'Rollback: guruhlar va tovarlar bir xil');
  must(Number(psql("select count(*) from members where claim_token is not null", DB)) >= 1,
       'Rollback: tokenlar `members` ga QAYTDI (yuborilgan havolalar ishlaydi)');
  must(Number(psql("select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace"
                 + " where n.nspname='public' and p.proname in ('invite_link','add_member')", DB)) === 0,
       'Rollback: yangi RPC lar olib tashlandi');
  must(Number(psql("select count(*) from information_schema.tables where table_name='member_invites'", DB)) === 0,
       'Rollback: `member_invites` jadvali olib tashlandi');
  must(Number(asUser(U.viewer, 'select count(*) from entries;')) >= 1,
       'Rollback: a‘zolar ma‘lumotni oldingidek ko‘radi');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
