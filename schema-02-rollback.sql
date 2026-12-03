-- ============================================================
--  BIRGA HAMYON — PHASE 02 migratsiyasini ORTGA QAYTARISH
--
--  ⚠️  OXIRGI CHORA. Avval `schema-02-rollback-xavfsiz.sql` ni
--  sinang: u cheklovlarni olib tashlaydi, lekin xavfsizlikni joyida
--  qoldiradi.
--
--  ⚠️⚠️  BU FAYL ZAIFLIKLARNI QAYTARADI:
--    • taklif tokeni yana `members.claim_token` ga qaytadi va
--      guruhdagi HAR QANDAY a‘zoga ko‘rinadi (huquq oshirish yo‘li);
--    • `member_role()` yana tasodifiy rol qaytarishi mumkin;
--    • `claim_member()` atomar bo‘lmay qoladi.
--  Shuning uchun uni faqat eski ilovaga qaytish SHART bo‘lganda,
--  va iloji boricha qisqa muddatga ishlating.
--
--  Avval zaxira nusxangiz borligiga ishonch hosil qiling
--  (MIGRATSIYA-REJA.md ▸ 1-qadam).
--
--  Bu fayl MOLIYAVIY MA'LUMOTGA TEGMAYDI: amaliyotlar, hisob-kitoblar,
--  ombor harakatlari, guruhlar va a'zolar qanday bo'lsa shunday qoladi.
--  Faqat tokenlar qaytariladi va funksiyalar eski holiga keltiriladi.
-- ============================================================

begin;

-- 0) Avval yozishni to'sadigan trigger va ustun huquqlari
drop trigger if exists members_block_token_tg on members;
drop function if exists members_block_token();
grant insert (claim_token), update (claim_token) on members to anon, authenticated;

-- 0.1) Guruhlararo tekshiruvlar va chegaralar (xavfsiz rollback bilan bir xil)
drop trigger if exists entries_group_tg     on entries;
drop trigger if exists settlements_group_tg on settlements;
drop trigger if exists stock_moves_group_tg on stock_moves;
drop function if exists check_entry_group();
drop function if exists check_settlement_group();
drop function if exists check_move_group();
drop index if exists members_one_per_user;

-- 1) Tokenlarni `members` ga QAYTARAMIZ (yuborilgan havolalar ishlasin)
update members m
   set claim_token = i.token
  from member_invites i
 where i.member_id = m.id and m.user_id is null;

-- 2) Eski funksiyalar
create or replace function member_role(gid uuid) returns text
  language sql security definer stable set search_path = public as $$
  select role from members where group_id = gid and user_id = auth.uid() limit 1;
$$;

create or replace function invite_preview(p_member uuid, p_token text)
  returns table(group_id uuid, group_name text, member_name text, already_claimed boolean)
  language sql security definer stable set search_path = public as $$
  select m.group_id, g.name, m.name, (m.user_id is not null)
  from members m join groups g on g.id = m.group_id
  where m.id = p_member and m.claim_token = p_token;
$$;

create or replace function claim_member(p_member uuid, p_token text)
  returns members language plpgsql security definer set search_path = public as $$
declare m members;
begin
  update members set user_id = auth.uid()
   where id = p_member and claim_token = p_token and user_id is null
  returning * into m;
  if m.id is null then
    raise exception 'Taklif yaroqsiz yoki allaqachon ishlatilgan';
  end if;
  return m;
end $$;

-- 3) Yangi funksiyalar va jadval
drop function if exists invite_link(uuid);
drop function if exists add_member(uuid, text);
drop function if exists new_invite_token();
drop table if exists member_invites;

-- 4) Chegaralar (xohlasangiz qoldiring — ular zarar qilmaydi)
alter table entries      drop constraint if exists entries_amount_ok;
alter table entries      drop constraint if exists entries_title_len;
alter table stock_moves  drop constraint if exists sm_qty_ok;
alter table group_notes  drop constraint if exists gn_body_len;

-- 5) EXECUTE huquqlari
--    `revoke ... from public` ni QAYTARMAYMIZ: u xavfsizroq holat va
--    ilovaga hech qanday ta'sir qilmaydi. Agar baribir kerak bo'lsa:
--      grant execute on function member_role(uuid) to public;  -- tavsiya etilmaydi
grant execute on function invite_preview(uuid, text) to anon, authenticated;
grant execute on function claim_member(uuid, text)   to anon, authenticated;

commit;

-- TEKSHIRUV:
--   select count(*) from members where claim_token is not null;  -- egallanmagan o'rinlar soni
--   select count(*) from entries;                                -- migratsiyadan oldingidek
