-- Isolated staging proposal. Queue only. No account, membership or ledger deletion.
begin;
create table public.account_deletion_requests (
  user_id uuid primary key,
  requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from public, anon, authenticated;
grant insert, select on public.account_deletion_requests to service_role;
commit;
