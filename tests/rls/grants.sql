-- Supabase jadvallarga anon/authenticated uchun to'liq huquq beradi va
-- himoyani FAQAT RLS ga topshiradi. Shu holatni takrorlaymiz.
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
