-- Yuklama o'lchovi uchun SUN'IY ma'lumot (o'ylab topilgan).
-- Production bazaga ALOQASI YO'Q: har safar vaqtincha bazaga quyiladi.
--   psql -v groups=20 -v members=8 -v entries=2000 -v moves=1000 -f seed.sql
\set QUIET on
insert into auth.users(id)
select ('00000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid
  from generate_series(1, :groups * :members) g;

insert into groups(id, name, currency, created_by)
select ('10000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid,
       'Guruh ' || g, 'UZS',
       ('00000000-0000-0000-0000-' || lpad(((g-1) * :members + 1)::text, 12, '0'))::uuid
  from generate_series(1, :groups) g;

insert into members(id, group_id, user_id, role, name, can_stock)
select ('20000000-0000-0000-0000-' || lpad(((g-1) * :members + m)::text, 12, '0'))::uuid,
       ('10000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid,
       ('00000000-0000-0000-0000-' || lpad(((g-1) * :members + m)::text, 12, '0'))::uuid,
       case when m = 1 then 'owner' when m = 2 then 'editor' else 'viewer' end,
       'A''zo ' || m, m <= 2
  from generate_series(1, :groups) g, generate_series(1, :members) m;

insert into stock_items(id, group_id, name, unit, min_qty, cat)
select ('30000000-0000-0000-0000-' || lpad(((g-1)*20 + i)::text, 12, '0'))::uuid,
       ('10000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid,
       'Tovar ' || i, 'dona', 5, 'Turkum ' || (i % 5)
  from generate_series(1, :groups) g, generate_series(1, 20) i;

insert into entries(id, group_id, type, title, amount, category, paid_by, occurred_on, splits, created_at)
select ('40000000-0000-0000-0000-' || lpad(e::text, 12, '0'))::uuid,
       ('10000000-0000-0000-0000-' || lpad((1 + e % :groups)::text, 12, '0'))::uuid,
       case when e % 5 = 0 then 'income' else 'expense' end,
       'Amaliyot ' || e, 10000 + (e % 900) * 137, 'Kategoriya ' || (e % 6),
       ('20000000-0000-0000-0000-' || lpad((1 + ((e % :groups)) * :members)::text, 12, '0'))::uuid,
       date '2026-01-01' + (e % 330),
       '[]'::jsonb,
       now() - ((e % 330) || ' days')::interval
  from generate_series(1, :entries) e;

insert into stock_moves(id, group_id, item_id, type, qty, price, occurred_on, note, party, created_at)
select ('50000000-0000-0000-0000-' || lpad(s::text, 12, '0'))::uuid,
       ('10000000-0000-0000-0000-' || lpad((1 + s % :groups)::text, 12, '0'))::uuid,
       ('30000000-0000-0000-0000-' || lpad(((s % :groups)*20 + 1 + s % 20)::text, 12, '0'))::uuid,
       case when s % 3 = 0 then 'out' else 'in' end,
       1 + (s % 40), 1000 + (s % 300) * 25,
       date '2026-01-01' + (s % 330), 'Izoh ' || s, 'Hamkor ' || (s % 9),
       now() - ((s % 330) || ' days')::interval
  from generate_series(1, :moves) s;
analyze;

-- Chek rasmlari: ilovada ular base64 bo'lib AYNI SHU jadvalda turadi,
-- ya'ni har `loadGroups()` javobida qayta uzatiladi. :receipts ta
-- amaliyotga :receipt_kb KB lik soxta base64 qo'yiladi (haqiqiy rasm emas).
update entries set receipt = 'data:image/jpeg;base64,'
       || repeat('QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVowMTIzNDU2Nzg5', (:receipt_kb * 1024) / 48)
 where id in (select id from entries order by id limit :receipts);
analyze entries;
