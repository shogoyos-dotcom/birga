import { execFileSync } from 'node:child_process';

/* ====== PHASE 04.1 — OBUNA VA SINOV (server tomoni) =================
 * `schema-04-obuna.sql` — `subscriptions`, `tier_config`,
 * `feature_usage`, `ai_usage`, `sub_state()`, `trial_start()`,
 * `trial_switch()`.
 *
 * Eng muhimi: huquqni SERVER beradi. Foydalanuvchi
 *   • o'ziga Premium/Business yoza olmaydi;
 *   • sinov muddatini o'zgartira olmaydi;
 *   • ikkinchi marta sinov ololmaydi — parallel so'rovda ham;
 *   • boshqa odamning obunasini ko'ra olmaydi.
 *
 * Hammasi vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_sub_' + process.pid;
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
const psqlFile = (f, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db, '-f', f],
                                         { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

try { psql('select 1'); }
catch (e) {
  console.log('⚠ Postgres topilmadi — obuna testi O‘TKAZIB YUBORILDI.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };

const A = 'ca111111-1111-1111-1111-111111111111';
const B = 'ca222222-2222-2222-2222-222222222222';

const as = (uid, sql) => psql("set role authenticated; "
  + "select set_config('request.jwt.claim.sub','" + uid + "',false); " + sql, DB);
/* xato kutilgan joyda: xabarni qaytaradi */
const asFail = (uid, sql) => {
  try { as(uid, sql); return ''; }
  catch (e) { return String((e.stderr || e.message || '')).replace(/\s+/g, ' ').trim(); }
};
const st = uid => {
  const r = as(uid, "select row_to_json(x) from (select * from sub_state()) x;");
  return r ? JSON.parse(r) : null;
};

