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
--
--  PHASE 03.4 — KURSOR GURUH BO'YICHA (eng muhim o'zgarish)
--  --------------------------------------------------------
--  03.3 da kursor bitta GLOBAL `seq` edi. `bigserial` qiymati esa
--  COMMIT TARTIBIGA TENG EMAS, va bu yozuvni butunlay yo'qotardi:
--
--    A tranzaksiyasi G1 ga yozdi  → seq 5 oldi, COMMIT qilmadi
--    B tranzaksiyasi G2 ga yozdi  → seq 6 oldi va COMMIT qildi
--    mijoz sinxronladi            → kursor = 6
--    A keyin commit qildi         → seq 5 kursordan ORQADA qoldi
--    A ning yozuvi mijozga HECH QACHON yetib bormaydi.
--
--  Reproduksiya: `tests/60-delta-izchillik.mjs` ▸ 1 (ikki mustaqil
--  PostgreSQL ulanishi bilan).
--
--  Ikkita o'zgarish bu holatni yopadi:
--
--  1) **Kursor har guruh uchun alohida** — `{guruh_id: seq}`.
--     Boshqa guruhdagi yozish bizning guruhimizning kursorini
--     surmaydi, ya'ni yuqoridagi zanjir uzilib qoladi.
--  2) **Guruh qulfi `seq` dan OLDIN olinadi** (`log_change()` da).
--     Shunda BITTA GURUH ichida `seq` tartibi commit tartibiga
--     TENG bo'ladi: ikkinchi yozuvchi `seq` ni umuman olmaydi,
--     birinchisi commit qilgunicha kutadi. Mexanik tekshiruv —
--     `change_log_seq_seq.last_value` o'smaydi
--     (`tests/60-delta-izchillik.mjs` ▸ 2).
--
--  Ikkisi birga: guruh ichida tartib kafolatlangan, guruhlar esa
--  bir-biriga ta'sir qilmaydi.
--
--  NEGA SNAPSHOT EMAS (`pg_visible_in_snapshot`) — baholash
--  `tests/logs/phase03.4/kursor-strategiya.md` da.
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

  -- ===== QULF `seq` DAN OLDIN (PHASE 03.4) =========================
  -- `group_rev` qatoriga yozish shu guruhning QULFINI oladi va u
  -- tranzaksiya oxirigacha turadi. Qulfni `change_log` ga yozishdan
  -- OLDIN olish SHART:
  --
  --   qulf keyin olinsa (03.3 dagidek):
  --     A: seq 5 oladi → qulfni olishga o'tadi
  --     B: seq 6 oladi → qulfni OLDIN olib qo'yadi va commit qiladi
  --     natija: commit tartibi B, A — lekin seq tartibi A, B.
  --     Mijoz 6 gacha sinxronlab, 5 ni abadiy o'tkazib yuboradi.
  --
  --   qulf oldin olinsa (hozir):
  --     A: qulfni oladi → seq 5 oladi
  --     B: qulfda KUTADI — `seq` ni umuman OLMAYDI
  --     A commit qilgach B davom etadi va seq 6 ni oladi.
  --     Ya'ni guruh ichida seq tartibi = commit tartibi.
  --
  -- Mexanik tekshiruv: B kutayotganda `change_log_seq_seq.last_value`
  -- o'smaydi (`tests/60-delta-izchillik.mjs` ▸ 2).
  --
  -- Narxi: bitta guruhga yozish navbatga tushadi. Bu ilova uchun
  -- ahamiyatsiz (har yozish — bitta qator), lekin BIR tranzaksiya
  -- IKKI guruhga teskari tartibda yozsa deadlock bo'lishi mumkin;
  -- PostgreSQL buni aniqlab, bittasini rad etadi. Ilovada bir
  -- tranzaksiya bir guruhga yozadi, shuning uchun bu nazariy.
  insert into group_rev(group_id, rev) values (gid, 0)
       on conflict (group_id) do update set at = now();

  insert into change_log(group_id, tbl, row_id, op, actor)
       values (gid, tg_table_name, rid, o, auth.uid())
    returning seq into s;
  update group_rev set rev = s, at = now() where group_id = gid;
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

