#!/usr/bin/env bash
# ====== TEKSHIRGICH STRATEGIYALARINI SOLISHTIRISH =====================
#   tools/probe-olchov.sh [papka]
#
# Savol: har 25 sekundda «o'zgardimi?» deb so'rashning eng arzon
# yo'li qaysi? Uchta variant solishtiriladi:
#
#   1) `sync_probe()`  — HAMMA ko'rinadigan qatorning MD5 i
#                        (PHASE 03.2). Chek rasmlari ham hash ga
#                        kiradi — katta bazada qimmat.
#   2) `sync_rev()`    — `group_rev` dan N ta son (PHASE 03.3).
#   3) `sync_delta()`  — o'zgargan qatorlarni olish.
#
# Vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
set -euo pipefail
OUT="${1:-tests/logs/phase03.3}"; mkdir -p "$OUT"
export PGHOST="${PGHOST:-/var/tmp}" PGPORT="${PGPORT:-55432}" PGUSER="${PGUSER:-postgres}"
export PGOPTIONS='-c client_min_messages=warning'
HERE="$(cd "$(dirname "$0")" && pwd)"
MD="$OUT/tekshirgich.md"
# Nechta amaliyot bilan sinaymiz
SIZES="${SIZES:-20000 100000 1000000}"
# Nechta chek rasmi (base64) va qancha hajmda
RN=${RN:-200}; RKB=${RKB:-120}
U='00000000-0000-0000-0000-000000000001'

{
  echo "# Tekshirgich strategiyalari — \`sync_probe\` va \`sync_rev\`"
  echo
  echo "> Vaqtincha mahalliy PostgreSQL da (production ga ulanilmagan)."
  echo "> Har o'lchov uch marta bajarilib, eng yaxshisi olingan."
  echo
  echo "Savol: ilova har sinxron oldidan «o'zgardimi?» deb so'raydi."
  echo "Qaysi yo'l arzon?"
  echo
  echo "| Amaliyot | Chek rasmi | \`sync_probe()\` (MD5) | \`sync_rev()\` (revisiya) | Nisbat |"
  echo "|---:|---:|---:|---:|---:|"
} > "$MD"

ms(){   # ms <db> <sql>
  local db="$1" sql="$2" best=9999999 i v
  for i in 1 2 3; do
    v=$(psql -At -d "$db" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false);
        explain (analyze, format json) $sql" \
        | grep -oP '"Execution Time": \K[0-9.]+' | head -1)
    best=$(awk -v a="$best" -v b="${v:-9999999}" 'BEGIN{print (b<a)?b:a}')
  done
  echo "$best"
}

for N in $SIZES; do
  DB="birga_probe_${N}_$$"
  echo "▸ $N amaliyot…" >&2
  psql -q -d postgres -c "drop database if exists $DB" >/dev/null
  psql -q -d postgres -c "create database $DB" >/dev/null
  psql -q -d "$DB" -f "$HERE/../tests/rls/supabase-stub.sql" >/dev/null 2>&1
  psql -q -d "$DB" -f "$HERE/../schema.sql"                  >/dev/null 2>&1
  psql -q -d "$DB" -f "$HERE/../tests/rls/grants.sql"        >/dev/null 2>&1
  psql -q -d "$DB" -f "$HERE/../schema-02-security.sql"      >/dev/null 2>&1
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-indekslar.sql" >/dev/null
  # Guruh soni qatorlar soniga mos: har guruhda ~400 amaliyot
  GN=$(( N / 400 )); [ "$GN" -lt 5 ] && GN=5
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -v groups=$GN -v members=8 -v entries=$N \
       -v moves=$(( N / 2 )) -v receipts=$RN -v receipt_kb=$RKB \
       -f "$HERE/yuklama/seed.sql" >/dev/null
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-delta.sql" >/dev/null
  # Revisiyalarni haqiqiy qilish uchun bitta o'zgarish
  psql -q -d "$DB" -c "update entries set amount = amount where id = (select id from entries limit 1)" >/dev/null
  psql -q -d "$DB" -c "analyze" >/dev/null

  ROWS=$(psql -At -d "$DB" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false); select count(*) from entries" | tail -1)
  RBYTES=$(psql -At -d "$DB" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false);
        select pg_size_pretty(coalesce(sum(octet_length(receipt)),0)::bigint) from entries" | tail -1)
  P=$(ms "$DB" "select sync_probe()")
  R=$(ms "$DB" "select sync_rev()")
  RATIO=$(awk -v p="$P" -v r="$R" 'BEGIN{printf "%.0f×", (r>0)?p/r:0}')
  echo "| $N (foydalanuvchi ko'radi: $ROWS) | $RBYTES | ${P} ms | **${R} ms** | $RATIO |" >> "$MD"

  # Delta: bitta o'zgarishni olish
  CUR=$(psql -At -d "$DB" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false);
        select (sync_delta(0,400)->>'cursor')" | tail -1)
  D=$(ms "$DB" "select sync_delta(${CUR:-0},400)")
  echo "$N|$D" >> "$OUT/.delta-ms"
  psql -q -d postgres -c "drop database if exists $DB" >/dev/null
done

{
  echo
  echo "## \`sync_delta()\` — o'zgarishni olish"
  echo
  echo "Kursor oxirida turganda (ya'ni yangi o'zgarish yo'q) — bu"
  echo "ilovada eng ko'p uchraydigan holat."
  echo
  echo "| Amaliyot | \`sync_delta()\` |"
  echo "|---:|---:|"
} >> "$MD"
while IFS='|' read -r n d; do echo "| $n | ${d} ms |" >> "$MD"; done < "$OUT/.delta-ms"
rm -f "$OUT/.delta-ms"

