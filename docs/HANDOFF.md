# HANDOFF — ishni davom ettirish

Yangi agent shu faylni o‘qib ishni davom ettira oladi. Oldingi
bosqichlarni boshidan tahlil qilish **shart emas**.

## 1. Avval nimani o‘qish

| Tartib | Fayl | Nima uchun |
|---|---|---|
| 1 | [`STATUS.md`](STATUS.md) | qayerdamiz, nima ochiq |
| 2 | [`TOKEN_RULES.md`](TOKEN_RULES.md) | kontekstni tejash qoidalari |
| 3 | [`DATA_SAFETY.md`](DATA_SAFETY.md) | ma‘lumot daxlsizligi — hammasidan ustun |
| 4 | [`ARCHITECTURE.md`](ARCHITECTURE.md) | qaysi mavzu qaysi faylda |
| 5 | vazifaga tegishli bo‘lim (`../CLAUDE.md`) | faqat kerakli qism |

**Butun repozitoriyni tahlil qilmang.** Katta fayllarni to‘liq
o‘qimang — `grep` bilan kerakli funksiyani toping.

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
| `main` ni shoxga `-X ours` bilan qo‘shish | `-s ours` ishlating (▸ 8) |
| Amalni COMMIT dan OLDIN «saqlandi» deb ko‘rsatish | Android da `ST.set()` navbatga qo‘yadi; tasdiq `ST.onCommit` dan keladi (`63` ▸ 6) |
| Yozish xatosidan keyin navbatni davom ettirish | navbat tashlanadi, ko‘zgu diskdan qayta o‘qiladi (`63` ▸ 7) |
| Delta va to‘liq sinxron uchun ikki mapper | bitta mapperdan o‘tsin (▸ 30) |

To‘liq ro‘yxat: `CLAUDE.md` ▸ «Oldin uchragan tuzoqlar» (42 band).

## 5. Qilinmaydigan ishlar

- Production Supabase bazasiga tegish, haqiqiy hisobda test.
- Mavjud ma‘lumotni o‘chirish, o‘zgartirish yoki takrorlash.
- Avtomatik moliyaviy yozuv yaratish, demo ma‘lumot yuklash.
- Ruxsatsiz `main` ga merge, Google Play ga yuklash.
- Pullik xizmat ulash, to‘lov/reklama/AI ni faollashtirish.
- Release keystore yoki parolni repoga qo‘yish.

## 6. Android: qurilmada sinash

Sinov APK si — [run 47551933997](https://github.com/shogoyos-dotcom/birga/actions/runs/47551933997/artifacts/15946510447)
(`birga-hamyon-debug-apk`, ichida `.sha256`;
`8c0aaa7a96f9bd9575a750fc1ccc3c7b76fce5ca40c8ba23ece94ab1864c31a6`). Qadamlar:
[`ANDROID-SINOV.md`](ANDROID-SINOV.md). APK da backend **sozlanmagan**,
`applicationId` — `uz.birga.hamyon.debug`.
Guruh, kamera va sinxron sinovi uchun **alohida izolyatsiyalangan
Supabase loyihasi** kerak (▸ 4a) — production bazasiga tegilmaydi.

## 7. Keyingi vazifa

`STATUS.md` ▸ «Ochiq ishlar». **PHASE 04.1 — faqat mustaqil auditdan
keyin.**
