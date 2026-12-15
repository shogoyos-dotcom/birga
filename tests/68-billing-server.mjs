import { execFileSync } from 'node:child_process';

/* ====== PHASE 04.2 — GOOGLE PLAY BILLING (server tomoni) ===========
 * `schema-04-2-billing.sql` — xarid tokenlari, obuna holatlari,
 * RTDN navbati va `apply_sub_event()`.
 *
 * Eng muhim to'rt qoida:
 *   1. HUQUQNI FAQAT SERVER BERADI — `purchase_submit()` xaridni
 *      `pending` qilib yozadi, `verified` esa false bo'lib qoladi;
 *   2. token BOSHQA hisobga o'tmaydi;
 *   3. RTDN takrorlansa yoki NOTO'G'RI TARTIBDA kelsa holat
 *      buzilmaydi;
 *   4. SINOV tasdiqlangan hisobni talab qiladi va emailning xeshi
 *      bo'yicha BIR MARTA beriladi.
 *
 * Hammasi vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
 * HAQIQIY GOOGLE PLAY CHAQIRUVI YO'Q — Edge Function ning o'rniga
 * `apply_sub_event()` to'g'ridan-to'g'ri chaqiriladi (u aynan shuni
 * qiladi), ya'ni bu MOCK test. Haqiqiy Play license tester sinovi
 * `docs/PLAY-BILLING-SINOV.md` da, va u BAJARILMAGAN.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_bill_' + process.pid;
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
  console.log('⚠ Postgres topilmadi — billing testi O‘TKAZIB YUBORILDI.');
  console.log('\nHAMMASI O‘TDI (o‘tkazib yuborildi)');
  process.exit(0);
}

psql('drop database if exists ' + DB);
psql('create database ' + DB);
const cleanup = () => { try { psql('drop database if exists ' + DB); } catch (e) {} };

const A = 'ea111111-1111-1111-1111-111111111111';   /* email bor */
const B = 'ea222222-2222-2222-2222-222222222222';   /* email bor, boshqa odam */
const N = 'ea333333-3333-3333-3333-333333333333';   /* ANONIM — email yo‘q */
const R = 'ea444444-4444-4444-4444-444444444444';   /* A ning emaili, YANGI hisob */

