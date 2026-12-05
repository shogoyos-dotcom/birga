-- =====================================================================
--  PHASE 03.2 — SIYOSAT VA INDEKS TAKLIFI (avtomatik ISHLAMAYDI)
-- =====================================================================
--  Bu fayl `schema.sql` va `schema-02-security.sql` dan KEYIN, qo‘lda
--  ishga tushiriladi: Supabase ▸ SQL Editor. Ilova usiz ham ishlaydi —
--  bu faqat TEZLIK tuzatishi, yangi imkoniyat emas.
--
--  ⚠️ AVVAL ZAXIRA OLING (`tools/backend/zaxira.sh`).
--  ⚠️ Ma‘lumotga TEGMAYDI: birorta qator o‘chirilmaydi, o‘zgartirilmaydi
--     va qo‘shilmaydi. Faqat RLS siyosatlari va indekslar qayta yoziladi.
--  ⚠️ RUXSATLAR AYNAN O‘SHA QOLADI — pastdagi «nega xavfsiz» ga qarang.
--
--  Qaytarish: `schema-03-rollback.sql`.
--
--  Nima uchun kerak (o‘lchov: `tests/logs/phase03.2/indekslar.md`):
--
--  1) `... for all using (member_role(...))` siyosati SELECT ga HAM
--     tegadi. PostgreSQL siyosatlarni OR bilan qo‘shadi, ya‘ni har
--     bitta o‘qilgan qatorda `member_role()` chaqirilardi — 20 000
--     amaliyotda 20 000 marta. Shuning uchun yozish siyosatlari
--     INSERT / UPDATE / DELETE ga ajratiladi: SELECT da endi faqat
--     `*_select` qoladi.
--  2) `is_member(group_id)` — har qatorga bitta chaqiruv, indeks
--     ishlatilmaydi. `group_id = any (my_groups())` esa bir marta
--     hisoblanadi va `*_group_idx` indeksidan o‘tadi.
--  3) Delta sinxron (`updated_at`/`created_at` dan keyingisi) uchun
--     ifodali indeks.
--  4) `sync_probe()` — «o‘zgardimi?» degan QISQA savol. Ilova har 25
--     sekundda 720 KB javob o‘rniga 32 belgi oladi (§3).
--
--  NEGA RUXSAT O‘ZGARMAYDI: `owner` va `editor` baribir guruh a‘zosi,
--  ya‘ni `is_member()` ularni allaqachon kiritadi. Omborda ham shunday:
--  `stock_visible()` ichida `role in ('owner','editor') or can_stock`
--  turadi. Shuning uchun `for all` siyosatining SELECT qismi hech
--  kimga QO‘SHIMCHA ruxsat bermasdi — faqat sekinlashtirardi.
-- =====================================================================

-- HAMMASI BITTA TRANZAKSIYADA: biror qadam yiqilsa, PostgreSQL
-- butun o'zgarishni qaytaradi va baza AVVALGI holatida qoladi.
-- Yarim qo'llangan migratsiya eng xavfli holat bo'lardi: masalan
-- yozish siyosati ajratilib, o'qish siyosati eski qolsa.
-- `create index` tranzaksiya ichida ishlaydi (CONCURRENTLY emas).
begin;

-- ---------- 0. Yordamchi funksiyalar ----------
-- `members` jadvalining O‘ZIDAGI siyosatda `select ... from members`
-- yozib bo‘lmaydi — PostgreSQL «infinite recursion» xatosi beradi.
-- Shuning uchun ro‘yxat SECURITY DEFINER funksiyadan olinadi: u RLS ni
-- chetlab o‘tadi (ichida faqat `auth.uid()` ning o‘z qatorlari bor) va
-- STABLE bo‘lgani uchun so‘rovda **bir marta** hisoblanadi.

create or replace function my_groups() returns uuid[]
  language sql security definer stable set search_path = public as $$
  select coalesce(array_agg(group_id), '{}'::uuid[])
    from members where user_id = auth.uid();
$$;

-- Ombor ko‘rinadigan guruhlar: `stock_visible()` ning aynan sharti.
create or replace function my_stock_groups() returns uuid[]
  language sql security definer stable set search_path = public as $$
  select coalesce(array_agg(group_id), '{}'::uuid[])
    from members where user_id = auth.uid()
     and (role in ('owner','editor') or can_stock);
