-- =====================================================================
--  `schema-03-delta.sql` ni QAYTARISH
-- =====================================================================
--  Triggerlar, funksiyalar va jurnal jadvallari olib tashlanadi.
--  **Foydalanuvchi ma'lumotiga TEGILMAYDI** — `groups`, `members`,
--  `entries`, `settlements`, `stock_items`, `stock_moves` va
--  `group_notes` ga birorta `update`/`delete` qilinmaydi.
--
--  Xavfsizlikka ta'siri yo'q: 03.3 taklifi ruxsatlarni
--  o'zgartirmagan (yangi jadvallarda yozish huquqi hech kimga
--  berilmagan), shuning uchun qaytarish ham zaiflik qaytarmaydi.
--
--  Qaytargandan keyin ilova `sync_delta()` ni topa olmaydi va
--  `sbHasDelta = false` qilib **avvalgi** yo'lga tushadi:
--  `sync_probe()` bo'lsa tekshirgich bilan, u ham bo'lmasa to'liq
--  sinxron bilan. Ma'lumot yo'qolmaydi.
-- =====================================================================

begin;

do $$
declare t text;
begin
  foreach t in array array['groups','members','entries','settlements',
                           'stock_items','stock_moves','group_notes']
  loop
    execute format('drop trigger if exists %I on %I', 'log_' || t, t);
  end loop;
end $$;

drop function if exists sync_delta(jsonb, int);
drop function if exists sync_delta(bigint, int);   -- 03.3 dagi eski imzo
drop function if exists sync_rev();
drop function if exists change_log_prune(interval);
drop function if exists log_change();

-- Jurnal jadvallari. `change_log` — faqat texnik ma'lumot (kim
-- qachon nimani o'zgartirgani), moliyaviy yozuv EMAS. `group_rev`
-- ham shunday. Ikkalasi ham qaytadan yaratilsa noldan to'ladi va
-- ilova birinchi marta to'liq sinxron qiladi.
drop table if exists change_log;
drop table if exists change_log_floor;
drop table if exists group_rev;

commit;
