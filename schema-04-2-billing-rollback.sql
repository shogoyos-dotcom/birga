-- =====================================================================
--  PHASE 04.2 — BILLING TAKLIFINI QAYTARISH
-- =====================================================================
--  `schema-04-2-billing.sql` qo'shgan narsalarni olib tashlaydi va
--  `sub_state()` / `trial_start()` ni PHASE 04.1 dagi shakliga
--  qaytaradi.
--
--  ⚠️ FOYDALANUVCHI MA'LUMOTIGA TEGMAYDI: hamyon, guruh, ombor,
--     amaliyot, a'zolar — birortasi bu faylda yo'q.
--
--  ⚠️ `subscriptions` dagi YANGI USTUNLAR olib tashlanadi, ya'ni
--     xarid holati (`state`, `paid_until`, `purchase_token`)
--     YO'QOLADI. Avval zaxira oling:
--        \copy subscriptions to 'subscriptions.csv' csv header
--        \copy purchase_tokens to 'purchase_tokens.csv' csv header
--        \copy trial_grants to 'trial_grants.csv' csv header
--
--  ⚠️ `trial_grants` o'chsa, sinovdan foydalangan emaillar belgisi
--     ham yo'qoladi — ya'ni o'sha odamlar yana 30 kun ola oladi.
--
--  Qaytargandan keyin `schema-04-obuna.sql` ni QAYTA ishga tushiring:
--  u `sub_state()` va `trial_start()` ni eski shaklda tiklaydi.
-- =====================================================================

begin;

drop function if exists rtdn_enqueue(text, text, text, integer, timestamptz, jsonb);
drop function if exists apply_sub_event_by_token(text, text, timestamptz);
drop function if exists apply_sub_event(uuid, text, text, text, timestamptz, boolean, timestamptz, boolean);
drop function if exists purchase_submit(text, text, text);
drop function if exists trial_start(text);
drop function if exists sub_state();
drop function if exists email_key(text);

drop table if exists rtdn_events;
drop table if exists purchase_tokens;
drop table if exists trial_grants;
drop table if exists trial_salt;

alter table subscriptions drop constraint if exists subscriptions_state_chk;
alter table subscriptions drop column if exists event_at;
alter table subscriptions drop column if exists acknowledged;
alter table subscriptions drop column if exists base_plan_id;
alter table subscriptions drop column if exists product_id;
alter table subscriptions drop column if exists purchase_token;
alter table subscriptions drop column if exists auto_renew;
alter table subscriptions drop column if exists verified;
alter table subscriptions drop column if exists paid_until;
alter table subscriptions drop column if exists state;

commit;
