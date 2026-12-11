begin;
lock table public.group_cash_moves,public.group_cash_payments in access exclusive mode;
do $$
begin
  if exists(select 1 from public.group_cash_moves) or exists(select 1 from public.group_cash_payments) then
    raise exception 'Cash records exist. Preserve the ledger and prepare a reviewed recovery before rollback.';
  end if;
end;
$$;
drop trigger guard_cash_reversal_marker on public.stock_moves;
drop function public.guard_cash_reversal_marker();
alter table public.stock_moves drop column cash_reverses;
drop trigger protect_group_cash_move on public.stock_moves;
drop function public.protect_group_cash_move();
drop function public.group_cash_summary(uuid);
drop function public.group_cash_create_move(uuid,uuid,uuid,text,numeric,bigint,bigint,date,text,text);
drop function public.group_cash_reverse_move(uuid,uuid,uuid,bigint,date);
drop function public.group_cash_post_payment(uuid,uuid,uuid,bigint);
drop table public.group_cash_payments;
drop table public.group_cash_moves;
commit;
