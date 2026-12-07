# HANDOFF — ishni davom ettirish

Yangi agent shu faylni o‘qib ishni davom ettira oladi. Oldingi
bosqichlarni boshidan tahlil qilish **shart emas**.

## 1. Avval nimani o‘qish

[`STATUS.md`](STATUS.md) (qayerdamiz, nima ochiq) →
[`TOKEN_RULES.md`](TOKEN_RULES.md) →
[`DATA_SAFETY.md`](DATA_SAFETY.md) (hammasidan ustun) →
[`ARCHITECTURE.md`](ARCHITECTURE.md) (qaysi mavzu qaysi faylda) →
vazifaga tegishli bo‘lim (`../CLAUDE.md`).

**Butun repozitoriyni tahlil qilmang**; katta faylni `grep` bilan oching.

## 2. Muhitni tiklash

```bash
# 1) ilovani yig'ish (FAQAT src/ tahrirlanadi)
python3 tools/build.py

# 2) mahalliy server
npx http-server -p 8099 -s .

# 3) testlar uchun vaqtincha PostgreSQL (production EMAS)
su postgres -c '/usr/lib/postgresql/16/bin/postgres -D /var/tmp/birga-pg -k /var/tmp -p 55432' &
export PGHOST=/var/tmp PGPORT=55432 PGUSER=postgres

# 4) testlar
cd tests && PLAYWRIGHT_PATH=/opt/node-tools/node_modules/playwright/index.mjs ./run.sh
#    bitta to'plam:  node 63-sqlite-adapter.mjs

# 5) Android (JDK 21 + SDK 35)
export JAVA_HOME=/usr/lib/jvm/java-1.21.0-openjdk-amd64 ANDROID_SDK_ROOT=/opt/android-sdk
python3 tools/build.py --dist && npx cap sync android
cd android && ./gradlew assembleDebug
```

## 3. Har o‘zgarishdan keyin MAJBURIY

```bash
python3 tools/build.py            # src/ → ildiz
python3 tests/boot-xavfsizligi.py # boot va ST qoidalari
python3 tools/csp-hash.py --check # CSP qat'iy
```

Keyin **tegishli** testlarni yurgizing. To‘liq to‘plam — yakunda yoki
o‘zgarish keng ta‘sir qilganda.

## 4. Eng tez tuzoqqa tushadigan joylar

| Tuzoq | Qoida |
|---|---|
| Diskni **parse paytida** o‘qish | Android da SQLite asinxron — `stateBoot()`/`appStart()` dan tashqarida `ST.get()` yozmang (`CLAUDE.md` ▸ 38) |
| `localStorage` ni to‘g‘ridan-to‘g‘ri ishlatish | faqat `ST` orqali — CI yiqitadi |
| Sikl ichida `idMap()` | O(n²), 10 000 yozuvda saqlash 13 s bo‘lib qolgan (▸ 37) |
| Playwright da darhol `#fab` bosish | ilova bir necha marta qayta chiziladi — tinchlanishini kutib oling (▸ 40) |
| Amalni COMMIT dan OLDIN «saqlandi» deb ko‘rsatish | Android da `ST.set()` navbatga qo‘yadi; tasdiq `ST.onCommit` dan keladi (`63` ▸ 6) |
| Yozish xatosidan keyin navbatni davom ettirish | navbat tashlanadi, ko‘zgu diskdan qayta o‘qiladi (`63` ▸ 7) |
| Delta va to‘liq sinxron uchun ikki mapper | bitta mapperdan o‘tsin (▸ 30) |
| Ekranga `tier === 'premium'` kabi shart yozish | faqat `ENT.can()` / `ENT.limit()` orqali (▸ 43) |
| Chegara bilan amalni to‘sish | limitlar TASDIQLANMAGAN: `ENT.blocked()` doim `false` (▸ 44) |
| Sinov muddatini telefon soatidan hisoblash | server vaqti + o‘tgan vaqt, manfiy bo‘lsa 0 (▸ 45) |
| Yangi RPC ni `BE.hasRpc()` siz chaqirish | `sbStart()` da xato butun autentifikatsiyani yiqitadi (▸ 46) |
| Mijozning javobiga ishonib tarif ochish | huquqni FAQAT server beradi (▸ 47) |
| Muddatni faqat `Date.now()` dan hisoblash | monoton soat + devor soatining kattarog‘i (▸ 48) |

To‘liq ro‘yxat: `CLAUDE.md` ▸ «Oldin uchragan tuzoqlar» (50 band).

## 5. Qilinmaydigan ishlar

Production bazaga tegish va haqiqiy hisobda test; mavjud ma‘lumotni
o‘chirish/o‘zgartirish/takrorlash; avtomatik moliyaviy yozuv va demo;
ruxsatsiz `main` ga merge va Play ga yuklash; pullik xizmat ulash,
to‘lov/reklama/AI ni faollashtirish; release keystore yoki parolni
repoga qo‘yish.

## 6. Android: qurilmada sinash

Sinov APK si — GitHub Actions ▸ `android-debug-apk` ▸ Artifacts.
Qadamlar, xesh va izolyatsiyalangan muhit:
[`ANDROID-SINOV.md`](ANDROID-SINOV.md). APK da backend
**sozlanmagan**, `applicationId` — `uz.birga.hamyon.debug`;
guruh/kamera/bulut sinovi uchun alohida Supabase loyihasi kerak (▸ 4a).

## 7. Tariflar, obuna va billing (PHASE 04.1 / 04.2)

«Yagona joy» qoidasi: `BE` serverga, `ST` diskka, **`ENT`**
tarifga, **`BILL`** Google Play ga tegadi.

Server sxemasi: `schema-04-obuna.sql` → `schema-04-2-billing.sql`
(**takliflar**). Xaridni tekshirish va RTDN —
`supabase/functions/` (**joylashtirilmagan**). Ekran: Sozlamalar ▸
«Tariflar va obuna» (`plans`). Testlar: `66`, `67`,
`68-billing-server`, `69-billing`. Yoqish qadamlari —
[`PLAY-BILLING-SETUP.md`](PLAY-BILLING-SETUP.md).

**HAQIQIY TO‘LOV YO‘Q** (`BILLING_ON = false`), chegaralar
**majburlanmaydi** (`TIERS_PENDING`), reklama va AI **ulanmagan**.

## 8. Keyingi vazifa

`STATUS.md` ▸ «Ochiq ishlar». **PHASE 04.3 — faqat mustaqil auditdan
keyin.**
