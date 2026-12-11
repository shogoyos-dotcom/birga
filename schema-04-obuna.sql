-- =====================================================================
--  PHASE 04.1 — OBUNA, HUQUQLAR VA 30 KUNLIK SINOV (avtomatik ISHLAMAYDI)
-- =====================================================================
--  Tartib: `schema.sql` → `schema-02-security.sql` →
--          `schema-03-indekslar.sql` → `schema-03-delta.sql` →
--          **shu fayl**.  Qo'lda, Supabase ▸ SQL Editor da.
--
--  ⚠️ AVVAL ZAXIRA OLING (`tools/backend/zaxira.sh`).
--  ⚠️ HAMMASI BITTA TRANZAKSIYADA — xato bo'lsa hech narsa qolmaydi.
--  ⚠️ MAVJUD MA'LUMOTGA TEGMAYDI: birorta qator o'chirilmaydi,
--     o'zgartirilmaydi va qo'shilmaydi. Faqat YANGI jadvallar va
--     funksiyalar. Mavjud jadvallarning RLS siyosatlari o'zgarmaydi.
--  ⚠️ HECH KIMGA SINOV AVTOMATIK BERILMAYDI — `subscriptions` ga
--     birorta qator qo'shilmaydi. Sinov faqat foydalanuvchi
--     `trial_start()` ni chaqirganda yaratiladi.
--  ⚠️ TO'LOV YO'Q: Play Billing, karta va haqiqiy xarid bu faylda
--     UMUMAN yo'q (`docs/MONETIZATION.md` ▸ 6 ▸ D bosqichi).
--
--  Qaytarish: `schema-04-obuna-rollback.sql`.
--
--  NIMA UCHUN SERVERDA
--  -------------------
--  Telefondagi bayroq — ko'rsatish uchun. Haqiqiy huquq serverda
--  bo'lmasa, foydalanuvchi `localStorage` dagi `tier` ni `business`
--  qilib qo'yishi va hamma pullik imkoniyatni olishi mumkin edi.
--  Shuning uchun:
--
--    * `subscriptions` ni foydalanuvchi FAQAT O'QIY oladi;
--    * INSERT / UPDATE / DELETE siyosati UMUMAN YO'Q — ya'ni RLS
--      hammasini rad etadi. Yozishni faqat SECURITY DEFINER
--      funksiyasi qiladi;
--    * sinov muddatini funksiyaning O'ZI qo'yadi (`now()`), argument
--      sifatida QABUL QILMAYDI — aks holda mijoz 30 kun o'rniga
--      30 yil so'rashi mumkin bo'lardi;
--    * `user_id` ham argument emas, `auth.uid()` dan olinadi.
--
--  TELEFON VAQTI
--  -------------
--  `sub_state()` javobida `now` (server vaqti) ham qaytadi. Ilova
--  qolgan kunlarni SHU vaqtdan hisoblaydi, telefon soatidan emas.
--
--  PARALLEL SO'ROV
--  ---------------
--  `subscriptions.user_id` — PRIMARY KEY, ya'ni ikkita bir vaqtda
--  kelgan `trial_start()` dan faqat bittasi qator yaratadi.
--  Ikkinchisi `on conflict do nothing` ga tushadi va MAVJUD qatorni
--  qaytaradi — ya'ni ikkinchi 30 kun berilmaydi.
-- =====================================================================

begin;

-- ---------------------------------------------------------------- 1
--  TARIF KONFIGURATSIYASI
--  Kelajakda admin panel shu jadvalni tahrirlaydi. Hozir u BO'SH
--  bo'lishi mumkin: ilova o'zidagi qotirilgan konfiguratsiyani
--  ishlatadi (`TIERS`), ya'ni jadval bo'sh bo'lsa ham hech narsa
--  buzilmaydi.
create table if not exists tier_config (
  tier        text primary key check (tier in ('free','premium','business')),
  limits      jsonb not null default '{}'::jsonb,
  feats       jsonb not null default '{}'::jsonb,
  ads         boolean not null default false,
  -- NARX ATAYLAB YO'Q: `docs/MONETIZATION.md` ▸ 1 da hamma narx
  -- TASDIQLANMAGAN deb yozilgan. Ustun qo'shilsa, kimdir unga son
  -- yozib qo'yadi va u ilovada sotuv narxi bo'lib ko'rinadi.
  updated_at  timestamptz not null default now()
);
alter table tier_config enable row level security;

-- Hamma o'qiydi (limitlar sir emas), YOZISHNI hech kim qila olmaydi.
drop policy if exists tc_select on tier_config;
create policy tc_select on tier_config for select using (true);

