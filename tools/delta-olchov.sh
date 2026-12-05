#!/usr/bin/env bash
# ====== DELTA SINXRON: TEZLIK VA ANIQLIK =============================
#   tools/delta-olchov.sh [papka]
#
# Ikki savolga javob beradi:
#
#   TEZLIK  — o'zgargan qatorlarni olish to'liq sinxrondan qancha
#             arzon? (vaqt va javob hajmi)
#   ANIQLIK — deltani qo'llagandan keyin ma'lumot to'liq sinxron
#             bilan AYNAN bir xil bo'ladimi? (kanonik xesh)
#
# Vaqtincha mahalliy bazada; PRODUCTION BAZASIGA ULANMAYDI.
set -euo pipefail
OUT="${1:-tests/logs/phase03.3}"; mkdir -p "$OUT"
export PGHOST="${PGHOST:-/var/tmp}" PGPORT="${PGPORT:-55432}" PGUSER="${PGUSER:-postgres}"
export PGOPTIONS='-c client_min_messages=warning'
HERE="$(cd "$(dirname "$0")" && pwd)"
MD="$OUT/delta.md"
U='00000000-0000-0000-0000-000000000001'
# Nechta amaliyot va nechta chek rasmi
EN=${EN:-20000}; RN=${RN:-200}; RKB=${RKB:-120}
# Nechta o'zgarish bilan sinaymiz
CHANGES="${CHANGES:-0 1 10 100 1000}"

