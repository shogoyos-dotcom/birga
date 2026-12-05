-- ============================================================
--  XAVFSIZ (QISMAN) ROLLBACK — avval SHUNI sinang
--
--  Migratsiyadan keyin biror narsa ishlamay qolsa, birinchi qadam
--  shu fayl bo‘lsin: u **qattiq cheklovlarni** olib tashlaydi, lekin
--  xavfsizlik tuzatishlarini JOYIDA QOLDIRADI.
--
--  Nima olib tashlanadi:          Nima QOLADI (zaiflik qaytmaydi):
--   • guruhlararo tekshiruv          • tokenlar `member_invites` da
--     triggerlari                    • `claim_token` yozib bo‘lmaydi
--   • summa/miqdor chegaralari       • EXECUTE huquqlari cheklangan
--   • takroriy a‘zolik indeksi       • `member_role()` eng yuqori rol
--                                    • `claim_member()` atomar
--
--  Moliyaviy ma‘lumotga TEGMAYDI.
-- ============================================================

begin;

drop trigger if exists entries_group_tg     on entries;
drop trigger if exists settlements_group_tg on settlements;
drop trigger if exists stock_moves_group_tg on stock_moves;
drop function if exists check_entry_group();
drop function if exists check_settlement_group();
drop function if exists check_move_group();

alter table entries      drop constraint if exists entries_amount_ok;
alter table entries      drop constraint if exists entries_title_len;
alter table stock_moves  drop constraint if exists sm_qty_ok;
alter table group_notes  drop constraint if exists gn_body_len;

drop index if exists members_one_per_user;

commit;

-- Shundan keyin ham muammo ketmasa — `schema-02-rollback.sql`
-- (to‘liq qaytarish). U zaifliklarni ham qaytaradi, shuning uchun
-- faqat oxirgi chora sifatida.
