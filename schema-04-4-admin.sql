-- PHASE 04.4 proposal. Apply only on an authorized isolated Supabase project.
begin;
create schema if not exists birga_admin;
revoke all on schema birga_admin from public, anon, authenticated;

create table if not exists birga_admin.members (
  uid uuid primary key,
  role text not null check (role in ('owner','admin','analyst')),
  enabled boolean not null default true
);
create table if not exists birga_admin.audit (
  id bigint generated always as identity primary key,
  actor uuid not null,
  operation text not null,
  occurred_at timestamptz not null default now()
);
create table if not exists birga_admin.rate (
  actor uuid primary key,
  minute timestamptz not null,
  requests integer not null
);
create table if not exists birga_admin.versions (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('tiers','flags','notification')),
  body jsonb not null,
  reviewed boolean not null default false,
  actor uuid not null,
  created_at timestamptz not null default now()
);
create table if not exists birga_admin.metrics (
  day date not null,
  key text not null check (key in (
    'active_daily','active_monthly','devices','converted','trial_eligible','subscriptions_active','rtdn_errors','rtdn_retries',
    'sales','refunds','commission','tax','ads_income','server_cost','ai_cost',
    'ad_impressions','ad_requests','ad_fill','ad_ecpm',
    'db_bytes','storage_bytes','egress_bytes','api_requests','realtime_connections',
    'api_error_rate','latency_p50','latency_p95','latency_p99',
    'db_usage','storage_usage','egress_usage',
    'smart_check_requests','smart_check_success','smart_check_errors','smart_check_input','smart_check_output','smart_check_cost','smart_check_daily_limit','smart_check_monthly_limit','smart_check_budget','smart_check_free_cost','smart_check_premium_cost','smart_check_business_cost',
    'voice_seconds','voice_requests','voice_success','voice_errors','voice_input','voice_output','voice_cost','voice_daily_limit','voice_monthly_limit','voice_budget','voice_free_cost','voice_premium_cost','voice_business_cost',
    'finance_local','finance_remote','finance_requests','finance_success','finance_errors','finance_input','finance_output','finance_cost','finance_daily_limit','finance_monthly_limit','finance_budget','finance_free_cost','finance_premium_cost','finance_business_cost',
    'business_local','business_remote','business_requests','business_success','business_errors','business_input','business_output','business_cost','business_daily_limit','business_monthly_limit','business_budget','business_free_cost','business_premium_cost','business_business_cost'
  )),
  value numeric not null check (value >= 0 and value < 1000000000000000),
  primary key (day,key)
);

alter table birga_admin.members enable row level security;
alter table birga_admin.audit enable row level security;
alter table birga_admin.rate enable row level security;
alter table birga_admin.versions enable row level security;
alter table birga_admin.metrics enable row level security;
revoke all on all tables in schema birga_admin from public, anon, authenticated;
revoke all on all sequences in schema birga_admin from public, anon, authenticated;

create or replace function birga_admin.valid_draft(kind text, body jsonb) returns boolean
language plpgsql immutable set search_path = pg_catalog
as $$
declare tier text; field text; value jsonb; flag jsonb;
begin
  if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>8192 then return false; end if;
  if kind='notification' then
    return body ?& array['title','message'] and (body-array['title','message'])='{}'::jsonb
      and jsonb_typeof(body->'title')='string' and length(body->>'title') between 1 and 100
      and jsonb_typeof(body->'message')='string' and length(body->>'message') between 1 and 1000;
  elsif kind='flags' then
    if (body-array['billing','ads','smart_check','voice','finance','business','maintenance','upgrade_notice']) <> '{}'::jsonb then return false; end if;
    for field,flag in select * from jsonb_each(body) loop
      if jsonb_typeof(flag)<>'boolean' or (field not in ('maintenance','upgrade_notice') and flag<>'false'::jsonb) then return false; end if;
    end loop;
    return true;
  elsif kind='tiers' then
    if not (body ?& array['free','premium','business']) or (body-array['free','premium','business'])<>'{}'::jsonb then return false; end if;
    foreach tier in array array['free','premium','business'] loop
      value:=body->tier;
      if jsonb_typeof(value)<>'object' or not (value ?& array['groups','items','ai','receipts','ads','features'])
        or (value-array['groups','items','ai','receipts','ads','features'])<>'{}'::jsonb then return false; end if;
      foreach field in array array['groups','items','ai','receipts'] loop
        if jsonb_typeof(value->field)<>'number' or (value->>field) !~ '^[0-9]{1,7}$' then return false; end if;
      end loop;
      if value->'ads'<>'false'::jsonb or jsonb_typeof(value->'features')<>'array' then return false; end if;
      if jsonb_array_length(value->'features')>20 or exists (
        select 1 from jsonb_array_elements(value->'features') f
        where jsonb_typeof(f)<>'string' or f#>>'{}' !~ '^[a-z][a-z0-9_]{0,31}$'
      ) then return false; end if;
    end loop;
    return true;
  end if;
  return false;
end;
$$;

