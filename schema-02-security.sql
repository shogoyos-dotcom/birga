-- ============================================================
--  BIRGA HAMYON — PHASE 02 XAVFSIZLIK MIGRATSIYASI (TAKLIF)
--
--  ⚠️  BU FAYL AVTOMATIK ISHGA TUSHIRILMAYDI.
--  Uni Supabase ▸ SQL Editor da QO‘LDA, va faqat **zaxira nusxa
--  olgandan keyin** run qiling (AGENTS.md ▸ 0.0 ning 10-bandi).
--
--  Nima tuzatiladi:
--    1) HIGH  — `members.claim_token` guruhdagi HAR QANDAY a‘zoga
--               ko‘rinardi. Ko‘ruvchi a‘zo egallanmagan «tahrirlovchi»
--               o‘rnining tokenini o‘qib, o‘sha o‘rinni egallab
--               huquqini oshirib olishi mumkin edi.
--    2) HIGH  — `member_role()` bir odamda bir nechta a‘zo qatori
--               bo‘lsa `limit 1` bilan TASODIFIY rol qaytarardi.
--    3) MED   — taklif tokeni bir martalik emas edi.
--    4) MED   — summalar va miqdorlar uchun server tomonda chegara
--               yo‘q edi (manfiy/cheksiz qiymat yozish mumkin edi).
--
--  Ilova ikkala sxemada ham ishlaydi: `invite_link` / `add_member`
--  RPC lari bo‘lmasa, eski yo‘lga qaytadi.
-- ============================================================

begin;

-- `gen_random_bytes` uchun (Supabase da odatda yoqiq)
create extension if not exists pgcrypto;

-- ---------- 1. Tokenlar alohida jadvalga ----------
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

-- Token endi `members` da QOLMAYDI: aks holda guruhdagi har kim uni
-- o‘qib, egallanmagan o‘rinni o‘zi egallab olardi. Yuborilgan eski
-- havolalar ishlayveradi — qiymat `member_invites` ga ko‘chirildi va
-- `invite_preview`/`claim_member` ikkala joyga ham qaraydi.
update members set claim_token = null;

-- Ustunning o‘zini keyin, ilova hamma qurilmada yangilangach o‘chiring:
--     alter table members drop column claim_token;

alter table member_invites enable row level security;
-- Tokenni FAQAT guruh egasi o‘qiydi
drop policy if exists mi_select on member_invites;
create policy mi_select on member_invites for select
  using (member_role(group_id) = 'owner');
-- Yozish faqat RPC orqali (security definer) — to‘g‘ridan-to‘g‘ri yo‘l yo‘q

-- ---------- 2. Rol: eng yuqorisi qaytadi ----------
create or replace function member_role(gid uuid) returns text
  language sql security definer stable set search_path = public as $$
  select role from members
   where group_id = gid and user_id = auth.uid()
   order by case role when 'owner' then 1 when 'editor' then 2 else 3 end
   limit 1;
$$;

-- ---------- 3. A‘zo qo‘shish: token SERVERDA yaratiladi ----------
create or replace function add_member(p_group uuid, p_name text)
  returns members language plpgsql security definer set search_path = public as $$
declare m members; t text; r text;
begin
  -- NULL — «ruxsat yo‘q» degani. `x not in (...)` NULL da NULL qaytaradi,
  -- `if NULL then` esa ishlamaydi: ya‘ni tekshiruv CHETLAB O‘TILARDI
  -- (PHASE 02 oraliq auditi).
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
  if p_name is null or length(btrim(p_name)) = 0 then
    raise exception 'Ism bo‘sh';
  end if;
  insert into members (group_id, name, role)
       values (p_group, left(btrim(p_name), 120), 'viewer')
    returning * into m;
  t := encode(gen_random_bytes(24), 'base64');
  t := replace(replace(replace(t, '+', '-'), '/', '_'), '=', '');
  insert into member_invites (member_id, group_id, token) values (m.id, p_group, t);
  return m;
end $$;

-- ---------- 4. Taklif havolasi: faqat ega oladi ----------
create or replace function invite_link(p_member uuid)
  returns text language plpgsql security definer stable set search_path = public as $$
declare g uuid; t text;
begin
  if auth.uid() is null then
    raise exception 'Avval tizimga kiring';
  end if;
  if p_member is null then
    raise exception 'A‘zo ko‘rsatilmagan';
  end if;
  select group_id into g from members where id = p_member;
  -- A‘zo topilmasa ham XUDDI SHU xabar: bor-yo‘qligini bilib
  -- olishning o‘zi ham ma‘lumot (member id ni sanab chiqish).
  if g is null or coalesce(member_role(g), '') <> 'owner' then
    raise exception 'Taklif havolasini faqat guruh egasi oladi';
  end if;
  select token into t from member_invites where member_id = p_member;
  return t;
