-- =====================================================================
--  PHASE 04.2 — GOOGLE PLAY BILLING VA XAVFSIZ OBUNA (avtomatik ISHLAMAYDI)
-- =====================================================================
--  Tartib: `schema.sql` → `schema-02-security.sql` →
--          `schema-03-indekslar.sql` → `schema-03-delta.sql` →
--          `schema-04-obuna.sql` → **shu fayl**.
--          Qo'lda, Supabase ▸ SQL Editor da.
--
--  ⚠️ AVVAL ZAXIRA OLING (`tools/backend/zaxira.sh`).
--  ⚠️ HAMMASI BITTA TRANZAKSIYADA — xato bo'lsa hech narsa qolmaydi.
--  ⚠️ MAVJUD MA'LUMOTGA TEGMAYDI: hamyon, guruh, ombor, amaliyot —
--     birortasi bu faylda yo'q. `subscriptions` ga faqat YANGI
--     ustunlar qo'shiladi, mavjud qatorlar o'zgarmaydi.
--  ⚠️ HAQIQIY TO'LOV YO'Q: bu fayl faqat xaridni QABUL QILISH va
--     TEKSHIRISH tuzilmasini yaratadi. Google Play Developer API ga
--     chaqiruv Edge Function da (`supabase/functions/verify-purchase/`)
--     va u ham ishga tushirilmagan.
--
--  Qaytarish: `schema-04-2-billing-rollback.sql`.
--
--  PHASE 04.1 AUDITIDAN KELGAN IKKI O'ZGARISH
--  ------------------------------------------
--  1) SINOV uchun TASDIQLANGAN HISOB talab qilinadi. Anonim hisobni
--     cheksiz qayta ochib har safar 30 kun olish mumkin edi.
--  2) `trial_grants` — emailning XESHI bo'yicha bir martalik yozuv.
--     Hisob o'chirilib qayta yaratilsa ham sinov qayta berilmaydi.
--     Qurilmani kuzatish YO'Q: faqat foydalanuvchining o'zi bergan
--     email, va u ham ochiq saqlanmaydi (SHA-256 + tuz).
-- =====================================================================

begin;

-- ---------------------------------------------------------------- 1
--  OBUNA JADVALIGA YANGI USTUNLAR
--  `schema-04-obuna.sql` dagi `subscriptions` kengaytiriladi.
--  Mavjud qatorlar o'zgarmaydi: hamma yangi ustun NULL yoki sukut
--  qiymat bilan qo'shiladi.
alter table subscriptions add column if not exists state text not null default 'free';
alter table subscriptions add column if not exists paid_until timestamptz;
alter table subscriptions add column if not exists verified boolean not null default false;
alter table subscriptions add column if not exists auto_renew boolean not null default false;
alter table subscriptions add column if not exists purchase_token text;
alter table subscriptions add column if not exists product_id text;
alter table subscriptions add column if not exists base_plan_id text;
alter table subscriptions add column if not exists acknowledged boolean not null default false;
--  Play dan kelgan oxirgi hodisaning TARTIB RAQAMI. RTDN lar
--  noto'g'ri tartibda kelishi mumkin — eski hodisa yangisini
--  BOSIB KETMASLIGI uchun shu ustun bor (pastga qarang).
alter table subscriptions add column if not exists event_at timestamptz;

do $$ begin
  alter table subscriptions
    add constraint subscriptions_state_chk check (state in
      ('free','trial','active','pending','grace','hold',
       'paused','cancelled','expired','refunded','revoked'));
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- 2
--  SINOV GRANTLARI — EMAIL XESHI BO'YICHA BIR MARTA
--  Nega xesh: emailning o'zini saqlash shart emas, bizga faqat
--  «shu email sinov oldimi?» degan javob kerak. Tuz (`trial_salt`)
--  bazada turadi va tashqariga chiqmaydi, ya'ni xeshlar ro'yxati
--  o'g'irlansa ham undan emailni tiklab bo'lmaydi.
create table if not exists trial_grants (
  email_hash  text primary key,
  user_id     uuid references auth.users(id) on delete set null,
  tier        text not null check (tier in ('premium','business')),
  granted_at  timestamptz not null default now(),
  ends_at     timestamptz not null
);
alter table trial_grants enable row level security;
--  HECH KIM o'qiy olmaydi: bu boshqa odamlarning emaillari haqidagi
--  ma'lumot. Faqat SECURITY DEFINER funksiyalari ko'radi.
--  (Siyosat yozilmagan → RLS hamma narsani rad etadi.)