create or replace function public.birga_admin_rpc(op text, args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_actor uuid:=auth.uid(); access_role text; hits integer;
  start_day date; end_day date; local_day date:=(statement_timestamp() at time zone 'Asia/Tashkent')::date; result jsonb; category text; payload jsonb;
  current_version bigint; source_version bigint; saved_version bigint;
begin
  if v_actor is null or (auth.jwt()->>'aal') is distinct from 'aal2'
     or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
    raise exception 'Admin access denied' using errcode='42501';
  end if;
  select role into access_role from birga_admin.members where uid=v_actor and enabled;
  if access_role is null or op is null or op not in ('session','dashboard','history','save_draft','rollback','audit','review_notification') then
    raise exception 'Admin access denied' using errcode='42501';
  end if;
  if (op in ('save_draft','rollback') and access_role='analyst')
     or (op in ('rollback','audit','review_notification') and access_role<>'owner') then
    raise exception 'Admin access denied' using errcode='42501';
  end if;
  insert into birga_admin.rate as r values(v_actor,date_trunc('minute',statement_timestamp()),1)
  on conflict (actor) do update set minute=excluded.minute,
    requests=case when r.minute=excluded.minute then least(r.requests+1,61) else 1 end
  returning requests into hits;
  if hits>60 then return jsonb_build_object('error','rate_limited'); end if;
  insert into birga_admin.audit(actor,operation) values(v_actor,op);

  if op='session' then return jsonb_build_object('role',access_role); end if;
  if op='audit' then
    select coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) into result
    from (select operation,occurred_at from birga_admin.audit order by id desc limit 40) a;
    return result;
  end if;
  if op='dashboard' then
    if coalesce(args->>'from','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or coalesce(args->>'to','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      return jsonb_build_object('error','date_range');
    end if;
    begin
      start_day:=(args->>'from')::date; end_day:=(args->>'to')::date;
    exception when datetime_field_overflow or invalid_datetime_format then
      return jsonb_build_object('error','date_range');
    end;
    if start_day>end_day or end_day-start_day>366 then return jsonb_build_object('error','date_range'); end if;
    return jsonb_build_object(
      'registered',(select count(*) from auth.users u where not coalesce((to_jsonb(u)->>'is_anonymous')::boolean,false)),
      'growth',(select coalesce(jsonb_agg(to_jsonb(g) order by g.day),'[]'::jsonb) from (
        select (u.created_at at time zone 'Asia/Tashkent')::date as day,count(*) as value from auth.users u
        where u.created_at >= (start_day::timestamp at time zone 'Asia/Tashkent')
          and u.created_at < ((end_day+1)::timestamp at time zone 'Asia/Tashkent')
          and not coalesce((to_jsonb(u)->>'is_anonymous')::boolean,false) group by 1) g),
      'subscriptions',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from (
        select state,tier,count(*) value,count(*) filter (where verified and state in ('active','grace','cancelled') and paid_until>statement_timestamp()) entitled
        from public.subscriptions where verified or state='pending' group by state,tier) s),
      'plans',(select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from (
        select active_plan.base_plan_id,count(*) as value
        from public.subscriptions sub
        join public.purchase_tokens active_plan on active_plan.token=sub.purchase_token
          and active_plan.user_id=sub.user_id and active_plan.verified
        where sub.verified and sub.paid_until>statement_timestamp()
          and sub.state in ('active','grace','cancelled')
          and active_plan.base_plan_id in ('premium-monthly','premium-yearly','business-monthly','business-yearly')
        group by active_plan.base_plan_id) p),
      'trials',(select jsonb_build_object(
        'active',count(*) filter (where trial_ends_at>statement_timestamp()
          and not (verified and state in ('active','grace','cancelled') and coalesce(paid_until>statement_timestamp(),false))),
        'ended',count(*) filter (where trial_ends_at<=statement_timestamp()))
        from public.subscriptions where trial_used),
      'rtdn',(select jsonb_build_object('processed',count(*) filter(where processed_at is not null),
        'pending',count(*) filter(where processed_at is null)) from public.rtdn_events
        where received_at >= (start_day::timestamp at time zone 'Asia/Tashkent')
        and received_at < ((end_day+1)::timestamp at time zone 'Asia/Tashkent')),
      'income_periods',(select jsonb_build_object(
        'sales_month',sum(value) filter(where day >= date_trunc('month',local_day::timestamp)::date),
        'sales_year',sum(value))
        from birga_admin.metrics where key='sales' and day between date_trunc('year',local_day::timestamp)::date and local_day),
      'metrics',(select coalesce(jsonb_agg(jsonb_build_object('day',day,'key',key,'value',value) order by day,key),'[]'::jsonb)
        from birga_admin.metrics where day between start_day and end_day));
  end if;

  category:=args->>'kind';
  if category is null or category not in ('tiers','flags','notification') then return jsonb_build_object('error','kind'); end if;
  if op='history' then
    select coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) into result from (
      select id,body,created_at,reviewed from birga_admin.versions where kind=category order by id desc limit 20) v;
    return result;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('birga-admin:'||category,0));
  select coalesce(max(id),0) into current_version from birga_admin.versions where kind=category;
  if args->>'expected' is distinct from current_version::text then return jsonb_build_object('error','version_conflict'); end if;
  if op='review_notification' then
    if category<>'notification' or current_version=0 then return jsonb_build_object('error','missing_version'); end if;
    update birga_admin.versions set reviewed=true where id=current_version;
    return jsonb_build_object('id',current_version,'status','reviewed');
  end if;
  if op='rollback' then
    select id,body into source_version,payload from birga_admin.versions where kind=category and id::text=args->>'version';
    if source_version is null then return jsonb_build_object('error','missing_version'); end if;
  else payload:=args->'body';
  end if;
  if not birga_admin.valid_draft(category,payload) then return jsonb_build_object('error','invalid_draft'); end if;
  insert into birga_admin.versions(kind,body,actor) values(category,payload,v_actor) returning id into saved_version;
  return jsonb_build_object('id',saved_version,'status','draft');
end;
$$;

revoke all on function public.birga_admin_rpc(text,jsonb) from public, anon, authenticated;
grant execute on function public.birga_admin_rpc(text,jsonb) to authenticated;
commit;