-- ---------- 4b. RETENTION WATERMARK (PHASE 03.4) ----------
-- Jurnal o'sib boradi va uni tozalash kerak. Lekin tozalagandan
-- keyin «mijozning kursori juda eskimi?» degan savolga javob berish
-- kerak — aks holda eski kursorli ilova O'ZGARISHNI JIM O'TKAZIB
-- YUBORADI.
--
-- 03.3 da bu `min(seq)` bilan tekshirilardi va ikkita teshigi bor edi:
--   • jurnal BUTUNLAY tozalansa `min(seq)` NULL bo'ladi va tekshiruv
--     o'tkazib yuboriladi → mijoz «hammasini ko'rdim» deb o'ylaydi;
--   • guruhda hech qachon o'zgarish bo'lmagan bo'lsa ham shunday.
--
-- Shuning uchun tozalangan nuqta ALOHIDA yoziladi. `floor` — shu
-- guruhda jurnalda ENDI YO'Q bo'lgan eng katta `seq`. Mijozning
-- kursori shundan kichik bo'lsa — to'liq sinxron kerak.
create table if not exists change_log_floor (
  group_id uuid primary key,
  floor    bigint not null default 0,
  at       timestamptz not null default now()
);
alter table change_log_floor enable row level security;
drop policy if exists clf_select on change_log_floor;
create policy clf_select on change_log_floor for select using (
  group_id = any (my_groups())
);
revoke insert, update, delete on change_log_floor from anon, authenticated;
grant  select on change_log_floor to authenticated;

-- Jurnalni tozalashning YAGONA xavfsiz yo'li. Qo'lda `delete from
-- change_log` yozish TAQIQLANADI: `floor` yangilanmasa `too_old`
-- ishlamay qoladi.
create or replace function change_log_prune(p_keep interval default '30 days')
  returns bigint language plpgsql security definer
  set search_path = public as $$
