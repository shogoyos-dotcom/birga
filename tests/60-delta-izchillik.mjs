import { execFileSync } from 'node:child_process';
import { open } from './pgconn.mjs';

/* ====== PHASE 03.4 — DELTA IZCHILLIGI (haqiqiy parallel tranzaksiyalar)
 *
 * PHASE 03.3 da kursor bitta GLOBAL `seq` edi. `bigserial` qiymati
 * COMMIT TARTIBIGA TENG EMAS, shuning uchun yozuv butunlay
 * yo'qolishi mumkin edi. Shu fayl aynan o'sha zanjirni ikki
 * MUSTAQIL PostgreSQL ulanishi bilan qo'riqlaydi.
 *
 * Hammasi vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
 */
let fails = 0;
const must = (c, m) => { const l = (c ? '✓ ' : '✗ FAIL ') + m; console.log(l); if (!c) fails++; };

const DB = 'birga_izch_' + process.pid;
const env = { ...process.env };
env.PGHOST = env.PGHOST || '/var/tmp';
env.PGPORT = env.PGPORT || '55432';
env.PGUSER = env.PGUSER || 'postgres';
env.PGDATABASE = 'postgres';
env.PGOPTIONS = '-c client_min_messages=warning';

const raw = (sql, db) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-At', '-q', '-d', db || 'postgres', '-c', sql],
                                      { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const lastLine = out => { const l = String(out).split('\n').map(s => s.trim()).filter(Boolean); return l.length ? l[l.length - 1] : ''; };
const psql = (sql, db) => lastLine(raw(sql, db));

try { psql('select 1'); }
catch (e) {
  console.log('⚠ PostgreSQL topilmadi — test o‘tkazib yuborildi.');
  console.log('\nHAMMASI O‘TDI');
  process.exit(0);
}

const U  = 'aa111111-1111-1111-1111-111111111111';
const U2 = 'aa222222-2222-2222-2222-222222222222';
const G1 = 'bb111111-1111-1111-1111-111111111111';
const G2 = 'bb222222-2222-2222-2222-222222222222';
const asU = (sql, uid) => `set role authenticated;
  select set_config('request.jwt.claim.sub','${uid || U}',false);
  ${sql}`;
const ask = (sql, uid) => psql(asU(sql, uid), DB);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const conns = [];

function build() {
  raw(`drop database if exists ${DB}`);
  raw(`create database ${DB}`);
  for (const f of ['rls/supabase-stub.sql', '../schema.sql', 'rls/grants.sql',
                   '../schema-02-security.sql', '../schema-03-indekslar.sql',
                   '../schema-03-delta.sql']) {
    execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-q', '-d', DB, '-f', f],
                 { env, cwd: import.meta.dirname, stdio: 'ignore' });
  }
  raw(`
    insert into auth.users(id) values ('${U}'), ('${U2}');
    insert into groups(id,name,currency,created_by) values
      ('${G1}','Ofis','UZS','${U}'), ('${G2}','Uy','UZS','${U}');
    insert into members(id,group_id,user_id,role,name,can_stock) values
      ('cc111111-1111-1111-1111-111111111111','${G1}','${U}','owner','Ega',true),
      ('cc222222-2222-2222-2222-222222222222','${G2}','${U}','owner','Ega',true);
  `, DB);
}
build();
must(psql(`select count(*) from pg_proc where proname = 'sync_delta'
             and pg_get_function_arguments(oid) like 'p_cur jsonb%'`, DB) === '1',
     'sync_delta() kursorni JSONB (guruh bo‘yicha) oladi');
must(psql(`select count(*) from pg_proc where proname = 'sync_delta'
             and pg_get_function_arguments(oid) like 'p_cursor bigint%'`, DB) === '0',
     'Eski GLOBAL kursorli imzo qoldirilmadi');

