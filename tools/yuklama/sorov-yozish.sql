-- Yozish: yangi amaliyot (ilovadagi `saveExpenseTo`)
\set gid random(1, :groups_n)
set role authenticated;
select set_config('request.jwt.claim.sub',
       '00000000-0000-0000-0000-' || lpad((( :gid - 1) * 8 + 1)::text, 12, '0'), false);
insert into entries(group_id, type, title, amount, paid_by, occurred_on, splits)
select ('10000000-0000-0000-0000-' || lpad(:gid::text, 12, '0'))::uuid,
       'expense', 'Yuklama sinovi', 12345,
       ('20000000-0000-0000-0000-' || lpad((( :gid - 1) * 8 + 1)::text, 12, '0'))::uuid,
       current_date, '[]'::jsonb;
