-- ============================================================
--  BIRGA HAMYON — XAVFSIZLIK MIGRATSIYASI (TAKLIF)
--  PHASE 02 + 02.1
--
--  ⚠️  BU FAYL AVTOMATIK ISHGA TUSHIRILMAYDI.
--  Uni Supabase ▸ SQL Editor da QO‘LDA, va faqat **zaxira nusxa
--  olgandan keyin** run qiling — MIGRATSIYA-REJA.md ga qarang.
--
--  Fayl TAKRORAN ishga tushirilsa ham xavfsiz (idempotent): hamma
--  narsa `if not exists` / `create or replace` / `do $$ … exception`
--  bilan o‘ralgan. Moliyaviy yozuvlarga (amaliyot, hisob-kitob,
--  ombor harakati) TEGMAYDI.
--
--  Nima tuzatiladi:
--    1) HIGH — `members.claim_token` guruhdagi har kimga ko‘rinardi;
--              ko‘ruvchi egallanmagan «tahrirlovchi» o‘rnini egallab
--              huquqini oshira olardi.
--    2) HIGH — `member_role()` bir odamda ikki qator bo‘lsa TASODIFIY
--              rol qaytarardi.
--    3) HIGH — `add_member()` / `invite_link()` da `NULL` tufayli
--              ruxsat tekshiruvi chetlab o‘tilardi.
--    4) HIGH — EXECUTE huquqi `PUBLIC` ga, Supabase da esa qo‘shimcha
--              `anon` va `authenticated` ga ham ochiq edi.
--    5) HIGH (02.1) — migratsiyadan keyin ham eski ilova yoki
--              to‘g‘ridan-to‘g‘ri API `claim_token` ga YANGI token
--              yoza olardi va zaiflik qaytib kelardi.
--    6) MED  (02.1) — boshqa guruhning a‘zosi/tovarini bog‘lab
--              bo‘lardi (`paid_by`, `splits`, `settlements`, `item_id`).
--    7) MED  — taklif bir martalik emasdi; parallel qabul qilishda
--              takroriy a‘zolik paydo bo‘lishi mumkin edi.
--    8) MED  — summa va miqdor uchun chegara yo‘q edi.
--
--  Ilova ikkala sxemada ham ishlaydi.
-- ============================================================

begin;

-- ============================================================
--  1. TAKLIF TOKENLARI — ALOHIDA JADVALDA
-- ============================================================
create table if not exists member_invites (
  member_id uuid primary key references members(id) on delete cascade,
  group_id  uuid not null references groups(id) on delete cascade,
  token     text not null,
  created_at timestamptz not null default now()
);
create index if not exists member_invites_group_idx on member_invites(group_id);

-- Mavjud tokenlarni ko‘chiramiz (ma‘lumot YO‘QOLMAYDI)
insert into member_invites (member_id, group_id, token)
  select m.id, m.group_id, m.claim_token
    from members m
   where m.claim_token is not null and m.user_id is null
on conflict (member_id) do nothing;

-- Token endi `members` da QOLMAYDI. Yuborilgan eski havolalar
-- ishlayveradi — qiymat `member_invites` ga ko‘chdi va
-- `invite_preview` / `claim_member` ikkala joyga ham qaraydi.
update members set claim_token = null where claim_token is not null;

alter table member_invites enable row level security;
drop policy if exists mi_select on member_invites;
create policy mi_select on member_invites for select
  using (member_role(group_id) = 'owner');
-- Yozish faqat RPC orqali (security definer) — to‘g‘ridan-to‘g‘ri yo‘l yo‘q
revoke all on table member_invites from anon, authenticated;
grant select on table member_invites to authenticated;

-- ---------- 1.1 `claim_token` ga QAYTA YOZIB BO‘LMAYDI (02.1) ----------
-- Aks holda eski ilova yoki oddiy API so‘rovi yangi token yozib,
-- zaiflikni qaytarib kelardi. Ikki qavat himoya: ustun huquqi va trigger.
revoke insert (claim_token), update (claim_token) on members from anon, authenticated;

