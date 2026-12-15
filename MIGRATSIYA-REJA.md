# PHASE 02 SQL migratsiyasi — zaxira, bajarish va ortga qaytarish rejasi

> **Hech narsa avtomatik bajarilmaydi.** Bu fayl — foydalanuvchi uchun
> qadamma-qadam yo‘riqnoma. Migratsiya **production bazada ishga
> tushirilmadi** va foydalanuvchining ruxsatisiz tushirilmaydi
> (`AGENTS.md` ▸ «0.0» ning 5- va 10-bandlari).

| Fayl | Nima |
|---|---|
| [`schema-02-security.sql`](schema-02-security.sql) | migratsiyaning o‘zi — **takroran** ishga tushirish xavfsiz |
| [`schema-02-rollback-xavfsiz.sql`](schema-02-rollback-xavfsiz.sql) | **avval shuni sinang**: cheklovlarni oladi, xavfsizlikni qoldiradi |
| [`schema-02-rollback.sql`](schema-02-rollback.sql) | to‘liq qaytarish — **zaifliklarni ham qaytaradi**, oxirgi chora |
| [`tools/diagnostika.sql`](tools/diagnostika.sql) | faqat o‘qiydi: eski ma‘lumotdagi nomuvofiqliklar ro‘yxati |
| `tests/40-rls.mjs`, `tests/44-migratsiya.mjs` | hammasini **vaqtincha mahalliy bazada** tekshiradi |

## Nima o‘zgaradi

| | Oldin | Keyin |
|---|---|---|
| Taklif tokeni | `members.claim_token` — guruhdagi **hammaga** ko‘rinardi | alohida `member_invites` jadvali, **faqat egaga** |
| Token olish | qatordan o‘qilardi | `invite_link(member)` RPC, faqat ega |
| A‘zo qo‘shish | mijoz token yaratardi | `add_member(group, name)` — token **serverda** |
| Taklif | qayta-qayta ishlatsa bo‘lardi | **bir martalik**, ishlatilgach o‘chadi |
| `member_role()` | ikki qator bo‘lsa **tasodifiy** rol | **eng yuqori** rol |
| EXECUTE | `PUBLIC` **va** Supabase sukutlari bo‘yicha `anon`/`authenticated` ga ochiq edi | uchalasidan olib tashlanib, faqat kerakligi qaytariladi |
| `claim_token` ga qayta yozish | mumkin edi (eski ilova yoki API) — zaiflik qaytib kelardi | ustun huquqi **va** trigger bilan to‘silgan |
| Boshqa guruh obyektini bog‘lash | mumkin edi (`paid_by`, `splits`, `settlements`, `item_id`) | trigger rad etadi (faqat **yangi** yozuvga) |
| Takroriy a‘zolik | parallel qabul qilishda paydo bo‘lishi mumkin edi | guruh qatori qulflanadi + noyob indeks |
| Token manbasi | `gen_random_bytes` (pgcrypto — Supabase da `extensions` sxemasida, topilmasligi mumkin) | `gen_random_uuid()` × 2 — yadroda, 244 bit |
| Summa va miqdor | chegarasiz | manfiy va haddan katta qiymat yozilmaydi (`not valid` — **eski yozuvlar tekshirilmaydi**) |

**Moliyaviy ma‘lumot o‘zgarmaydi.** Migratsiya hech qanday amaliyot,
hisob-kitob, ombor harakati, guruh yoki a‘zoni o‘chirmaydi va
qiymatlarini o‘zgartirmaydi — `40-rls.mjs` migratsiyadan oldin va keyin
ID, summa va sonlarni bittama-bitta solishtiradi.

---

## 1-qadam. ZAXIRA (majburiy)

Supabase ▸ **Database ▸ Backups** da bugungi nusxa borligini tekshiring.
Qo‘shimcha, qo‘lda nusxa:

```bash
# Supabase ▸ Project Settings ▸ Database ▸ Connection string
pg_dump "postgresql://postgres:<PAROL>@db.<REF>.supabase.co:5432/postgres" \
        --schema=public --no-owner --no-privileges \
        -f birga-$(date +%F).sql
```

Faylni ochib, **hajmi 0 emasligiga** va ichida `copy public.entries`
borligiga ishonch hosil qiling.

### Migratsiyadan OLDINGI sonlarni yozib oling

```sql
select 'entries'  t, count(*), coalesce(sum(amount),0) from entries
union all select 'settlements', count(*), coalesce(sum(amount),0) from settlements
union all select 'stock_moves', count(*), coalesce(sum(qty*price),0)::bigint from stock_moves
union all select 'stock_items', count(*), 0 from stock_items
union all select 'members',     count(*), 0 from members
union all select 'groups',      count(*), 0 from groups;
```

Natijani saqlab qo‘ying — 3-qadamda aynan shu bilan solishtiriladi.

