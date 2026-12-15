-- TAKLIF: faqat O'ZGARGANLARI (delta sync). Ilova oxirgi
-- `updated_at`/`created_at` dan keyingisini so'raydi.
\set uid random(1, :users)
set role authenticated;
select set_config('request.jwt.claim.sub',
       '00000000-0000-0000-0000-' || lpad(:uid::text, 12, '0'), false);
select jsonb_agg(to_jsonb(e)) from entries e
 where coalesce(e.updated_at, e.created_at) > now() - interval '60 seconds';
select jsonb_agg(to_jsonb(mv)) from stock_moves mv
 where coalesce(mv.updated_at, mv.created_at) > now() - interval '60 seconds';
