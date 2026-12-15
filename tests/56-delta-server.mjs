import { execFileSync } from 'node:child_process';

/* ====== PHASE 03.3 — DELTA SINXRON (server tomoni) ==================
 * `schema-03-delta.sql` — o'zgarishlar jurnali (`change_log`), guruh
 * revisiyasi (`group_rev`), `sync_rev()` va `sync_delta()`.
 *
 * Eng muhimi — delta FAQAT TIMESTAMP ga tayanmaydi:
 *   • o'chirish (vaqt belgisini o'zgartirmaydi) jurnaldan bilinadi;
 *   • a'zolik bekor qilinishi `sync_rev()` ro'yxatidan tushib qoladi;
 *   • ombor huquqi bekor qilinganda RLS qatorlarni bermaydi;
 *   • jurnal kesilgan bo'lsa `too_old` bayrog'i to'liq sinxronni
 *     talab qiladi — ya'ni ma'lumot jim yo'qolmaydi.
 *
 * Hammasi vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_delta_' + process.pid;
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
const psqlFile = (f, db, vars) => {
  const a = ['-v', 'ON_ERROR_STOP=1', '-At', '-q'];
  Object.keys(vars || {}).forEach(k => a.push('-v', k + '=' + vars[k]));
  a.push('-d', db, '-f', f);
  return execFileSync('psql', a, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
};

try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — delta testi O‘TKAZIB YUBORILDI.');
  console.log('  Mahalliy ishga tushirish: tests/rls/README.md ga qarang.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };

const U = {
  owner:  'ba111111-1111-1111-1111-111111111111',
  stock:  'ba222222-2222-2222-2222-222222222222',  /* can_stock = true */
  plain:  'ba333333-3333-3333-3333-333333333333',  /* ombor yopiq */
  out:    'ba444444-4444-4444-4444-444444444444'   /* a'zo emas */
};
const G  = 'bb111111-0000-0000-0000-000000000001';
const G2 = 'bb111111-0000-0000-0000-000000000002';   /* begona guruh */
const E1 = 'bc111111-0000-0000-0000-000000000001';
const I1 = 'bd111111-0000-0000-0000-000000000001';
const M1 = 'be111111-0000-0000-0000-000000000001';

/* uid nomidan: RLS kuchda */
const as = (uid, sql) => psql("set role authenticated; "
  + "select set_config('request.jwt.claim.sub','" + uid + "',false); " + sql, DB);
const rev = uid => JSON.parse(as(uid, 'select sync_rev();') || '{}');
/* PHASE 03.4: kursor GURUH BO‘YICHA — `{gid: seq}`. Qulaylik uchun
   `0` ni «bo‘sh kursor» deb olamiz, son berilsa esa — G guruhi
   uchun shu qiymat. */