create table if not exists trial_salt (
  id    integer primary key default 1 check (id = 1),
  salt  text not null
);
--  Tuz: `gen_random_uuid()` × 2 (122 bit × 2). pgcrypto ATAYLAB
--  ishlatilmaydi — Supabase da u `extensions` sxemasida turadi va
--  `search_path` ga tushmaydi (CLAUDE.md ▸ xavfsizlik, 02.1).
insert into trial_salt (id, salt)
select 1, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
where not exists (select 1 from trial_salt where id = 1);
alter table trial_salt enable row level security;
revoke all on trial_salt from anon, authenticated;

create or replace function email_key(p_email text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  --  Email normallashtiriladi: bosh/oxirgi bo'shliq, katta-kichik
  --  harf. Gmail dagi nuqta va `+teg` ATAYLAB olib tashlanmaydi —
  --  u faqat bitta provayderning qoidasi va boshqa pochtalarda
  --  boshqacha ishlaydi, ya'ni noto'g'ri odamni to'sib qo'yardi.
  --
  --  `sha256()` — PostgreSQL ning O'Z funksiyasi (11 dan beri),
  --  ya'ni pgcrypto va `extensions` sxemasi kerak emas.
  select encode(sha256(convert_to(
           (select salt from trial_salt where id = 1) || ':' ||
           lower(btrim(coalesce(p_email, ''))), 'UTF8')), 'hex');
$$;
revoke all on function email_key(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3
--  XARID TOKENLARI — TAKRORAN ISHLATISHDAN HIMOYA
--  Bitta `purchase_token` FAQAT bitta hisobga tegishli bo'lishi
--  mumkin. Boshqa odam o'sha tokenni yuborsa — rad etiladi.
create table if not exists purchase_tokens (
  token        text primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  product_id   text,
  base_plan_id text,
  state        text not null default 'pending',
  verified     boolean not null default false,
  acknowledged boolean not null default false,
  first_seen   timestamptz not null default now(),
  last_seen    timestamptz not null default now(),
  --  Edge Function qancha marta urindi (xavfsiz qayta urinish)
  tries        integer not null default 0,
  last_error   text
);
alter table purchase_tokens enable row level security;
drop policy if exists pt_select on purchase_tokens;
create policy pt_select on purchase_tokens
  for select using (user_id = auth.uid());
--  Yozish siyosati YO'Q — faqat SECURITY DEFINER funksiyalari.

create index if not exists purchase_tokens_user_idx on purchase_tokens(user_id);

-- ---------------------------------------------------------------- 4
--  RTDN NAVBATI
--  Google ning bildirishnomalari TAKRORLANISHI va NOTO'G'RI
--  TARTIBDA kelishi mumkin — bu Play ning hujjatlarida ochiq
--  yozilgan. Shuning uchun:
--    * `message_id` — PRIMARY KEY, ya'ni takroriy xabar ikkinchi
--      marta ishlanmaydi (idempotent);
--    * `event_at` — hodisaning O'Z vaqti; eski hodisa yangi
--      holatni BOSIB KETMAYDI (`apply_sub_event` da tekshiriladi);
--    * RTDN ning O'ZIGA ishonilmaydi: u faqat «qara» degan signal,
--      haqiqiy holat Play Developer API dan olinadi.
create table if not exists rtdn_events (
  message_id   text primary key,
  token        text,
  product_id   text,
  notify_type  integer,
  event_at     timestamptz not null default now(),
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  payload      jsonb
);
alter table rtdn_events enable row level security;
--  Siyosat yo'q: mijoz bu jadvalni umuman ko'rmaydi.

create index if not exists rtdn_events_todo_idx
  on rtdn_events(received_at) where processed_at is null;

-- ---------------------------------------------------------------- 5
--  HOLATNI O'QISH (PHASE 04.1 dagi `sub_state()` KENGAYTIRILDI)
--  `create or replace` YETMAYDI: qaytaradigan ustunlar to'plami
--  o'zgardi, PostgreSQL esa buni rad etadi («cannot change return
--  type»). Shuning uchun avval tashlanadi. `trial_start()` ham
--  shu shaklni qaytargani uchun u ham oldin tashlanadi.
drop function if exists trial_switch(text);
drop function if exists trial_start(text);
drop function if exists sub_state();

create or replace function sub_state()
returns table (
  tier           text,
  state          text,
  paid_until     timestamptz,
  verified       boolean,
  auto_renew     boolean,
  trial_tier     text,
  trial_ends_at  timestamptz,
  trial_used     boolean,
  now            timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(s.tier, 'free')          as tier,
    coalesce(s.state, 'free')         as state,
    s.paid_until                      as paid_until,
    coalesce(s.verified, false)       as verified,
    coalesce(s.auto_renew, false)     as auto_renew,
    s.trial_tier                      as trial_tier,
    s.trial_ends_at                   as trial_ends_at,
    coalesce(s.trial_used, false)     as trial_used,
    now()                             as now
  from (select auth.uid() as uid) u
  left join subscriptions s on s.user_id = u.uid
  where u.uid is not null;
$$;

-- ---------------------------------------------------------------- 6
--  SINOV — TASDIQLANGAN HISOB TALAB QILINADI
--  PHASE 04.1 dagi funksiya almashtiriladi.
create or replace function trial_start(p_tier text)
returns table (
  tier           text,
  state          text,
  paid_until     timestamptz,
  verified       boolean,
  auto_renew     boolean,
  trial_tier     text,
  trial_ends_at  timestamptz,
  trial_used     boolean,
  now            timestamptz
)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_t     text := lower(coalesce(p_tier, ''));
  v_email text;
  v_conf  timestamptz;
  v_key   text;
  v_ends  timestamptz;
begin
  if v_uid is null then raise exception 'auth required'; end if;
  if v_t not in ('premium','business') then
    raise exception 'tier must be premium or business';
  end if;

  --  TASDIQLANGAN HISOB. Anonim hisobda email yo'q, ya'ni uni
  --  cheksiz qayta ochib sinov olish mumkin edi (04.1 auditi).
  select u.email, u.email_confirmed_at into v_email, v_conf
    from auth.users u where u.id = v_uid
      and not coalesce((to_jsonb(u)->>'is_anonymous')::boolean, false);
  if v_email is null or btrim(v_email) = '' then
    raise exception 'email required';
  end if;
  if v_conf is null then raise exception 'confirmed email required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  if exists (
    select 1 from subscriptions s where s.user_id = v_uid
      and (s.trial_used or (s.verified and s.state in ('active','grace','cancelled')
                            and s.paid_until > now()))
  ) then
    return query select * from sub_state();
    return;
  end if;

  v_key := email_key(v_email);

  --  SHU EMAIL ALLAQACHON SINOV OLGANMI? Hisobni o'chirib qayta
  --  yaratish yordam bermaydi: yozuv emailning xeshi bo'yicha.
  select g.ends_at into v_ends from trial_grants g where g.email_hash = v_key;
  if found then
    --  Qayta so'rov: muddat O'ZGARMAYDI. Agar sinov hali davom
    --  etayotgan bo'lsa va hisob boshqa bo'lsa — yozuvni shu
    --  hisobga bog'laymiz, lekin YANGI 30 kun bermaymiz.
    insert into subscriptions (user_id, tier, state, trial_tier,
                               trial_started_at, trial_ends_at,
                               trial_used, source)
    values (v_uid, 'free',
            case when v_ends > now() then 'trial' else 'free' end,
            v_t, now(), v_ends, true, 'trial')
    on conflict (user_id) do update
      set trial_tier    = coalesce(subscriptions.trial_tier, v_t),
          trial_ends_at = v_ends,
          trial_used    = true,
          state         = case
                            when subscriptions.state in ('active','grace','cancelled')
                              then subscriptions.state
                            when v_ends > now() then 'trial'
                            else 'free' end,
          updated_at    = now();
  else
    v_ends := now() + (interval '1 day' * 30);
    insert into trial_grants (email_hash, user_id, tier, ends_at)
      values (v_key, v_uid, v_t, v_ends)
      on conflict (email_hash) do nothing;
    --  Poyga: ikkita parallel so'rovdan ikkinchisi `do nothing` ga
    --  tushadi, shuning uchun muddatni JADVALDAN qayta o'qiymiz.
    select g.ends_at into v_ends from trial_grants g where g.email_hash = v_key;

    insert into subscriptions (user_id, tier, state, trial_tier,
                               trial_started_at, trial_ends_at,
                               trial_used, source)
    values (v_uid, 'free', 'trial', v_t, now(), v_ends, true, 'trial')
    on conflict (user_id) do update
      set trial_tier       = v_t,
          trial_started_at = coalesce(subscriptions.trial_started_at, now()),
          trial_ends_at    = v_ends,
          trial_used       = true,
          state            = case
                               when subscriptions.state in ('active','grace','cancelled')
                                 then subscriptions.state
                               else 'trial' end,
          updated_at       = now();
  end if;

  return query select * from sub_state();
end;
$$;

-- ---------------------------------------------------------------- 7
--  XARIDNI TOPSHIRISH
--  Mijoz FAQAT tokenni beradi. Huquq BU YERDA BERILMAYDI:
--  qator `pending` bo'lib yoziladi va Edge Function Google Play
--  Developer API orqali tekshirgandan keyingina
--  `apply_sub_event()` huquqni ochadi.
create or replace function purchase_submit(p_token text, p_product text, p_plan text)
returns table (
  tier           text,
  state          text,
  paid_until     timestamptz,
  verified       boolean,
  auto_renew     boolean,
  trial_tier     text,
  trial_ends_at  timestamptz,
  trial_used     boolean,
  now            timestamptz
)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_own uuid;
begin
  if v_uid is null then raise exception 'auth required'; end if;
  if p_token is null or length(btrim(p_token)) < 10 then
    raise exception 'token required';
  end if;

  --  TOKEN BOSHQA HISOBNIKIMI? Boshqa odamning xaridini
  --  o'zlashtirish shu yerda to'siladi.
  select pt.user_id into v_own from purchase_tokens pt where pt.token = p_token;
  if found and v_own <> v_uid then
    raise exception 'token belongs to another account';
  end if;

  --  IDEMPOTENT: bir xil token ikki marta yuborilsa ikkinchi qator
  --  yaratilmaydi, faqat `last_seen` yangilanadi.
  insert into purchase_tokens (token, user_id, product_id, base_plan_id)
  values (p_token, v_uid, p_product, p_plan)
  on conflict (token) do update
    set last_seen = now()
    where purchase_tokens.user_id = excluded.user_id;
  if not found then raise exception 'token belongs to another account'; end if;

  --  Hisobda obuna qatori bo'lmasa — `pending` bilan ochamiz.
  --  HUQUQ YO'Q: `verified` false, `paid_until` NULL.
  insert into subscriptions (user_id, tier, state, source, purchase_token,
                             product_id, base_plan_id)
  values (v_uid, 'free', 'pending', 'play', p_token, p_product, p_plan)
  on conflict (user_id) do nothing;

  return query select * from sub_state();
end;
$$;

-- ---------------------------------------------------------------- 8
--  TEKSHIRILGAN HOLATNI QO'LLASH — FAQAT SERVER (service_role)
--  Edge Function Google Play Developer API dan javob olgach shuni
--  chaqiradi. `authenticated` bu funksiyani CHAQIRA OLMAYDI.
--
--  ESKI HODISA YANGISINI BOSIB KETMAYDI: `p_event_at` mavjud
--  `event_at` dan eski bo'lsa, o'zgarish QO'LLANMAYDI. RTDN lar
--  noto'g'ri tartibda kelganda aynan shu qo'riqlaydi.
drop function if exists apply_sub_event(uuid, text, text, text, timestamptz, boolean, timestamptz, boolean);
create or replace function apply_sub_event(
  p_user       uuid,
  p_token      text,
  p_state      text,
  p_tier       text,
  p_paid_until timestamptz,
  p_auto_renew boolean,
  p_event_at   timestamptz,
  p_ack        boolean default false,
  p_linked_token text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_current subscriptions%rowtype;
  v_candidate purchase_tokens%rowtype;
  v_s    text := lower(coalesce(p_state, ''));
begin
  if p_user is null then return false; end if;
  if v_s not in ('free','trial','active','pending','grace','hold',
                 'paused','cancelled','expired','refunded','revoked') then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if v_s = 'pending' then return false; end if;

  select * into v_current from subscriptions s where s.user_id = p_user;
  if v_current.event_at is not null and (p_event_at is null or p_event_at <= v_current.event_at) then
    return false;
  end if;
  if p_token is not null then
    insert into purchase_tokens (token, user_id)
    values (p_token, p_user)
    on conflict (token) do nothing;
    select * into v_candidate from purchase_tokens where token = p_token;
    if v_candidate.user_id is distinct from p_user then return false; end if;
  end if;

  if p_linked_token is not null and (
    p_linked_token = p_token or exists (
      select 1 from purchase_tokens where token = p_linked_token and user_id <> p_user
    )
  ) then return false; end if;

  if v_current.purchase_token is not null and v_current.purchase_token is distinct from p_token then
    -- Another verified token has already been superseded. Timestamp freshness cannot revive it.
    if p_token is null or v_candidate.verified or v_candidate.state = 'revoked' or p_tier is null
      or v_s not in ('active','grace') then return false; end if;
    -- While an entitlement is live, only a Play-confirmed direct replacement may rotate it.
    if p_linked_token is distinct from v_current.purchase_token and (
      p_linked_token is not null or
      (v_current.state in ('active','grace','cancelled') and v_current.paid_until > now())
    ) then return false; end if;
  end if;

  if p_linked_token is not null and v_s in ('active','grace') then
    -- Preserve the predecessor as a non-entitled token even if this server never saw it before.
    insert into purchase_tokens (token, user_id, state)
    values (p_linked_token, p_user, 'revoked')
    on conflict (token) do update set state = 'revoked'
      where purchase_tokens.user_id = excluded.user_id;
    if not found then return false; end if;
  end if;

  insert into subscriptions (user_id, tier, state, paid_until, verified,
                             auto_renew, purchase_token, acknowledged,
                             event_at, source)
  values (p_user, coalesce(p_tier,'free'), v_s, p_paid_until, true,
          coalesce(p_auto_renew,false), p_token, coalesce(p_ack,false),
          coalesce(p_event_at, now()), 'play')
  on conflict (user_id) do update
    set tier           = coalesce(p_tier, subscriptions.tier),
        state          = v_s,
        paid_until     = p_paid_until,
        verified       = true,
        auto_renew     = coalesce(p_auto_renew, false),
        purchase_token = coalesce(p_token, subscriptions.purchase_token),
        acknowledged   = coalesce(p_ack, subscriptions.acknowledged),
        event_at       = coalesce(p_event_at, now()),
        source         = 'play',
        updated_at     = now();

  if p_token is not null then
    update purchase_tokens
       set state = v_s, verified = true,
           acknowledged = coalesce(p_ack, acknowledged),
           last_seen = now(), last_error = null
     where token = p_token;
  end if;
  return true;
end;
$$;

-- ---------------------------------------------------------------- 8b
--  TOKEN BO'YICHA HOLAT — FAQAT SERVER
--  RTDN da faqat `purchaseToken` keladi, `user_id` yo'q. Egasini
--  `purchase_tokens` dan topamiz. Token noma'lum bo'lsa — hech
--  narsa qilinmaydi (`false`), ya'ni begona token bilan boshqa
--  odamning huquqini o'zgartirib bo'lmaydi.
create or replace function apply_sub_event_by_token(
  p_token      text,
  p_state      text,
  p_event_at   timestamptz
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid uuid;
begin
  if p_token is null then return false; end if;
  select pt.user_id into v_uid from purchase_tokens pt where pt.token = p_token;
  if not found or v_uid is null then return false; end if;
  --  Huquqni OLIB QO'YADIGAN hodisa: `paid_until` ham tozalanadi.
  return apply_sub_event(v_uid, p_token, p_state, null, null, false, p_event_at, null);
end;
$$;

-- ---------------------------------------------------------------- 9
--  RTDN NI NAVBATGA QO'YISH — FAQAT SERVER
--  Takroriy `message_id` jim o'tkaziladi (idempotent).
create or replace function rtdn_enqueue(
  p_message_id text, p_token text, p_product text,
  p_type integer, p_event_at timestamptz, p_payload jsonb
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  insert into rtdn_events (message_id, token, product_id, notify_type,
                           event_at, payload)
  values (p_message_id, p_token, p_product, p_type,
          coalesce(p_event_at, now()), p_payload)
  on conflict (message_id) do nothing;
  return found;
end;
$$;

alter table purchase_tokens add column if not exists account_bound boolean not null default false;

create or replace function claim_play_token(p_token text, p_user uuid, p_product text, p_plan text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into purchase_tokens (token, user_id, product_id, base_plan_id, account_bound)
  values (p_token, p_user, p_product, p_plan, true)
  on conflict (token) do update
    set account_bound = true, last_seen = now(),
        product_id = excluded.product_id, base_plan_id = excluded.base_plan_id
    where purchase_tokens.user_id = excluded.user_id;
  return found;
end;
$$;

create or replace function rtdn_owner(p_message_id text)
returns uuid
language sql
security definer
set search_path = public
as $$
  select pt.user_id from rtdn_events e
  join purchase_tokens pt on pt.token = e.token
  where e.message_id = p_message_id and e.processed_at is null
    and (pt.account_bound or pt.verified);
$$;

create or replace function play_link_owner(p_token text)
returns uuid
language sql
security definer
set search_path = public
as $$
  select pt.user_id
  from purchase_tokens pt
  join subscriptions s on s.user_id = pt.user_id and s.purchase_token = pt.token
  where pt.token = p_token and (pt.account_bound or pt.verified);
$$;

create or replace function rtdn_pending(p_message_id text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from rtdn_events where message_id = p_message_id and processed_at is null
  );
$$;

drop function if exists rtdn_complete(text, text, timestamptz, boolean, text, boolean);
create or replace function rtdn_complete(
  p_message_id text, p_state text, p_paid_until timestamptz, p_auto_renew boolean,
  p_tier text default null, p_ack boolean default null,
  p_linked_token text default null, p_observed_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event rtdn_events%rowtype;
  v_token purchase_tokens%rowtype;
begin
  select * into v_event from rtdn_events
    where message_id = p_message_id and processed_at is null for update;
  if not found then return; end if;

  select * into v_token from purchase_tokens
    where token = v_event.token and (account_bound or verified);
  if found then
    perform apply_sub_event(v_token.user_id, v_event.token, p_state,
      case when not v_token.verified then p_tier else null end,
      p_paid_until, p_auto_renew, coalesce(p_observed_at, v_event.event_at), p_ack, p_linked_token);
  end if;

  update rtdn_events set processed_at = now() where message_id = p_message_id;
end;
$$;

revoke all on function rtdn_pending(text), play_link_owner(text) from public, anon, authenticated;
revoke all on function
  rtdn_complete(text, text, timestamptz, boolean, text, boolean, text, timestamptz),
  rtdn_owner(text), claim_play_token(text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function rtdn_pending(text), play_link_owner(text),
  rtdn_complete(text, text, timestamptz, boolean, text, boolean, text, timestamptz),
  rtdn_owner(text), claim_play_token(text, uuid, text, text) to service_role;

-- ---------------------------------------------------------------- 10
--  HUQUQLAR
--  Mijoz FAQAT `sub_state`, `trial_start` va `purchase_submit` ni
--  chaqiradi. Holatni O'ZGARTIRADIGAN funksiyalar faqat serverda.
revoke all on function sub_state()                        from public, anon, authenticated;
revoke all on function trial_start(text)                  from public, anon, authenticated;
revoke all on function purchase_submit(text, text, text)  from public, anon, authenticated;
revoke all on function apply_sub_event(uuid, text, text, text, timestamptz, boolean, timestamptz, boolean, text)
                                                          from public, anon, authenticated;
revoke all on function apply_sub_event_by_token(text, text, timestamptz)
                                                          from public, anon, authenticated;
revoke all on function rtdn_enqueue(text, text, text, integer, timestamptz, jsonb)
                                                          from public, anon, authenticated;
revoke all on function email_key(text)                    from public, anon, authenticated;

grant execute on function sub_state()                       to authenticated;
grant execute on function trial_start(text)                 to authenticated;
grant execute on function purchase_submit(text, text, text) to service_role;
grant execute on function
  apply_sub_event(uuid, text, text, text, timestamptz, boolean, timestamptz, boolean, text),
  apply_sub_event_by_token(text, text, timestamptz),
  rtdn_enqueue(text, text, text, integer, timestamptz, jsonb) to service_role;

revoke insert, update, delete on subscriptions   from anon, authenticated;
revoke insert, update, delete on purchase_tokens from anon, authenticated;
revoke all                     on trial_grants   from anon, authenticated;
revoke all                     on rtdn_events    from anon, authenticated;
grant select on purchase_tokens to authenticated;

commit;

-- =====================================================================
--  TEKSHIRUV (ishga tushirgandan keyin)
-- =====================================================================
--  select * from sub_state();                       -- free, qator yo'q
--  select * from trial_start('premium');            -- anonimda: «email required»
--  select * from purchase_submit('tok-1','birga_premium','premium-monthly');
--      -- state = 'pending', verified = false  →  HUQUQ YO'Q
--  update subscriptions set verified = true;        -- RAD ETILADI (RLS)
--  select apply_sub_event(...);                     -- RAD ETILADI (grant yo'q)
-- =====================================================================