create or replace function members_block_token() returns trigger
  language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    new.claim_token := null;                    -- yangi qatorda token bo‘lmaydi
  else
    new.claim_token := old.claim_token;         -- eskisini o‘zgartirib bo‘lmaydi
  end if;
  return new;
end $$;

drop trigger if exists members_block_token_tg on members;
create trigger members_block_token_tg
  before insert or update on members
  for each row execute function members_block_token();

-- ============================================================
--  2. ROL: ENG YUQORISI QAYTADI
-- ============================================================
create or replace function member_role(gid uuid) returns text
  language sql security definer stable set search_path = public, pg_temp as $$
  select role from members
   where group_id = gid and user_id = auth.uid()
   order by case role when 'owner' then 1 when 'editor' then 2 else 3 end
   limit 1;
$$;

-- ============================================================
--  3. TOKEN YARATISH — pgcrypto SIZ (02.1)
-- ============================================================
-- Supabase da `pgcrypto` odatda `extensions` sxemasida turadi, bizning
-- funksiyalarimizda esa `search_path = public`. Shunda
-- `gen_random_bytes()` TOPILMASDI va a‘zo qo‘shish yiqilardi.
-- `gen_random_uuid()` — PostgreSQL yadrosida (pg_catalog), har qanday
-- sxema sozlamasida ishlaydi va manbasi ham kriptografik.
-- Ikkita UUID = 244 bit tasodif.
create or replace function new_invite_token() returns text
  language sql volatile set search_path = pg_catalog, pg_temp as $$
  select replace(gen_random_uuid()::text, '-', '')
      || replace(gen_random_uuid()::text, '-', '');
$$;
revoke all on function new_invite_token() from public, anon, authenticated;

-- ============================================================
--  4. A‘ZO QO‘SHISH — TOKEN SERVERDA
-- ============================================================
create or replace function add_member(p_group uuid, p_name text)
  returns members language plpgsql security definer set search_path = public, pg_temp as $$
declare m members; r text; nm text;
begin
  -- NULL — «ruxsat yo‘q» degani. `x not in (...)` NULL da NULL qaytaradi,
  -- `if NULL then` esa ishlamaydi: tekshiruv CHETLAB O‘TILARDI.
  if auth.uid() is null then
    raise exception 'Avval tizimga kiring';
  end if;
  if p_group is null then
    raise exception 'Guruh ko‘rsatilmagan';
  end if;
  r := coalesce(member_role(p_group), '');
  if r not in ('owner','editor') then
    raise exception 'Huquq yo‘q';
  end if;
  nm := left(btrim(coalesce(p_name, '')), 120);
  if length(nm) = 0 then
    raise exception 'Ism bo‘sh';
  end if;

  insert into members (group_id, name, role) values (p_group, nm, 'viewer')
    returning * into m;
  insert into member_invites (member_id, group_id, token)
    values (m.id, p_group, new_invite_token());
  return m;
end $$;

-- ============================================================
--  5. TAKLIF HAVOLASI — FAQAT EGA
-- ============================================================
create or replace function invite_link(p_member uuid)
  returns text language plpgsql security definer stable set search_path = public, pg_temp as $$
declare g uuid; t text;
begin
  if auth.uid() is null then
    raise exception 'Avval tizimga kiring';
  end if;
  if p_member is null then
    raise exception 'A‘zo ko‘rsatilmagan';
  end if;
  select group_id into g from members where id = p_member;
  -- A‘zo topilmasa ham XUDDI SHU xabar: bor-yo‘qligini bilib olishning
  -- o‘zi ham ma‘lumot (member id ni sanab chiqish).
  if g is null or coalesce(member_role(g), '') <> 'owner' then
    raise exception 'Taklif havolasini faqat guruh egasi oladi';
  end if;
  select token into t from member_invites where member_id = p_member;
  return t;
end $$;

-- ============================================================
--  6. TAKLIF — BIR MARTALIK VA ATOMAR
-- ============================================================
create or replace function invite_preview(p_member uuid, p_token text)
  returns table(group_id uuid, group_name text, member_name text, already_claimed boolean)
  language sql security definer stable set search_path = public, pg_temp as $$
  select m.group_id, g.name, m.name, (m.user_id is not null)
    from members m
    join groups g on g.id = m.group_id
    left join member_invites i on i.member_id = m.id
   where m.id = p_member
     and (i.token = p_token or m.claim_token = p_token);