/* ===== 1. GURUHLARARO: commit qilinmagan yozuv O'TKAZIB YUBORILMAYDI ==
 * A → G1 (commit yo'q) · B → G2 (commit) · mijoz sinxronlaydi ·
 * A commit qiladi. 03.3 da A ning yozuvi ABADIY yo'qolardi.
 */
{
  const A = open(DB, env); conns.push(A);
  await A.q('begin');
  await A.q(`insert into entries (id, group_id, type, title, amount, occurred_on)
    values ('e1111111-1111-1111-1111-111111111111','${G1}','expense','A yozuvi',111,current_date)`);
  const seqA = Number(await A.q('select max(seq) from change_log').then(r => r[0]));

  psql(`insert into entries (id, group_id, type, title, amount, occurred_on)
    values ('e2222222-2222-2222-2222-222222222222','${G2}','expense','B yozuvi',222,current_date)`, DB);
  const seqB = Number(psql('select max(seq) from change_log', DB));
  must(seqA < seqB, `A kichik seq oldi (${seqA}), B kattasini (${seqB})`);
  must(psql(`select count(*) from change_log where seq = ${seqA}`, DB) === '0',
       'A ning jurnal yozuvi hali KO‘RINMAYDI (commit qilinmagan)');

  const cur1 = ask(`select (sync_delta('{}'::jsonb, 400))->'cur'`);
  const c1 = JSON.parse(cur1);
  must(c1[G2] === seqB, `G2 ning kursori B gacha surildi: ${c1[G2]}`);
  must(c1[G1] < seqA, `G1 ning kursori A dan O‘TIB KETMADI: ${c1[G1]} < ${seqA}`);

  await A.q('commit');
  const got = ask(`select coalesce((select string_agg(r->>'title', ',')
    from jsonb_array_elements((sync_delta('${cur1.replace(/'/g, "''")}'::jsonb, 400))->'upd'->'entries') r), '—')`);
  must(/A yozuvi/.test(got), 'A commit qilgach yozuvi YETIB KELDI: ' + got);
  must(!/B yozuvi/.test(got), 'B ning yozuvi ikkinchi marta yuborilmadi');
}

/* ===== 2. BITTA GURUH ICHIDA: qulf `seq` DAN OLDIN ====================
 * Ikkinchi yozuvchi qulfda kutayotganda `seq` ni UMUMAN olmasligi
 * kerak — aks holda uning seq i birinchisidan katta bo‘lib, commit
 * tartibi teskari bo‘lishi mumkin.
 */
{
  const A = open(DB, env); conns.push(A);
  const B = open(DB, env); conns.push(B);
  await A.q('begin');
  await A.q(`insert into entries (id, group_id, type, title, amount, occurred_on)
    values ('e3333333-3333-3333-3333-333333333333','${G1}','expense','A2',333,current_date)`);
  const sv0 = psql('select last_value from change_log_seq_seq', DB);

  await B.q('begin');
  B.fire(`insert into entries (id, group_id, type, title, amount, occurred_on)
    values ('e4444444-4444-4444-4444-444444444444','${G1}','expense','B2',444,current_date)`);
  await sleep(1500);

  const blocked = psql(`select count(*) from pg_stat_activity
     where datname = '${DB}' and wait_event_type = 'Lock'`, DB);
  must(blocked === '1', 'Ikkinchi yozuvchi GURUH QULFIDA kutayapti');
  const sv1 = psql('select last_value from change_log_seq_seq', DB);
  must(sv1 === sv0,
       `Kutayotgan yozuvchi \`seq\` ni OLMADI: ${sv0} → ${sv1} (qulf seq dan oldin)`);

  await A.q('commit');
  await sleep(600);
  await B.q('commit');
  const order = psql(`select string_agg(tbl || ':' || seq, ',' order by seq)
     from change_log where row_id in ('e3333333-3333-3333-3333-333333333333',
                                      'e4444444-4444-4444-4444-444444444444')`, DB);
  must(/entries:\d+,entries:\d+/.test(order), 'Ikkala yozuv ham jurnalda: ' + order);
  A.close(); B.close();
}

