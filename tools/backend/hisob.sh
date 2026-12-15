#!/usr/bin/env bash
# Moliyaviy ma'lumotning CANONICAL HASH i va sonlari.
# Ko'chirishdan OLDIN va KEYIN aynan shu chiqish solishtiriladi.
#   tools/backend/hisob.sh "<ulanish-satri>"
# FAQAT O'QIYDI.
set -euo pipefail
DB="${1:?ulanish satri kerak}"
psql "$DB" -At <<'SQL'
select 'groups      | '||count(*) from groups
union all select 'members     | '||count(*) from members
union all select 'entries     | '||count(*)||' | sum='||coalesce(sum(amount),0) from entries
union all select 'settlements | '||count(*)||' | sum='||coalesce(sum(amount),0) from settlements
union all select 'stock_items | '||count(*) from stock_items
union all select 'stock_moves | '||count(*)||' | sum='||coalesce(sum(qty*price),0)::bigint from stock_moves
union all select 'auth.users  | '||count(*) from auth.users;

-- Canonical JSON: kalitlar tartiblangan, qatorlar id bo'yicha.
-- Hash o'zgarsa — ma'lumot o'zgargan.
select 'HASH | '||md5(coalesce(jsonb_pretty(jsonb_build_object(
  'groups',      (select jsonb_agg(to_jsonb(x) order by x.id) from (select id,name,currency,created_by from groups) x),
  'members',     (select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,name,role,user_id,can_stock from members) x),
  'entries',     (select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,type,title,amount,category,paid_by,occurred_on,splits from entries) x),
  'settlements', (select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,from_member,to_member,amount,occurred_on from settlements) x),
  'stock_items', (select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,name,unit,min_qty,cat from stock_items) x),
  'stock_moves', (select jsonb_agg(to_jsonb(x) order by x.id) from (select id,group_id,item_id,type,qty,price,occurred_on,note,party from stock_moves) x)
)), ''));

-- Foydalanuvchi ID lari: ko'chirishdan keyin AYNAN shular qolishi shart
select 'UIDS | '||coalesce(string_agg(id::text, ',' order by id), '(yo''q)') from auth.users;
SQL