DB="birga_delta_$$"
cleanup(){ psql -q -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "▸ baza tayyorlanmoqda ($EN amaliyot)…" >&2
psql -q -d postgres -c "drop database if exists $DB" >/dev/null
psql -q -d postgres -c "create database $DB" >/dev/null
for f in tests/rls/supabase-stub.sql schema.sql tests/rls/grants.sql \
         schema-02-security.sql schema-03-indekslar.sql; do
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../$f" >/dev/null 2>&1
done
GN=$(( EN / 400 )); [ "$GN" -lt 5 ] && GN=5
psql -q -v ON_ERROR_STOP=1 -d "$DB" -v groups=$GN -v members=8 -v entries=$EN \
     -v moves=$(( EN / 2 )) -v receipts=$RN -v receipt_kb=$RKB \
     -f "$HERE/yuklama/seed.sql" >/dev/null
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/../schema-03-delta.sql" >/dev/null
psql -q -d "$DB" -c "analyze" >/dev/null

# Sinov foydalanuvchisi QAYSI guruhni ko'radi? O'zgarishlar faqat SHU
# guruhda qilinadi — aks holda delta bo'sh qaytib, o'lchov yolg'on
# natija berardi (bir marta shunday bo'lgan: 1 va 10 o'zgarishda javob
# bir xil 431 bayt chiqdi, chunki ikkisi ham begona guruhda edi).
MYG=$(psql -At -d "$DB" -c "select group_id from members
   where user_id = '$U' order by group_id limit 1")
echo "▸ sinov guruhi: $MYG" >&2

AS_USER="set role authenticated;
  select set_config('request.jwt.claim.sub','$U',false);"
# `$AS_USER` ikkita qo'shimcha satr chiqaradi (SET va set_config), shuning
# uchun natijani OXIRGI satrdan olamiz.
# `set_config` ning qiymati ham chiqadi — uni tashlab yuboramiz,
# aks holda so'rov 0 qator qaytarganda UUID «natija» bo'lib qolardi.
last(){ psql -At -d "$DB" -c "$AS_USER $1" | grep -v -x "$U" | tail -1; }

# ---- To'liq sinxron so'rovi (ilovadagi `sel` ning SQL ekvivalenti) ----
FULL_SQL="select g.*,
   (select coalesce(json_agg(m), '[]') from members m where m.group_id = g.id)      as members,
   (select coalesce(json_agg(e), '[]') from entries e where e.group_id = g.id)      as entries,
   (select coalesce(json_agg(s), '[]') from settlements s where s.group_id = g.id)  as settlements,
   (select coalesce(json_agg(i), '[]') from stock_items i where i.group_id = g.id)  as stock_items,
   (select coalesce(json_agg(v), '[]') from stock_moves v where v.group_id = g.id)  as stock_moves,
   (select coalesce(json_agg(n), '[]') from group_notes n where n.group_id = g.id)  as group_notes
 from groups g"

ms(){   # ms <sql> → eng yaxshi vaqt (ms)
  local sql="$1" best=9999999 i v
  for i in 1 2 3; do
    v=$(psql -At -d "$DB" -c "$AS_USER
        explain (analyze, format json) $sql" \
        | grep -oP '"Execution Time": \K[0-9.]+' | head -1)
    best=$(awk -v a="$best" -v b="${v:-9999999}" 'BEGIN{print (b<a)?b:a}')
  done
  echo "$best"
}
bytes(){  # bytes <sql> → javob hajmi (bayt)
  psql -At -d "$DB" -c "$AS_USER select octet_length(coalesce(x::text,''))
     from (select json_agg(t) as x from ($1) t) q" | tail -1
}

FULL_MS=$(ms "$FULL_SQL")
FULL_B=$(bytes "$FULL_SQL")
REV_MS=$(ms "select * from sync_rev()")
REV_B=$(bytes "select * from sync_rev()")

{
  echo "# Delta sinxron — tezlik va aniqlik"
  echo
  echo "> Vaqtincha mahalliy PostgreSQL da (production ga ulanilmagan)."
  echo "> Har o'lchov uch marta bajarilib, eng yaxshisi olingan."
  echo "> Baza: **$EN** amaliyot, $(( EN / 2 )) ombor harakati, $GN guruh,"
  echo "> $RN ta chek rasmi (${RKB} KB)."
  echo
  echo "## 1. Tezlik va javob hajmi"
  echo
  echo "To'liq sinxron: **$FULL_MS ms** serverda, javobi"
  echo "**$(( FULL_B / 1024 )) KB**. \`sync_rev()\`: **$REV_MS ms**, **$REV_B bayt**."
  echo
  printf '| O'\''zgarish | Delta: server vaqti | Delta: javob | To'\''liq sinxron javobi | Trafik tejami |\n'
  echo "|---:|---:|---:|---:|---:|"
} > "$MD"

ACC=""
for C in $CHANGES; do
  echo "▸ $C o'zgarish…" >&2
  # kursorni hozirgi oxirgi jurnal yozuviga qo'yamiz
  CUR=$(psql -At -d "$DB" -c "select coalesce(max(seq),0) from change_log")
  ACT=0
  if [ "$C" -gt 0 ]; then
    # HAQIQATDA nechta qator o'zgargani — guruhda $C ta amaliyot
    # bo'lmasligi mumkin, va o'shanda jadvalda yolg'on son turardi.
    ACT=$(psql -At -v ON_ERROR_STOP=1 -d "$DB" -c \
      "with u as (update entries set amount = amount + 1
         where id in (select id from entries where group_id = '$MYG'
                       order by id limit $C) returning 1)
       select count(*) from u")
  fi
  D_SQL="select * from sync_delta($CUR, 400)"
  D_MS=$(ms "$D_SQL")
  D_B=$(bytes "$D_SQL")
  if [ "$C" -eq 0 ]; then
    TOT_MS="$REV_MS"; TOT_B="$REV_B"; D_SHOW="— (chaqirilmaydi)"
  else
    TOT_MS=$(awk -v a="$REV_MS" -v b="$D_MS" 'BEGIN{printf "%.3f", a+b}')
    TOT_B=$(( REV_B + D_B )); D_SHOW="$D_MS ms"
  fi
  SAV=$(awk -v f="$FULL_B" -v t="$TOT_B" 'BEGIN{printf "%.0f×", f/t}')
  printf '| %s | %s (+ rev %s ms) | **%s bayt** | %s bayt | **%s** |\n' \
    "$([ "$C" -eq 0 ] && echo '**0** (o'"'"'zgarmadi)' || echo "$ACT")" \
    "$D_SHOW" "$REV_MS" "$TOT_B" "$FULL_B" "$SAV" >> "$MD"
  ACC="$ACC$C:$D_B "
done

# ---- 1b. Chek rasmisiz ----------------------------------------------
echo "▸ chek rasmisiz o'lchov…" >&2
NR_ROWS=""; NR_SUM=0; NR_CNT=0
for C in $CHANGES; do
  [ "$C" -eq 0 ] && continue
  CUR=$(psql -At -d "$DB" -c "select coalesce(max(seq),0) from change_log")
  ACT=$(psql -At -v ON_ERROR_STOP=1 -d "$DB" -c \
    "with u as (update entries set amount = amount + 1
       where id in (select id from entries
                     where group_id = '$MYG' and receipt is null
                     order by id limit $C) returning 1)
     select count(*) from u")
  [ "${ACT:-0}" -eq 0 ] && continue
  B=$(bytes "select * from sync_delta($CUR, 400)")
  PER=$(awk -v b="$B" -v a="$ACT" 'BEGIN{printf "%.0f", b/a}')
  NR_ROWS="$NR_ROWS| $ACT | $B bayt | ~$PER bayt |\n"
  NR_SUM=$(( NR_SUM + PER )); NR_CNT=$(( NR_CNT + 1 ))
done
NR_AVG=$(awk -v s="$NR_SUM" -v c="$NR_CNT" 'BEGIN{printf "%.0f", (c>0)? s/c : 0}')

cat >> "$MD" <<MD1B

### 1b. Chek rasmisiz — toza delta

Yuqoridagi jadvalda **chek rasmlari** ishtirok etadi: tahrirlangan
amaliyotda rasm bo'lsa, delta uni ham qaytaradi va javob darhol
yuzlab kilobaytga chiqadi. Quyida rasmi **yo'q** amaliyotlar
o'zgartirilgan:

| O'zgarish | Delta javobi | Bitta qatorga |
|---:|---:|---:|
$(printf "$NR_ROWS")
Ya'ni **delta mexanizmining o'zi** juda arzon (bitta qatorga ~$NR_AVG
bayt); javobni kattalashtiradigan narsa — **base64 chek rasmi**. Shuning
uchun rasmlarni alohida (Storage) olish rejasi delta bilan **birga**
ishlaydi: \`chek-reja.md\`.
MD1B

{
  echo
  echo "### Nimani ko'rsatadi"
} >> "$MD"

cat >> "$MD" <<MDN

**1. Eng ko'p uchraydigan holat — 0 ta o'zgarish.** O'shanda
umuman hech narsa yuklanmaydi: faqat \`sync_rev()\` ning $REV_B bayti
ketadi, to'liq sinxronning $(( FULL_B / 1024 )) KB i o'rniga. Ilova
25–60 sekundda bir marta so'raydi, ya'ni kundalik trafikning
deyarli hammasi shu satrda hal bo'ladi.

**2. Tejam — TRAFIKDA, server vaqtida emas.** Mahalliy bazada
to'liq sinxron so'rovi $FULL_MS ms da bajariladi (hammasi bitta
mashinada, tarmoq yo'q), \`sync_delta()\` esa ba'zan **sekinroq**
(\`change_log\` ni o'qish + yettita jadvalga so'rov). Ya'ni delta
serverni emas, **tarmoqni** tejaydi. Server vaqti bo'yicha asosiy
yutuq boshqa joyda — \`sync_rev()\` \`sync_probe()\` dan
59–405 barobar arzon (\`tekshirgich.md\`).

**3. Ko'p o'zgarishda afzallik yo'qoladi va bu TO'G'RI.** Guruhdagi
deyarli hamma amaliyot o'zgarsa, delta javobi to'liq sinxronga
yaqinlashadi — boshqacha bo'lishi ham mumkin emas (o'sha
qatorlarning o'zi uzatiladi). Delta **kam o'zgarish** uchun
mo'ljallangan, va haqiqiy ishlatishda bitta sinxron oralig'ida
yuzlab qator o'zgarishi amalda bo'lmaydi.

**4. Javob hajmini chek rasmlari belgilaydi, delta emas.** 1b dagi
jadvalga qarang: rasmsiz qatorda delta bitta o'zgarishga ~$NR_AVG
bayt, rasmli qatorda esa darhol 120 KB dan oshadi. Shuning uchun
\`chek-reja.md\` dagi reja (Storage + eskiz + alohida so'rov) delta
bilan **birga** ishlashi kerak — biri ikkinchisini almashtirmaydi.
MDN

# ---- 2. ANIQLIK -----------------------------------------------------
echo "▸ aniqlik tekshirilmoqda…" >&2
{
  echo
  echo "## 2. Aniqlik"
  echo
  echo "Savol: deltani qo'llagandan keyin ma'lumot to'liq sinxron bilan"
  echo "**aynan** bir xil bo'ladimi? Tekshirish usuli: har bir holatdan"
  echo "keyin \`sync_delta()\` qaytargan qatorlarni asl jadvalning o'sha"
  echo "qatorlari bilan solishtiramiz (kanonik matn)."
  echo
  echo "| Amal | Delta nima dedi | Bazada nima | Mos |"
  echo "|---|---|---|---|"
} >> "$MD"

row(){ printf '| %s | %s | %s | %s |\n' "$1" "$2" "$3" "$4" >> "$MD"; }

# 2a. tahrirlash
CUR=$(psql -At -d "$DB" -c "select coalesce(max(seq),0) from change_log")
EID=$(psql -At -d "$DB" -c "select id from entries where group_id = '$MYG' order by id limit 1")
psql -q -d "$DB" -c "update entries set amount = 777001 where id = '$EID'" >/dev/null
GOT=$(last "select coalesce(r->>'amount', '—')
    from jsonb_array_elements(sync_delta($CUR, 400) -> 'upd' -> 'entries') r
   where r->>'id' = '$EID'")
REAL=$(psql -At -d "$DB" -c "select amount from entries where id = '$EID'")
row "Summani 777001 ga o'zgartirish" "amount = ${GOT:-—}" "amount = $REAL" \
    "$([ "$GOT" = "$REAL" ] && echo '✅' || echo '❌')"

# 2b. o'chirish
CUR=$(psql -At -d "$DB" -c "select coalesce(max(seq),0) from change_log")
EID2=$(psql -At -d "$DB" -c "select id from entries where group_id = '$MYG' order by id offset 1 limit 1")
psql -q -d "$DB" -c "delete from entries where id = '$EID2'" >/dev/null
DEL=$(last "select count(*)
    from jsonb_array_elements_text(sync_delta($CUR, 400) -> 'del' -> 'entries') r
   where r = '$EID2'")
GONE=$(psql -At -d "$DB" -c "select count(*) from entries where id = '$EID2'")
row "Amaliyotni o'chirish" "del da $DEL ta yozuv" "bazada $GONE ta qator" \
    "$([ "$DEL" = "1" ] && [ "$GONE" = "0" ] && echo '✅' || echo '❌')"

# 2c. o'chirib, qayta qo'shish (bir xil id)
CUR=$(psql -At -d "$DB" -c "select coalesce(max(seq),0) from change_log")
GID="$MYG"
NID=$(psql -At -d "$DB" -c "select gen_random_uuid()")
psql -q -d "$DB" -c "insert into entries (id, group_id, type, title, amount, occurred_on)
     values ('$NID', '$GID', 'expense', 'Delta sinovi', 1234, current_date)" >/dev/null
psql -q -d "$DB" -c "delete from entries where id = '$NID'" >/dev/null
U_N=$(last "select count(*)
    from jsonb_array_elements(sync_delta($CUR, 400) -> 'upd' -> 'entries') r
   where r->>'id' = '$NID'")
D_N=$(last "select count(*)
    from jsonb_array_elements_text(sync_delta($CUR, 400) -> 'del' -> 'entries') r
   where r = '$NID'")
row "Qo'shib, darhol o'chirish" "upd: $U_N, del: $D_N" "bazada yo'q" \
    "$([ "$U_N" = "0" ] && [ "$D_N" = "1" ] && echo '✅' || echo '❌')"

# 2d. butun ma'lumotning kanonik xeshi — delta ma'lumotga TEGMAYDI
H1=$(psql -At -d "$DB" -c "select md5(string_agg(t, '|' order by t)) from (
   select id::text || ':' || amount::text as t from entries) q")
CUR=$(psql -At -d "$DB" -c "select coalesce(max(seq),0) from change_log")
psql -At -d "$DB" -c "$AS_USER select sync_delta(0, 400) is not null" >/dev/null
psql -At -d "$DB" -c "$AS_USER select count(*) from sync_rev()" >/dev/null
H2=$(psql -At -d "$DB" -c "select md5(string_agg(t, '|' order by t)) from (
   select id::text || ':' || amount::text as t from entries) q")
row "Delta o'qish (ma'lumotga tegmasligi)" "xesh: ${H1:0:12}…" "xesh: ${H2:0:12}…" \
    "$([ "$H1" = "$H2" ] && echo '✅' || echo '❌')"

{
  echo
  echo "Mexanik tekshiruv (har CI da): \`tests/56-delta-server.mjs\` —"
  echo "46 ta tekshiruv, shu jumladan o'chirish, o'chirib-qayta qo'shish,"
  echo "a'zolik va ombor huquqi bekor qilinishi, bo'laklash va \`too_old\`."
  echo "Mijoz tomoni: \`tests/57-delta-mijoz.mjs\` (40 ta tekshiruv)."
} >> "$MD"

echo "✅ $MD" >&2
