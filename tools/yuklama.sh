#!/usr/bin/env bash
# ============ SERVER YUKLAMASINI O'LCHASH =============================
#   tools/yuklama.sh [papka]
#
# IZOLYATSIYALANGAN, VAQTINCHA mahalliy PostgreSQL da ishlaydi.
# Production Supabase bazasiga ULANMAYDI va unga tegmaydi.
#
# ⚠️ MUHIM: bu o'lchov faqat MA'LUMOTLAR BAZASI qatlamini ko'rsatadi
# (PostgREST, Kong, tarmoq va Supabase Free limitlari hisobga
# OLINMAGAN). Shuning uchun natijani «Supabase Free shuncha
# foydalanuvchini ko'taradi» deb o'qish MUMKIN EMAS.
set -euo pipefail

OUT="${1:-tests/logs/phase03.2}"
mkdir -p "$OUT"
export PGHOST="${PGHOST:-/var/tmp}" PGPORT="${PGPORT:-55432}" PGUSER="${PGUSER:-postgres}"
DB="birga_yuklama_$$"
HERE="$(cd "$(dirname "$0")" && pwd)"

# DIQQAT: `GROUPS` — bash ning o'zining o'zgaruvchisi (guruh id lari),
# unga yozib bo'lmaydi. Shuning uchun nomlar qisqa: GN / MN / EN / SN.
GN=${GN:-20}; MN=${MN:-8}
EN=${EN:-2000}; SN=${SN:-1000}
RN=${RN:-0}; RKB=${RKB:-120}
USERS=$((GN * MN))
SECS=${SECS:-10}
CLIENTS="${CLIENTS:-1 8 32 64}"

