-- =====================================================================
--  PHASE 03.3 — HAQIQIY DELTA SINXRON (avtomatik ISHLAMAYDI)
-- =====================================================================
--  Tartib: `schema.sql` → `schema-02-security.sql` →
--          `schema-03-indekslar.sql` → **shu fayl**.
--  Qo'lda, Supabase ▸ SQL Editor da ishga tushiriladi.
--
--  ⚠️ AVVAL ZAXIRA OLING (`tools/backend/zaxira.sh`).
--  ⚠️ HAMMASI BITTA TRANZAKSIYADA: xato bo'lsa hech narsa qolmaydi.
--  ⚠️ Mavjud ma'lumotga TEGMAYDI: birorta qator o'chirilmaydi,
--     o'zgartirilmaydi va qo'shilmaydi. Faqat YANGI jadvallar,
--     triggerlar va funksiyalar qo'shiladi.
--  ⚠️ RUXSATLAR O'ZGARMAYDI — yangi jadvallarda RLS yoqiladi va
--     faqat a'zo o'qiy oladi; yozish esa HECH KIMGA berilmaydi
--     (yozishni faqat SECURITY DEFINER trigger qiladi).
--
--  Qaytarish: `schema-03-delta-rollback.sql`.
--
--  NIMA UCHUN KERAK
--  ----------------
--  `sync_probe()` faqat «o'zgardimi?» degan savolga javob beradi.
--  O'zgargan bo'lsa ilova BARCHA ma'lumotni qaytadan yuklaydi
--  (~720 kB). Va har 10 daqiqada majburiy to'liq sinxron bor —
--  o'lchovda kunlik trafikning ~95 % shundan edi
--  (`tests/logs/phase03.3/trafik.md`).
--
--  Bu fayl ikkita narsa qo'shadi:
--
--  1) **O'zgarishlar jurnali** (`change_log`) — har bir qo'shish,
--     tahrir va O'CHIRISH yoziladi. O'chirishni vaqt belgisi bilan
--     bilib bo'lmaydi, shuning uchun jurnal kerak.
--  2) **Guruh revisiyasi** (`group_rev`) — guruhning oxirgi jurnal
--     raqami. Tekshirgich endi 20 000 qatorni hash qilmaydi, balki
--     bitta kichik jadvaldan N ta son o'qiydi.
--
--  Ruxsat BEKOR qilinishi ham ishlaydi: a'zolikdan chiqarilgan odam
--  o'sha guruhning `group_rev` qatorini ko'rmay qoladi, ilova esa
--  ro'yxatda yo'q guruhni keshdan chiqaradi.
-- =====================================================================

begin;

-- ---------- 1. O'zgarishlar jurnali ----------
-- `group_id` ga TASHQI KALIT QO'YILMAYDI: guruh o'chirilganda
-- bola jadvallar kaskad bilan o'chadi va ularning DELETE triggeri
-- shu jadvalga yozmoqchi bo'ladi — tashqi kalit bo'lsa o'sha paytda
-- FK xatosi chiqardi. Egasiz qolgan qatorlar zararsiz (ularni
-- hech kim ko'rmaydi: RLS `my_groups()` bo'yicha).
create table if not exists change_log (
  seq      bigserial primary key,
  group_id uuid not null,
  tbl      text not null,
  row_id   uuid not null,
  op       char(1) not null check (op in ('i','u','d')),
  at       timestamptz not null default now(),
  actor    uuid
);
create index if not exists change_log_grp_idx on change_log(group_id, seq);
create index if not exists change_log_seq_idx on change_log(seq);

-- ---------- 2. Guruh revisiyasi ----------
create table if not exists group_rev (
  group_id uuid primary key references groups(id) on delete cascade,
  rev      bigint not null default 0,
  at       timestamptz not null default now()
);