$$;

create or replace function claim_member(p_member uuid, p_token text)
  returns members language plpgsql security definer set search_path = public, pg_temp as $$
declare m members; g uuid; okk boolean;
begin
  if auth.uid() is null then
    raise exception 'Avval tizimga kiring';
  end if;
  if p_member is null or p_token is null then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;

  select group_id into g from members where id = p_member;
  if g is null then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;

  -- ATOMARLIK: GURUH qatorini qulflaymiz. Shunda bitta odam bitta
  -- guruhdagi IKKI XIL taklifni bir vaqtda qabul qilsa ham, so‘rovlar
  -- navbatga tushadi va ikkinchisi «allaqachon bor» xabarini oladi
  -- (02.1 auditi). Faqat a‘zo qatorini qulflash yetmasdi.
  perform 1 from groups where id = g for update;
  perform 1 from members where id = p_member for update;

  select exists(
    select 1 from members mm
     left join member_invites i on i.member_id = mm.id
     where mm.id = p_member and mm.user_id is null
       and (i.token = p_token or mm.claim_token = p_token)
  ) into okk;
  if not okk then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;

  if exists (select 1 from members x where x.group_id = g and x.user_id = auth.uid()) then
    raise exception 'Siz bu guruhda allaqachon bor ekansiz';
  end if;

  update members set user_id = auth.uid()
   where id = p_member and user_id is null
  returning * into m;
  if m.id is null then          -- poyga: oradan boshqasi ulgurdi
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;
  delete from member_invites where member_id = p_member;   -- bir martalik
  return m;
end $$;

-- ---------- 6.1 Takroriy a‘zolikka qarshi indeks ----------
-- Mavjud takroriy yozuvlar O‘CHIRILMAYDI. Agar ular bo‘lsa, indeks
-- yaratilmaydi va ogohlantirish chiqadi — ro‘yxatini `tools/diagnostika.sql`
-- beradi, qarorni odam qabul qiladi.
do $$
declare dup int;
begin
  select count(*) into dup from (
    select group_id, user_id from members
     where user_id is not null
     group by group_id, user_id having count(*) > 1) x;
  if dup > 0 then
    raise warning 'Takroriy a''zolik: % ta juftlik. Indeks yaratilmadi — tools/diagnostika.sql ga qarang.', dup;
  else
    create unique index if not exists members_one_per_user
      on members(group_id, user_id) where user_id is not null;
  end if;
end $$;

