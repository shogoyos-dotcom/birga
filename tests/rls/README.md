# RLS testini mahalliy ishga tushirish

`40-rls.mjs` Supabase **siyosatlarini** (RLS) haqiqiy Postgres da
tekshiradi: ega, tahrirlovchi, ko‘ruvchi, ombor ruxsati, a‘zo bo‘lmagan
odam, anonim va guruhdan chiqarilgan foydalanuvchi.

> **Production bazaga hech qachon ulanmang.** Test har safar o‘ziga
> vaqtincha baza yaratadi va oxirida o‘chiradi.

## CI da

`.github/workflows/tests.yml` da `services: postgres:16` bor —
test o‘zi ulanadi (`PGHOST=127.0.0.1 PGPORT=5432`).

## Mahalliy mashinada

```bash
# 1. vaqtincha klaster
D=/var/tmp/birga-pg
sudo -u postgres /usr/lib/postgresql/16/bin/initdb -D $D -A trust -U postgres
sudo -u postgres /usr/lib/postgresql/16/bin/pg_ctl -D $D \
     -o "-p 55432 -k /var/tmp -c listen_addresses=" -l /var/tmp/birga-pg.log start

# 2. test (standart manzil aynan shu)
cd tests && node 40-rls.mjs
```

Postgres topilmasa test **o‘tkazib yuboriladi** (`exit 0`) va shuni
yozadi — shuning uchun u boshqa muhitlarni to‘smaydi.

## Nimasi bor

| Fayl | Nima |
|---|---|
| `supabase-stub.sql` | `auth.users`, `auth.uid()`, `anon`/`authenticated` rollari, realtime publication — Supabase muhitining eng kichik taqlidi |
| `grants.sql` | Supabase dagidek: jadvallarga to‘liq huquq beriladi, himoya FAQAT RLS ga qoladi |

`auth.uid()` `request.jwt.claim.sub` sozlamasidan o‘qiydi, ya‘ni test
`set role authenticated` + `set_config(...)` bilan istalgan odam
nomidan so‘rov yuboradi — aynan PostgREST qilganidek.

## Backend ko‘chirish testi ham shu bazadan foydalanadi

`52-backend-kochirish.mjs` xuddi shu vaqtincha klasterda ikkita baza
yaratadi («eski server» va «yangi server»), `tools/backend/zaxira.sh`
va `tiklash.sh` ni yuritadi va oxirida ikkalasini ham o‘chiradi.
