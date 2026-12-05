#!/usr/bin/env bash
# ============ BIRGA HAMYON — ZAXIRADAN TIKLASH ========================
#   tools/backend/tiklash.sh "<ulanish-satri>" <zaxira-papkasi> [--tasdiq]
#
# ⚠️ YOZADI. Shuning uchun:
#   • `--tasdiq` bo'lmasa HECH NARSA yozmaydi, faqat nima bo'lishini
#     ko'rsatadi (quruq yurish);
#   • MAVJUD ma'lumot ustiga yozishdan oldin bazaning O'ZINI
#     zaxiralashni talab qiladi;
#   • PRODUCTION manzilini payqasa — qo'shimcha tasdiq so'raydi.
#
# Tartib muhim: avval `auth` (UID lar), keyin `public` (ular UID ga
# bog'langan).
set -euo pipefail

DB="${1:?Birinchi argument — ulanish satri}"
SRC="${2:?Ikkinchi argument — zaxira papkasi}"
GO="${3:-}"

[ -f "$SRC/public.dump" ] || { echo "✗ $SRC/public.dump topilmadi"; exit 1; }

echo "▸ Manba : $SRC"
echo "▸ Nishon: ${DB%%\?*}"
echo

if [ "$GO" != "--tasdiq" ]; then
  echo "QURUQ YURISH — hech narsa yozilmadi."
  echo "Bajariladigan ishlar:"
  [ -f "$SRC/auth.dump" ] && echo "  1. auth sxemasi tiklanadi (foydalanuvchilar, UID lar)"
  echo "  2. public sxemasi tiklanadi (jadvallar, RLS, RPC)"
  echo "  3. hisob.sh yuritilib, zaxiradagi hash bilan solishtiriladi"
  echo
  echo "Rost bajarish uchun oxiriga --tasdiq qo'shing."
  exit 0
fi

case "$DB" in
  *supabase.co*)
    echo "⚠️  Bu PRODUCTION Supabase manziliga o'xshaydi."
    read -r -p "Rostdan davom etasizmi? 'HA' deb yozing: " a
    [ "$a" = "HA" ] || { echo "to'xtatildi"; exit 1; }
    ;;
esac

# 0) Nishon bazaning o'zini zaxiralaymiz — ustiga yozishdan OLDIN
PRE="$SRC/nishon-oldingi-$(date +%F-%H%M)"
echo "▸ Nishon bazaning zaxirasi: $PRE"
mkdir -p "$PRE"
pg_dump "$DB" --schema=public --no-owner --no-privileges \
        --format=custom --file="$PRE/public.dump" || \
  echo "  (nishon bo'sh ko'rinadi — zaxira olinmadi)"

# 1) AUTH — UID lar saqlanishi uchun BIRINCHI
if [ -f "$SRC/auth.dump" ]; then
  echo "▸ auth sxemasi…"
  pg_restore --dbname="$DB" --no-owner --no-privileges \
             --data-only --disable-triggers "$SRC/auth.dump" || \
    echo "  ⚠ auth to'liq tiklanmadi — qo'lda tekshiring"
fi

# 2) PUBLIC — jadvallar, RLS, RPC
#
# `pg_restore` BENIGN xatolarda ham nolga teng bo'lmagan kod qaytaradi.
# Eng tipik holat: zaxira YANGI `pg_dump` bilan olingan (masalan 17),
# tiklanadigan server esa ESKIROQ (16) — o'shanda dump ichidagi
# `SET transaction_timeout = 0` «unrecognized configuration parameter»
# beradi. Ma'lumotga aloqasi yo'q: pg_restore o'zi «errors ignored»
# deb davom etadi. Shuning uchun chiqish kodining o'zi hukm emas —
# haqiqiy hukm pastdagi NAZORAT SUMMASI (hisob.sh) solishtiruvida.
# Boshqa xatolar esa yashirilmaydi: ular ro'yxat bo'lib chiqariladi.
echo "▸ public sxemasi…"
RLOG="$(mktemp)"
set +e
pg_restore --dbname="$DB" --no-owner --no-privileges --clean --if-exists \
           "$SRC/public.dump" 2>"$RLOG"
RRC=$?
set -e
# Versiya farqidan kelib chiqqan zararsiz satrlarni chiqarib tashlaymiz
OTHER="$(grep -v 'unrecognized configuration parameter' "$RLOG" \
          | grep -v 'errors ignored on restore' \
          | grep -E 'error|ERROR' || true)"
if [ -n "$OTHER" ]; then
  echo "  ⚠ pg_restore xatolari:"
  echo "$OTHER" | sed 's/^/    /'
fi
if [ "$RRC" -ne 0 ] && [ -z "$OTHER" ]; then
  echo "  (pg_restore $RRC qaytardi, lekin faqat versiya farqidan"
  echo "   kelgan zararsiz \`SET\` xatolari — davom etamiz)"
fi
rm -f "$RLOG"

# 2.1) ROL HUQUQLARI. `pg_dump --no-privileges` ularni ko'chirmaydi,
#      ya'ni tiklangan bazada `anon`/`authenticated` hech narsani
#      ko'rmaydi va ilova «jadval yo'q» xatosini oladi.
echo "▸ rol huquqlari…"
psql "$DB" -q -f "$(dirname "$0")/huquqlar.sql"

# 2.1b) XAVFSIZLIK MIGRATSIYASI QO'LLANGAN BO'LSA — QAYTA YURITAMIZ.
#       `huquqlar.sql` hamma funksiyaga EXECUTE beradi (Supabase
#       sukutlari shunday), ya'ni PHASE 02 dagi qat'iy cheklovlar
#       bo'shashib qolardi. `member_invites` jadvali bor bo'lsa, demak
#       manba baza migratsiyadan o'tgan — fayl idempotent, qayta
#       yuritiladi va cheklovlar joyiga qaytadi.
MIG="$(dirname "$0")/../../schema-02-security.sql"
if [ -f "$MIG" ] && [ "$(psql "$DB" -At -c "select count(*) from pg_tables where schemaname='public' and tablename='member_invites'")" = "1" ]; then
  echo "▸ xavfsizlik migratsiyasi qayta yuritilmoqda (qat'iy huquqlar)…"
  psql "$DB" -q -v ON_ERROR_STOP=1 -f "$MIG"
fi

# 2.2) ILOVA ROLI HAQIQATAN O'QIY OLADIMI (RLS siyosati bilan birga)
echo "▸ ilova roli tekshiruvi…"
if psql "$DB" -At -c "set role authenticated; select 1 from groups limit 1" >/dev/null 2>&1; then
  echo "  ✅ «authenticated» roli jadvallarni ko'ra oladi"
else
  echo "  ✗ «authenticated» roli jadvallarga yeta olmadi — huquqlarni tekshiring"
  exit 1
fi

# 3) SOLISHTIRISH — hash va sonlar
echo "▸ Tekshiruv:"
bash "$(dirname "$0")/hisob.sh" "$DB" > /tmp/hisob-keyin.txt
if diff -u "$SRC/hisob.txt" /tmp/hisob-keyin.txt > /tmp/hisob-farq.txt; then
  echo "  ✅ Hash, sonlar va UID lar AYNAN bir xil."
else
  echo "  ✗ FARQ BOR — pastda:"
  cat /tmp/hisob-farq.txt
  echo
  echo "  Nishon bazaning oldingi holati: $PRE"
  exit 1
fi
