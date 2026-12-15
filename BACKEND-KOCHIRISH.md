# Backend ko‘chirish — serverga bog‘liqlikni kamaytirish

> **Hozirgi holat o‘zgarmaydi.** Ilova Supabase Cloud (Free) da
> ishlayveradi; bu fayl — **tayyorgarlik va reja**. Production serverga
> tegilmaydi, pullik xizmat ulanmaydi, ma‘lumot o‘chirilmaydi
> (`AGENTS.md` ▸ «0.0»).

## Qisqa javob

| Savol | Javob |
|---|---|
| Server almashtirilsa, ilovaning qancha qismi o‘zgaradi? | **Bitta funksiya to‘dasi** — `BE` adapteri (~90 qator) va `config.js` |
| Ma‘lumot saqlanadimi? | Ha — `tools/backend/` zaxira/tiklash zanjiri **canonical hash** bilan tasdiqlaydi |
| Foydalanuvchi ID lari? | Saqlanadi: `auth.users` ham zaxiraga kiradi va BIRINCHI tiklanadi |
| Tekshirilganmi? | Ha, `52-backend-kochirish.mjs` butun zanjirni **mahalliy, vaqtincha** bazada yuritadi |

## 1. Adapter qatlami — `BE`

Serverga tegadigan **hamma** chaqiruv `src/index.html` dagi `BE`
obyektidan o‘tadi. Ilovaning qolgan qismi `SB` (supabase-js mijozi) ni
ko‘rmaydi; buni `tests/boot-xavfsizligi.py` har CI da tekshiradi.

| Guruh | Amallar |
|---|---|
| Ulanish | `init()`, `live()`, `configured()`, `kind()`, `url()`, `hasRpc()` |
| Hisob | `session()`, `signInAnon()`, `signIn()`, `linkEmail()`, `signOut()`, `resetPassword()`, `onAuth()` |
| Ma‘lumot | `list(jadval, select)`, `add(jadval, qator, 'row'\|'rows')`, `edit(jadval, patch, id)`, `drop(jadval, id)` |
| RPC | `rpc(nom, argumentlar)` |
| Jonli | `watch(jadvallar, cb)`, `unwatch()` |

Har bir amal **`{data, error}`** qaytaradi — PostgREST ning shakli.
Ya‘ni yangi drayver ham shu shaklni qaytarsa yetadi.

**Adapter ataylab yupqa:** u so‘rov quruvchini (`.eq()`, `.gte()` va
h.k.) tashqariga chiqarmaydi. Shuning uchun ilova qaysidir backend ning
o‘ziga xos imkoniyatiga yopishib qolmaydi.

## 2. Konfiguratsiya — `config.js`

```js
window.BIRGA_CONFIG = {
  backend: "supabase",          // yoki "supabase-selfhosted"
  apiUrl:  "https://…",         // Project URL / Kong manzili
  anonKey: "…"                  // FAQAT ochiq kalit
};
```

Eski nomlar (`supabaseUrl`, `supabaseAnonKey`) ham ishlaydi — eski
nusxadagi `config.js` bilan ilova baribir ishga tushadi.

**Maxfiy kalit bu yerda BO‘LMAYDI.** `41-xavfsizlik.mjs` har safar
repo va brauzerni tekshiradi.

## 3. Qayerga ko‘chish mumkin

| Variant | Kod o‘zgarishi | Narx | Izoh |
|---|---|---|---|
| **Supabase Cloud** (hozir) | — | Free | Bugungi holat |
| **Self-hosted Supabase** (Docker) | faqat `config.js` | server ijarasi | Auth, RLS, RPC, Realtime — hammasi o‘sha. `backend: "supabase-selfhosted"` |
| **PostgreSQL + PostgREST + GoTrue** | `config.js` + adapterning auth qismi | server ijarasi | Supabase ning o‘zi shu uchtadan yig‘ilgan; REST shakli bir xil |
| **PostgreSQL + o‘z API** | yangi drayver (`BE` ning ikkinchi nusxasi) | server ijarasi | Realtime o‘rniga davriy so‘rov bo‘ladi |

**Tavsiya:** zarurat tug‘ilsa — **self-hosted Supabase**. Sxema, RLS,
RPC va auth bir xil bo‘lgani uchun ma‘lumot «bir xil shakldan bir xil
shaklga» ko‘chadi, ilovada esa bitta satr o‘zgaradi.

> **Pullik xizmat foydalanuvchining ruxsatisiz ulanmaydi.** Bu jadval —
> imkoniyatlar ro‘yxati, qaror emas.

## 4. Ko‘chirish tartibi

