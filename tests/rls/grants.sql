-- Supabase ning HAQIQIY huquq modelini takrorlaymiz.
--
-- Supabase jadvallarga anon/authenticated uchun to'liq huquq beradi va
-- himoyani FAQAT RLS ga topshiradi. Bundan tashqari — va buni unutish
-- oson — `alter default privileges` orqali YANGI funksiyalarga ham
-- EXECUTE ni anon va authenticated ga avtomatik beradi. Ya'ni
-- `revoke … from public` yetmaydi (PHASE 02.1 auditi).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant execute on functions to anon, authenticated;
