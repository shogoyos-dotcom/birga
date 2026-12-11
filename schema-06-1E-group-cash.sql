begin;

alter table public.stock_moves add column cash_reverses uuid references public.stock_moves(id);

create table public.group_cash_moves (
  id uuid primary key references public.stock_moves(id) on delete restrict,
  group_id uuid not null references public.groups(id),
  currency text not null,
  kind text not null check (kind in ('purchase','sale','purchase_return','sale_return')),
  total bigint not null check (total between 0 and 9007199254740991),
  initial_paid bigint not null check (initial_paid between 0 and total),
  request jsonb not null,
  actor uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  reversed_by uuid,
  unique (group_id,id),
  foreign key (group_id,reversed_by) references public.group_cash_moves(group_id,id)
);

create table public.group_cash_payments (
  id uuid primary key,
  group_id uuid not null,
  move_id uuid not null,
  amount bigint not null check (amount between 1 and 9007199254740991),
  actor uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (group_id,move_id) references public.group_cash_moves(group_id,id)
);

create index group_cash_payments_move on public.group_cash_payments(group_id,move_id);
alter table public.group_cash_moves enable row level security;
alter table public.group_cash_payments enable row level security;

create policy cash_moves_read on public.group_cash_moves for select to authenticated
  using (public.member_role(group_id) in ('owner','editor'));
create policy cash_payments_read on public.group_cash_payments for select to authenticated
  using (public.member_role(group_id) in ('owner','editor'));
revoke all on public.group_cash_moves,public.group_cash_payments from public,anon,authenticated;
grant select on public.group_cash_moves,public.group_cash_payments to authenticated;

