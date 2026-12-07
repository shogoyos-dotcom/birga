-- Supabase muhitining eng kichik taqlidi — RLS siyosatlarini MAHALLIY
-- tekshirish uchun. Production bazasiga hech qanday aloqasi yo'q.
create schema if not exists auth;
-- `email` va `email_confirmed_at` — haqiqiy Supabase `auth.users`
-- da bor (PHASE 04.2: sinov TASDIQLANGAN hisobni talab qiladi).
create table if not exists auth.users (
  id                 uuid primary key,
  email              text,
  email_confirmed_at timestamptz
);
alter table auth.users add column if not exists email text;
alter table auth.users add column if not exists email_confirmed_at timestamptz;

-- Supabase da `auth.uid()` JWT dan oladi; bu yerda sessiya sozlamasidan.
create or replace function auth.uid() returns uuid
  language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

do $$ begin create role anon nologin;          exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
do $$ begin create publication supabase_realtime; exception when duplicate_object then null; end $$;
