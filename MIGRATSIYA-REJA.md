# PHASE 02 SQL migratsiyasi — zaxira, bajarish va ortga qaytarish rejasi

> **Hech narsa avtomatik bajarilmaydi.** Bu fayl — foydalanuvchi uchun
> qadamma-qadam yo‘riqnoma. Migratsiya **production bazada ishga
> tushirilmadi** va foydalanuvchining ruxsatisiz tushirilmaydi
> (`AGENTS.md` ▸ «0.0» ning 5- va 10-bandlari).

| Fayl | Nima |
|---|---|
| [`schema-02-security.sql`](schema-02-security.sql) | migratsiyaning o‘zi |
| [`schema-02-rollback.sql`](schema-02-rollback.sql) | ortga qaytarish |
| `tests/40-rls.mjs` | ikkala holatni **vaqtincha mahalliy bazada** tekshiradi |

## Nima o‘zgaradi

| | Oldin | Keyin |
|---|---|---|
| Taklif tokeni | `members.claim_token` — guruhdagi **hammaga** ko‘rinardi | alohida `member_invites` jadvali, **faqat egaga** |
| Token olish | qatordan o‘qilardi | `invite_link(member)` RPC, faqat ega |
| A‘zo qo‘shish | mijoz token yaratardi | `add_member(group, name)` — token **serverda** |
| Taklif | qayta-qayta ishlatsa bo‘lardi | **bir martalik**, ishlatilgach o‘chadi |
| `member_role()` | ikki qator bo‘lsa **tasodifiy** rol | **eng yuqori** rol |
| EXECUTE | `PUBLIC` ga ochiq edi | faqat `anon` / `authenticated`, kerakligicha |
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

## 3-qadam. TEKSHIRUV

1-qadamdagi so‘rovni **qaytadan** bajaring — sonlar va summalar
**aynan bir xil** bo‘lishi shart. Keyin:

```sql
-- tokenlar ko'chdi, members da qolmadi
select (select count(*) from member_invites) as kochgan,
       (select count(*) from members where claim_token is not null) as qolgan;  -- qolgan = 0

-- PUBLIC da EXECUTE qolmadi
select p.proname, array_to_string(p.proacl,' ') acl
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public'
   and p.proname in ('is_member','member_role','stock_visible',
                     'invite_preview','claim_member','invite_link','add_member');
-- hech bir qatorda `=X/` (PUBLIC) bo'lmasligi kerak
```

Ilovada: guruh oching → a‘zo qo‘shing → taklif havolasini oling →
boshqa brauzerda shu havola bilan qo‘shiling. Uchalasi ishlasa, tayyor.

## 4-qadam. ORTGA QAYTARISH (kerak bo‘lsa)

Biror narsa ishlamasa:

1. [`schema-02-rollback.sql`](schema-02-rollback.sql) ni SQL Editor da run qiling.
   U tokenlarni `members` ga qaytaradi va funksiyalarni eski holiga keltiradi.
   **Moliyaviy ma‘lumotga tegmaydi.**
2. 1-qadamdagi so‘rov bilan sonlarni yana tekshiring.
3. Agar baza butunlay buzilgan bo‘lsa — Supabase ▸ Backups dan tiklang
   (bu **butun bazani** zaxira vaqtidagi holatga qaytaradi, ya‘ni
   oradagi yangi yozuvlar yo‘qoladi; shuning uchun bu — oxirgi chora).

## Eslatma: eski ustunni o‘chirish

Migratsiya `members.claim_token` ustunini **o‘chirmaydi** (faqat
bo‘shatadi) — eski ilova ochiq turgan telefonlar yiqilmasin. Hamma
qurilmada ilova yangilangach, xohlasangiz:

```sql
alter table members drop column claim_token;
```

Shundan keyin `schema-02-rollback.sql` ning 1-qadami ishlamaydi —
ortga qaytarish faqat zaxiradan bo‘ladi.