create function public.group_cash_post_payment(p_group uuid,p_move uuid,p_payment uuid,p_amount bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare target public.group_cash_moves;
declare previous public.group_cash_payments;
declare actor uuid := auth.uid();
begin
  if actor is null or coalesce(public.member_role(p_group),'') not in ('owner','editor') then
    raise exception using errcode='42501',message='group_cash_denied';
  end if;
  if p_payment is null or p_amount is null or p_amount <= 0 then
    raise exception using errcode='22023',message='invalid_payment';
  end if;
  select * into strict target from public.group_cash_moves
     where group_id=p_group and id=p_move for update;
  select * into previous from public.group_cash_payments where id=p_payment;
  if found then
    if previous.group_id=p_group and previous.move_id=p_move and previous.amount=p_amount and previous.actor=actor then
      return p_payment;
    end if;
    raise exception using errcode='22023',message='payment_id_conflict';
  end if;
  if target.reversed_by is not null then
    raise exception using errcode='22023',message='move_reversed';
  end if;
  if p_amount > target.total-coalesce((select sum(amount) from public.group_cash_payments
    where group_id=p_group and move_id=p_move),0) then
    raise exception using errcode='22023',message='payment_exceeds_balance';
  end if;
  insert into public.group_cash_payments(id,group_id,move_id,amount,actor)
    values(p_payment,p_group,p_move,p_amount,actor);
  return p_payment;
end;
$$;

create function public.group_cash_create_move(p_group uuid,p_move uuid,p_item uuid,p_kind text,
  p_qty numeric,p_price bigint,p_paid bigint,p_date date,p_note text,p_party text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
declare direction text;
declare charge numeric;
declare curr text;
declare inserted uuid;
declare existing public.group_cash_moves;
declare request_value jsonb;
begin
  if actor is null or coalesce(public.member_role(p_group),'') not in ('owner','editor') then
    raise exception using errcode='42501',message='group_cash_denied';
  end if;
  direction := case p_kind when 'purchase' then 'in' when 'sale' then 'out' end;
  charge := round(p_qty*p_price);
  if direction is null or p_move is null or p_date is null or p_qty is null or p_qty<=0
     or p_qty>9007199254740 or p_qty<>round(p_qty,3)
     or charge is null or charge<1 or charge>9007199254740991
     or p_price is null or p_price<=0 or p_paid is null or p_paid<0 or p_paid>charge
     or length(coalesce(p_note,''))>500 or length(coalesce(p_party,''))>150 then
    raise exception using errcode='22023',message='invalid_cash_move';
  end if;
  request_value := jsonb_build_array(p_item,p_kind,p_qty,p_price,p_paid,p_date,p_note,p_party);
  select g.currency into strict curr from public.groups g where g.id=p_group;
  insert into public.stock_moves(id,group_id,item_id,type,qty,price,occurred_on,note,party,created_by)
    select p_move,p_group,i.id,direction,p_qty,p_price,p_date,p_note,p_party,actor
      from public.stock_items i where i.group_id=p_group and i.id=p_item
    on conflict(id) do nothing returning id into inserted;
  if inserted is null then
    select * into existing from public.group_cash_moves where group_id=p_group and id=p_move;
    if found and existing.actor=actor and existing.request=request_value then return p_move; end if;
    raise exception using errcode='22023',message='stock_move_id_conflict';
  end if;
  insert into public.group_cash_moves(id,group_id,currency,kind,total,initial_paid,request,actor)
    values(p_move,p_group,curr,p_kind,charge,p_paid,request_value,actor);
  if p_paid>0 then perform public.group_cash_post_payment(p_group,p_move,p_move,p_paid); end if;
  return p_move;
end;
$$;

create function public.group_cash_reverse_move(p_group uuid,p_original uuid,p_reversal uuid,p_refunded bigint,p_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
declare original public.group_cash_moves;
declare source public.stock_moves;
declare refund_due bigint;
declare reversal_kind text;
declare request_value jsonb := jsonb_build_array(p_original,p_refunded,p_date);
begin
  if actor is null or coalesce(public.member_role(p_group),'') not in ('owner','editor') then
    raise exception using errcode='42501',message='group_cash_denied';
  end if;
  select * into strict original from public.group_cash_moves where group_id=p_group and id=p_original for update;
  if original.reversed_by is not null then
    if original.reversed_by=p_reversal and exists(select 1 from public.group_cash_moves r
      where r.id=p_reversal and r.actor=auth.uid() and r.request=request_value) then return p_reversal;
    end if;
    raise exception using errcode='22023',message='move_already_reversed';
  end if;
  reversal_kind := case original.kind when 'purchase' then 'purchase_return' when 'sale' then 'sale_return' end;
  select * into strict source from public.stock_moves where id=p_original and group_id=p_group;
  perform 1 from public.stock_items where id=source.item_id for update;
  if original.kind='purchase' and exists(select 1 from public.stock_moves later
    where later.item_id=source.item_id and later.id<>source.id
      and (later.occurred_on,later.created_at,later.id)>(source.occurred_on,source.created_at,source.id)) then
    raise exception using errcode='22023',message='purchase_has_later_movements';
  end if;
  select coalesce(sum(amount),0) into refund_due from public.group_cash_payments where move_id=p_original;
  if reversal_kind is null or p_date is null or p_date<source.occurred_on or p_reversal is null
     or p_refunded is null or p_refunded<0 or p_refunded>refund_due then
    raise exception using errcode='22023',message='invalid_reversal';
  end if;
  insert into public.stock_moves(id,group_id,item_id,type,qty,price,occurred_on,note,party,created_by,cash_reverses)
    values(p_reversal,p_group,source.item_id,case source.type when 'in' then 'out' else 'in' end,
      source.qty,source.price,p_date,source.note,source.party,actor,p_original);
  insert into public.group_cash_moves(id,group_id,currency,kind,total,initial_paid,request,actor)
    values(p_reversal,p_group,original.currency,reversal_kind,refund_due,p_refunded,request_value,actor);
  if p_refunded>0 then perform public.group_cash_post_payment(p_group,p_reversal,p_reversal,p_refunded); end if;
  update public.group_cash_moves set reversed_by=p_reversal where id=p_original and group_id=p_group;
  return p_reversal;
end;
$$;
revoke all on function public.group_cash_reverse_move(uuid,uuid,uuid,bigint,date) from public,anon,authenticated;
grant execute on function public.group_cash_reverse_move(uuid,uuid,uuid,bigint,date) to authenticated;

create function public.guard_cash_reversal_marker() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and new.cash_reverses is not null then
    raise exception using errcode='42501',message='cash_reversal_requires_rpc';
  end if;
  return new;
end;
$$;
create trigger guard_cash_reversal_marker before insert or update on public.stock_moves
  for each row execute function public.guard_cash_reversal_marker();
revoke all on function public.guard_cash_reversal_marker() from public,anon,authenticated;

create function public.protect_group_cash_move() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists(select 1 from public.group_cash_moves where id=old.id) then
    raise exception using errcode='55000',message='cash_linked_stock_move';
  end if;
  return new;
end;
$$;
create trigger protect_group_cash_move before update on public.stock_moves
  for each row execute function public.protect_group_cash_move();

revoke all on function public.protect_group_cash_move() from public,anon,authenticated;
revoke all on function public.group_cash_create_move(uuid,uuid,uuid,text,numeric,bigint,bigint,date,text,text) from public,anon,authenticated;
revoke all on function public.group_cash_post_payment(uuid,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.group_cash_create_move(uuid,uuid,uuid,text,numeric,bigint,bigint,date,text,text) to authenticated;
grant execute on function public.group_cash_post_payment(uuid,uuid,uuid,bigint) to authenticated;


create function public.group_cash_summary(p_group uuid)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(public.member_role(p_group),'') not in ('owner','editor') then
    raise exception using errcode='42501',message='group_cash_denied';
  end if;
  return (
    with payment_totals as (
      select move_id,sum(amount) paid from public.group_cash_payments where group_id=p_group group by move_id
    ), ledger as (
      select m.id,m.currency,m.kind,m.total,m.created_at,m.reversed_by,coalesce(p.paid,0) paid
        ,case when m.reversed_by is null then m.total-coalesce(p.paid,0) else 0 end debt
      from public.group_cash_moves m left join payment_totals p on p.move_id=m.id where m.group_id=p_group
    )
    select jsonb_build_object(
      'balances',coalesce((select jsonb_object_agg(currency,signed::text) from (
        select currency,sum(case when kind in ('sale','purchase_return') then paid else -paid end) signed
        from ledger group by currency
      ) balances),'{}'::jsonb),
      'count',(select count(*) from ledger),
      'moves',coalesce((select jsonb_agg(to_jsonb(recent) order by created_at desc,id)
        from (select * from ledger order by created_at desc,id limit 200) recent),'[]'::jsonb)
    )
  );
end;
$$;
revoke all on function public.group_cash_summary(uuid) from public,anon,authenticated;
grant execute on function public.group_cash_summary(uuid) to authenticated;

commit;