cleanup(){ psql -q -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "▸ vaqtincha baza: $DB"
psql -q -d postgres -c "drop database if exists $DB" >/dev/null
psql -q -d postgres -c "create database $DB" >/dev/null
export PGOPTIONS='-c client_min_messages=warning'
psql -q -d "$DB" -f "$HERE/../tests/rls/supabase-stub.sql" >/dev/null 2>&1
psql -q -d "$DB" -f "$HERE/../schema.sql" >/dev/null 2>&1
psql -q -d "$DB" -f "$HERE/../tests/rls/grants.sql" >/dev/null 2>&1
psql -q -v ON_ERROR_STOP=1 -d "$DB" -v groups=$GN -v members=$MN -v entries=$EN -v moves=$SN -v receipts=$RN -v receipt_kb=$RKB \
     -f "$HERE/yuklama/seed.sql" >/dev/null
echo "  $GN guruh · $USERS foydalanuvchi · $EN amaliyot · $SN ombor harakati"

# TAKLIF=1 bilan `schema-03-indekslar.sql` ham qo'llanadi — shunda bir
# xil ma'lumotda «oldin / keyin» ni solishtirish mumkin. Production da
# bu fayl avtomatik ISHLAMAYDI (qo'lda, zaxiradan keyin).
TAKLIF=${TAKLIF:-0}
if [ "$TAKLIF" = 1 ]; then
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-02-security.sql" >/dev/null 2>&1
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-indekslar.sql" >/dev/null
  echo "  + schema-03-indekslar.sql qo'llandi (TAKLIF rejimi)"
fi

# ---- javob hajmi ----
SIZE_FULL=$(psql -At -d "$DB" -c "
  set role authenticated;
  select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
  select pg_size_pretty(octet_length(coalesce(jsonb_agg(x)::text,''))::bigint) from (
    select g.id, g.name, g.currency, g.created_by,
      (select jsonb_agg(to_jsonb(m)) from members m where m.group_id=g.id) members,
      (select jsonb_agg(to_jsonb(e)) from entries e where e.group_id=g.id) entries,
      (select jsonb_agg(to_jsonb(s)) from settlements s where s.group_id=g.id) settlements,
      (select jsonb_agg(to_jsonb(i)) from stock_items i where i.group_id=g.id) stock_items,
      (select jsonb_agg(to_jsonb(mv)) from stock_moves mv where mv.group_id=g.id) stock_moves
      from groups g) x" | tail -1)
SIZE_BYTES=$(psql -At -d "$DB" -c "
  set role authenticated;
  select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
  select octet_length(coalesce(jsonb_agg(x)::text,'')) from (
    select g.id, g.name,
      (select jsonb_agg(to_jsonb(e)) from entries e where e.group_id=g.id) entries
      from groups g) x" | tail -1)

# ---- pgbench ----
run(){            # run <nom> <skript> <mijoz>
  local nom="$1" skr="$2" cl="$3" log="$OUT/.pg-$nom-$cl"
  rm -f "$log"*
  pgbench -n -d "$DB" -c "$cl" -j "$(( cl > 4 ? 4 : cl ))" -T "$SECS" \
          -D users=$USERS -D groups_n=$GN \
          -f "$HERE/yuklama/$skr" --log --log-prefix="$log" 2>&1 | tee "$OUT/.out-$nom-$cl" | \
    grep -E "^(tps|latency|number of failed)" || true
  cat "$log".* 2>/dev/null | awk '{print $3}' | sort -n > "$OUT/.lat-$nom-$cl"
  rm -f "$log".*
  # YOZISH o'lchovi jadvalni o'stiradi (sekundiga minglab qator), shuning
  # uchun keyingi o'lchovlar BOSHQA hajmda ishlab qolardi. Sinov qatorlari
  # darhol olib tashlanadi — faqat O'ZIMIZ qo'ygan 'Yuklama sinovi' lar.
  if [ "$nom" = yozish ]; then
    psql -q -d "$DB" -c "delete from entries where title = 'Yuklama sinovi'" >/dev/null
    psql -q -d "$DB" -c "analyze entries" >/dev/null
  fi
}
pct(){            # pct <fayl> <foiz>  → mikrosekund
  local f="$1" p="$2" n
  n=$(wc -l < "$f"); [ "$n" -gt 0 ] || { echo 0; return; }
  awk -v n="$n" -v p="$p" 'NR==int(n*p/100)+0 || NR==1{v=$1} END{print v+0}' "$f" 2>/dev/null || echo 0
}
ms(){ awk -v v="$(pct "$1" "$2")" 'BEGIN{printf "%.2f ms", v/1000}'; }
rss(){ ps -o rss= -C postgres 2>/dev/null | awk '{s+=$1} END{printf "%.0f", s/1024}'; }

MD="$OUT/yuklama.md"
{
  if [ "$TAKLIF" = 1 ]; then
    echo "# Server yuklamasi — \`schema-03-indekslar.sql\` QO'LLANGAN holda"
  else
    echo "# Server yuklamasi — mahalliy o'lchov (HOZIRGI sxema)"
  fi
  echo
  echo "> ⚠️ **Bu Supabase Free sig'imi EMAS.** O'lchov faqat PostgreSQL"
  echo "> qatlamida (PostgREST, Kong, tarmoq va tarif limitlari yo'q),"
  echo "> vaqtincha mahalliy bazada. Production ga ulanilmagan."
  echo
  echo "Muhit: \`$(psql -At -d "$DB" -c 'select version()' | cut -c1-40)…\`,"
  echo "$(nproc) CPU, $(free -m | awk '/Mem:/{print $2}') MB RAM, har o'lchov ${SECS}s."
  echo
  echo "Ma'lumot: **$GN guruh**, **$USERS foydalanuvchi**, **$EN amaliyot**, **$SN ombor harakati** (sun'iy)."
  echo
  echo "## Javob hajmi"
  echo
  echo "| Nima | Hajm |"
  echo "|---|---|"
  echo "| \`loadGroups()\` to'liq javobi (hamma guruh) | **$SIZE_FULL** |"
  echo "| Shundan amaliyotlar qismi | $(( SIZE_BYTES / 1024 )) KB |"
  echo
  echo "## So'rov vaqtlari (mijozlar soni bo'yicha)"
  echo
  echo "| So'rov | Mijoz | TPS | p50 | p95 | p99 | Xato |"
  echo "|---|---:|---:|---:|---:|---:|---:|"
} > "$MD"

for skript in "full:sorov-full.sql" "delta:sorov-delta.sql" "yozish:sorov-yozish.sql"; do
  nom="${skript%%:*}"; fayl="${skript##*:}"
  for cl in $CLIENTS; do
    echo "▸ $nom × $cl mijoz…"
    run "$nom" "$fayl" "$cl" >/dev/null
    tps=$(grep -oP 'tps = \K[0-9.]+' "$OUT/.out-$nom-$cl" | head -1)
    err=$(grep -oP 'number of failed transactions: \K[0-9]+' "$OUT/.out-$nom-$cl" | head -1)
    f="$OUT/.lat-$nom-$cl"
    p50=$(ms "$f" 50); p95=$(ms "$f" 95); p99=$(ms "$f" 99)
    tps=$(printf '%.0f' "${tps:-0}")
    echo "| $nom | $cl | $tps | $p50 | $p95 | $p99 | ${err:-0} |" >> "$MD"
    rm -f "$f" "$OUT/.out-$nom-$cl"
  done
done

# ---- N ta virtual foydalanuvchi (KELISH TEZLIGI bo'yicha) ----
# 1000 brauzerni mahalliy mashinada ochib bo'lmaydi. Shuning uchun
# N foydalanuvchi SO'ROV TEZLIGIGA aylantiriladi: ilova har 25 s da
# bitta to'liq sinxron qiladi, ya'ni 0,04 so'rov/s har foydalanuvchiga.
# pgbench `--rate` shu tezlikni BERADI, ushlab turilgani tekshiriladi.
# Bu N ta HAQIQIY brauzer EMAS — modellashtirilgan kelish tezligi.
{
  echo
  echo "## N ta virtual foydalanuvchi — modellashtirilgan kelish tezligi"
  echo
  echo "Ilova har **25 s** da bitta to'liq sinxron qiladi → **0,04 so'rov/s**"
  echo "har bir faol foydalanuvchiga. N foydalanuvchi = N × 0,04 so'rov/s."
  echo "**Bu N ta haqiqiy brauzer emas**, faqat shu tezlikdagi yuklama;"
  echo "va faqat baza qatlami (PostgREST va tarif limitlari yo'q)."
  echo
  echo "| Foydalanuvchi | Kerakli tezlik | Haqiqiy TPS | p95 | Navbat kechikishi | Natija |"
  echo "|---:|---:|---:|---:|---:|---|"
} >> "$MD"
for n in 100 500 1000 5000 10000; do
  rate=$(awk -v n="$n" 'BEGIN{printf "%.0f", n*0.04}')
  echo "▸ $n foydalanuvchi (~$rate so'rov/s)…"
  log="$OUT/.rt-$n"; rm -f "$log"*
  out=$(pgbench -n -d "$DB" -c 16 -j 4 -T "$SECS" -R "$rate" \
        -D users=$USERS -D groups_n=$GN -f "$HERE/yuklama/sorov-full.sql" \
        --log --log-prefix="$log" 2>&1) || true
  tps=$(printf '%.0f' "$(echo "$out" | grep -oP 'tps = \K[0-9.]+' | head -1)")
  sched=$(echo "$out" | grep -oP 'schedule lag: avg \K[0-9.]+' | head -1)
  cat "$log".* 2>/dev/null | awk '{print $3}' | sort -n > "$OUT/.lat-rt-$n"; rm -f "$log".*
  p95=$(ms "$OUT/.lat-rt-$n" 95); rm -f "$OUT/.lat-rt-$n"
  # Hukm TPS bo'yicha emas, NAVBAT KECHIKISHI bo'yicha chiqariladi.
  # pgbench kelishlarni Puasson taqsimoti bilan beradi, shuning uchun
  # 15 soniyada haqiqiy TPS maqsaddan bir-ikki foiz past chiqishi
  # normal — bu «ushlab turilmadi» degani emas. Baza ulgurmaganda esa
  # navbat kechikishi (schedule lag) sakrab ketadi.
  ok=$(awk -v l="${sched:-0}" 'BEGIN{print (l < 100) ? "ushlab turildi" : "**ushlab turilmadi**"}')
  echo "| $n | $rate/s | $tps | $p95 | ${sched:-–} ms | $ok |" >> "$MD"
done

# ---- chek rasmlari ----
if [ "$RN" -gt 0 ]; then
  RSIZE=$(psql -At -d "$DB" -c "
    set role authenticated;
    select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
    select pg_size_pretty(sum(octet_length(coalesce(receipt,'')))::bigint) from entries" | tail -1)
  RCNT=$(psql -At -d "$DB" -c "select count(*) from entries where receipt is not null" | tail -1)
  {
    echo
    echo "## Chek rasmlari (base64, \`entries.receipt\`)"
    echo
    echo "| Nima | Qiymat |"
    echo "|---|---|"
    echo "| Rasm qo'yilgan amaliyot | $RCNT ta (× ~${RKB} KB) |"
    echo "| Bitta foydalanuvchi ko'radigan rasm bayti | **$RSIZE** |"
    echo
    echo "Rasm **javobning ichida** keladi, ya'ni har sinxronda qaytadan"
    echo "uzatiladi. Alohida saqlash (Storage) rejasi — \`ROADMAP.md\`."
  } >> "$MD"
fi

# ---- RLS ning tezlikka ta'siri ----
# DIQQAT: RLS ni shunchaki o'chirib solishtirish MUMKIN EMAS — o'shanda
# foydalanuvchi HAMMA guruhni ko'radi va natija hajmi o'zgaradi.
# Shuning uchun ikkala o'lchovda ham AYNI o'sha qatorlar olinadi:
#   1) RLS siyosati bilan (ilovadagidek),
#   2) RLS siz, lekin qo'lda yozilgan bir xil WHERE bilan.
UID1='00000000-0000-0000-0000-000000000001'
rls_on=$(psql -At -d "$DB" -c "
  set role authenticated;
  select set_config('request.jwt.claim.sub','$UID1',false);
  explain (analyze, format json) select jsonb_agg(to_jsonb(e)) from entries e" \
  | grep -oP '\"Execution Time\": \K[0-9.]+' | head -1)
rls_off=$(psql -At -d "$DB" -c "
  explain (analyze, format json) select jsonb_agg(to_jsonb(e)) from entries e
   where e.group_id in (select group_id from members where user_id='$UID1'::uuid)" \
  | grep -oP '\"Execution Time\": \K[0-9.]+' | head -1)
rows=$(psql -At -d "$DB" -c "select count(*) from entries e
  where e.group_id in (select group_id from members where user_id='$UID1'::uuid)")
{
  echo
  echo "## RLS siyosatlarining tezlikka ta'siri"
  echo
  echo "Ikkala qatorda ham **ayni o'sha $rows amaliyot** o'qiladi — farq"
  echo "faqat filtrning manbasida (siyosat yoki qo'lda yozilgan \`WHERE\`)."
  echo
  echo "| Qanday filtrlangan | Bajarilish vaqti |"
  echo "|---|---:|"
  echo "| RLS siyosati bilan (ilovadagidek) | **${rls_on} ms** |"
  echo "| RLS siz, bir xil \`WHERE\` bilan | ${rls_off} ms |"
  echo
  echo "RLS ni butunlay o'chirib solishtirish **xato bo'lardi**: o'shanda"
  echo "foydalanuvchi hamma guruhni ko'rar edi va o'lchov hajm farqini"
  echo "RLS narxi deb ko'rsatardi."
} >> "$MD"

{
  echo
  echo "## Postgres jarayonining xotirasi"
  echo
  echo "O'lchovdan keyin: **$(rss) MB** (hamma postgres jarayoni birga)."
} >> "$MD"

echo
echo "▸ Tayyor: $MD"