```bash
# 1) ZAXIRA (faqat o'qiydi)
tools/backend/zaxira.sh "postgresql://postgres:PAROL@db.<ref>.supabase.co:5432/postgres" zaxira-2026-12-04

# 2) YANGI SERVERNI TAYYORLASH (bo'sh baza)
psql "<yangi-ulanish>" -f schema.sql
# PHASE 02 migratsiyasi qo'llangan bo'lsa, u tiklashda O'ZI qayta yuriladi

# 3) QURUQ YURISH — hech narsa yozilmaydi
tools/backend/tiklash.sh "<yangi-ulanish>" zaxira-2026-12-04

# 4) ROST TIKLASH
tools/backend/tiklash.sh "<yangi-ulanish>" zaxira-2026-12-04 --tasdiq

# 5) ILOVANI O'TKAZISH — config.js dagi apiUrl va anonKey
```

`tiklash.sh` **o‘zi tekshiradi**: tiklangandan keyin `hisob.sh` ni
yuritib, zaxiradagi hash, sonlar va UID lar bilan solishtiradi. Farq
chiqsa — ekranga chiqaradi va `exit 1` qiladi.

### Nima zaxiraga tushadi

| Fayl | Nima |
|---|---|
| `public.dump` | jadvallar, ma‘lumot, RLS siyosatlari, RPC funksiyalari |
| `public.sql` | o‘sha, lekin o‘qiladigan matn (diff uchun) |
| `auth.dump` | **foydalanuvchilar va ularning UID lari** |
| `rls-jadvallar.txt`, `rls-siyosatlar.txt` | RLS holati (bir qatorga siqilgan — solishtirish uchun) |
| `rpc-funksiyalar.txt`, `rpc-huquqlar.txt` | RPC lar va `anon`/`authenticated` EXECUTE matritsasi |
| `storage-fayllar.txt` | Storage obyektlari ro‘yxati |
| `hisob.txt` | **canonical hash, sonlar, summalar va UID lar** |

### Chek rasmlari qayerda

Hozir ular `entries.receipt` da **data-URL** bo‘lib turadi, ya‘ni
`public.dump` ichida ko‘chadi. Keyinchalik Storage ga o‘tilsa, fayllar
alohida ko‘chiriladi (`storage-fayllar.txt` ro‘yxati shuning uchun
olinadi).

## 5. Tuzoqlar — tekshirilgan va yopilgan

| Tuzoq | Nima bo‘lardi | Yechim |
|---|---|---|
| `pg_dump --no-privileges` GRANT larni ko‘chirmaydi | yangi serverda `anon`/`authenticated` **hech narsani ko‘rmaydi**, ilova «jadval yo‘q» xatosini oladi | `tools/backend/huquqlar.sql` tiklashda avtomatik qo‘llanadi, keyin `authenticated` roli bilan **haqiqiy so‘rov** sinaladi |
| Huquqlar PHASE 02 cheklovlarini bo‘shatadi | `claim_member`, `invite_link`, `add_member` yana hammaga ochilardi | `member_invites` jadvali bo‘lsa, `schema-02-security.sql` **avtomatik qayta yuritiladi** (idempotent) |
| `auth` dan keyin `public` tiklansa | FK lar uzilardi | Tartib qotirilgan: avval `auth` (UID lar), keyin `public` |
| Nishon bazada ma‘lumot bor edi | ustiga yozilib ketardi | Tiklash **avval nishonning o‘zini zaxiralaydi**, `--tasdiq` siz esa umuman yozmaydi |
| Production manzili tasodifan berildi | … | `supabase.co` manzilida qo‘shimcha «HA» tasdig‘i so‘raladi |

## 6. Nima tekshiriladi (52-test)

`tests/52-backend-kochirish.mjs` — **izolyatsiyalangan, vaqtincha**
mahalliy PostgreSQL da (production ga ulanmaydi):

1. «eski server» yaratiladi, moliyaviy ma‘lumot va uchta foydalanuvchi
   qo‘yiladi;
2. `zaxira.sh` yuritiladi — eski baza **o‘zgarmaganini** tekshiradi;
3. `tiklash.sh` **tasdiqsiz** — nishonga hech narsa yozilmagani;
4. `tiklash.sh --tasdiq` — «yangi server»ga ko‘chirish;
5. solishtirish: **canonical hash**, **UID lar**, FK bog‘lanishlari
   (amaliyot ↔ a‘zo ↔ guruh, harakat ↔ tovar), `splits` ichidagi a‘zo
   ID si, RLS siyosatlari, RPC funksiyalari;
6. yangi serverda **RLS haqiqatan ishlashi**: ega ko‘radi, begona
   ko‘rmaydi;
7. PHASE 02 migratsiyasi qo‘llangan baza uchun ham o‘sha zanjir —
   qat‘iy EXECUTE cheklovlari **bo‘shashmaydi**.

## 7. Hozircha qilinmaydi

- Self-hosted server **ko‘tarilmaydi** va pullik ijara olinmaydi;
- production `config.js` **o‘zgarmaydi**;
- Supabase Cloud dagi ma‘lumotga **tegilmaydi** (hatto o‘qish uchun ham
  zaxira skriptini foydalanuvchining o‘zi yuritadi);
- Realtime o‘rniga davriy so‘rov (polling) yo‘li **yozilmagan** — u
  faqat «o‘z API» variantida kerak bo‘ladi.