$$;

-- Supabase da `alter default privileges` yangi funksiyaga EXECUTE ni
-- o‘zi beradi, lekin unga tayanmaymiz — ochiq yozamiz. Ikkisi ham
-- SECURITY DEFINER, biroq FAQAT chaqiruvchining o‘z guruhlarini
-- qaytaradi (`auth.uid()`), ya‘ni kirmagan odamga bo‘sh massiv.
grant execute on function my_groups()       to anon, authenticated;
grant execute on function my_stock_groups() to anon, authenticated;

-- ---------- 1. O‘qish siyosatlari: massiv shakliga ----------
-- Natija bir xil, lekin bir marta hisoblanadi va indeksdan o‘tadi.

drop policy if exists g_select on groups;
create policy g_select on groups for select using (
  id = any (my_groups())
);

drop policy if exists m_select on members;
create policy m_select on members for select using (
  group_id = any (my_groups())
);

drop policy if exists e_select on entries;
create policy e_select on entries for select using (
  group_id = any (my_groups())
);

drop policy if exists s_select on settlements;
create policy s_select on settlements for select using (
  group_id = any (my_groups())
);

drop policy if exists gn_select on group_notes;
create policy gn_select on group_notes for select using (
  group_id = any (my_groups())
);

-- Omborda shart kengroq: ega/tahrirlovchi doim, qolganlar can_stock bilan.
-- `stock_visible()` ning aynan o‘zi, faqat massiv shaklida.
drop policy if exists si_select on stock_items;
create policy si_select on stock_items for select using (
  group_id = any (my_stock_groups())
);

drop policy if exists sm_select on stock_moves;
create policy sm_select on stock_moves for select using (
  group_id = any (my_stock_groups())
);

-- ---------- 2. Yozish siyosatlari SELECT dan ajratiladi ----------
-- `for all` o‘rniga uchta aniq siyosat. Yozish huquqi O‘ZGARMAYDI.

drop policy if exists e_write on entries;
drop policy if exists e_insert on entries;
drop policy if exists e_update on entries;
drop policy if exists e_delete on entries;
create policy e_insert on entries for insert
  with check (member_role(group_id) in ('owner','editor'));
create policy e_update on entries for update
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));
create policy e_delete on entries for delete
  using (member_role(group_id) in ('owner','editor'));

drop policy if exists s_write on settlements;
drop policy if exists s_insert on settlements;
drop policy if exists s_update on settlements;
drop policy if exists s_delete on settlements;
create policy s_insert on settlements for insert
  with check (member_role(group_id) in ('owner','editor'));
create policy s_update on settlements for update
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));
create policy s_delete on settlements for delete
  using (member_role(group_id) in ('owner','editor'));

drop policy if exists si_write on stock_items;
drop policy if exists si_insert on stock_items;
drop policy if exists si_update on stock_items;
drop policy if exists si_delete on stock_items;
create policy si_insert on stock_items for insert
  with check (member_role(group_id) in ('owner','editor'));
create policy si_update on stock_items for update
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));
create policy si_delete on stock_items for delete
  using (member_role(group_id) in ('owner','editor'));

drop policy if exists sm_write on stock_moves;
drop policy if exists sm_insert on stock_moves;
drop policy if exists sm_update on stock_moves;
drop policy if exists sm_delete on stock_moves;
create policy sm_insert on stock_moves for insert
  with check (member_role(group_id) in ('owner','editor'));
create policy sm_update on stock_moves for update
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));
create policy sm_delete on stock_moves for delete
  using (member_role(group_id) in ('owner','editor'));

drop policy if exists gn_write on group_notes;
drop policy if exists gn_insert on group_notes;
drop policy if exists gn_update on group_notes;
drop policy if exists gn_delete on group_notes;
create policy gn_insert on group_notes for insert
  with check (member_role(group_id) in ('owner','editor'));
create policy gn_update on group_notes for update
  using (member_role(group_id) in ('owner','editor'))
  with check (member_role(group_id) in ('owner','editor'));
create policy gn_delete on group_notes for delete
  using (member_role(group_id) in ('owner','editor'));

