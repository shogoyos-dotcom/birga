# BACKEND-MIGRATION — serverni almashtirish qo‘llanmasi

> **Production serverga tegilmaydi.** Bu hujjatdagi hamma qadam avval
> **vaqtincha, izolyatsiyalangan** bazada bajariladi va
> `tests/52-backend-kochirish.mjs` bilan tekshiriladi. Jonli serverni
> almashtirish — **foydalanuvchining alohida qarori**.
>
> Umumiy ko‘rinish va adapter haqida: [`BACKEND-KOCHIRISH.md`](BACKEND-KOCHIRISH.md).
> Bu fayl esa **batafsil ish tartibi**: nima ko‘chadi, nima ko‘chmaydi,
> qanday solishtiriladi va qanday qaytariladi.

---

## 0. Qoidalar (buzilmaydi)

| № | Qoida |
|---|---|
| 1 | Ko‘chirish **nusxa olish**, ko‘chirib tashlash emas: eski server **joyida qoladi** |
| 2 | Foydalanuvchi **ID raqamlari** (`auth.users.id`) o‘zgarmaydi |
| 3 | Moliyaviy yozuvlar va bog‘lanishlar (`group_id`, `paid_by`, `item_id`, `txId`) saqlanadi |
| 4 | Yangi serverga **namunaviy ma‘lumot qo‘shilmaydi** |
| 5 | Tiklashdan keyin **nazorat summasi** solishtiriladi — mos kelmasa o‘tkazish TO‘XTATILADI |
| 6 | Qaytish yo‘li **har bosqichda** ochiq (§7) |

---

## 1. Nima ko‘chadi, nima ko‘chmaydi

| Nima | Ko‘chadimi | Qanday |
|---|---|---|
| `public` jadvallari (groups, members, entries, settlements, stock_items, stock_moves, group_notes, member_invites) | ✅ | `pg_dump --schema=public --format=custom` |
| Ketma-ketliklar (sequence) va standart qiymatlar | ✅ | dump ichida |
| **Birlamchi va tashqi kalitlar, cheklovlar** | ✅ | dump ichida |
| **Indekslar** | ✅ | dump ichida (+ `schema-03-indekslar.sql` qo‘llangan bo‘lsa qayta yuritiladi) |
| **Triggerlar** | ✅ | dump ichida. PHASE 02.1 ning uchta `claim_token` triggeri shu yerda |
| **RLS siyosatlari** | ✅ | dump ichida; qo‘shimcha ravishda matni **alohida solishtiriladi** (`rls-siyosatlar.txt`) |
| **RPC funksiyalari** (`is_member`, `member_role`, `stock_visible`, `invite_preview`, `claim_member`, `invite_link`, `add_member`, `new_invite_token`, `my_groups`, `my_stock_groups`, `sync_probe`) | ✅ | dump ichida; EXECUTE huquqlari **alohida qo‘llanadi** (§3) |
| `auth.users` — **ID, email, telefon, metadata** | ✅ | `pg_dump --schema=auth` |
| **Parol xeshlari** (`auth.users.encrypted_password`) | ✅ | §2 — eng nozik joy |
| **Identities** (`auth.identities` — anonim va email provayderlari) | ✅ | auth dump ichida |
| **Sessiyalar** (`auth.sessions`, `auth.refresh_tokens`) | ❌ **ataylab** | §2.3 |
| **Storage fayllari** (chek rasmlari Storage da bo‘lsa) | ⚠️ qo‘lda | §4 |
| Chek rasmlari **base64** holida (hozirgi holat) | ✅ | `entries.receipt` ustunida, ya‘ni jadval bilan birga |
| **Realtime publication** (`supabase_realtime`) | ⚠️ qayta yaratiladi | `schema.sql` ni qo‘llashda |
| Supabase loyihasining sozlamalari (SMTP, provayderlar, limitlar) | ❌ | qo‘lda, Dashboard da |
| **Service role kaliti** | ❌ | yangi serverda yangi kalit; **frontendga tushmaydi** |

---

## 2. Hisoblar — eng nozik qism

### 2.1 ID va parol xeshlari