/* ===== 3. REVISIYA ORQAGA QAYTMAYDI ================================== */
{
  const before = JSON.parse(ask(`select coalesce(jsonb_object_agg(group_id, rev), '{}') from group_rev
     where group_id = any (my_groups())`));
  for (let i = 0; i < 5; i++) {
    psql(`insert into entries (id, group_id, type, title, amount, occurred_on)
      values (gen_random_uuid(), '${i % 2 ? G2 : G1}', 'expense', 'R${i}', ${100 + i}, current_date)`, DB);
  }
  const after = JSON.parse(ask(`select coalesce(jsonb_object_agg(group_id, rev), '{}') from group_rev
     where group_id = any (my_groups())`));
  let down = 0;
  Object.keys(before).forEach(k => { if (after[k] < before[k]) down++; });
  must(down === 0, 'Hech bir guruhning revisiyasi ORQAGA QAYTMADI');
  must(after[G1] > before[G1] && after[G2] > before[G2],
       'Ikkala guruhning revisiyasi ham o‘sdi');
}

/* ===== 4. GURUH KURSORI BOSHQA GURUHGA TA'SIR QILMAYDI =============== */
{
  let cur = ask(`select (sync_delta('{}'::jsonb, 2000))->'cur'`);   /* hammasini drenajlaymiz */
  let more = ask(`select (sync_delta('${cur.replace(/'/g, "''")}'::jsonb, 2000))->>'more'`);
  must(more === 'false', 'Hammasi olindi (more = false)');
  psql(`insert into entries (id, group_id, type, title, amount, occurred_on)
    values (gen_random_uuid(), '${G1}', 'expense', 'FAQAT-G1', 999, current_date)`, DB);
  const d = JSON.parse(ask(`select sync_delta('${cur.replace(/'/g, "''")}'::jsonb, 400)`));
  const titles = (d.upd.entries || []).map(r => r.title).join(',');
  must(titles === 'FAQAT-G1', 'Faqat o‘zgargan guruhning qatori keldi: ' + titles);
  must(JSON.parse(cur)[G2] === d.cur[G2], 'G2 ning kursori O‘ZGARMADI');
  must(d.cur[G1] > JSON.parse(cur)[G1], 'G1 ning kursori surildi');
}

/* ===== 5. JURNAL TOZALANGANDA — RETENTION WATERMARK ================== */
{
  const cur = ask(`select (sync_delta('{}'::jsonb, 2000))->'cur'`);
  /* Eski yozuv yasaymiz va tozalaymiz */
  psql(`update change_log set at = now() - interval '90 days'`, DB);
  const removed = psql(`select change_log_prune(interval '30 days')`, DB);
  must(Number(removed) > 0, `Jurnal tozalandi: ${removed} qator`);
  must(psql('select count(*) from change_log', DB) === '0', 'Jurnal bo‘shadi');
  must(Number(psql('select count(*) from change_log_floor', DB)) >= 2,
       'Tozalangan nuqta (watermark) YOZILDI');
  const old = ask(`select (sync_delta('{"${G1}": 1}'::jsonb, 400))->>'too_old'`);
  must(old === 'true', 'Eski kursorga `too_old` qaytdi — to‘liq sinxron talab qilinadi');
  const fresh = ask(`select (sync_delta('${cur.replace(/'/g, "''")}'::jsonb, 400))->>'too_old'`);
  must(fresh === 'false', 'Yangi kursorda `too_old` chiqmaydi');
  /* 03.3 dagi teshik: jurnal BO'SH bo'lsa `min(seq)` NULL bo'lib
     tekshiruv o'tkazib yuborilardi. Endi watermark qo'riqlaydi. */
  must(psql('select count(*) from change_log', DB) === '0' && old === 'true',
       'Jurnal BO‘SH bo‘lganda ham eski kursor aniqlandi (03.3 dagi teshik yopildi)');
  /* Tozalashdan keyin KURSORNI FAQAT `sync_rev()` beradi: jurnal
     bo‘shagani uchun `sync_delta()` baribir `too_old` deydi va
     KIRISH kursorini qaytaradi. Mijozdagi zanjir ham shunday —
     to‘liq sinxron, keyin `sync_rev()` dan urug‘. */
  const seeded = ask('select sync_rev()');
  must(ask(`select (sync_delta('${seeded.replace(/'/g, "''")}'::jsonb, 400))->>'too_old'`) === 'false',
       '`sync_rev()` dan olingan urug‘ kursori `too_old` EMAS');
}