-- A‘zolar: `m_owner` ham `for all` edi. m_editor_del va m_self_del
-- DELETE siyosatlari joyida qoladi — ularga tegilmaydi.
drop policy if exists m_owner on members;
drop policy if exists m_owner_ins on members;
drop policy if exists m_owner_upd on members;
drop policy if exists m_owner_del on members;
create policy m_owner_ins on members for insert
  with check (member_role(group_id) = 'owner');
create policy m_owner_upd on members for update
  using (member_role(group_id) = 'owner')
  with check (member_role(group_id) = 'owner');
create policy m_owner_del on members for delete
  using (member_role(group_id) = 'owner');

-- ---------- 3. SINXRON TEKSHIRGICHI (`sync_probe`) ----------
-- Ilova har 25 sekundda HAMMA guruh ma‘lumotini qaytadan yuklardi —
-- o‘lchovda bu bitta foydalanuvchiga ~720 KB javob, soatiga ~100 MB
-- (`tests/logs/phase03.2/yuklama-oldin.md`). Aslida javobning 99 %
-- hollarda hech narsa o‘zgarmagan.
--
-- `sync_probe()` bitta QISQA satr qaytaradi: foydalanuvchi ko‘radigan
-- hamma qatorning nazorat summasi. Ilova uni oxirgi summasi bilan
-- solishtiradi va **mos kelsa hech narsa yuklamaydi**.
--
-- Nega nazorat summasi, `max(updated_at)` emas:
--   * `groups`, `members`, `stock_items`, `settlements` da
--     `updated_at` ustuni YO‘Q — ulardagi tahrir sezilmay qolardi;
--   * O‘CHIRISH hech qanday vaqt belgisini o‘zgartirmaydi;
--   * guruhdan CHIQARILGANDA ko‘rinadigan qatorlar kamayadi.
-- Nazorat summasi uchala holatni ham ushlaydi — ya‘ni
-- «hech narsa o‘zgarmagan» degan xulosa HAQIQATAN to‘g‘ri bo‘ladi va
-- moliyaviy aniqlik optimizatsiya evaziga pasaymaydi.
--
-- `security invoker` — RLS KUCHDA qoladi: har kim faqat o‘zi
-- ko‘radigan qatorlarni sanaydi. `timezone = 'UTC'` esa natijani
-- sessiya sozlamasidan mustaqil qiladi.
create or replace function sync_probe() returns text
  language sql stable security invoker
  set search_path = public set timezone = 'UTC' as $$
  select md5(coalesce(string_agg(h, '' order by h), '')) from (
    select md5(to_jsonb(g)::text) h from groups g
    union all select md5(to_jsonb(m)::text) from members m
    union all select md5(to_jsonb(e)::text) from entries e
    union all select md5(to_jsonb(s)::text) from settlements s
    union all select md5(to_jsonb(i)::text) from stock_items i
    union all select md5(to_jsonb(v)::text) from stock_moves v
    union all select md5(to_jsonb(n)::text) from group_notes n
  ) z;
$$;
grant execute on function sync_probe() to authenticated;

-- ---------- 4. Indekslar ----------
-- `members(user_id, group_id)` — siyosatdagi massiv faqat indeksdan
-- o‘qiladi (index-only scan), jadvalga tushmaydi.
create index if not exists members_user_group_idx on members(user_id, group_id);

-- Delta sinxron: «oxirgi marta ko‘rganimdan keyin nima o‘zgardi».
create index if not exists entries_sync_idx
  on entries (group_id, (coalesce(updated_at, created_at)));
create index if not exists stock_moves_sync_idx
  on stock_moves (group_id, (coalesce(updated_at, created_at)));
create index if not exists settlements_sync_idx
  on settlements (group_id, created_at);
create index if not exists group_notes_sync_idx
  on group_notes (group_id, (coalesce(updated_at, created_at)));

-- Davr bo‘yicha hisobotlar (Hisobotlar ▸ Guruhlar)
create index if not exists entries_group_date_idx on entries(group_id, occurred_on);
create index if not exists stock_moves_group_date_idx on stock_moves(group_id, occurred_on);

analyze members;
analyze entries;
analyze settlements;
analyze stock_items;
analyze stock_moves;
analyze group_notes;

commit;