-- ---------------------------------------------------------------- 2
--  FOYDALANUVCHI OBUNASI VA SINOVI
create table if not exists subscriptions (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  tier             text not null default 'free'
                     check (tier in ('free','premium','business')),
  -- sinov
  trial_tier       text check (trial_tier in ('premium','business')),
  trial_started_at timestamptz,
  trial_ends_at    timestamptz,
  trial_used       boolean not null default false,
  -- to'lov (HOZIR ISHLATILMAYDI — Play Billing alohida PHASE)
  source           text not null default 'none'
                     check (source in ('none','trial','play')),
  current_period_end timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table subscriptions enable row level security;

--  FAQAT O'QISH. Yozish siyosati ATAYLAB YOZILMAGAN — PostgreSQL da
--  siyosat yo'q bo'lsa amal RAD ETILADI. Ya'ni foydalanuvchi o'ziga
--  `business` yoza olmaydi va `trial_ends_at` ni o'zgartira olmaydi.
drop policy if exists sub_select on subscriptions;
create policy sub_select on subscriptions
  for select using (user_id = auth.uid());

-- ---------------------------------------------------------------- 3
--  FUNKSIYALARDAN FOYDALANISH HISOBLAGICHI (oylik)
--  Hozir ilova bu jadvalga yozmaydi — chegaralar MAJBURLANMAYDI
--  (`TIERS_PENDING`). Jadval oldindan tayyorlanadi, chunki keyin
--  migratsiya qilish ma'lumotli bazada qimmatroq.
create table if not exists feature_usage (
  user_id   uuid not null references auth.users(id) on delete cascade,
  ym        text not null,                     -- '2026-12'
  kind      text not null,                     -- 'receipts' | 'groups' | ...
  used      integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, ym, kind)
);
alter table feature_usage enable row level security;
drop policy if exists fu_select on feature_usage;
create policy fu_select on feature_usage
  for select using (user_id = auth.uid());
--  Yozish siyosati yo'q — faqat server funksiyasi orqali.

-- ---------------------------------------------------------------- 4
--  AI SARFI (KELAJAK UCHUN ARXITEKTURA — hozir hech narsa yozmaydi)
--  `docs/MONETIZATION.md` ▸ 4.4: limit hisobi SERVERDA bo'lishi
--  kerak, telefonda emas. Jadval shakli oldindan qotiriladi.
create table if not exists ai_usage (
  user_id   uuid not null references auth.users(id) on delete cascade,
  ym        text not null,
  kind      text not null,                     -- 'check' | 'voice' | 'ask' | 'biz'
  count     integer not null default 0 check (count >= 0),
  tokens    bigint  not null default 0 check (tokens >= 0),
  cost_micro bigint not null default 0,        -- tiyinning milliondan biri
  updated_at timestamptz not null default now(),
  primary key (user_id, ym, kind)
);
alter table ai_usage enable row level security;
drop policy if exists ai_select on ai_usage;
create policy ai_select on ai_usage
  for select using (user_id = auth.uid());
--  Yozish siyosati yo'q. AI kaliti ham, hisoblagich ham faqat
--  server tomonida (Edge Function) bo'ladi.