Foydalanuvchi ID si (`auth.users.id`) **hamma joyda ishlatiladi**:
`members.user_id`, `entries.created_by`, `stock_moves.updated_by`,
`groups.created_by`. Shuning uchun ID **o‘zgarishi mumkin emas** —
`pg_dump --schema=auth` ularni **asl qiymati bilan** ko‘chiradi.

Parol **ochiq holda saqlanmaydi**: `auth.users.encrypted_password` da
bcrypt xeshi turadi. Xesh ko‘chsa, odam **eski parolini** ishlatadi
va hech kimdan yangi parol so‘ralmaydi.

```bash
# Tekshiruv: xesh ko'chdimi va shakli to'g'rimi
psql "$YANGI" -At -c "
  select count(*) filter (where encrypted_password is not null),
         count(*) filter (where encrypted_password like '\$2%')
    from auth.users"
```

Ikkala son **eski serverdagi bilan bir xil** bo‘lishi shart. Mos
kelmasa — o‘tkazish **to‘xtatiladi**.

> ⚠️ Xesh — maxfiy ma‘lumot. Zaxira fayllari **shifrlangan diskda**
> turadi, hech qayerga yuborilmaydi va ko‘chirish tugagach o‘chiriladi.

### 2.2 Anonim hisoblar

Ilova **anonim kirish** bilan boshlanadi (`is_anonymous = true`).
Bunday hisobda parol yo‘q, lekin **ID bor** va guruhlar shu ID ga
bog‘langan. Ular ham `auth.users` bilan birga ko‘chadi — aks holda
odam ilovani ochganda **butunlay yangi** anonim hisob olardi va
guruhlari ko‘rinmay qolardi.

```bash
psql "$YANGI" -At -c "select count(*) from auth.users where is_anonymous"
```

### 2.3 Sessiyalar — ATAYLAB ko‘chmaydi

`auth.sessions` va `auth.refresh_tokens` **ko‘chirilmaydi**. Sabablari:

1. Access token **JWT secret** bilan imzolangan. Yangi serverda secret
   boshqa, ya‘ni eski token baribir **yaroqsiz**;
2. Refresh tokenni ko‘chirish «bir marta ishlaydigan» qoidani buzadi
   va tokenlarni **qayta ishlatish** xavfini keltiradi;
3. Sessiya ko‘chmasa — eng yomoni, odam **bir marta qayta kiradi**.
   Ma‘lumot esa joyida.

**Shuning uchun ilovada shunday qilingan:** `hasStoredSession()` eski
tokenni ko‘rsa yangi anonim hisob **ochmaydi**, `retrySession()` esa
qayta urinib ko‘radi. Ya‘ni «sessiya yo‘qoldi» holati ma‘lumot
yo‘qolishiga **aylanmaydi**.

Foydalanuvchiga nima deyiladi:

> «Server almashdi. Emailingiz va parolingiz **o‘zgarmagan** — bir
> marta qayta kirishingiz kerak. Guruhlar, amaliyotlar va ombor
> joyida.»

Agar odam faqat **anonim** hisobda bo‘lsa va emailga bog‘lamagan
bo‘lsa, u yangi serverga **kira olmaydi** (anonim hisobning paroli
yo‘q). Shuning uchun ko‘chirishdan **oldin** ilovada eslatma
ko‘rsatiladi: «Hisobingizni emailga bog‘lang» — aks holda guruhlar
faqat eski serverda qoladi. **Bu majburiy qadam** va `MIGRATSIYA-REJA.md`
dagi tartibga kiradi.

---

## 3. Huquqlar — `pg_dump` tashlab ketadigan joy

`pg_dump --no-privileges` GRANT larni **chiqarmaydi**. Supabase esa
himoyani RLS ga topshirib, jadvallarga `anon`/`authenticated` uchun
to‘liq huquq beradi. Natijada tiklangan bazada ilova
«relation does not exist» xatosini olardi — bu **sinalgan tuzoq**
(`BACKEND-KOCHIRISH.md` ▸ 5).

Shuning uchun `tools/backend/tiklash.sh`:

1. `tools/backend/huquqlar.sql` ni qo‘llaydi (Supabase ning huquq
   modeli);
2. `member_invites` jadvali bo‘lsa — `schema-02-security.sql` ni
   **qayta yuritadi**, chunki 1-qadam PHASE 02 ning `revoke` larini
   bo‘shashtiradi;