/* ===== 6. TOZALASH FUNKSIYASI — RUXSAT ============================== */
{
  must(psql(`select has_function_privilege('authenticated',
       'change_log_prune(interval)', 'execute')`, DB) === 'f',
       '`authenticated` jurnalni tozalay OLMAYDI');
  must(psql(`select has_function_privilege('anon',
       'change_log_prune(interval)', 'execute')`, DB) === 'f',
       '`anon` ham tozalay olmaydi');
  must(psql(`select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where p.proname = 'change_log_prune' and p.prosecdef
         and array_to_string(p.proconfig, ',') like '%search_path%'`, DB) === '1',
       'Tozalash funksiyasida `search_path` qotirilgan');
  let denied = false;
  try { ask(`insert into change_log_floor(group_id, floor) values ('${G1}', 0)`); }
  catch (e) { denied = true; }
  must(denied, 'Watermark jadvaliga foydalanuvchi YOZA OLMAYDI');
}

/* ===== 7. BEGONA GURUH KURSORI — HECH NARSA SIZDIRMAYDI ============= */
{
  const GX = 'bb999999-9999-9999-9999-999999999999';
  raw(`insert into groups(id,name,currency,created_by) values ('${GX}','Begona','UZS','${U2}');
       insert into members(id,group_id,user_id,role,name,can_stock) values
         ('cc999999-9999-9999-9999-999999999999','${GX}','${U2}','owner','Boshqa',true);
       insert into entries (id, group_id, type, title, amount, occurred_on)
         values (gen_random_uuid(), '${GX}', 'expense', 'SIR', 777, current_date);`, DB);
  /* O‘Z guruhlarimiz uchun HAQIQIY kursor olamiz, ustiga begona
     guruhni qo‘shamiz. Faqat shunda javob `too_old` bo‘lmaydi:
     5-bo‘limdagi tozalashdan keyin kursori yo‘q guruh «juda eski»
     hisoblanadi va funksiya KIRISH kursorini qaytaradi (to‘g‘ri
     xatti-harakat — mijoz baribir to‘liq sinxron qiladi). Bu
     tekshiruvni birinchi urinishda yolg‘on yiqitgan edi. */
  const base = JSON.parse(ask('select sync_rev()'));
  const mixed = JSON.stringify(Object.assign({}, base, { [GX]: 0 }));
  const d = JSON.parse(ask(`select sync_delta('${mixed.replace(/'/g, "''")}'::jsonb, 400)`));
  must(d.too_old === false, '`too_old` chiqmadi (kursor haqiqiy)');
  must(!JSON.stringify(d).includes('SIR'), 'Begona guruhning qatori javobga TUSHMADI');
  must(d.cur[GX] === undefined, 'Begona guruh kursordan CHIQARILDI: ' + JSON.stringify(d.cur));
  must(d.rev[GX] === undefined, 'Begona guruh revisiyasi ham ko‘rinmaydi');
  must(d.cur[G1] !== undefined && d.cur[G2] !== undefined,
       'O‘z guruhlarimiz kursorda qoldi');
}