-- ---------- 3. Trigger ----------
-- `security definer`: jurnalga yozishni FAQAT shu funksiya qiladi,
-- foydalanuvchiga esa yozish huquqi berilmaydi (pastga qarang).
-- Hech qanday foydalanuvchi matni SQL ga qo'shilmaydi — faqat
-- `tg_table_name`, `new.id`/`old.id` va `auth.uid()`.
-- DIQQAT: qator maydonlari `to_jsonb()` orqali olinadi.
-- `case tg_table_name when 'groups' then new.id else new.group_id end`
-- deb yozib bo'lmaydi: PL/pgSQL bitta SQL ifodasidagi HAMMA maydonni
-- hal qilishga urinadi va `groups` jadvalida «record "new" has no
-- field "group_id"» xatosi chiqadi — tarmoq shu shoxdan o'tmasa ham.
create or replace function log_change() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  gid uuid; rid uuid; o char(1); s bigint; r jsonb;
begin
  if tg_op = 'DELETE' then o := 'd'; r := to_jsonb(old);
  else o := case tg_op when 'INSERT' then 'i' else 'u' end; r := to_jsonb(new);
  end if;
  rid := (r->>'id')::uuid;
  if tg_table_name = 'groups' then gid := rid;
  else gid := (r->>'group_id')::uuid; end if;
  if gid is null or rid is null then return null; end if;
  -- Guruhning O'ZI o'chirilgan bo'lsa (yoki o'chirilayotgan bo'lsa)
  -- jurnalga yozmaymiz: `group_rev` dagi tashqi kalit buziladi, va
  -- ilova guruhning yo'qolganini `sync_rev()` ro'yxatidan BILADI.
  if not exists (select 1 from groups where id = gid) then return null; end if;
  insert into change_log(group_id, tbl, row_id, op, actor)
       values (gid, tg_table_name, rid, o, auth.uid())
    returning seq into s;
  insert into group_rev(group_id, rev) values (gid, s)
       on conflict (group_id) do update set rev = excluded.rev, at = now();
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['groups','members','entries','settlements',
                           'stock_items','stock_moves','group_notes']
  loop
    execute format('drop trigger if exists %I on %I', 'log_' || t, t);
    execute format('create trigger %I after insert or update or delete on %I '
                   || 'for each row execute function log_change()', 'log_' || t, t);
  end loop;
end $$;

-- ---------- 4. Mavjud guruhlar uchun boshlang'ich revisiya ----------
-- MA'LUMOTGA TEGMAYDI: faqat `group_rev` ga yetishmayotgan qatorlar
-- qo'shiladi (0 revisiya bilan). Birinchi sinxron baribir to'liq
-- bo'ladi, keyin delta ishlaydi.
insert into group_rev(group_id, rev)
select g.id, 0 from groups g
 where not exists (select 1 from group_rev r where r.group_id = g.id);

-- ---------- 5. RLS ----------
alter table change_log enable row level security;
alter table group_rev  enable row level security;

drop policy if exists cl_select on change_log;
create policy cl_select on change_log for select using (
  group_id = any (my_groups())
);
drop policy if exists gr_select on group_rev;
create policy gr_select on group_rev for select using (
  group_id = any (my_groups())
);

-- YOZISH HUQUQI YO'Q: siyosat ham, grant ham berilmaydi.
-- Yozishni faqat `log_change()` (security definer) qiladi.
revoke insert, update, delete on change_log from anon, authenticated;
revoke insert, update, delete on group_rev  from anon, authenticated;
grant  select on change_log to authenticated;
grant  select on group_rev  to authenticated;
revoke all on change_log from anon;
revoke all on group_rev  from anon;

