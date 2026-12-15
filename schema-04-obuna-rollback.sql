-- =====================================================================
--  PHASE 04.1 — OBUNA TAKLIFINI QAYTARISH
-- =====================================================================
--  `schema-04-obuna.sql` qo'shgan HAMMA narsani olib tashlaydi.
--
--  ⚠️ FOYDALANUVCHI MA'LUMOTIGA TEGMAYDI: hamyon, guruhlar, ombor,
--     amaliyotlar, a'zolar — birortasi ham bu faylda yo'q. Faqat
--     PHASE 04.1 da QO'SHILGAN jadvallar va funksiyalar o'chadi.
--
--  ⚠️ `subscriptions` o'chsa, sinovdan foydalangan odamlarning
--     «sinov ishlatilgan» belgisi ham yo'qoladi — ya'ni qaytadan
--     qo'llanganda ular yana 30 kun ola oladi. Shuning uchun avval
--     zaxira oling:
--
--        \copy subscriptions to 'subscriptions.csv' csv header
--
--  Ilova bu jadvallarsiz ham ishlaydi: `sub_state()` topilmasa
--  `ENT` jim ravishda Free ga qaytadi (`isMissingFn`).
-- =====================================================================

begin;

drop function if exists trial_switch(text);
drop function if exists trial_start(text);
drop function if exists sub_state();

drop table if exists ai_usage;
drop table if exists feature_usage;
drop table if exists subscriptions;
drop table if exists tier_config;

commit;