const as = (uid, sql, role = /purchase_submit\(/.test(sql) ? 'service_role' : 'authenticated') => psql("set role " + role + "; "
  + "select set_config('request.jwt.claim.sub','" + uid + "',false); " + sql, DB);
const asFail = (uid, sql) => {
  try { as(uid, sql); return ''; }
  catch (e) { return String((e.stderr || e.message || '')).replace(/\s+/g, ' ').trim(); }
};
const st = uid => {
  const r = as(uid, "select row_to_json(x) from (select * from sub_state()) x;");
  return r ? JSON.parse(r) : null;
};
/* Edge Function ning o‘rniga — u aynan shu funksiyani chaqiradi */
const apply = (uid, tok, state, tier, until, auto, at, ack, linked = null) =>
  psql("select apply_sub_event('" + uid + "'," + (tok ? "'" + tok + "'" : 'null')
     + ",'" + state + "'," + (tier ? "'" + tier + "'" : 'null') + ","
     + (until ? "'" + until + "'::timestamptz" : 'null') + "," + (auto ? 'true' : 'false') + ","
     + (at ? "'" + at + "'::timestamptz" : 'now()') + "," + (ack ? 'true' : 'false')
     + "," + (linked ? "'" + linked + "'" : 'null') + ");", DB);

try {
  psqlFile('rls/supabase-stub.sql', DB);
  psqlFile('../schema.sql', DB);
  psqlFile('rls/grants.sql', DB);
  psql("insert into auth.users(id,email) values "
     + "('" + A + "','Sardor@Example.com'),('" + B + "','aziz@example.com'),"
     + "('" + N + "',null),('" + R + "','  SARDOR@example.COM ')", DB);
  psql("do $$ begin create role service_role; exception when duplicate_object then null; end $$", DB);
  psql("update auth.users set email_confirmed_at = now() where id in ('" + A + "','" + R + "')", DB);
  psqlFile('../schema-04-obuna.sql', DB);
  psqlFile('../schema-04-2-billing.sql', DB);
  must(true, 'schema-04-2-billing.sql qo‘llandi');
  psqlFile('../schema-04-2-billing.sql', DB);
  must(true, 'ikkinchi marta ham qo‘llandi (idempotent)');

  try {
    as(A, "select * from purchase_submit('local-test-token',null,null)", 'authenticated');
    must(false, 'Mijoz tokenni serverdan tashqarida bog‘lay olmaydi');
  } catch (error) {
    must(/permission denied/i.test(String(error.stderr || error.message)),
         'Mijoz tokenni serverdan tashqarida bog‘lay olmaydi');
  }

  /* ---------- 1. Sinov: TASDIQLANGAN HISOB ---------- */
  console.log('\n--- 1. Sinov tasdiqlangan hisobni talab qiladi ---');
  must(/email required/i.test(asFail(N, "select * from trial_start('premium')")),
       'Emailsiz (anonim) hisobga sinov BERILMAYDI');
  must(psql("select count(*) from trial_grants", DB) === '0', 'Grant yozuvi ham yaratilmadi');
  must(/confirmed email required/i.test(asFail(B, "select * from trial_start('premium')")),
       'Tasdiqlanmagan emailga sinov berilmaydi');
  const t1 = st(A) && JSON.parse(as(A, "select row_to_json(x) from (select * from trial_start('premium')) x;"));
  must(t1.state === 'trial' && t1.trial_used === true, 'Emailli hisobga sinov berildi');
  must(psql("select count(*) from trial_grants", DB) === '1', 'Email xeshi bo‘yicha grant yozildi');

  psql("update auth.users set email = 'changed@example.com' where id='" + A + "'", DB);
  const changed = JSON.parse(as(A, "select row_to_json(x) from (select * from trial_start('business')) x;"));
  must(changed.trial_tier === t1.trial_tier && changed.trial_ends_at === t1.trial_ends_at,
       'Email va tarif almashishi sinovni uzaytirmaydi');

  /* ---------- 2. Hisobni qayta yaratish yordam bermaydi ---------- */
  console.log('\n--- 2. Hisobni qayta yaratish ---');
  /* R — YANGI hisob, lekin AYNI o‘sha email (katta harf + bo‘shliq) */
  const ends0 = psql("select ends_at from trial_grants", DB);
  const t2 = JSON.parse(as(R, "select row_to_json(x) from (select * from trial_start('business')) x;"));
  must(psql("select count(*) from trial_grants", DB) === '1',
       'Ikkinchi grant YARATILMADI — email normallashtirildi');
  must(psql("select ends_at from trial_grants", DB) === ends0,
       'Muddat O‘ZGARMADI: yangi 30 kun berilmadi');
  must(t2.trial_used === true, 'Yangi hisobda ham «sinov ishlatilgan»');
  must(psql("select count(*) from trial_grants where email_hash like '%@%'", DB) === '0',
       'Email OCHIQ saqlanmagan (faqat xesh)');

  /* ---------- 3. Grantlarni mijoz ko‘ra olmaydi ---------- */
  console.log('\n--- 3. Grantlar maxfiy ---');
  const e3 = asFail(A, "select count(*) from trial_grants");
  must(/denied|permission/i.test(e3), 'Mijoz `trial_grants` ni O‘QIY OLMAYDI');
  must(/denied|permission/i.test(asFail(A, "select salt from trial_salt")), 'Tuz ham yopiq');
  must(/denied|permission/i.test(asFail(A, "select email_key('x@y.z')")), '`email_key()` ni chaqira olmaydi');

  /* ---------- 4. Xarid: HUQUQ SERVERSIZ BERILMAYDI ---------- */
  console.log('\n--- 4. Xarid topshirish ---');
  const TOK = 'tok-aaaaaaaaaaaaaaaaaaaa';
  const p4 = JSON.parse(as(B, "select row_to_json(x) from (select * from "
    + "purchase_submit('" + TOK + "','birga_premium','premium-monthly')) x;"));
  must(p4.state === 'pending', 'Holat — `pending`: ' + p4.state);
  must(p4.verified === false, '`verified` false — HUQUQ YO‘Q');
  must(!p4.paid_until, 'To‘langan muddat yo‘q');
  must(p4.tier === 'free', 'Tarif hali Free: ' + p4.tier);
  must(psql("select state||'|'||verified from purchase_tokens where token='" + TOK + "'", DB) === 'pending|false',
       'Token `pending` holatda yozildi');

  /* takroriy topshirish — IDEMPOTENT */
  as(B, "select * from purchase_submit('" + TOK + "','birga_premium','premium-monthly');");
  as(B, "select * from purchase_submit('" + TOK + "','birga_premium','premium-monthly');");
  must(psql("select count(*) from purchase_tokens where token='" + TOK + "'", DB) === '1',
       'Uch marta topshirilsa ham AYNAN BITTA token qatori');
  must(psql("select count(*) from subscriptions where user_id='" + B + "'", DB) === '1',
       'Obuna qatori ham bitta');

  /* ---------- 5. Begona tokenni o‘zlashtirib bo‘lmaydi ---------- */
  console.log('\n--- 5. Boshqa hisobning xaridi ---');
  const e5 = asFail(A, "select * from purchase_submit('" + TOK + "','birga_premium','premium-monthly')");
  must(/another account/i.test(e5), 'A foydalanuvchi B ning tokenini o‘zlashtira olmadi');
  must(psql("select user_id from purchase_tokens where token='" + TOK + "'", DB) === B,
       'Token egasi o‘zgarmadi');
  must(as(A, "select count(*) from purchase_tokens") === '0',
       'A begona tokenni KO‘RMAYDI ham');

  /* ---------- 6. Soxta token ---------- */
  console.log('\n--- 6. Soxta token ---');
  must(/token required/i.test(asFail(B, "select * from purchase_submit('x','p','q')")),
       'Juda qisqa token rad etiladi');
  must(/token required/i.test(asFail(B, "select * from purchase_submit(null,'p','q')")),
       'Bo‘sh token rad etiladi');
  /* Soxta (lekin uzun) token qabul qilinadi, AMMO huquq bermaydi —
     uni Google Play API rad etadi va `verified` false qoladi. */
  const F = 'tok-soxta-bbbbbbbbbbbbbbbb';
  const p6 = JSON.parse(as(B, "select row_to_json(x) from (select * from "
    + "purchase_submit('" + F + "','birga_premium','premium-monthly')) x;"));
  must(p6.verified === false && p6.tier === 'free',
       'Soxta token ham HUQUQ BERMAYDI (server tekshiruvigacha)');

  /* ---------- 7. Mijoz holatni o‘zgartira olmaydi ---------- */
  console.log('\n--- 7. Ruxsatsiz o‘zgartirish ---');
  must(/denied|permission/i.test(
        asFail(B, "update subscriptions set verified=true, state='active' where user_id='" + B + "'")),
       'Mijoz `verified` ni yoza olmaydi');
  must(/denied|permission/i.test(asFail(B, "update purchase_tokens set verified=true")),
       '`purchase_tokens` ham yopiq');
  must(/denied|permission/i.test(
        asFail(B, "select apply_sub_event('" + B + "','" + TOK + "','active','business',now()+interval '30 days',true,now(),true)")),
       '`apply_sub_event()` ni mijoz CHAQIRA OLMAYDI');
  must(/denied|permission/i.test(asFail(B, "select apply_sub_event_by_token('" + TOK + "','revoked',now())")),
       '`apply_sub_event_by_token()` ham yopiq');
  must(/denied|permission/i.test(asFail(B, "select rtdn_enqueue('m1','t','p',2,now(),'{}'::jsonb)")),
       '`rtdn_enqueue()` ham yopiq');
  must(st(B).tier === 'free', 'Urinishlardan keyin ham tarif Free');

  /* ---------- 8. Server tasdiqlagach huquq ochiladi ---------- */
  console.log('\n--- 8. Server tasdiqladi ---');
  const T0 = '2026-12-07T08:00:00Z',   /* ESKI hodisa */
        T1 = '2026-12-07T10:00:00Z', T2 = '2026-12-07T12:00:00Z';
  must(apply(B, TOK, 'active', 'premium', '2027-01-06T10:00:00Z', true, T1, true) === 't',
       'Edge Function holatni qo‘lladi');
  const s8 = st(B);
  must(s8.state === 'active' && s8.verified === true, 'Holat — active, verified');
  must(s8.tier === 'premium', 'Tarif — Premium: ' + s8.tier);
  must(!!s8.paid_until, 'To‘langan muddat yozildi');
  must(psql("select acknowledged from purchase_tokens where token='" + TOK + "'", DB) === 't',
       'Token «qabul qilindi» deb belgilandi');

  /* ---------- 9. ESKI hodisa yangisini bosib ketmaydi ---------- */
  console.log('\n--- 9. Noto‘g‘ri tartibdagi RTDN ---');
  /* Kechikib kelgan ESKI hodisa: Pub/Sub «kamida bir marta»
     yetkazadi va tartibni KAFOLATLAMAYDI. T0 < T1 bo‘lgani uchun
     u qo‘llanmasligi kerak — aks holda bekor qilingan obuna
     «faol» bo‘lib qaytib kelardi yoki teskarisi. */
  must(apply(B, TOK, 'expired', 'premium', null, false, T0) === 'f',
       'ESKI hodisa (T0 < T1) RAD ETILDI');
  must(st(B).state === 'active', 'Holat o‘zgarmadi — hali active');
  must(apply(B, TOK, 'cancelled', 'premium', '2027-01-06T10:00:00Z', false, T2) === 't',
       'YANGI hodisa (T2) qo‘llandi');
  const s9 = st(B);
  must(s9.state === 'cancelled', 'Holat — cancelled');
  must(s9.tier === 'premium' && !!s9.paid_until,
       'BEKOR QILINDI, lekin to‘langan muddatgacha huquq SAQLANDI');

  /* ---------- 10. Refund va revoke ---------- */
  console.log('\n--- 10. Refund va revoke ---');
  const T3 = '2026-12-08T09:00:00Z';
  must(apply(B, TOK, 'refunded', 'premium', null, false, T3) === 't', 'Refund qo‘llandi');
  const s10 = st(B);
  must(s10.state === 'refunded', 'Holat — refunded');
  must(!s10.paid_until, 'To‘langan muddat TOZALANDI — huquq yo‘q');
  /* revoke — token bo‘yicha (RTDN da `user_id` kelmaydi) */
  const T4 = '2026-12-08T10:00:00Z';
  must(psql("select apply_sub_event_by_token('" + TOK + "','revoked','" + T4 + "'::timestamptz);", DB) === 't',
       'Revoke token bo‘yicha qo‘llandi');
  must(st(B).state === 'revoked', 'Holat — revoked');
  /* NOMA'LUM token bilan boshqa odamning huquqini o‘zgartirib bo‘lmaydi */
  must(psql("select apply_sub_event_by_token('tok-begona-zzzzzzzzzz','revoked',now());", DB) === 'f',
       'Noma‘lum token — hech narsa o‘zgarmaydi');

  /* ---------- 11. RTDN takrorlanishi ---------- */
  console.log('\n--- 11. Takroriy RTDN ---');
  must(psql("select rtdn_enqueue('msg-1','" + TOK + "','birga_premium',2,now(),'{}'::jsonb);", DB) === 't',
       'Birinchi xabar navbatga qo‘yildi');
  must(psql("select rtdn_enqueue('msg-1','" + TOK + "','birga_premium',2,now(),'{}'::jsonb);", DB) === 'f',
       'AYNAN O‘SHA xabar ikkinchi marta QABUL QILINMADI');
  must(psql("select count(*) from rtdn_events", DB) === '1', 'Navbatda bitta yozuv');

  must(psql("select rtdn_pending('msg-1')", DB) === 't', 'Tugallanmagan RTDN qayta ishlanadi');
  psql("select rtdn_complete('msg-1','pending',null,false)", DB);
  must(psql("select rtdn_pending('msg-1')", DB) === 'f', 'Tugallangan RTDN qayta ishlanmaydi');

  /* ---------- 12. Parallel xarid tekshiruvi ---------- */
  console.log('\n--- 12. Parallel so‘rovlar ---');
  const C = 'ea555555-5555-5555-5555-555555555555';
  psql("insert into auth.users(id,email) values ('" + C + "','c@example.com')", DB);
  const TC = 'tok-parallel-cccccccccccc';
  const par = "set role service_role; "
            + "select set_config('request.jwt.claim.sub','" + C + "',false); "
            + "select state from purchase_submit('" + TC + "','birga_business','business-yearly');";
  execFileSync('bash', ['-c',
    'for i in 1 2 3 4 5 6; do (psql -At -q -d ' + DB + " -c \"" + par + '" >/dev/null 2>&1 &) ; done; wait; sleep 2'],
    { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  must(psql("select count(*) from purchase_tokens where token='" + TC + "'", DB) === '1',
       'Oltita parallel so‘rovdan keyin ham AYNAN BITTA token qatori');
  must(psql("select count(*) from subscriptions where user_id='" + C + "'", DB) === '1',
       'Obuna qatori ham bitta');
  must(st(C).verified === false, 'Parallel so‘rov ham huquq bermadi');

  const race = 'tok-parallel-distinct-accounts';
  const claim = uid => "set role service_role; "
    + "select set_config('request.jwt.claim.sub','" + uid + "',false); "
    + "select state from purchase_submit('" + race + "',null,null);";
  const raceCommand = uid => 'psql -v ON_ERROR_STOP=1 -At -q -d ' + DB + ' -c "' + claim(uid) + '"';
  execFileSync('bash', ['-c',
    raceCommand(A) + ' >/dev/null 2>&1 & a=$!; '
    + raceCommand(C) + ' >/dev/null 2>&1 & b=$!; '
    + 'wait "$a"; a_result=$?; wait "$b"; b_result=$?; { test "$a_result" -eq 0 && test "$b_result" -ne 0; } || { test "$b_result" -eq 0 && test "$a_result" -ne 0; }'],
    { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const owner = psql("select user_id from purchase_tokens where token='" + race + "'", DB);
  must(owner === A || owner === C, 'Parallel ikki hisobdan faqat bittasi token egasi');
  must(/belongs to another account/i.test(asFail(owner === A ? C : A,
    "select * from purchase_submit('" + race + "',null,null)")), 'Token egasi o‘zgarmaydi');
  psql("delete from purchase_tokens where token='" + race + "'", DB);

  /* ---------- 13. Hisob almashishi ---------- */
  console.log('\n--- 13. Hisob almashishi ---');
  must(as(A, "select count(*) from subscriptions") === '1',
       'A faqat O‘Z obunasini ko‘radi');
  must(as(A, "select count(*) from purchase_tokens") === '0', 'Begona tokenlar ko‘rinmaydi');
  must(st(A).state === 'trial', 'A ning holati o‘zgarmadi (sinovda)');

  /* ---------- 14. Ma'lumot daxlsizligi ---------- */
  console.log('\n--- 14. Ma‘lumot daxlsizligi ---');
  must(psql("select count(*) from information_schema.columns "
          + "where table_name='subscriptions' and column_name like '%price%'", DB) === '0',
       'Narx ustuni YO‘Q (tasdiqlanmagan narx bazaga yozilmaydi)');
  must(psql("select count(*) from pg_policies where tablename='subscriptions' and cmd<>'SELECT'", DB) === '0',
       '`subscriptions` da yozish siyosati yo‘q');
  must(psql("select count(*) from pg_policies where tablename='purchase_tokens' and cmd<>'SELECT'", DB) === '0',
       '`purchase_tokens` da ham yo‘q');
  must(psql("select count(*) from pg_policies where tablename in ('trial_grants','rtdn_events','trial_salt')", DB) === '0',
       'Maxfiy jadvallarda siyosat umuman yo‘q — hamma narsa rad etiladi');

  /* ---------- 15. Google Play token lifecycle ---------- */
  const old = 'token-lifecycle-old';
  const newer = 'token-lifecycle-new';
  const future = '2100-01-01T00:00:00Z';
  const time = second => '2099-01-01T00:00:0' + second + 'Z';
  must(apply(N, old, 'active', 'premium', future, true, time(1), true) === 't', 'Birinchi token faol');
  must(apply(N, newer, 'active', 'business', future, true, time(2), true) === 'f', 'Bog‘lanmagan token faol obunani almashtirmaydi');
  must(apply(N, newer, 'active', 'business', future, true, time(3), true, TOK) === 'f', 'Begona hisob tokeniga bog‘lash rad etiladi');
  must(apply(N, newer, 'active', 'business', future, true, time(3), true, old) === 't', 'Play tasdiqlagan linkedPurchaseToken almashadi');
  must(apply(N, old, 'active', 'premium', future, true, time(4), true) === 'f', 'Eski faol token yangi obunani almashtirmaydi');
  psql("select rtdn_enqueue('lifecycle-new','" + newer + "',null,13,'" + time(4) + "','{}');", DB);
  psql("select rtdn_complete('lifecycle-new','expired',null,false,null,null,null,'" + time(5) + "');", DB);
  must(apply(N, newer, 'active', 'business', future, true, time(4), true, old) === 'f',
       'RTDN dan keyin yetib kelgan eski verifikatsiya rad etiladi');
  must(st(N).state === 'expired', 'Kech verifikatsiya huquqni qayta ochmaydi');
  must(apply(N, newer, 'active', 'business', future, true, time(7), true, old) === 't', 'Yangi Play kuzatuvi qabul qilinadi');
  psql("select rtdn_enqueue('lifecycle-stale','" + newer + "',null,13,'" + time(8) + "','{}');", DB);
  psql("select rtdn_complete('lifecycle-stale','expired',null,false,null,null,null,'" + time(6) + "');", DB);
  must(st(N).state === 'active', 'Kech kelgan eski RTDN yangi verifikatsiyani bosmaydi');
  must(psql("select rtdn_pending('lifecycle-stale')", DB) === 'f', 'Eskirgan RTDN qayta ishlash navbatida qolmaydi');
  const lifecycleUser = 'ea666666-6666-6666-6666-666666666666';
  psql("insert into auth.users(id) values ('" + lifecycleUser + "')", DB);
  psql("select rtdn_enqueue('lifecycle-race','" + newer + "',null,13,'" + time(9) + "','{}');", DB);
  const oldRead = "select pg_sleep(0.15); select apply_sub_event('" + N + "','" + newer
    + "','active','business','" + future + "',true,'" + time(8) + "',true,'" + old + "');";
  const freshRead = "select rtdn_complete('lifecycle-race','expired',null,false,null,null,null,'" + time(9) + "');";
  const command = sql => 'psql -v ON_ERROR_STOP=1 -At -q -d ' + DB + ' -c "' + sql + '"';
  execFileSync('bash', ['-c', command(oldRead) + ' & stale=$!; '
    + command(freshRead) + ' & fresh=$!; wait "$stale" && wait "$fresh"'],
    { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  must(st(N).state === 'expired', 'Ikki PostgreSQL sessiyasida ham oxirgi Play kuzatuvi ustun');
  const unseen = 'token-lifecycle-unseen';
  const successor = 'token-lifecycle-successor';
  must(apply(lifecycleUser, successor, 'active', 'business', future, true, time(1), true, unseen) === 't',
       'Avval ko‘rilmagan Google Play o‘tmish tokeni qayd etiladi');
  must(apply(lifecycleUser, successor, 'expired', null, null, false, time(2), true) === 't', 'Vorisi muddati tugadi');
  must(apply(lifecycleUser, unseen, 'active', 'premium', future, true, time(3), true) === 'f',
       'Avval verifikatsiya qilinmagan o‘tmish tokeni ham qayta ochilmaydi');

} catch (e) {
  console.log('✗ FAIL kutilmagan xato: ' + (e.stderr || e.message));
  fails++;
}
cleanup();

console.log(fails ? ('\n' + fails + ' ta tekshiruv YIQILDI') : '\nHAMMASI O‘TDI');
process.exit(fails ? 1 : 0);