-- ---------------------------------------------------------------- 5
--  HOLATNI O'QISH
--  Qator bo'lmasa ham ishlaydi: Free qaytaradi va HECH NARSA
--  YARATMAYDI (avtomatik sinov yo'q).
create or replace function sub_state()
returns table (
  tier           text,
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
    s.trial_tier                      as trial_tier,
    s.trial_ends_at                   as trial_ends_at,
    coalesce(s.trial_used, false)     as trial_used,
    now()                             as now
  from (select auth.uid() as uid) u
  left join subscriptions s on s.user_id = u.uid
  where u.uid is not null;
$$;

-- ---------------------------------------------------------------- 6
--  30 KUNLIK SINOVNI BOSHLASH
--
--  * muddatni FUNKSIYA qo'yadi (`now() + interval '30 days'`);
--  * `user_id` — `auth.uid()`, argument emas;
--  * `trial_used` bir marta `true` bo'lgach qayta sinov YO'Q;
--  * Premium ↔ Business almashish muddatni UZAYTIRMAYDI: faqat
--    `trial_tier` o'zgaradi, `trial_ends_at` o'sha joyda qoladi;
--  * parallel ikkita chaqiruvdan faqat biri qator yaratadi
--    (`user_id` — PRIMARY KEY), ikkinchisi mavjudini qaytaradi.
create or replace function trial_start(p_tier text)
returns table (
  tier           text,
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
  v_t   text := lower(coalesce(p_tier, ''));
begin
  if v_uid is null then
    raise exception 'auth required';
  end if;
  if v_t not in ('premium','business') then
    raise exception 'tier must be premium or business';
  end if;

  --  Qator bo'lmasa yaratamiz. `do nothing` — parallel so'rovda
  --  ikkinchisi muddatni QAYTA qo'ymasligi uchun.
  insert into subscriptions (user_id, tier, trial_tier,
                             trial_started_at, trial_ends_at,
                             trial_used, source)
  values (v_uid, 'free', v_t, now(), now() + (interval '1 day' * 30),
          true, 'trial')
  on conflict (user_id) do nothing;

  --  Qator allaqachon bor edi: sinov ISHLATILGAN bo'lsa yangisi
  --  berilmaydi. Hali ishlatilmagan bo'lsa (masalan `free` qatori
  --  boshqa yo'l bilan paydo bo'lgan) — muddat shu yerda qo'yiladi.
  update subscriptions s
     set trial_tier = case
                        when s.trial_used then s.trial_tier
                        else v_t
                      end,
         trial_started_at = case
                        when s.trial_used then s.trial_started_at
                        else now()
                      end,
         trial_ends_at = case
                        when s.trial_used then s.trial_ends_at
                        else now() + (interval '1 day' * 30)
                      end,
         trial_used = true,
         source     = case when s.source = 'play' then s.source else 'trial' end,
         updated_at = now()
   where s.user_id = v_uid;

  return query
    select coalesce(s.tier,'free'), s.trial_tier, s.trial_ends_at,
           coalesce(s.trial_used,false), now()
      from subscriptions s
     where s.user_id = v_uid;
end;
$$;

-- ---------------------------------------------------------------- 7
--  SINOV TARIFINI ALMASHTIRISH (Premium ↔ Business)
--  Yangi 30 kun BERMAYDI — faqat `trial_tier` ni o'zgartiradi va
--  faqat sinov HALI DAVOM ETAYOTGAN bo'lsa.
create or replace function trial_switch(p_tier text)
returns table (
  tier           text,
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
  v_t   text := lower(coalesce(p_tier, ''));
begin
  if v_uid is null then raise exception 'auth required'; end if;
  if v_t not in ('premium','business') then
    raise exception 'tier must be premium or business';
  end if;

  update subscriptions s
     set trial_tier = v_t, updated_at = now()
   where s.user_id = v_uid
     and s.trial_ends_at is not null
     and s.trial_ends_at > now();

  return query
    select coalesce(s.tier,'free'), s.trial_tier, s.trial_ends_at,
           coalesce(s.trial_used,false), now()
      from subscriptions s
     where s.user_id = v_uid;
end;
$$;

-- ---------------------------------------------------------------- 8
--  HUQUQLAR
--  `authenticated` faqat shu uchta funksiyani chaqiradi. `anon`
--  chaqira olmaydi: anonim hisobda ham `auth.uid()` bo'ladi, lekin
--  u `authenticated` roliga tushadi — `anon` esa UMUMAN kirmagan.
revoke all on function sub_state()         from public, anon, authenticated;
revoke all on function trial_start(text)   from public, anon, authenticated;
revoke all on function trial_switch(text)  from public, anon, authenticated;
grant execute on function sub_state()        to authenticated;
grant execute on function trial_start(text)  to authenticated;
grant execute on function trial_switch(text) to authenticated;

--  Jadvallarga to'g'ridan-to'g'ri YOZISH huquqi berilmaydi.
revoke insert, update, delete on subscriptions from anon, authenticated;
revoke insert, update, delete on tier_config   from anon, authenticated;
revoke insert, update, delete on feature_usage from anon, authenticated;
revoke insert, update, delete on ai_usage      from anon, authenticated;
grant select on subscriptions  to authenticated;
grant select on tier_config    to anon, authenticated;
grant select on feature_usage  to authenticated;
grant select on ai_usage       to authenticated;

commit;

-- =====================================================================
--  TEKSHIRUV (ishga tushirgandan keyin)
-- =====================================================================
--  select * from sub_state();                 -- Free, qator yaratilmaydi
--  select * from trial_start('premium');      -- 30 kun
--  select * from trial_start('business');     -- MUDDAT O'ZGARMAYDI
--  update subscriptions set tier='business';  -- RAD ETILADI (RLS)
-- =====================================================================
