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

## 2-qadam. MIGRATSIYA

1. Supabase ▸ **SQL Editor** ▸ New query.
2. [`schema-02-security.sql`](schema-02-security.sql) ni **to‘liq** nusxalab qo‘ying.
3. Run. Fayl bitta tranzaksiyada (`begin … commit`) — xato chiqsa
   **hech narsa o‘zgarmaydi**.

> Ilova migratsiyasiz ham, migratsiyadan keyin ham ishlaydi: `invite_link`
> va `add_member` RPC lari bo‘lmasa eski yo‘lga qaytadi. Shuning uchun
> ilovani oldin ham, keyin ham yangilash mumkin.

## 2.1-qadam. ESKI MA‘LUMOTNI KO‘RIB CHIQISH (ixtiyoriy, lekin tavsiya etiladi)

[`tools/diagnostika.sql`](tools/diagnostika.sql) ni run qiling — u
**hech narsani o‘zgartirmaydi**, faqat ko‘rsatadi: guruhlararo
nomuvofiqlik, takroriy a‘zolik, qolgan tokenlar. Natija bo‘sh bo‘lsa —
hammasi joyida. Bo‘sh bo‘lmasa, nima qilishni **o‘zingiz** hal
qilasiz; migratsiya ularga tegmaydi.

> Takroriy a‘zolik topilsa, migratsiya noyob indeksni **yaratmaydi**
> va ogohlantirish beradi (`WARNING: Takroriy a'zolik…`). Qolgan
> tuzatishlar baribir qo‘llanadi.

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
