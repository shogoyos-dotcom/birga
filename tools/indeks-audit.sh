#!/usr/bin/env bash
# ============ INDEKS VA SIYOSAT AUDITI ================================
#   tools/indeks-audit.sh [papka]
#
# `schema-03-indekslar.sql` nima beradi — AYNI O'SHA ma'lumotda
# «oldin / keyin» EXPLAIN ANALYZE. Vaqtincha mahalliy bazada;
# PRODUCTION BAZASIGA ULANMAYDI.
set -euo pipefail
OUT="${1:-tests/logs/phase03.2}"; mkdir -p "$OUT"
export PGHOST="${PGHOST:-/var/tmp}" PGPORT="${PGPORT:-55432}" PGUSER="${PGUSER:-postgres}"
export PGOPTIONS='-c client_min_messages=warning'
HERE="$(cd "$(dirname "$0")" && pwd)"
DB="birga_ixaudit_$$"
GN=${GN:-50}; MN=${MN:-8}; EN=${EN:-20000}; SN=${SN:-10000}
U='00000000-0000-0000-0000-000000000001'
MD="$OUT/indekslar.md"

cleanup(){ psql -q -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true; }
trap cleanup EXIT
psql -q -d postgres -c "drop database if exists $DB" >/dev/null
psql -q -d postgres -c "create database $DB" >/dev/null
psql -q -d "$DB" -f "$HERE/../tests/rls/supabase-stub.sql" >/dev/null 2>&1
psql -q -d "$DB" -f "$HERE/../schema.sql"                  >/dev/null 2>&1
psql -q -d "$DB" -f "$HERE/../tests/rls/grants.sql"        >/dev/null 2>&1
psql -q -d "$DB" -f "$HERE/../schema-02-security.sql"      >/dev/null 2>&1
psql -q -v ON_ERROR_STOP=1 -d "$DB" -v groups=$GN -v members=$MN -v entries=$EN \
     -v moves=$SN -v receipts=0 -v receipt_kb=1 -f "$HERE/yuklama/seed.sql" >/dev/null

# ---- o'lchov yordamchilari ----
# ms <sql>  → eng yaxshi uchta urinishning minimumi (shovqinni kamaytiradi)
ms(){
  local sql="$1" best=999999 i v
  for i in 1 2 3; do
    v=$(psql -At -d "$DB" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false);
        explain (analyze, format json) $sql" | grep -oP '"Execution Time": \K[0-9.]+' | head -1)
    best=$(awk -v a="$best" -v b="${v:-999999}" 'BEGIN{print (b<a)?b:a}')
  done
  echo "$best"
}
plan(){
  psql -At -d "$DB" -c "set role authenticated;
    select set_config('request.jwt.claim.sub','$U',false);
    explain (analyze) $1" | grep -oP '(Seq Scan on \w+|Bitmap Index Scan on \w+|Index Scan using \w+|Index Only Scan using \w+)' \
    | sort -u | paste -sd'@' - | sed 's/@/; /g'
}

Q_FULL="select jsonb_agg(x) from (
  select g.id, g.name,
    (select jsonb_agg(to_jsonb(m)) from members m where m.group_id=g.id) members,
    (select jsonb_agg(to_jsonb(e)) from entries e where e.group_id=g.id) entries,
    (select jsonb_agg(to_jsonb(s)) from settlements s where s.group_id=g.id) settlements,
    (select jsonb_agg(to_jsonb(i)) from stock_items i where i.group_id=g.id) stock_items,
    (select jsonb_agg(to_jsonb(v)) from stock_moves v where v.group_id=g.id) stock_moves
  from groups g) x"
Q_ENTRIES="select jsonb_agg(to_jsonb(e)) from entries e"
Q_MOVES="select jsonb_agg(to_jsonb(v)) from stock_moves v"
Q_DELTA="select jsonb_agg(to_jsonb(e)) from entries e
  where coalesce(e.updated_at, e.created_at) > now() - interval '60 seconds'"
Q_PERIOD="select coalesce(sum(e.amount),0) from entries e
  where e.occurred_on between date '2026-03-01' and date '2026-03-31'"

declare -A B_MS B_PL
for k in FULL ENTRIES MOVES DELTA PERIOD; do
  eval "q=\$Q_$k"
  B_MS[$k]=$(ms "$q"); B_PL[$k]=$(plan "$q")
done
IX_BEFORE=$(psql -At -d "$DB" -c "select count(*) from pg_indexes where schemaname='public'")
SZ_BEFORE=$(psql -At -d "$DB" -c "select pg_size_pretty(sum(pg_relation_size(indexrelid))) from pg_index i join pg_class c on c.oid=i.indexrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'")

psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-indekslar.sql" >/dev/null

declare -A A_MS A_PL
for k in FULL ENTRIES MOVES DELTA PERIOD; do
  eval "q=\$Q_$k"
  A_MS[$k]=$(ms "$q"); A_PL[$k]=$(plan "$q")