## 1.5-qadam. DIAGNOSTIKA (MAJBURIY — migratsiyadan OLDIN)

> PHASE 03.6 da bu qadam **ixtiyoriydan majburiyga** o‘tdi va 2.1 dan
> bu yerga ko‘chdi: nomuvofiqlikni migratsiyadan **keyin** bilib olish
> foyda bermaydi — noyob indeks yaratilmagan bo‘lib chiqadi va nega
> yaratilmaganini aniqlash qiyin bo‘ladi.

[`tools/diagnostika.sql`](tools/diagnostika.sql) ni SQL Editor da run
qiling. U **hech narsani o‘zgartirmaydi**, faqat ko‘rsatadi:

| Topilsa | Nima qilinadi |
|---|---|
| **Takroriy a‘zolik** (bitta odam bitta guruhda ikki marta) | migratsiya noyob indeksni **yaratmaydi** (`WARNING`). Avval qaysi qator keraksizligini **o‘zingiz** hal qilib, qo‘lda tozalang — biz o‘chirmaymiz |
| **Guruhlararo bog‘lanish** (`paid_by`, `splits`, `item_id` boshqa guruhdan) | triggerlar faqat **yangi** yozuvga tegadi, eskisi joyida qoladi. Hisobotda g‘alati raqam ko‘rsangiz sababi shu |
| **Qolgan tokenlar** | migratsiya ularni `member_invites` ga ko‘chiradi; yuborilgan havolalar ishlayveradi |
| **Manfiy yoki haddan katta summa** | `not valid` CHECK eski qatorni tekshirmaydi, lekin uni **tahrirlab bo‘lmaydi** — avval tuzatib oling |

Natija bo‘sh bo‘lsa — darhol 2-qadamga o‘tsa bo‘ladi. Natijani
**saqlab qo‘ying**: migratsiyadan keyin aynan shu so‘rov yana
yuritiladi va yangi nomuvofiqlik paydo bo‘lmaganiga ishonch hosil
qilinadi.

## 2-qadam. MIGRATSIYA

1. Supabase ▸ **SQL Editor** ▸ New query.
2. [`schema-02-security.sql`](schema-02-security.sql) ni **to‘liq** nusxalab qo‘ying.
3. Run. Fayl bitta tranzaksiyada (`begin … commit`) — xato chiqsa
   **hech narsa o‘zgarmaydi**.

> Ilova migratsiyasiz ham, migratsiyadan keyin ham ishlaydi: `invite_link`
> va `add_member` RPC lari bo‘lmasa eski yo‘lga qaytadi. Shuning uchun
> ilovani oldin ham, keyin ham yangilash mumkin.

## 2.1-qadam. DIAGNOSTIKANI QAYTA YURITISH

1.5-qadamdagi so‘rovni **yana** bajaring va natijani saqlagan nusxa
bilan solishtiring: yangi nomuvofiqlik **paydo bo‘lmasligi** shart.

## 3-qadam. TEKSHIRUV

1-qadamdagi so‘rovni **qaytadan** bajaring — sonlar va summalar
**aynan bir xil** bo‘lishi shart. Keyin:

```sql
-- tokenlar ko'chdi, members da qolmadi
select (select count(*) from member_invites) as kochgan,
       (select count(*) from members where claim_token is not null) as qolgan;  -- qolgan = 0

-- Har bir rolning HAQIQIY ruxsati
select p.proname,
       has_function_privilege('anon',          p.oid, 'execute') as anon,
       has_function_privilege('authenticated', p.oid, 'execute') as auth
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('is_member','member_role','stock_visible','invite_preview',
                     'claim_member','invite_link','add_member','new_invite_token');
-- kutilgan: is_member/member_role/stock_visible/invite_preview → t, t
--           claim_member/invite_link/add_member               → f, t
--           new_invite_token                                   → f, f

-- `claim_token` ga qayta yozib bo'lmasligi
update members set claim_token = 'sinov' where id = (select id from members limit 1);
select count(*) from members where claim_token is not null;   -- 0 bo'lishi kerak
```

Ilovada: guruh oching → a‘zo qo‘shing → taklif havolasini oling →
boshqa brauzerda shu havola bilan qo‘shiling. Uchalasi ishlasa, tayyor.

## 3.1-qadam. ILOVA ↔ SQL MOSLIGI (PHASE 03.6 da sinaldi)

Uchala kombinatsiya ham ishlaydi, ya‘ni ilovani va SQL ni **har qanday
tartibda** yangilash mumkin:

| | Natija | Nima bo‘ladi |
|---|---|---|
| **Eski ilova + yangi SQL** | ✅ ishlaydi | a‘zo baribir yaratiladi, faqat `claim_token` tozalanadi; yuborilgan eski havolalar ishlayveradi. Eski ilova yangi a‘zoga havola **yasay olmaydi** — token qatorda yo‘q, ya‘ni jim ishlamaydigan havola chiqmaydi |
| **Yangi ilova + eski SQL** | ✅ ishlaydi | `add_member` / `invite_link` yo‘q → server `42883` (`function does not exist`) qaytaradi → ilova **faqat shu xatoda** eski yo‘lga qaytadi |
| **Yangi ilova + yangi SQL** | ✅ ishlaydi | token serverda yaratiladi, `add_member` har safar to‘liq qator qaytaradi |

Tekshiradi: `tests/44-migratsiya.mjs` (server tomoni, haqiqiy
PostgreSQL da) va `tests/45-rpc-fallback.mjs` (ilova tomoni).

### Takroriy so‘rov — nima qo‘riqlaydi

| Holat | Himoya |
|---|---|
| Tugma ikki marta bosildi | ilovadagi `ADDING` qo‘riqchisi — `add_member` **bir marta** chaqiriladi |
| RPC ishladi, lekin javob **bo‘sh** qaytdi | ilova **qayta INSERT qilmaydi** (PHASE 03.6): a‘zo serverda bor bo‘lishi mumkin, ikkinchi yozuv uni ikki marta yozardi. Ro‘yxat qaytadan o‘qiladi va holat aytiladi |
| Bitta odam havolani ikki marta qabul qildi | `claim_member()` guruh qatorini **qulflaydi** + `members_one_per_user` noyob indeksi |
| Bir xil ismli ikkita a‘zo | **to‘silmaydi va to‘silmasligi kerak** — guruhda ikkita «Ali» bo‘lishi mumkin. Shuning uchun serverda «bir xil ism» cheklovi **yo‘q** |

Ya‘ni serverga qo‘shimcha «idempotency key» kerak emas: xavfli
takrorlanish faqat **bitta foydalanuvchining ikki marta a‘zo bo‘lishi**
edi, uni esa noyob indeks to‘sadi.

## 4-qadam. ORTGA QAYTARISH (kerak bo‘lsa) — IKKI BOSQICH

Biror narsa ishlamasa, **tartib bilan**:

### 4.1. Avval xavfsiz (qisman) rollback

[`schema-02-rollback-xavfsiz.sql`](schema-02-rollback-xavfsiz.sql) —
qattiq cheklovlarni oladi, **xavfsizlikni joyida qoldiradi**:

| Olib tashlanadi | QOLADI |
|---|---|
| guruhlararo tekshiruv triggerlari | tokenlar `member_invites` da |
| summa/miqdor chegaralari | `claim_token` yozib bo‘lmaydi |
| takroriy a‘zolik indeksi | EXECUTE huquqlari cheklangan |
| | `member_role()` eng yuqori rol, `claim_member()` atomar |

Ko‘pincha muammo aynan shu cheklovlarda bo‘ladi — shuning uchun
birinchi qadam shu.

### 4.2. Faqat shundan keyin — to‘liq rollback

[`schema-02-rollback.sql`](schema-02-rollback.sql).

> ⚠️ **U ZAIFLIKLARNI QAYTARADI**: taklif tokeni yana
> `members.claim_token` ga qaytadi va guruhdagi har qanday a‘zoga
> ko‘rinadi (huquq oshirish yo‘li), `member_role()` yana tasodifiy rol
> qaytarishi mumkin, `claim_member()` atomar bo‘lmay qoladi.
> Faqat eski ilovaga qaytish SHART bo‘lganda va qisqa muddatga.

Ikkala fayl ham moliyaviy ma‘lumotga tegmaydi — buni
`44-migratsiya.mjs` canonical JSON hash bilan tekshiradi.

### 4.3. Oxirgi chora

Baza butunlay buzilgan bo‘lsa — Supabase ▸ Backups dan tiklang (bu
**butun bazani** zaxira vaqtidagi holatga qaytaradi, ya‘ni oradagi
yangi yozuvlar yo‘qoladi).

### Qayta migratsiya

Rollbackdan keyin xohlagan paytda `schema-02-security.sql` ni
**qaytadan** run qilsa bo‘ladi — fayl idempotent, tokenlar yana
ko‘chadi va moliyaviy ma‘lumot o‘zgarmaydi (`44-migratsiya.mjs`
aynan shu zanjirni tekshiradi: migratsiya → qayta migratsiya →
xavfsiz rollback → to‘liq rollback → yana migratsiya).

## Eslatma: eski ustunni o‘chirish

Migratsiya `members.claim_token` ustunini **o‘chirmaydi** (faqat
bo‘shatadi va unga yozishni to‘sadi) — eski ilova ochiq turgan
telefonlar yiqilmasin. Hamma qurilmada ilova yangilangach,
xohlasangiz:

```sql
alter table members drop column claim_token;
```

Shundan keyin `schema-02-rollback.sql` ning 1-qadami ishlamaydi —
ortga qaytarish faqat zaxiradan bo‘ladi.