const curArg = c => {
  if (c === 0 || c === undefined || c === null) return '{}';
  if (typeof c === 'number') { const o = {}; o[G] = c; return JSON.stringify(o); }
  return JSON.stringify(c);
};
const delta = (uid, cur, lim) => JSON.parse(
  as(uid, "select sync_delta('" + curArg(cur).replace(/'/g, "''")
     + "'::jsonb," + (lim || 500) + ');'));

try {
  psqlFile('rls/supabase-stub.sql', DB);
  psqlFile('../schema.sql', DB);
  psqlFile('rls/grants.sql', DB);
  psqlFile('../schema-02-security.sql', DB);
  psqlFile('../schema-03-indekslar.sql', DB);
  must(true, 'schema.sql + 02 + 03-indekslar qo‘llandi');

  /* ---------- Ma'lumot DELTA DAN OLDIN yaratiladi ----------
     Shunday qilib «mavjud bazaga qo'shilgan» holat sinaladi: jurnal
     bo'sh bo'lsa ham birinchi sinxron to'liq bo'ladi, keyin delta. */
  Object.values(U).forEach(id => psql("insert into auth.users(id) values ('" + id + "')", DB));
  psql("insert into groups(id,name,created_by) values ('" + G + "','Ofis','" + U.owner + "')", DB);
  psql("insert into groups(id,name,created_by) values ('" + G2 + "','Begona','" + U.out + "')", DB);
  psql("insert into members(id,group_id,user_id,role,name,can_stock) values "
     + "('" + M1 + "','" + G + "','" + U.owner + "','owner','Ega',true),"
     + "('be111111-0000-0000-0000-000000000002','" + G + "','" + U.stock + "','viewer','Omborchi',true),"
     + "('be111111-0000-0000-0000-000000000003','" + G + "','" + U.plain + "','viewer','Koruvchi',false)", DB);
  psql("insert into members(group_id,user_id,role,name) values ('" + G2 + "','" + U.out + "','owner','Begona ega')", DB);
  psql("insert into entries(id,group_id,title,amount,created_by) values "
     + "('" + E1 + "','" + G + "','Kanselyariya',480000,'" + U.owner + "')", DB);
  psql("insert into stock_items(id,group_id,name) values ('" + I1 + "','" + G + "','Shakar')", DB);
  psql("insert into entries(group_id,title,amount) values ('" + G2 + "','Begona amaliyot',999000)", DB);

  psqlFile('../schema-03-delta.sql', DB);
  must(true, 'schema-03-delta.sql qo‘llandi');
  psqlFile('../schema-03-delta.sql', DB);
  must(true, 'ikkinchi marta ham qo‘llandi (idempotent)');

  /* ---------- 1. Mavjud guruhlarga revisiya berildi ---------- */
  must(psql("select count(*) from group_rev", DB) === '2',
       'Mavjud ikkala guruh uchun ham `group_rev` qatori bor');
  must(psql("select rev from group_rev where group_id='" + G + "'", DB) === '0',
       'Boshlang‘ich revisiya 0 — birinchi sinxron baribir to‘liq bo‘ladi');
  must(psql("select count(*) from change_log", DB) === '0',
       'Mavjud ma‘lumot uchun jurnalga yozuv QO‘SHILMADI (ma‘lumotga tegilmadi)');

  /* ---------- 2. Guruhlararo ajratilish ---------- */
  const r0 = rev(U.owner);
  must(Object.keys(r0).length === 1 && r0[G] !== undefined,
       'Ega FAQAT o‘z guruhining revisiyasini ko‘radi (begona guruh yo‘q)');
  must(Object.keys(rev(U.out)).length === 1 && rev(U.out)[G2] !== undefined,
       'Begona ham faqat o‘zinikini ko‘radi');
  const d0 = delta(U.owner, 0);
  must(d0.upd.entries.length === 0 && Object.keys(d0.cur).length === 1 && d0.cur[G] === 0,
       'Jurnal bo‘sh — delta hech narsa bermaydi (to‘liq sinxron kerak)');

  /* ---------- 3. QO'SHISH ---------- */
  psql("insert into entries(id,group_id,title,amount) values "
     + "('bc111111-0000-0000-0000-000000000002','" + G + "','Kartridj',125000)", DB);
  const r1 = rev(U.owner);
  must(r1[G] > 0, 'Yangi yozuv guruh revisiyasini oshirdi: ' + r1[G]);
  const d1 = delta(U.owner, 0);
  must(d1.upd.entries.length === 1 && d1.upd.entries[0].title === 'Kartridj',
       'Delta yangi amaliyotni berdi');
  must(d1.cur[G] === r1[G], 'Kursor revisiyaga teng: ' + d1.cur[G]);
  must(d1.too_old === false && d1.more === false, '`too_old` va `more` — false');

  /* ---------- 4. TAHRIR ---------- */
  psql("update entries set amount = 222000 where id='" + E1 + "'", DB);
  const d2 = delta(U.owner, d1.cur);
  must(d2.upd.entries.length === 1 && Number(d2.upd.entries[0].amount) === 222000,
       'Delta tahrirlangan summani YANGI qiymat bilan berdi: '
       + (d2.upd.entries[0] || {}).amount);
  must(d2.del.entries.length === 0, 'Tahrir «o‘chirish» deb berilmadi');

  /* ---------- 5. O'CHIRISH (eng muhimi) ---------- */
  const r2 = rev(U.owner);
  psql("delete from entries where id='" + E1 + "'", DB);
  const d3 = delta(U.owner, d2.cur);
  must(d3.del.entries.length === 1 && d3.del.entries[0] === E1,
       'O‘CHIRILGAN yozuv delta da ko‘rinadi (timestamp bilan bilib bo‘lmaydi)');
  must(d3.upd.entries.every(e => e.id !== E1),
       'O‘chirilgan yozuv «yangilangan» ro‘yxatida yo‘q');
  must(rev(U.owner)[G] > r2[G], 'O‘chirish ham revisiyani oshirdi');

  /* ---------- 6. Qo'shib, SHU QADAMDA o'chirilgan ---------- */
  const c6 = delta(U.owner, d3.cur).cur;
  psql("insert into entries(id,group_id,title,amount) values "
     + "('bc111111-0000-0000-0000-000000000009','" + G + "','Qisqa umr',1000)", DB);
  psql("delete from entries where id='bc111111-0000-0000-0000-000000000009'", DB);
  const d6 = delta(U.owner, c6);
  must(d6.del.entries.indexOf('bc111111-0000-0000-0000-000000000009') >= 0,
       'Qo‘shib darhol o‘chirilgan yozuv O‘CHIRILGAN deb beriladi');
  must(d6.upd.entries.every(e => e.id !== 'bc111111-0000-0000-0000-000000000009'),
       'U «yangilangan» ro‘yxatda tirilib qolmadi');

  /* ---------- 7. O'chirib, SHU QADAMDA qaytarilgan ---------- */
  const c7 = delta(U.owner, d6.cur).cur;
  psql("insert into entries(id,group_id,title,amount) values "
     + "('bc111111-0000-0000-0000-00000000000a','" + G + "','Qaytdi',7000)", DB);
  const c7b = delta(U.owner, c7).cur;
  psql("delete from entries where id='bc111111-0000-0000-0000-00000000000a'", DB);
  psql("insert into entries(id,group_id,title,amount) values "
     + "('bc111111-0000-0000-0000-00000000000a','" + G + "','Qaytdi 2',8000)", DB);
  const d7 = delta(U.owner, c7b);
  must(d7.del.entries.indexOf('bc111111-0000-0000-0000-00000000000a') < 0,
       'O‘chirib qayta qo‘shilgan yozuv O‘CHIRILGAN deb berilmaydi');
  must(d7.upd.entries.some(e => e.title === 'Qaytdi 2'),
       'U yangi qiymati bilan beriladi');

  /* ---------- 8. OMBOR HUQUQI ----------
     DIQQAT: `I1` tovari delta SQL dan OLDIN qo'shilgan, ya'ni
     jurnalda u yo'q (va bo'lmasligi KERAK — mavjud ma'lumotga
     tegilmaydi). Shuning uchun bu yerda YANGI tovar qo'shiladi. */
  const I2 = 'bd111111-0000-0000-0000-000000000002';
  psql("insert into stock_items(id,group_id,name) values ('" + I2 + "','" + G + "','Guruch')", DB);
  psql("insert into stock_moves(group_id,item_id,type,qty,price) values "
     + "('" + G + "','" + I1 + "','in',10,1000)", DB);
  const dS = delta(U.stock, 0);
  must(dS.upd.stock_items.length >= 1 && dS.upd.stock_moves.length >= 1,
       'Ombor ruxsati bor a‘zo delta da ombor qatorlarini oladi');
  const dP = delta(U.plain, 0);
  must(dP.upd.stock_items.length === 0 && dP.upd.stock_moves.length === 0,
       'Ombor YOPIQ a‘zo delta da ombor qatorlarini OLMAYDI (RLS)');
  must(dP.upd.entries.length >= 1, 'Lekin guruh amaliyotlarini oladi');

  /* ombor huquqi BEKOR qilinadi */
  const cS = delta(U.stock, 0).cur;
  psql("update members set can_stock=false where user_id='" + U.stock + "'", DB);
  const dS2 = delta(U.stock, cS);
  must(dS2.upd.members.some(m => m.user_id === U.stock && m.can_stock === false),
       'Ombor huquqi bekor qilinishi delta da `can_stock=false` bo‘lib keladi');
  must(dS2.upd.stock_items.length === 0 && dS2.upd.stock_moves.length === 0,
       'Bekor qilingach ombor qatorlari kelmaydi');
  must(as(U.stock, 'select count(*) from stock_moves;') === '0',
       'To‘liq o‘qishda ham ombor ko‘rinmaydi');

  /* ---------- 9. A'ZOLIK BEKOR QILINISHI ---------- */
  must(Object.keys(rev(U.plain)).length === 1, 'A‘zo guruhni ko‘rib turadi');
  psql("delete from members where user_id='" + U.plain + "'", DB);
  must(Object.keys(rev(U.plain)).length === 0,
       'Guruhdan chiqarilgach `sync_rev()` ro‘yxatida guruh YO‘Q '
       + '(ilova uni keshdan chiqaradi)');
  const dOut = delta(U.plain, 1);
  must(dOut.upd.entries.length === 0 && Object.keys(dOut.rev).length === 0,
       'Delta ham hech narsa bermaydi');

  /* ---------- 10. PAGINATION ---------- */
  const cPg = delta(U.owner, 0).cur;
  for (let i = 0; i < 7; i++) {
    psql("insert into entries(group_id,title,amount) values ('" + G + "','P" + i + "'," + (1000 + i) + ")", DB);
  }
  const p1 = delta(U.owner, cPg, 3);
  must(p1.more === true, 'Chegara to‘lsa `more = true`');
  must(p1.upd.entries.length === 3, 'Bir qadamda aynan 3 ta yozuv: ' + p1.upd.entries.length);
  const p2 = delta(U.owner, p1.cur, 3);
  must(p2.cur[G] > p1.cur[G], 'Kursor oldinga suriladi');
  const p3 = delta(U.owner, p2.cur, 3);
  must(p3.more === false, 'Oxirgi qadamda `more = false`');
  const seen = [].concat(p1.upd.entries, p2.upd.entries, p3.upd.entries).map(e => e.title);
  must([0,1,2,3,4,5,6].every(i => seen.indexOf('P' + i) >= 0),
       'Uch qadamda yettita yozuvning HAMMASI keldi (bittasi ham tushib qolmadi)');

  /* ---------- 11. `too_old` — jurnal tozalangan (PHASE 03.4) ----------
   * Tozalangan nuqta ALOHIDA jadvalda (`change_log_floor`) yoziladi.
   * Shuning uchun jurnalni QO'LDA o'chirish XAVFLI: watermark
   * yozilmaydi va `too_old` ishlamay qoladi. Quyida ikkalasi ham
   * tekshiriladi — avval xavfli yo'l, keyin to'g'ri yo'l.
   */
  must(delta(U.owner, 0).too_old === false, 'Normal holatda `too_old = false`');
  const minSeq = Number(psql("select min(seq) from change_log where group_id='" + G + "'", DB));

  /* 11a. QO'LDA o'chirish — watermark yozilmaydi, `too_old` CHIQMAYDI.
     Aynan shu sababdan `change_log_prune()` dan boshqa yo'l
     taqiqlanadi (SQL faylidagi ogohlantirish). */
  psql("delete from change_log where seq < " + (minSeq + 3), DB);
  must(psql("select count(*) from change_log_floor where group_id='" + G + "'", DB) === '0',
       'Qo‘lda o‘chirishda watermark YOZILMAYDI (shuning uchun u taqiqlangan)');
  must(delta(U.owner, minSeq).too_old === false,
       'Watermark yo‘q — `too_old` chiqmaydi: qo‘lda tozalash XAVFLI');

  /* 11b. TO'G'RI yo'l — `change_log_prune()` watermark ni yozadi */
  psql("update change_log set at = now() - interval '90 days'", DB);
  const removed = Number(psql("select change_log_prune(interval '30 days')", DB));
  must(removed > 0, 'change_log_prune() jurnalni tozaladi: ' + removed);
  must(Number(psql("select floor from change_log_floor where group_id='" + G + "'", DB)) > 0,
       'Tozalangan nuqta (watermark) yozildi');
  const dOld = delta(U.owner, minSeq);
  must(dOld.too_old === true,
       'Jurnal tozalangan bo‘lsa `too_old = true` — ilova TO‘LIQ sinxronga qaytadi');
  must(dOld.upd.entries.length === 0 && dOld.del.entries.length === 0,
       '`too_old` da yarim ma‘lumot BERILMAYDI');
  /* `sync_rev()` dan olingan urug' esa `too_old` bermaydi */
  must(delta(U.owner, rev(U.owner)).too_old === false,
       '`sync_rev()` urug‘i bilan `too_old` chiqmaydi (tiklanish yo‘li)');

  /* ---------- 12. YOZISH HUQUQI YO'Q ---------- */
  const tryWrite = (uid, sql) => { try { as(uid, sql); return 'ok'; } catch (e) { return 'denied'; } };
  must(tryWrite(U.owner, "insert into change_log(group_id,tbl,row_id,op) values ('" + G + "','entries','" + E1 + "','d');") === 'denied',
       'Foydalanuvchi jurnalga O‘ZI yoza OLMAYDI');
  must(tryWrite(U.owner, "update group_rev set rev = 999999 where group_id='" + G + "';") === 'denied',
       'Revisiyani qo‘lda o‘zgartira olmaydi');
  must(tryWrite(U.owner, "delete from change_log where true;") === 'denied',
       'Jurnalni o‘chira olmaydi');
  must(psql("select has_function_privilege('anon','public.sync_rev()','execute')::text", DB) === 'false',
       '`anon` `sync_rev()` ni CHAQIRA OLMAYDI');
  must(psql("select has_function_privilege('anon','public.sync_delta(jsonb,integer)','execute')::text", DB) === 'false',
       '`anon` `sync_delta()` ni CHAQIRA OLMAYDI');
  must(psql("select has_function_privilege('authenticated','public.log_change()','execute')::text", DB) === 'false',
       'Trigger funksiyasini hech kim qo‘lda chaqira olmaydi');

  /* ---------- 13. PHASE 02 himoyasi joyida ---------- */
  must(psql("select has_function_privilege('anon','public.claim_member(uuid,text)','execute')::text", DB) === 'false',
       'PHASE 02 himoyasi buzilmadi: `anon` `claim_member()` ni chaqira olmaydi');
} finally {
  cleanup();
}

console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