end $$;

-- ---------- 5. Taklif: bir martalik ----------
create or replace function invite_preview(p_member uuid, p_token text)
  returns table(group_id uuid, group_name text, member_name text, already_claimed boolean)
  language sql security definer stable set search_path = public as $$
  select m.group_id, g.name, m.name, (m.user_id is not null)
    from members m
    join groups g on g.id = m.group_id
    left join member_invites i on i.member_id = m.id
   where m.id = p_member
     and (i.token = p_token or m.claim_token = p_token);
$$;

create or replace function claim_member(p_member uuid, p_token text)
  returns members language plpgsql security definer set search_path = public as $$
declare m members; g uuid; okk boolean;
begin
  -- 1) Kim ekani NOMA‘LUM bo‘lsa — umuman yo‘l yo‘q. Avval `auth.uid()`
  --    null bo‘lsa ham qator «egallanar», taklif esa yonib ketardi.
  if auth.uid() is null then
    raise exception 'Avval tizimga kiring';
  end if;
  if p_member is null or p_token is null then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;

  -- 2) ATOMARLIK: qatorni QULFLAYMIZ. Ikki odam bir vaqtda bitta
  --    havolani bossa, ikkinchisi birinchisini kutadi va «allaqachon
  --    ishlatilgan» xabarini oladi.
  select group_id into g from members where id = p_member for update;
  if g is null then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;

  select exists(
    select 1 from members mm
     left join member_invites i on i.member_id = mm.id
     where mm.id = p_member and mm.user_id is null
       and (i.token = p_token or mm.claim_token = p_token)
  ) into okk;
  if not okk then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;

  -- 3) Bitta odamda bitta guruhda IKKITA a‘zo qatori bo‘lmasin
  if exists (select 1 from members x where x.group_id = g and x.user_id = auth.uid()) then
    raise exception 'Siz bu guruhda allaqachon bor ekansiz';
  end if;

  update members set user_id = auth.uid(), claim_token = null
   where id = p_member and user_id is null
  returning * into m;
  if m.id is null then          -- poyga: oradan boshqasi ulgurdi
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;
  delete from member_invites where member_id = p_member;   -- bir martalik
  return m;
end $$;

-- ---------- 5.1 EXECUTE huquqlari: eng kami ----------
-- Postgres `create function` da EXECUTE ni PUBLIC ga BERADI. Ya‘ni
-- hamma funksiya, shu jumladan `security definer` lari ham, har qanday
-- rolga ochiq edi. Avval hammasidan olib tashlaymiz, keyin faqat
-- kerakligini beramiz (PHASE 02 oraliq auditi).
revoke all on function is_member(uuid)             from public;
revoke all on function member_role(uuid)           from public;
revoke all on function stock_visible(uuid)         from public;
revoke all on function invite_preview(uuid, text)  from public;
revoke all on function claim_member(uuid, text)    from public;
revoke all on function invite_link(uuid)           from public;
revoke all on function add_member(uuid, text)      from public;

-- RLS siyosatlari shu uchtasini CHAQIRADI, shuning uchun ikkala rolga
-- ham kerak (ular baribir `auth.uid()` ga qarab ishlaydi).
grant execute on function is_member(uuid)     to anon, authenticated;
grant execute on function member_role(uuid)   to anon, authenticated;
grant execute on function stock_visible(uuid) to anon, authenticated;

-- Taklifni ko‘rish — havola egasiga (hali kirmagan bo‘lishi mumkin)
grant execute on function invite_preview(uuid, text) to anon, authenticated;
-- Qolganlari faqat kirgan foydalanuvchiga
grant execute on function claim_member(uuid, text) to authenticated;
grant execute on function invite_link(uuid)        to authenticated;
grant execute on function add_member(uuid, text)   to authenticated;

-- ---------- 6. Qiymatlar uchun chegara ----------
-- Mavjud yozuvlar tekshirilmaydi (`not valid`) — eski ma‘lumot
-- buzilmasin; faqat YANGI yozuvlarga amal qiladi.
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
--    select count(*) from member_invites;              -- ko‘chgan tokenlar
--    select count(*) from members where claim_token is not null;   -- 0 bo‘lishi kerak
--    select member_role('<guruh id>');                 -- eng yuqori rol
--    -- PUBLIC da EXECUTE qolmaganini tekshirish:
--    select p.proname, array_to_string(p.proacl, ' ') as acl
--      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--     where n.nspname = 'public'
--       and p.proname in ('is_member','member_role','stock_visible',
--                         'invite_preview','claim_member','invite_link','add_member');
--    -- hech bir qatorda `=X/` (ya‘ni PUBLIC) bo‘lmasligi kerak
-- ============================================================
