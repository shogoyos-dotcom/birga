#!/usr/bin/env bash
# ============ BIRGA HAMYON — TO'LIQ ZAXIRA =============================
# Jadvallar, RLS siyosatlari, RPC funksiyalari, auth foydalanuvchilari
# va Storage fayllari — hammasi bitta papkaga.
#
#   tools/backend/zaxira.sh "postgresql://postgres:PAROL@db.<ref>.supabase.co:5432/postgres" [papka]
#
# FAQAT O'QIYDI. Hech narsa o'chirilmaydi va o'zgartirilmaydi.
# Supabase Cloud, self-hosted Supabase va oddiy PostgreSQL — uchalasida
# ham ishlaydi (`BACKEND-KOCHIRISH.md`).
set -euo pipefail

DB="${1:?Birinchi argument — ulanish satri (connection string)}"
OUT="${2:-zaxira-$(date +%F-%H%M)}"
mkdir -p "$OUT"

echo "▸ Zaxira: $OUT"

# 1) MA'LUMOT (public sxemasi) — tiklashda tartib muhim, shuning uchun
#    `--disable-triggers` EMAS: FK lar `pg_restore` da hal qilinadi.
pg_dump "$DB" --schema=public --no-owner --no-privileges \
        --format=custom --file="$OUT/public.dump"

# 2) O'QILADIGAN SQL nusxa (ko'z bilan tekshirish va diff uchun)
pg_dump "$DB" --schema=public --no-owner --no-privileges \
        --file="$OUT/public.sql"

# 3) AUTH — foydalanuvchilar va identifikatorlar. UID lar SHU YERDA:
#    ular saqlanmasa, ko'chirishdan keyin hamma bog'lanish uziladi.
pg_dump "$DB" --schema=auth --no-owner --no-privileges \
        --format=custom --file="$OUT/auth.dump" || \
  echo "  ⚠ auth sxemasi o'qilmadi (ruxsat yo'q bo'lishi mumkin) — pastga qarang"

# 4) RLS, RPC va huquqlar — alohida, o'qiladigan ko'rinishda
psql "$DB" -At -c "
  select 'TABLE '||schemaname||'.'||tablename||' rls='||rowsecurity
    from pg_tables where schemaname='public' order by 1" > "$OUT/rls-jadvallar.txt"
# Siyosat ifodalari ko'p qatorli bo'ladi — bitta qatorga siqamiz,
# shunda ko'chirishdan keyin solishtirish ANIQ bo'ladi.
psql "$DB" -At -c "
  select regexp_replace(policyname||' | '||tablename||' | '||cmd||' | '||
         coalesce(qual,'-')||' | '||coalesce(with_check,'-'), '\s+', ' ', 'g')
    from pg_policies where schemaname='public' order by tablename, policyname" > "$OUT/rls-siyosatlar.txt"
psql "$DB" -At -c "
  select p.proname||' | '||pg_get_function_identity_arguments(p.oid)||' | '||
         case when p.prosecdef then 'definer' else 'invoker' end
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' order by 1" > "$OUT/rpc-funksiyalar.txt"
psql "$DB" -At -c "
  select p.proname||' | anon='||has_function_privilege('anon',p.oid,'execute')||
         ' | auth='||has_function_privilege('authenticated',p.oid,'execute')
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' order by 1" > "$OUT/rpc-huquqlar.txt"

# 5) SONLAR VA CANONICAL HASH — tiklashdan keyin AYNAN shular solishtiriladi
bash "$(dirname "$0")/hisob.sh" "$DB" > "$OUT/hisob.txt"

# 6) STORAGE fayllari (chek rasmlari bulutda bo'lsa). Hozir ilova
#    rasmlarni `entries.receipt` da data-URL qilib saqlaydi, ya'ni ular
#    `public.dump` ichida. Storage ishlatilsa — shu yerda ro'yxat.
psql "$DB" -At -c "
  select coalesce(string_agg(name||' | '||bucket_id, E'\n'), '(storage bo''sh yoki yo''q)')
    from storage.objects" > "$OUT/storage-fayllar.txt" 2>/dev/null || \
  echo "(storage sxemasi yo'q)" > "$OUT/storage-fayllar.txt"

echo "▸ Tayyor:"
ls -la "$OUT"
echo
echo "Tiklash:  tools/backend/tiklash.sh <ulanish-satri> $OUT"