-- ============================================================
--  7. EXECUTE HUQUQLARI — ENG KAMI (02.1 da aniqlashtirildi)
-- ============================================================
-- Postgres `create function` da EXECUTE ni PUBLIC ga beradi; Supabase
-- esa buning ustiga `alter default privileges … grant all on functions
-- to anon, authenticated` qo‘yadi. Shuning uchun UCHALASIDAN ham olib
-- tashlab, keyin faqat kerakligini qaytaramiz.
do $$
declare f text;
begin
  foreach f in array array[
    'is_member(uuid)', 'member_role(uuid)', 'stock_visible(uuid)',
    'invite_preview(uuid, text)', 'claim_member(uuid, text)',
    'invite_link(uuid)', 'add_member(uuid, text)',
    'new_invite_token()', 'members_block_token()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- RLS siyosatlari shu uchtasini CHAQIRADI — ikkala rolga ham kerak
grant execute on function is_member(uuid)     to anon, authenticated;
grant execute on function member_role(uuid)   to anon, authenticated;
grant execute on function stock_visible(uuid) to anon, authenticated;
-- Taklifni ko‘rish — havola egasiga (hali kirmagan bo‘lishi mumkin)
grant execute on function invite_preview(uuid, text) to anon, authenticated;
-- Qolganlari faqat kirgan foydalanuvchiga
grant execute on function claim_member(uuid, text) to authenticated;
grant execute on function invite_link(uuid)        to authenticated;
grant execute on function add_member(uuid, text)   to authenticated;
-- `new_invite_token()` va trigger funksiyasi hech kimga ochilmaydi

-- ============================================================
--  8. GURUHLAR O‘RTASIDA IZOLYATSIYA (02.1)
-- ============================================================
-- Boshqa guruhning a‘zosini to‘lovchi qilib qo‘yish, ulushga begona
-- a‘zoni yozish yoki boshqa guruhning tovariga harakat yozish — yo‘q.
-- Triggerlar faqat YANGI yozuvga ta‘sir qiladi: eski ma‘lumot
-- tekshirilmaydi va o‘zgartirilmaydi.
create or replace function check_entry_group() returns trigger
  language plpgsql security definer set search_path = public, pg_temp as $$
declare bad int;
begin
  if new.paid_by is not null and not exists (
       select 1 from members m where m.id = new.paid_by and m.group_id = new.group_id) then
    raise exception 'To‘lovchi boshqa guruhga tegishli';
  end if;
  if new.splits is not null and jsonb_typeof(new.splits) = 'array' then
    select count(*) into bad
      from jsonb_array_elements(new.splits) s
     where s->>'member_id' is null
        or not exists (select 1 from members m
                        where m.id::text = s->>'member_id' and m.group_id = new.group_id);
    if bad > 0 then
      raise exception 'Ulushda boshqa guruh a‘zosi bor';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists entries_group_tg on entries;
create trigger entries_group_tg before insert or update on entries
  for each row execute function check_entry_group();

create or replace function check_settlement_group() returns trigger
  language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.from_member is not null and not exists (
       select 1 from members m where m.id = new.from_member and m.group_id = new.group_id) then
    raise exception 'Kimdan — boshqa guruhga tegishli';
  end if;
  if new.to_member is not null and not exists (
       select 1 from members m where m.id = new.to_member and m.group_id = new.group_id) then
    raise exception 'Kimga — boshqa guruhga tegishli';
  end if;
  return new;
end $$;
drop trigger if exists settlements_group_tg on settlements;
create trigger settlements_group_tg before insert or update on settlements
  for each row execute function check_settlement_group();

create or replace function check_move_group() returns trigger
  language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from stock_items i
                  where i.id = new.item_id and i.group_id = new.group_id) then
    raise exception 'Tovar boshqa guruhga tegishli';
  end if;
  return new;
end $$;
drop trigger if exists stock_moves_group_tg on stock_moves;
create trigger stock_moves_group_tg before insert or update on stock_moves
  for each row execute function check_move_group();

do $$
declare f text;
begin
  foreach f in array array['check_entry_group()','check_settlement_group()','check_move_group()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- ============================================================
--  9. QIYMATLAR UCHUN CHEGARA
-- ============================================================
-- `not valid` — eski yozuvlar TEKSHIRILMAYDI va o‘zgarmaydi.
do $$ begin
  alter table entries add constraint entries_amount_ok
    check (amount >= 0 and amount <= 1000000000000) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table stock_moves add constraint sm_qty_ok
    check (qty >= 0 and qty <= 1000000000 and price >= 0 and price <= 1000000000000) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table entries add constraint entries_title_len check (length(title) <= 400) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table group_notes add constraint gn_body_len check (length(body) <= 20000) not valid;
exception when duplicate_object then null; end $$;

commit;

-- ============================================================
--  TEKSHIRUV (migratsiyadan keyin qo‘lda):
--
--    select count(*) from member_invites;                        -- ko‘chgan tokenlar
--    select count(*) from members where claim_token is not null; -- 0 bo‘lishi kerak
--
--    -- EXECUTE huquqlari rostdan ham kerakligicha:
--    select p.proname,
--           has_function_privilege('anon',          p.oid, 'execute') as anon,
--           has_function_privilege('authenticated', p.oid, 'execute') as auth
--      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--     where n.nspname = 'public'
--       and p.proname in ('is_member','member_role','stock_visible','invite_preview',
--                         'claim_member','invite_link','add_member','new_invite_token');
--    -- kutilgan: add_member/invite_link/claim_member → anon=false, auth=true
--    --           new_invite_token → ikkalasi ham false
--
--    -- Eski ma‘lumotdagi nomuvofiqliklar (faqat hisobot):
--    \i tools/diagnostika.sql
-- ============================================================
