-- ============================================================
--  DIAGNOSTIKA — faqat O'QIYDI, hech narsani o'zgartirmaydi
--
--  Eski ma'lumotda guruhlararo nomuvofiqlik yoki takroriy a'zolik
--  bor-yo'qligini ko'rsatadi. Topilgani AVTOMATIK tuzatilmaydi va
--  o'chirilmaydi — qarorni odam qabul qiladi (AGENTS.md ▸ 0.0, 1-band).
--
--  Supabase ▸ SQL Editor da run qiling.
-- ============================================================

-- 1) Umumiy xulosa
select 'to''lovchi boshqa guruhdan' as muammo, count(*) as soni
  from entries e
 where e.paid_by is not null
   and not exists (select 1 from members m where m.id = e.paid_by and m.group_id = e.group_id)
union all
select 'ulushda begona a''zo', count(*) from (
  select distinct e.id from entries e,
         lateral jsonb_array_elements(case when jsonb_typeof(e.splits)='array'
                                           then e.splits else '[]'::jsonb end) s
   where s->>'member_id' is not null
     and not exists (select 1 from members m
                      where m.id::text = s->>'member_id' and m.group_id = e.group_id)) x
union all
select 'hisob-kitob: kimdan begona', count(*) from settlements s
 where s.from_member is not null
   and not exists (select 1 from members m where m.id = s.from_member and m.group_id = s.group_id)
union all
select 'hisob-kitob: kimga begona', count(*) from settlements s
 where s.to_member is not null
   and not exists (select 1 from members m where m.id = s.to_member and m.group_id = s.group_id)
union all
select 'ombor harakati: tovar begona', count(*) from stock_moves sm
 where not exists (select 1 from stock_items i where i.id = sm.item_id and i.group_id = sm.group_id)
union all
select 'takroriy a''zolik (guruh+foydalanuvchi)', count(*) from (
  select group_id, user_id from members where user_id is not null
   group by group_id, user_id having count(*) > 1) d
union all
select 'members.claim_token hali to''la', count(*) from members where claim_token is not null;

-- 2) Takroriy a'zolik — ro'yxati (nima qilishni O'ZINGIZ hal qilasiz)
-- select m.group_id, g.name as guruh, m.user_id, count(*) as nechta,
--        string_agg(m.id::text || ' (' || m.role || ')', ', ') as qatorlar
--   from members m join groups g on g.id = m.group_id
--  where m.user_id is not null
--  group by m.group_id, g.name, m.user_id having count(*) > 1;

-- 3) Guruhlararo nomuvofiqlik — ro'yxati
-- select e.id, e.group_id, e.title, e.paid_by
--   from entries e
--  where e.paid_by is not null
--    and not exists (select 1 from members m where m.id = e.paid_by and m.group_id = e.group_id);
