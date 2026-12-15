-- ILOVANING HOZIRGI so'rovi: `loadGroups()` — hamma guruh, hamma
-- yozuvi bilan (PostgREST nested select aynan shu shaklda JSON yasaydi).
\set uid random(1, :users)
set role authenticated;
select set_config('request.jwt.claim.sub',
       '00000000-0000-0000-0000-' || lpad(:uid::text, 12, '0'), false);
select jsonb_agg(x) from (
  select g.id, g.name, g.currency, g.created_by,
         (select jsonb_agg(to_jsonb(m)) from members m where m.group_id = g.id) as members,
         (select jsonb_agg(to_jsonb(e)) from entries e where e.group_id = g.id) as entries,
         (select jsonb_agg(to_jsonb(s)) from settlements s where s.group_id = g.id) as settlements,
         (select jsonb_agg(to_jsonb(i)) from stock_items i where i.group_id = g.id) as stock_items,
         (select jsonb_agg(to_jsonb(mv)) from stock_moves mv where mv.group_id = g.id) as stock_moves
    from groups g) x;