done
IX_AFTER=$(psql -At -d "$DB" -c "select count(*) from pg_indexes where schemaname='public'")
SZ_AFTER=$(psql -At -d "$DB" -c "select pg_size_pretty(sum(pg_relation_size(indexrelid))) from pg_index i join pg_class c on c.oid=i.indexrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'")
PROBE_MS=$(ms "select sync_probe()")
# DIQQAT: `psql -c` bir nechta buyruqning chiqishini beradi (`SET`,
# `set_config` natijasi), shuning uchun faqat OXIRGI satr olinadi.
ROWS=$(psql -At -d "$DB" -c "set role authenticated;
  select set_config('request.jwt.claim.sub','$U',false); select count(*) from entries" | tail -1)

name(){ case "$1" in
  FULL)    echo "To'liq sinxron (\`loadGroups()\`)";;
  ENTRIES) echo "Guruh amaliyotlari";;
  MOVES)   echo "Ombor harakatlari";;
  DELTA)   echo "Delta sinxron (oxirgi 60 s)";;
  PERIOD)  echo "Davr bo'yicha jami (bir oy)";;
esac; }

{
  echo "# Indeks va siyosat auditi — \`schema-03-indekslar.sql\`"
  echo
  echo "> Vaqtincha mahalliy PostgreSQL da, **production bazaga"
  echo "> ulanmagan**. Sun'iy ma'lumot: $GN guruh, $((GN*MN)) foydalanuvchi,"
  echo "> $EN amaliyot, $SN ombor harakati. Bitta foydalanuvchi"
  echo "> **$ROWS amaliyot** ko'radi."
  echo
  echo "Har o'lchov uch marta bajarilib, eng yaxshisi olingan."
  echo
  echo "## So'rov vaqtlari"
  echo
  echo "| So'rov | Oldin | Keyin | Tezlanish |"
  echo "|---|---:|---:|---:|"
  for k in FULL ENTRIES MOVES DELTA PERIOD; do
    r=$(awk -v a="${B_MS[$k]}" -v b="${A_MS[$k]}" 'BEGIN{printf "%.1f×", (b>0)?a/b:0}')
    echo "| $(name $k) | ${B_MS[$k]} ms | **${A_MS[$k]} ms** | $r |"
  done
  echo "| \`sync_probe()\` (yangi) | — | ${PROBE_MS} ms | — |"
  echo
  echo "## Reja (qanday o'qiladi)"
  echo
  echo "| So'rov | Oldin | Keyin |"
  echo "|---|---|---|"
  for k in FULL ENTRIES MOVES DELTA PERIOD; do
    echo "| $(name $k) | \`${B_PL[$k]:-–}\` | \`${A_PL[$k]:-–}\` |"
  done
  echo
  echo "## Indekslar"
  echo
  echo "| | Oldin | Keyin |"
  echo "|---|---:|---:|"
  echo "| Indeks soni | $IX_BEFORE | $IX_AFTER |"
  echo "| Indekslar hajmi | $SZ_BEFORE | $SZ_AFTER |"
  echo
  echo "## Nima sekinlashtirardi"
  echo
  echo "1. **\`... for all using (member_role(...))\`** siyosati SELECT ga"
  echo "   HAM tegardi. PostgreSQL siyosatlarni OR bilan qo'shadi, ya'ni"
  echo "   o'qilgan **har bir qatorda** \`member_role()\` chaqirilardi."
  echo "   Yozish siyosatlari INSERT / UPDATE / DELETE ga ajratildi."
  echo "2. **\`is_member(group_id)\`** — har qatorga bitta chaqiruv,"
  echo "   indeks ishlatilmaydi. O'rniga \`group_id = any (my_groups())\`:"
  echo "   bir marta hisoblanadi va \`*_group_idx\` dan o'tadi."
  echo "3. **Delta sinxron** uchun ifodali indeks yo'q edi."
  echo
  echo "## Ruxsatlar o'zgarmadi"
  echo
  echo "\`tests/53-indeks-taklifi.mjs\` 101 ta tekshiruvdan iborat ruxsat"
  echo "matritsasini taklifdan **oldin**, **keyin** va **qaytargandan**"
  echo "keyin yig'adi va uchalasi AYNAN bir xil bo'lishini talab qiladi;"
  echo "ma'lumot soni va yig'indisi ham solishtiriladi."
  echo
  echo "## Eski yozuvlarga tegilmadi"
  echo
  echo "Taklifda \`update\`, \`delete\` yoki \`insert\` yo'q — faqat"
  echo "\`create policy\`, \`create index\`, \`create function\` va"
  echo "\`analyze\`. Qaytarish: \`schema-03-rollback.sql\`."
} > "$MD"
echo "▸ Tayyor: $MD"