{
  echo
  echo "## Yuqoridagi jadval NIMANI ko'rsatmaydi"
  echo
  echo "Bazaning umumiy hajmi oshganda ikkala funksiya ham deyarli"
  echo "o'zgarmaydi. Sabab: **RLS**. \`sync_probe()\` faqat"
  echo "FOYDALANUVCHI ko'radigan qatorlarni hash qiladi, shuning uchun"
  echo "boshqa odamlarning million yozuvi unga ta'sir qilmaydi."
  echo
  echo "Ya'ni bu jadvaldan «probe arzon» degan xulosa chiqarib"
  echo "bo'lmaydi — u faqat «baza hajmi muhim emas» deyapti. Haqiqiy"
  echo "savol pastda: **bitta foydalanuvchining** o'zi nechta yozuvga"
  echo "ega."
} >> "$MD"
echo "▸ Tayyor: $MD"

# ====== 2-QISM: FOYDALANUVCHI KO'RADIGAN qatorlar soni ================
# 1-qismdagi xulosa to'liq emas: `sync_probe()` RLS tufayli faqat
# FOYDALANUVCHI ko'radigan qatorlarni hash qiladi. Shuning uchun
# muhim o'lchov — bazaning umumiy hajmi emas, BITTA FOYDALANUVCHINING
# yozuvlari soni. Shu yerda aynan u o'stiriladi: hamma amaliyot
# bitta guruhda, foydalanuvchi esa shu guruhning egasi.
USER_SIZES="${USER_SIZES:-400 5000 50000}"
{
  echo
  echo "## Foydalanuvchining O'ZI ko'radigan qatorlar bo'yicha"
  echo
  echo "1-jadvaldagi natija chalg'itishi mumkin: \`sync_probe()\` RLS"
  echo "tufayli faqat **foydalanuvchi ko'radigan** qatorlarni hash"
  echo "qiladi, ya'ni bazaning umumiy hajmi muhim emas. Muhimi —"
  echo "bitta odamning nechta yozuvi bor. Bu yerda aynan shu o'stirildi"
  echo "(hamma amaliyot bitta guruhda), chek rasmlari ham qo'yildi."
  echo
  echo "| Foydalanuvchi ko'radi | Chek rasmi | \`sync_probe()\` | \`sync_rev()\` | Nisbat |"
  echo "|---:|---:|---:|---:|---:|"
} >> "$MD"

for N in $USER_SIZES; do
  DB="birga_probe_u${N}_$$"
  echo "▸ foydalanuvchida $N amaliyot…" >&2
  psql -q -d postgres -c "drop database if exists $DB" >/dev/null
  psql -q -d postgres -c "create database $DB" >/dev/null
  psql -q -d "$DB" -f "$HERE/../tests/rls/supabase-stub.sql" >/dev/null 2>&1
  psql -q -d "$DB" -f "$HERE/../schema.sql"                  >/dev/null 2>&1
  psql -q -d "$DB" -f "$HERE/../tests/rls/grants.sql"        >/dev/null 2>&1
  psql -q -d "$DB" -f "$HERE/../schema-02-security.sql"      >/dev/null 2>&1
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-indekslar.sql" >/dev/null
  # BITTA guruh, hamma amaliyot shunda — ya'ni foydalanuvchi hammasini ko'radi
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -v groups=1 -v members=8 -v entries=$N \
       -v moves=$(( N / 2 )) -v receipts=$RN -v receipt_kb=$RKB \
       -f "$HERE/yuklama/seed.sql" >/dev/null
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-delta.sql" >/dev/null
  psql -q -d "$DB" -c "update entries set amount = amount where id = (select id from entries limit 1)" >/dev/null
  psql -q -d "$DB" -c "analyze" >/dev/null
  ROWS=$(psql -At -d "$DB" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false); select count(*) from entries" | tail -1)
  RBYTES=$(psql -At -d "$DB" -c "set role authenticated;
        select set_config('request.jwt.claim.sub','$U',false);
        select pg_size_pretty(coalesce(sum(octet_length(receipt)),0)::bigint) from entries" | tail -1)
  P=$(ms "$DB" "select sync_probe()")
  R=$(ms "$DB" "select sync_rev()")
  RATIO=$(awk -v p="$P" -v r="$R" 'BEGIN{printf "%.0f×", (r>0)?p/r:0}')
  echo "| $ROWS | $RBYTES | ${P} ms | **${R} ms** | $RATIO |" >> "$MD"
  psql -q -d postgres -c "drop database if exists $DB" >/dev/null
done

{
  echo
  echo "**Shu jadval asosiy xulosani beradi:** \`sync_probe()\` narxi"
  echo "foydalanuvchining yozuvlari soni bilan **o'sadi** (chek"
  echo "rasmlari ham hash ga kiradi), \`sync_rev()\` esa deyarli"
  echo "o'zgarmaydi — u faqat guruhlar sonidan iborat kichik"
  echo "jadvaldan o'qiydi."
  echo
  echo "25 sekundda bir marta chaqiriladigan funksiya uchun bu farq"
  echo "serverning umumiy yuklamasida to'g'ridan-to'g'ri ko'rinadi:"
  echo "N foydalanuvchi × (3600/oraliq) × bitta chaqiruv narxi."
} >> "$MD"
echo "▸ 2-qism tayyor: $MD"