declare n bigint;
begin
  -- WATERMARK va O'CHIRISH — AYNI BIR TO'PLAM (PHASE 04).
  --
  -- Avval ikkita alohida so'rov edi: biri `max(seq)` ni o'qiydi,
  -- ikkinchisi o'chiradi. Ikkisi orasida boshqa tranzaksiya commit
  -- qilsa (o'z tranzaksiya vaqti bilan, ya'ni `at` kesishdan
  -- OLDINGI bo'lishi mumkin), qator SELECT ga ham, DELETE ga ham
  -- tushmay JONLI qolardi — lekin `floor` uning `seq` idan
  -- YUQORI bo'lib qolardi. Kursori `floor` dan katta mijoz esa o'sha
  -- jonli qatorni HECH QACHON olmaydi: `too_old` ham chiqmaydi,
  -- delta ham bermaydi.
  --
  -- Endi `delete ... returning` ning O'ZI manba: watermark faqat
  -- HAQIQATAN o'chirilgan qatorlardan hisoblanadi.
  with gone as (
    delete from change_log where at < now() - p_keep
      returning group_id, seq
  ), hi as (
    select group_id, max(seq) as mx, count(*) as c from gone group by group_id
  ), ins as (
    insert into change_log_floor(group_id, floor, at)
    select group_id, mx, now() from hi
        on conflict (group_id) do update
           set floor = greatest(change_log_floor.floor, excluded.floor),
               at = now()
      returning 1
  )
  select coalesce((select sum(c) from hi), 0) into n;
  return n;
end $$;
revoke all on function change_log_prune(interval) from public, anon, authenticated;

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

-- ESKI IMZO (03.3) — global kursor. Guruh bo'yicha kursorga
-- o'tildi, shuning uchun eski funksiya OLIB TASHLANADI: ikkisi birga
-- qolsa ilova eskisiga tushib qolishi mumkin edi.
drop function if exists sync_delta(bigint, int);

-- ---------- 7. DELTA — GURUH BO'YICHA KURSOR (PHASE 03.4) ----------
--  `p_cur` — `{"<guruh_id>": <seq>, ...}`. Guruh ro'yxatda bo'lmasa
--  0 deb olinadi, ya'ni o'sha guruhning butun jurnali beriladi
--  (xato xavfsiz tomonga: ortiqcha ma'lumot bo'lishi mumkin,
--  O'TKAZIB YUBORILGAN o'zgarish esa yo'q).
--
--  Qaytaradi:
--    cur      — YANGI kursor (hamma ko'rinadigan guruh uchun)
--    more     — yana bo'lak bormi
--    too_old  — kursor jurnal tozalangan nuqtadan orqada
--    rev      — `{guruh: rev}` (sync_rev bilan bir xil)
--    del/upd  — o'chirilgan id lar va qo'shilgan/tahrirlangan qatorlar
create or replace function sync_delta(p_cur   jsonb default '{}'::jsonb,
                                      p_limit int   default 500)
  returns jsonb language plpgsql stable security invoker
  set search_path = public set timezone = 'UTC' as $$
declare
  tabs  text[] := array['groups','members','entries','settlements',
                        'stock_items','stock_moves','group_notes'];
  gids  uuid[] := my_groups();
  lim   int    := least(greatest(coalesce(p_limit, 500), 1), 2000);
  cur   jsonb  := coalesce(p_cur, '{}'::jsonb);
  newcur jsonb;
  cnt    int    := 0;
  more   boolean := false;
  stale  boolean := false;
  batch  jsonb;
  del    jsonb  := '{}'::jsonb;
  upd    jsonb  := '{}'::jsonb;
  a_del  uuid[]; a_upd uuid[]; j jsonb; t text;
  empty  jsonb;
begin
  select jsonb_object_agg(x, '[]'::jsonb) into empty from unnest(tabs) x;

  if gids is null or array_length(gids, 1) is null then
    return jsonb_build_object('cur', '{}'::jsonb, 'more', false, 'too_old', false,
                              'rev', '{}'::jsonb, 'del', empty, 'upd', empty);
  end if;

  -- ===== JURNAL TOZALANGANMI? (retention watermark) =================
  -- Guruhning kursori `floor` dan kichik bo'lsa, oradagi
  -- o'zgarishlar jurnalda YO'Q — to'liq sinxron kerak.
  select bool_or(coalesce((cur->>(g::text))::bigint, 0) < f.floor)
    into stale
    from unnest(gids) g
    join change_log_floor f on f.group_id = g;
  if coalesce(stale, false) then
    return jsonb_build_object('cur', cur, 'more', false, 'too_old', true,
                              'rev', '{}'::jsonb, 'del', empty, 'upd', empty);
  end if;

  -- ===== SHU QADAMDAGI O'ZGARISHLAR ================================
  -- Har guruh O'Z kursoridan keyingi yozuvlarni beradi. Tartib
  -- `seq` bo'yicha — guruh ichida u commit tartibiga teng
  -- (`log_change()` qulfni `seq` dan oldin oladi).
  select coalesce(jsonb_agg(jsonb_build_object(
           'seq', seq, 'gid', group_id, 'tbl', tbl, 'row_id', row_id, 'op', op)
           order by seq), '[]'::jsonb), count(*)
    into batch, cnt
    from (select c.seq, c.group_id, c.tbl, c.row_id, c.op
            from change_log c
           where c.group_id = any (gids)
             and c.seq > coalesce((cur->>(c.group_id::text))::bigint, 0)
           order by c.seq limit lim) z;
  more := (cnt = lim);

  -- Yangi kursor: har guruh uchun shu bo'lakda ko'rilgan eng katta
  -- `seq`, bo'lmasa oldingi qiymat. Ko'rinadigan HAMMA guruh
  -- ro'yxatga kiradi, ya'ni mijoz javobni to'g'ridan-to'g'ri saqlaydi.
  select jsonb_object_agg(g::text, coalesce(b.mx, coalesce((cur->>(g::text))::bigint, 0)))
    into newcur
    from unnest(gids) g
    left join (select (e->>'gid')::uuid gid, max((e->>'seq')::bigint) mx
                 from jsonb_array_elements(batch) e group by 1) b on b.gid = g;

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
    'cur',     coalesce(newcur, '{}'::jsonb),
    'more',    more,
    'too_old', false,
    'rev',     coalesce((select jsonb_object_agg(group_id::text, rev)
                           from group_rev where group_id = any (gids)), '{}'::jsonb),
    'del',     del,
    'upd',     upd);
end $$;
grant execute on function sync_delta(jsonb, int) to authenticated;

-- `anon` ga HECH BIRI berilmaydi
revoke all on function sync_rev()               from public, anon;
revoke all on function sync_delta(jsonb, int)   from public, anon;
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
--  ⚠️ `delete from change_log ...` DEB QO'LDA YOZMANG (PHASE 03.4).
--  Tozalangan nuqta `change_log_floor` ga yozilmasa, `too_old`
--  ishlamay qoladi va eski kursorli ilova o'zgarishni JIM o'tkazib
--  yuboradi. Faqat shu funksiyadan foydalaning — u watermark ni
--  o'chirishdan OLDIN yozadi, hammasi bitta tranzaksiyada:
--
--    select change_log_prune(interval '30 days');
--
--  Oldin nechta qator o'chishini ko'rish:
--
--    select count(*), pg_size_pretty(pg_total_relation_size('change_log'))
--      from change_log where at < now() - interval '30 days';
--
--  Funksiya `security definer` va EXECUTE huquqi hech kimga
--  berilmagan — uni faqat baza egasi (SQL Editor) chaqiradi.
-- =====================================================================
