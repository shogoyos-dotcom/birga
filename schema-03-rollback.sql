-- =====================================================================
--  `schema-03-indekslar.sql` ni QAYTARISH
-- =====================================================================
--  Siyosatlar `schema.sql` dagi asl shakliga qaytariladi, qo‘shilgan
--  indekslar olib tashlanadi. Ma‘lumotga TEGILMAYDI.
--
--  Xavfsizlikka ta‘siri yo‘q: 03.2 taklifi ruxsatlarni o‘zgartirmagan,
--  shuning uchun qaytarish ham hech qanday zaiflik qaytarmaydi —
--  faqat so‘rovlar yana sekinlashadi.
-- =====================================================================

-- HAMMASI BITTA TRANZAKSIYADA: biror qadam yiqilsa, PostgreSQL
-- butun o'zgarishni qaytaradi va baza AVVALGI holatida qoladi.
-- Yarim qo'llangan migratsiya eng xavfli holat bo'lardi: masalan
-- yozish siyosati ajratilib, o'qish siyosati eski qolsa.
-- `create index` tranzaksiya ichida ishlaydi (CONCURRENTLY emas).
begin;

-- ---------- O‘qish siyosatlari: asl `is_member()` shakliga ----------
drop policy if exists g_select on groups;
create policy g_select on groups for select using (is_member(id));

drop policy if exists m_select on members;
create policy m_select on members for select using (is_member(group_id));

drop policy if exists e_select on entries;
create policy e_select on entries for select using (is_member(group_id));

drop policy if exists s_select on settlements;
create policy s_select on settlements for select using (is_member(group_id));

drop policy if exists gn_select on group_notes;
create policy gn_select on group_notes for select using (is_member(group_id));

drop policy if exists si_select on stock_items;
create policy si_select on stock_items for select using (stock_visible(group_id));

drop policy if exists sm_select on stock_moves;
create policy sm_select on stock_moves for select using (stock_visible(group_id));

-- ---------- Yozish siyosatlari: yana `for all` ----------
drop policy if exists e_insert on entries;
drop policy if exists e_update on entries;
drop policy if exists e_delete on entries;
drop policy if exists e_write  on entries;
create policy e_write on entries for all
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));

drop policy if exists s_insert on settlements;
drop policy if exists s_update on settlements;
drop policy if exists s_delete on settlements;
drop policy if exists s_write  on settlements;
create policy s_write on settlements for all
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));

drop policy if exists si_insert on stock_items;
drop policy if exists si_update on stock_items;
drop policy if exists si_delete on stock_items;
drop policy if exists si_write  on stock_items;
create policy si_write on stock_items for all
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));

drop policy if exists sm_insert on stock_moves;
drop policy if exists sm_update on stock_moves;
drop policy if exists sm_delete on stock_moves;
drop policy if exists sm_write  on stock_moves;
create policy sm_write on stock_moves for all
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));

drop policy if exists gn_insert on group_notes;
drop policy if exists gn_update on group_notes;
drop policy if exists gn_delete on group_notes;
drop policy if exists gn_write  on group_notes;
create policy gn_write on group_notes for all
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));

drop policy if exists m_owner_ins on members;
drop policy if exists m_owner_upd on members;
drop policy if exists m_owner_del on members;
drop policy if exists m_owner     on members;
create policy m_owner on members for all
  using (member_role(group_id) = 'owner')
  with check (member_role(group_id) = 'owner');

-- ---------- Indekslar ----------
drop index if exists members_user_group_idx;
drop index if exists entries_sync_idx;
drop index if exists stock_moves_sync_idx;
drop index if exists settlements_sync_idx;
drop index if exists group_notes_sync_idx;
drop index if exists entries_group_date_idx;
drop index if exists stock_moves_group_date_idx;

-- ---------- Yordamchi funksiyalar ----------
drop function if exists sync_probe();
drop function if exists my_groups();
drop function if exists my_stock_groups();

commit;