3. `authenticated` roli **haqiqatan o‘qiy oladimi** — so‘rov bilan
   tekshiradi;
4. `anon` ning `claim_member` / `invite_link` / `add_member` /
   `new_invite_token` ga EXECUTE huquqi **yo‘qligini** tekshiradi.

`schema-03-indekslar.sql` qo‘llangan bo‘lsa, uni ham **oxirida** qayta
yuritish kerak (u idempotent):

```bash
psql "$YANGI" -f schema-03-indekslar.sql
```

---

## 4. Chek rasmlari

**Hozir** rasmlar `entries.receipt` ustunida **base64** bo‘lib turadi,
ya‘ni jadval dumpi bilan **birga ko‘chadi** — qo‘shimcha ish yo‘q.

Kelajakda rasmlar Storage ga ajratilsa (`ROADMAP.md` ▸ 5), ular
**alohida** ko‘chiriladi:

```bash
# Ro'yxat zaxirada bor (faqat ma'lumot, fayllarning o'zi emas)
cat zaxira/storage-fayllar.txt
# Fayllarni ko'chirish — Supabase CLI yoki S3 mos keluvchi vosita bilan
```

**Qoida:** mavjud rasmlar **avtomatik ko‘chirilmaydi va o‘chirilmaydi**
(`AGENTS.md` ▸ 1-qoida). Ilova ikkala shaklni ham o‘qiydi:
`safeImgSrc()` `data:image/...` ni ham, `https://...` ni ham qabul
qiladi.

---

## 5. Nazorat summasi — «hammasi ko‘chdimi?»

`tools/backend/hisob.sh` ikkala serverda ham bir xil narsani
hisoblaydi:

* har jadvalning **qator soni**;
* moliyaviy ustunlarning **yig‘indisi** (`entries.amount`,
  `settlements.amount`, `stock_moves.qty`, `stock_moves.price`);
* **kanonik MD5** — `jsonb_build_object` bilan yig‘ilgan, ustun
  tartibidan va ichki shakldan mustaqil nazorat summasi;
* `auth.users` dagi **UID ro‘yxati**.

```bash
tools/backend/hisob.sh "$ESKI"  > /tmp/eski.txt
tools/backend/hisob.sh "$YANGI" > /tmp/yangi.txt
diff /tmp/eski.txt /tmp/yangi.txt && echo "MOS KELDI"
```

`tiklash.sh` buni **o‘zi** qiladi va farq bo‘lsa `exit 1` beradi.
**Farq bo‘lsa ilova o‘tkazilmaydi.**

Nega kanonik xesh kerak: `pg_dump`/`pg_restore` qator **tartibini**
saqlamaydi va `md5(row::text)` ustun tartibiga, sana formatiga va
sessiya sozlamasiga bog‘liq. `jsonb_build_object` esa kalitlarni
tartiblab beradi va natija **ikkala serverda bir xil** chiqadi.

---

## 6. O‘tkazish tartibi (cutover)

Ketma-ketlik **ataylab shunday**: ilova eng oxirida o‘tadi, ya‘ni
yangi server **tayyor va tekshirilgan** bo‘lgandan keyin.

| № | Qadam | Qaytish mumkinmi |
|---|---|---|
| 1 | Foydalanuvchilarga eslatma: **hisobni emailga bog‘lash** (§2.3) | — |
| 2 | `tools/backend/zaxira.sh "$ESKI"` — **faqat o‘qiydi** | ha |
| 3 | Yangi serverni tayyorlash: bo‘sh baza, `schema.sql`, `schema-02-security.sql` | ha |
| 4 | `tools/backend/tiklash.sh` **`--tasdiq` SIZ** — quruq yurish | ha |
| 5 | `tools/backend/tiklash.sh --tasdiq "$YANGI"` — rost tiklash | ha (yangi baza tashlanadi) |
| 6 | Nazorat summasi (§5) — **mos kelmasa TO‘XTATILADI** | ha |
| 7 | `schema-03-indekslar.sql` (ixtiyoriy, tezlik uchun) | ha (`schema-03-rollback.sql`) |
| 8 | Supabase Dashboard: **Anonymous** va **Email** provayderlari yoqiladi, «Confirm email» o‘chiriladi | ha |
| 9 | **Yozishni to‘xtatish oynasi**: eski serverda 10–15 daqiqa yozish bo‘lmasligi kerak (ilovani «faqat o‘qish» rejimida ushlab turish yoki foydalanuvchilarga aytish) | ha |
| 10 | **Oxirgi orttirma zaxira**: 2-qadamdan keyin yozilgan yozuvlar uchun `zaxira.sh` qayta yuritiladi va 5–6 qadamlar takrorlanadi | ha |
| 11 | `config.js` da `apiUrl` va `anonKey` **yangi serverga** o‘zgartiriladi | **ha** — eski qiymatni qaytarish kifoya |
| 12 | `python3 tools/build.py` va joylash | ha |
| 13 | Tekshirish: kirish, guruhlar, ombor, hisobotlar, `sync_probe()` | — |
| 14 | Eski server **kamida 30 kun** o‘chirilmaydi | — |