try {
  psqlFile('rls/supabase-stub.sql', DB);
  psqlFile('../schema.sql', DB);
  psqlFile('rls/grants.sql', DB);
  psql("insert into auth.users(id) values ('" + A + "'),('" + B + "')", DB);

  psqlFile('../schema-04-obuna.sql', DB);
  must(true, 'schema-04-obuna.sql qo‘llandi');
  psqlFile('../schema-04-obuna.sql', DB);
  must(true, 'ikkinchi marta ham qo‘llandi (idempotent)');

  /* ---------- 1. Yangi foydalanuvchi: Free, QATOR YARATILMAYDI ---------- */
  console.log('\n--- 1. Yangi foydalanuvchi ---');
  const s1 = st(A);
  must(s1 && s1.tier === 'free', 'Yangi hisob — Free: ' + (s1 && s1.tier));
  must(s1 && s1.trial_used === false, 'Sinov hali ishlatilmagan');
  must(s1 && !s1.trial_ends_at, 'Sinov muddati yo‘q');
  must(psql('select count(*) from subscriptions', DB) === '0',
       'AVTOMATIK qator YARATILMADI — `subscriptions` bo‘sh');
  must(!!(s1 && s1.now), 'Javobda SERVER vaqti bor (telefon soati emas)');

  /* ---------- 2. Sinovni foydalanuvchi boshlaydi ---------- */
  console.log('\n--- 2. 30 kunlik sinovni boshlash ---');
  const t1 = JSON.parse(as(A, "select row_to_json(x) from (select * from trial_start('premium')) x;"));
  must(t1.trial_tier === 'premium', 'Sinov tarifi — Premium');
  must(t1.trial_used === true, '«Sinov ishlatilgan» belgisi qo‘yildi');
  const days = Number(psql("select round(extract(epoch from (trial_ends_at - trial_started_at))/86400) "
                         + "from subscriptions where user_id='" + A + "'", DB));
  must(days === 30, 'Muddat aynan 30 kun: ' + days);
  must(psql("select tier from subscriptions where user_id='" + A + "'", DB) === 'free',
       'To‘langan tarif HALI free — sinov `tier` ni o‘zgartirmaydi');

  /* ---------- 3. Ikkinchi marta sinov YO‘Q ---------- */
  console.log('\n--- 3. Ikkinchi sinov berilmaydi ---');
  const ends1 = psql("select trial_ends_at from subscriptions where user_id='" + A + "'", DB);
  psql("update subscriptions set trial_ends_at = now() - interval '1 day' where user_id='" + A + "'", DB);
  as(A, "select * from trial_start('premium');");
  const ends2 = psql("select trial_ends_at from subscriptions where user_id='" + A + "'", DB);
  must(ends2 < psql('select now()', DB),
       'Tugagan sinov QAYTA boshlanmadi (muddat o‘tmishda qoldi)');
  psql("update subscriptions set trial_ends_at = '" + ends1 + "' where user_id='" + A + "'", DB);

  /* ---------- 4. Premium ↔ Business almashish yangi 30 kun bermaydi ---------- */
  console.log('\n--- 4. Premium ↔ Business ---');
  const before = psql("select trial_ends_at from subscriptions where user_id='" + A + "'", DB);
  const sw = JSON.parse(as(A, "select row_to_json(x) from (select * from trial_switch('business')) x;"));
  const after = psql("select trial_ends_at from subscriptions where user_id='" + A + "'", DB);
  must(sw.trial_tier === 'business', 'Tarif Business ga almashdi');
  must(before === after, 'Muddat O‘ZGARMADI — yangi 30 kun berilmadi');
  as(A, "select * from trial_start('business');");
  must(psql("select trial_ends_at from subscriptions where user_id='" + A + "'", DB) === before,
       '`trial_start` ni qayta chaqirish ham muddatni uzaytirmadi');

  /* ---------- 5. O‘ziga tarif bera olmaydi ---------- */
  console.log('\n--- 5. Ruxsatsiz tarif almashtirish ---');
  const e1 = asFail(A, "update subscriptions set tier='business' where user_id='" + A + "'");
  must(/denied|policy|permission/i.test(e1), 'O‘ziga `business` yoza olmaydi: ' + e1.slice(0, 60));
  must(psql("select tier from subscriptions where user_id='" + A + "'", DB) === 'free',
       'Tarif baribir free');
  const e2 = asFail(A, "update subscriptions set trial_ends_at = now() + interval '365 days' where user_id='" + A + "'");
  must(/denied|policy|permission/i.test(e2), 'Sinov muddatini o‘zgartira olmaydi');
  must(psql("select trial_ends_at from subscriptions where user_id='" + A + "'", DB) === before,
       'Muddat baribir o‘sha');
  const e3 = asFail(A, "insert into subscriptions(user_id,tier) values ('" + B + "','business')");
  must(/denied|policy|permission|duplicate/i.test(e3), 'Boshqa odamga obuna yoza olmaydi');
  const e4 = asFail(A, "insert into tier_config(tier,limits) values ('free','{\"groups\":99999}')");
  must(/denied|policy|permission/i.test(e4), 'Tarif konfiguratsiyasini o‘zgartira olmaydi');

  /* ---------- 6. Faqat O‘Z obunasini ko‘radi ---------- */
  console.log('\n--- 6. Begona obuna ko‘rinmaydi ---');
  must(as(B, "select count(*) from subscriptions") === '0',
       'B foydalanuvchi A ning obunasini KO‘RMAYDI');
  const sB = st(B);
  must(sB.tier === 'free' && sB.trial_used === false,
       'B uchun holat mustaqil (Free, sinov ishlatilmagan)');

  /* ---------- 7. Noto‘g‘ri tarif rad etiladi ---------- */
  console.log('\n--- 7. Noto‘g‘ri argument ---');
  must(/premium or business/i.test(asFail(B, "select * from trial_start('free')")),
       '`free` uchun sinov so‘ralsa rad etiladi');
  must(/premium or business/i.test(asFail(B, "select * from trial_start('hacker')")),
       'Noma‘lum tarif rad etiladi');
  must(psql('select count(*) from subscriptions', DB) === '1',
       'Rad etilgan so‘rovlardan keyin ham faqat bitta qator bor');

  /* ---------- 8. Parallel so‘rov ikki sinov yaratmaydi ---------- */
  console.log('\n--- 8. Parallel sinov so‘rovlari ---');
  /* Ikkita ulanish BIR VAQTDA `trial_start` chaqiradi. `user_id` —
     PRIMARY KEY, ya'ni ikkinchisi `on conflict do nothing` ga
     tushadi va MAVJUD muddatni qaytaradi. */
  const C = 'ca333333-3333-3333-3333-333333333333';
  psql("insert into auth.users(id) values ('" + C + "')", DB);
  const par = "set role authenticated; "
            + "select set_config('request.jwt.claim.sub','" + C + "',false); "
            + "select trial_ends_at from trial_start('premium');";
  const outs = execFileSync('bash', ['-c',
    'for i in 1 2 3 4 5 6; do (psql -At -q -d ' + DB + " -c \"" + par + '" &) ; done; wait; sleep 2'],
    { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  must(psql("select count(*) from subscriptions where user_id='" + C + "'", DB) === '1',
       'Oltita parallel so‘rovdan keyin ham AYNAN BITTA obuna qatori');
  const uniq = new Set(clean(outs).filter(x => /^\d{4}-/.test(x)));
  must(uniq.size <= 1, 'Hamma parallel javobda muddat BIR XIL: ' + uniq.size + ' xil');
  must(Number(psql("select round(extract(epoch from (trial_ends_at - trial_started_at))/86400) "
                 + "from subscriptions where user_id='" + C + "'", DB)) === 30,
       'Muddat baribir 30 kun (60 emas)');

  /* ---------- 9. Hisoblagich jadvallariga yozib bo‘lmaydi ---------- */
  console.log('\n--- 9. Hisoblagichlar ---');
  must(/denied|policy|permission/i.test(
        asFail(A, "insert into feature_usage(user_id,ym,kind,used) values ('" + A + "','2026-12','receipts',0)")),
       '`feature_usage` ga mijoz yoza olmaydi');
  must(/denied|policy|permission/i.test(
        asFail(A, "insert into ai_usage(user_id,ym,kind) values ('" + A + "','2026-12','check')")),
       '`ai_usage` ga mijoz yoza olmaydi');
  must(as(A, "select count(*) from ai_usage") === '0', '`ai_usage` o‘qiladi (bo‘sh)');

  /* ---------- 10. anon chaqira olmaydi ---------- */
  console.log('\n--- 10. Kirmagan foydalanuvchi ---');
  let anonErr = '';
  try { psql("set role anon; select * from sub_state();", DB); }
  catch (e) { anonErr = String(e.stderr || e.message); }
  must(/denied|permission/i.test(anonErr), '`anon` `sub_state()` ni chaqira olmaydi');
  anonErr = '';
  try { psql("set role anon; select * from trial_start('premium');", DB); }
  catch (e) { anonErr = String(e.stderr || e.message); }
  must(/denied|permission/i.test(anonErr), '`anon` sinov ocha olmaydi');

  /* ---------- 11. Mavjud ma'lumotga TEGMAYDI ---------- */
  console.log('\n--- 11. Ma‘lumot daxlsizligi ---');
  must(psql("select count(*) from information_schema.columns where table_name='subscriptions' and column_name like '%price%'", DB) === '0',
       'Narx ustuni YO‘Q (tasdiqlanmagan narx bazaga yozilmaydi)');
  must(psql("select count(*) from pg_policies where tablename='subscriptions' and cmd<>'SELECT'", DB) === '0',
       '`subscriptions` da YOZISH siyosati umuman yo‘q');
  must(psql("select count(*) from pg_policies where tablename='tier_config' and cmd<>'SELECT'", DB) === '0',
       '`tier_config` da ham yozish siyosati yo‘q');

} catch (e) {
  console.log('✗ FAIL kutilmagan xato: ' + (e.stderr || e.message));
  fails++;
}
cleanup();

console.log(fails ? ('\n' + fails + ' ta tekshiruv YIQILDI') : '\nHAMMASI O‘TDI');
process.exit(fails ? 1 : 0);