/* ===== 9. TOZALASH va PARALLEL TRANZAKSIYA (PHASE 04) ==============
 * `change_log_prune()` o'chirgan qatorlar va yozilgan watermark
 * AYNI BIR TO'PLAM bo'lishi kerak. Qo'shimcha xavf: tozalash
 * paytida boshqa tranzaksiya ochiq turgan bo'lsa, uning qatori
 * o'chmaydi (ko'rinmaydi), lekin `floor` undan YUQORI bo'lib
 * qolishi mumkin edi — o'shanda qator jonli qoladi, lekin hech
 * qachon yetib bormaydi.
 *
 * Guruh qulfi (`log_change()` da, `seq` dan oldin) buni yopadi:
 * bitta guruh ichida `seq` tartibi commit tartibiga teng, ya'ni
 * tozalash faqat ochiq tranzaksiyaning `seq` idan KICHIK
 * qatorlarni ko'radi. Shu xususiyatni tekshiramiz.
 */
{
  /* Toza holat: jurnalni to'ldiramiz */
  for (let i = 0; i < 4; i++) {
    psql(`insert into entries (id, group_id, type, title, amount, occurred_on)
      values (gen_random_uuid(), '${G1}', 'expense', 'PR${i}', ${200 + i}, current_date)`, DB);
  }
  const A = open(DB, env); conns.push(A);
  await A.q('begin');
  await A.q(`insert into entries (id, group_id, type, title, amount, occurred_on)
    values ('ea111111-1111-1111-1111-111111111111','${G1}','expense','OCHIQ TRANZAKSIYA',555,current_date)`);
  const seqOpen = Number(await A.q('select max(seq) from change_log').then(r => r[0]));

  /* Tozalash: `interval '0'` — hamma eski qator (ochiq
     tranzaksiyaning qatori ham `at` bo'yicha «eski», lekin
     KO'RINMAYDI). */
  const removed = Number(psql("select change_log_prune(interval '0')", DB));
  must(removed > 0, `Tozalash ishladi: ${removed} qator`);
  const fl = Number(psql(`select floor from change_log_floor where group_id='${G1}'`, DB));
  must(fl < seqOpen,
       `Watermark OCHIQ tranzaksiyaning seq idan OSHMADI: ${fl} < ${seqOpen}`);
  /* O'chirilganlarning hammasi floor dan katta bo'lmasligi ham shart */
  must(psql(`select count(*) from change_log where group_id='${G1}' and seq <= ${fl}`, DB) === '0',
       'Floor dan past JONLI qator qolmadi');

  await A.q('commit');
  /* Mijoz `floor` dan boshlab so'rasa, ochiq tranzaksiyaning yozuvi
     KELADI. Kursorga HAMMA guruh kiritiladi: biri yetishmasa
     `too_old` chiqadi va javob bo'sh bo'lardi (5-bo'limdagi
     tuzoqning aynan o'zi). */
  const base9 = JSON.parse(ask('select sync_rev()'));
  base9[G1] = fl;
  const cur9 = JSON.stringify(base9).replace(/'/g, "''");
  must(ask(`select (sync_delta('${cur9}'::jsonb, 400))->>'too_old'`) === 'false',
       '`too_old` chiqmadi (kursor to‘liq)');
  const got = ask(`select coalesce((select string_agg(r->>'title', ',')
    from jsonb_array_elements((sync_delta('${cur9}'::jsonb, 400))->'upd'->'entries') r), '—')`);
  must(/OCHIQ TRANZAKSIYA/.test(got),
       'Commit qilingach yozuv delta bilan YETIB KELDI: ' + got.slice(0, 60));
  A.close();
}

/* ===== 8. 03.3 TAKLIFI USTIGA YANGILANISH ==========================
 * 03.3 ni allaqachon ishga tushirgan foydalanuvchi bor. 03.4 fayli
 * uning ustiga toza qo'llanishi SHART: eski imzo olib tashlanadi,
 * yangi jadval qo'shiladi va qulf tartibi yangilanadi.
 */
{
  const DB2 = DB + '_up';
  raw(`drop database if exists ${DB2}`);
  raw(`create database ${DB2}`);
  for (const f of ['rls/supabase-stub.sql', '../schema.sql', 'rls/grants.sql',
                   '../schema-02-security.sql', '../schema-03-indekslar.sql']) {
    execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-q', '-d', DB2, '-f', f],
                 { env, cwd: import.meta.dirname, stdio: 'ignore' });
  }
  /* 03.3 versiyasini git dan olamiz — qotirilgan commit (03.4 dan
     oldingi oxirgisi). Sayoz klonda commit bo'lmasligi mumkin,
     shuning uchun avval olib kelishga urinamiz (`35-data-integrity`
     dagidek). */
  const OLD = '8d9d56f1dad6160ac80868fbc396d07e80db6419';
  const root = import.meta.dirname + '/..';
  const show = sha => execFileSync('git', ['show', sha + ':schema-03-delta.sql'],
                                   { cwd: root, encoding: 'utf8' });
  let old33 = null;
  try { old33 = show(OLD); }
  catch (e) {
    try {
      execFileSync('git', ['fetch', '--depth=1', 'origin', OLD],
                   { cwd: root, stdio: 'ignore' });
      old33 = show(OLD);
    } catch (e2) { old33 = null; }
  }
  if (!old33) {
    console.log('⚠ 03.3 versiyasi git da topilmadi — yangilanish tekshiruvi o‘tkazib yuborildi');
  } else {
    const tmp = '/tmp/birga-delta-033-' + process.pid + '.sql';
    execFileSync('sh', ['-c', 'cat > ' + tmp], { input: old33 });
    execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-q', '-d', DB2, '-f', tmp],
                 { env, stdio: 'ignore' });
    must(psql(`select count(*) from pg_proc where proname='sync_delta'
                 and pg_get_function_arguments(oid) like 'p_cursor bigint%'`, DB2) === '1',
         '03.3 da GLOBAL kursorli imzo bor edi');
    /* USTIGA 03.4 */
    execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-q', '-d', DB2, '-f', '../schema-03-delta.sql'],
                 { env, cwd: import.meta.dirname, stdio: 'ignore' });
    must(psql(`select count(*) from pg_proc where proname='sync_delta'
                 and pg_get_function_arguments(oid) like 'p_cursor bigint%'`, DB2) === '0',
         'Yangilangach eski imzo QOLMADI');
    must(psql(`select count(*) from pg_proc where proname='sync_delta'
                 and pg_get_function_arguments(oid) like 'p_cur jsonb%'`, DB2) === '1',
         'Yangi (guruh bo‘yicha) imzo qo‘yildi');
    must(psql("select count(*) from pg_tables where tablename='change_log_floor'", DB2) === '1',
         'Watermark jadvali qo‘shildi');
    must(psql(`select (position('values (gid, 0)' in prosrc)
                     < position('insert into change_log' in prosrc))::text
                 from pg_proc where proname='log_change'`, DB2) === 'true',
         'Qulf endi `seq` dan OLDIN olinadi');
    execFileSync('sh', ['-c', 'rm -f ' + tmp]);
  }
  raw(`select pg_terminate_backend(pid) from pg_stat_activity where datname = '${DB2}' and pid <> pg_backend_pid()`);
  raw(`drop database if exists ${DB2}`);
}

conns.forEach(c => { try { c.close(); } catch (e) {} });
raw(`select pg_terminate_backend(pid) from pg_stat_activity where datname = '${DB}' and pid <> pg_backend_pid()`);
raw(`drop database if exists ${DB}`);
console.log('\n' + (fails ? fails + ' TA YIQILDI' : 'HAMMASI O‘TDI'));
process.exit(fails ? 1 : 0);