-- ---------- 6. `sync_rev()` — ARZON tekshirgich ----------
-- Qaytaradi: {"<guruh id>": revisiya, …}. Ilova o'zining keshidagi
-- revisiyalar bilan solishtiradi:
--   * son o'zgargan guruh      → delta so'raladi;
--   * ro'yxatda YO'Q guruh     → keshdan chiqariladi (a'zolik bekor
--                                qilingan yoki guruh o'chirilgan);
--   * yangi guruh              → to'liq yuklanadi.
-- `sync_probe()` dagi kabi 20 000 qatorni hash qilish YO'Q.
create or replace function sync_rev() returns jsonb
  language sql stable security invoker
  set search_path = public set timezone = 'UTC' as $$
  select coalesce(jsonb_object_agg(group_id::text, rev), '{}'::jsonb)
    from group_rev where group_id = any (my_groups());
$$;
grant execute on function sync_rev() to authenticated;

-- ---------- 7. `sync_delta()` — faqat O'ZGARGANLARI ----------
-- Kirish: `p_cursor` — ilovada saqlangan oxirgi jurnal raqami,
--         `p_limit` — bir qadamda nechta o'zgarish (pagination).
-- Chiqish:
--   {"cursor": <yangi raqam>, "more": <yana bormi>,
--    "too_old": <jurnal kesilganmi>,
--    "rev": {"<gid>": rev},
--    "del": {"entries": ["id", …], …},
--    "upd": {"entries": [{qator}, …], …}}
--
-- MUHIM: `too_old` — ilovaning kursori jurnalda qolmagan bo'lsa
-- (jurnal tozalangan), delta qo'llash XAVFLI. O'shanda ilova
-- TO'LIQ sinxronga qaytadi.
create or replace function sync_delta(p_cursor bigint default 0,
                                      p_limit  int    default 500)
  returns jsonb language plpgsql stable security invoker
  set search_path = public set timezone = 'UTC' as $$
declare
  -- Jadvallar ro'yxati QOTIRILGAN (foydalanuvchidan kelmaydi), shuning
  -- uchun pastdagi `execute format(... %I ...)` xavfsiz.
  tabs  text[] := array['groups','members','entries','settlements',
                        'stock_items','stock_moves','group_notes'];
  gids  uuid[] := my_groups();
  lim   int    := least(greatest(coalesce(p_limit, 500), 1), 2000);
  cur   bigint := greatest(coalesce(p_cursor, 0), 0);
  oldest bigint;
  newcur bigint := cur;
  cnt    int    := 0;
  more   boolean := false;
  batch  jsonb;
  del    jsonb  := '{}'::jsonb;
  upd    jsonb  := '{}'::jsonb;
  a_del  uuid[]; a_upd uuid[]; j jsonb; t text;
  empty  jsonb;
begin
  -- Bo'sh javobni bitta joyda yasaymiz
  select jsonb_object_agg(x, '[]'::jsonb) into empty from unnest(tabs) x;

  if gids is null or array_length(gids, 1) is null then
    return jsonb_build_object('cursor', cur, 'more', false, 'too_old', false,
                              'rev', '{}'::jsonb, 'del', empty, 'upd', empty);
  end if;

  -- Jurnal kesilganmi? Kursor eng eski yozuvdan oldin bo'lsa —
  -- oradagi o'zgarishlarni bilib bo'lmaydi, TO'LIQ sinxron kerak.
  select min(seq) into oldest from change_log where group_id = any (gids);
  if cur > 0 and oldest is not null and cur < oldest - 1 then
    return jsonb_build_object('cursor', cur, 'more', false, 'too_old', true,
                              'rev', '{}'::jsonb, 'del', empty, 'upd', empty);
  end if;

  -- Shu qadamdagi o'zgarishlar. TEMP JADVAL ISHLATILMAYDI: `stable`
  -- funksiyada `create table` taqiqlangan («CREATE TABLE is not
  -- allowed in a non-volatile function»), `volatile` qilish esa
  -- funksiyani bekorga og'irlashtirardi.
  select coalesce(jsonb_agg(jsonb_build_object(
           'seq', seq, 'tbl', tbl, 'row_id', row_id, 'op', op) order by seq),
         '[]'::jsonb), count(*), coalesce(max(seq), cur)
    into batch, cnt, newcur
    from (select seq, tbl, row_id, op from change_log
           where group_id = any (gids) and seq > cur
           order by seq limit lim) z;
  more := (cnt = lim);

  foreach t in array tabs loop
    -- O'CHIRILGANLAR. Keyin qaytib qo'shilgan/tahrirlangan bo'lsa
    -- (kattaroq `seq` bilan `i`/`u`) o'chirilgan deb hisoblanmaydi.
    select coalesce(array_agg(distinct (e->>'row_id')::uuid), '{}'::uuid[])
      into a_del
      from jsonb_array_elements(batch) e
     where e->>'tbl' = t and e->>'op' = 'd'
       and not exists (select 1 from jsonb_array_elements(batch) e2
                        where e2->>'tbl' = t and e2->>'row_id' = e->>'row_id'
                          and e2->>'op' <> 'd'
                          and (e2->>'seq')::bigint > (e->>'seq')::bigint);
    del := del || jsonb_build_object(t, to_jsonb(a_del));

    -- QO'SHILGAN/TAHRIRLANGANLAR — qatorning O'ZI. Funksiya
    -- `security invoker` bo'lgani uchun RLS kuchda: ko'rish huquqi
    -- bo'lmagan qator (masalan ombor) javobga TUSHMAYDI.
    select coalesce(array_agg(distinct (e->>'row_id')::uuid), '{}'::uuid[])
      into a_upd
      from jsonb_array_elements(batch) e
     where e->>'tbl' = t and e->>'op' <> 'd';
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) '
                   || 'from %I x where x.id = any($1)', t)
       into j using a_upd;
    upd := upd || jsonb_build_object(t, j);
  end loop;

  return jsonb_build_object(
    'cursor',  newcur,
    'more',    more,
    'too_old', false,
    'rev',     coalesce((select jsonb_object_agg(group_id::text, rev)
                           from group_rev where group_id = any (gids)), '{}'::jsonb),
    'del',     del,
    'upd',     upd);
end $$;
grant execute on function sync_delta(bigint, int) to authenticated;

-- `anon` ga HECH BIRI berilmaydi
revoke all on function sync_rev()               from public, anon;
revoke all on function sync_delta(bigint, int)  from public, anon;
revoke all on function log_change()             from public, anon, authenticated;

commit;

-- =====================================================================
--  JURNALNI TOZALASH — avtomatik EMAS
-- =====================================================================
--  `change_log` o'sib boradi. Tozalash foydalanuvchining qaroriga
--  qoldirilgan, chunki tozalagandan keyin eski kursorli ilova
--  TO'LIQ sinxronga qaytishi kerak (`too_old` bayrog'i shuni
--  aytadi, ya'ni ma'lumot yo'qolmaydi — faqat bir marta ko'proq
--  trafik ketadi).
--
--  30 kundan eskisini o'chirish (QO'LDA):
--
--    delete from change_log where at < now() - interval '30 days';
--
--  Oldin nechta qator o'chishini ko'rish:
--
--    select count(*), pg_size_pretty(pg_total_relation_size('change_log'))
--      from change_log where at < now() - interval '30 days';
-- =====================================================================
