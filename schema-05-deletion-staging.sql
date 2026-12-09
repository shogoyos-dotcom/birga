-- Isolated staging proposal. Queue only. No account, membership or ledger deletion.
begin;
create table public.account_deletion_requests (
  user_id uuid primary key,
  requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from public, anon, authenticated;
grant insert, select on public.account_deletion_requests to service_role;
create policy deletion_queue_insert on public.account_deletion_requests
  for insert to service_role with check (true);
create policy deletion_queue_read on public.account_deletion_requests
  for select to service_role using (true);
commit;
