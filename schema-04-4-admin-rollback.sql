-- Rollback proposal. Export admin configuration and audit if needed before applying.
begin;
drop function if exists public.birga_admin_rpc(text,jsonb);
drop function if exists birga_admin.valid_draft(text,jsonb);
drop table if exists birga_admin.metrics, birga_admin.versions, birga_admin.rate, birga_admin.audit, birga_admin.members;
drop schema if exists birga_admin;
commit;
