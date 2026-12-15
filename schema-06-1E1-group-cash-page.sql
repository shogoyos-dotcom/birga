begin;
create function public.group_cash_page(p_group uuid,p_offset integer,p_open_only boolean)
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
      'count',(select count(*) from ledger where not p_open_only or debt>0),
      'moves',coalesce((select jsonb_agg(to_jsonb(recent) order by created_at desc,id)
        from (select * from ledger where not p_open_only or debt>0
              order by created_at desc,id limit 200 offset greatest(0,coalesce(p_offset,0))) recent),'[]'::jsonb)
    )
  );
end;
$$;
revoke all on function public.group_cash_page(uuid,integer,boolean) from public,anon,authenticated;
grant execute on function public.group_cash_page(uuid,integer,boolean) to authenticated;

commit;