**9–10-qadam nega kerak:** zaxira olingandan keyin eski serverga
yozilgan yozuv yangi serverga **tushmaydi**. Yozishni to‘xtatish
oynasi bo‘lmasa, o‘sha yozuvlar yo‘qoladi — bu 3-qoidani buzadi.

---

## 7. Qaytish (rollback)

| Qachon | Nima qilinadi |
|---|---|
| 5-qadamdan oldin | hech narsa: eski server tegilmagan |
| 5–10 qadamlar orasida | yangi bazani tashlab, qaytadan tiklash |
| 11-qadamdan keyin (ilova o‘tdi, muammo chiqdi) | `config.js` ni **eski qiymatga** qaytarish, `build.py`, joylash. Ilova yana eski serverga ulanadi |
| Yangi serverda yozilgan yozuvlar bormi | ha — ularni eski serverga **qo‘lda** ko‘chirish kerak. Shuning uchun 13-qadamda tekshiruv **tezda** qilinadi |
| `schema-03-indekslar.sql` ni qaytarish | `schema-03-rollback.sql` (ruxsatlarga ta‘sir qilmaydi) |
| PHASE 02 migratsiyasini qaytarish | `schema-02-rollback-xavfsiz.sql` (avval shu), so‘ngra `schema-02-rollback.sql` |

**Eng muhim:** 11-qadam — bitta faylning ikki qatori. Shuning uchun
ko‘chirishning «qaytib bo‘lmaydigan nuqtasi» yo‘q, faqat «yangi
serverda yozilgan yozuvlar» muammosi bor — u ham 13-qadamni tez
bajarish bilan kichkina bo‘ladi.

---

## 8. Izolyatsiyalangan muhitda tekshirish

`tests/52-backend-kochirish.mjs` butun zanjirni **har CI da**
yuritadi:

1. vaqtincha «eski» baza yaratiladi, `schema.sql` +
   `schema-02-security.sql` qo‘llanadi, sun‘iy ma‘lumot quyiladi;
2. `zaxira.sh` bilan zaxira olinadi;
3. vaqtincha «yangi» bazaga `tiklash.sh` bilan tiklanadi;
4. solishtiriladi: qator soni, moliyaviy yig‘indilar, **kanonik xesh**,
   UID ro‘yxati, RLS siyosatlari matni, RPC ro‘yxati va huquqlari;
5. `authenticated` roli haqiqatan o‘qiy oladimi;
6. `anon` ning maxfiy RPC larga huquqi **yo‘qligi**.

`tests/53-indeks-taklifi.mjs` esa `schema-03-indekslar.sql` ruxsatlarni
**o‘zgartirmaganini** isbotlaydi (101 ta tekshiruvdan iborat matritsa
oldin/keyin/qaytargandan keyin bir xil).

**Production bazaga ikkala test ham ULANMAYDI** — har safar yangi,
vaqtincha baza.

---

## 9. Hozircha qilinmaydi

- jonli serverni **almashtirish** (bu — foydalanuvchining qarori);
- Storage fayllarini ko‘chirish avtomatikasi (rasmlar hali base64 da);
- ikki serverni **bir vaqtda** ishlatish (ikki tomonlama sinxron) —
  moliyaviy ma‘lumotda konflikt xavfi juda katta;
- sessiyalarni ko‘chirish (§2.3 — ataylab).
