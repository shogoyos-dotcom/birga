# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-05 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 04 — Android Capacitor va tranzaksion saqlash** (A–K bajarildi).
Keyingisi: **PHASE 04.1 — faqat mustaqil auditdan keyin.**

| Qism | Nima | Holat |
|---|---|---|
| A | Delta sinxronning yakuniy himoyasi (7 band) | ✅ |
| B | Capacitor Android loyihasi, debug APK | ✅ |
| C | Status bar, orqaga tugmasi, safe area, ikonka, splash | ✅ |
| D | `ST` Storage Adapter (Web + SQLite), tranzaksion saqlash | ✅ |
| E | Kanonik SHA-256 konverti bilan xavfsiz ko‘chirish | ✅ |
| F | Kamera, fayl eksporti, Share, tarmoq holati | ✅ |
| G | O‘lchov 1 000 – 100 000 yozuv; O(n²) kamchilik tuzatildi | ✅ |
| H | Barqarorlik testlari; emulatorda **faqat o‘rnatish** tekshirildi | ⚠️ |
| I | Debug APK, release AAB, imzolash qo‘llanmasi | ✅ |
| J | Monetizatsiya rejasi o‘zgarmadi | ✅ |
| K | Hujjatlar, 65 ta test to‘plami, CI | ✅ |

### PHASE 04 — FINAL ANDROID VERIFICATION (qo‘shimcha)

| # | Nima | Holat |
|---|---|---|
| 1 | `484d6bb` CI: `Brauzer testlari` ✅ (push va PR), `android-debug-apk` ✅ | ✅ |
| 2 | Amal faqat **haqiqiy COMMIT** dan keyin saqlangan hisoblanadi (`«Saqlanmoqda…»` belgisi) | ✅ |
| 3 | Yozish xatosi → navbat tashlanadi, tiklanish rejimi, parallel saqlash va majburiy yopilish testlari | ✅ |
| 4 | Sessiya tokeni — shifrlangan bazada, parol **Android Keystore** da | ⚠️ qurilmada sinalmagan |
| 5 | Native biometrika (`NativeBiometric`, BiometricPrompt) | ⚠️ qurilmada sinalmagan |
| 6 | JSON fayl tanlab import; matn maydonisiz to‘g‘ridan-to‘g‘ri faylga eksport | ✅ |
| 7 | Debug APK ichida production manzili/kaliti **yo‘q** (arxivni ochib tekshirildi) | ✅ |
| 8 | Debug APK — GitHub Actions Artifact (`android-debug-apk`) + SHA-256 | ✅ |

> **Sinov APK si** — [run 47551933997](https://github.com/shogoyos-dotcom/birga/actions/runs/47551933997) ▸
> [`birga-hamyon-debug-apk`](https://github.com/shogoyos-dotcom/birga/actions/runs/47551933997/artifacts/15946510447) (16,7 MB, 14 kun).
> `sha256` = `8c0aaa7a96f9bd9575a750fc1ccc3c7b76fce5ca40c8ba23ece94ab1864c31a6`
> (APK ning o‘zi, arxiv emas).
| 9 | Qurilmada sinov yo‘riqnomasi — [`ANDROID-SINOV.md`](ANDROID-SINOV.md) | ✅ |

> **Sinov APK si bilan guruhlar, chek rasmi (kamera) va sinxron
> SINALMAYDI** — unda backend ataylab sozlanmagan. Buning uchun
> **alohida, izolyatsiyalangan Supabase loyihasi** kerak; qadamlari
> [`ANDROID-SINOV.md`](ANDROID-SINOV.md) ▸ 4a da. Production
> bazasida sinov **taqiqlangan**.

## Testlar

**65 ta to‘plam, 1 913 tekshiruv** — mahalliy yurgizishda hammasi o‘tadi
(`tests/logs/phase04/00-xulosa.txt`), CI da ham (`484d6bb`).
`3666bc8` da `15-kalkulyator-foiz.mjs` bir yurgizishda yiqilgan edi
(`#fab` bosilgan payt DOM almashdi) — oyna ochilmasa qayta
bosiladi. Mexanik qo‘riqchilar:
`tests/boot-xavfsizligi.py`, `tools/build.py --check`,
`tools/csp-hash.py --check`, `tools/build.py --dist[--debug]`.

## Ochiq ishlar (PHASE 04.1 ga)

| # | Nima | Qayerda yozilgan |
|---|---|---|
| 1 | **Native qismni qurilmada sinash**: SQLite, Keystore, biometrika, kamera, WebView (`/dev/kvm` yo‘q) | [`ANDROID-SINOV.md`](ANDROID-SINOV.md) |
| 2 | R8/minify release da — APK hajmini o‘lchash | [`ANDROID-IMZOLASH.md`](../ANDROID-IMZOLASH.md) ▸ 5 |
| 3 | `schema-03-delta.sql` — **taklif**, foydalanuvchi o‘zi run qiladi | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 4.3 |

## Doimiy cheklovlar

- Production Supabase bazasiga **tegilmaydi**, haqiqiy hisobda test yo‘q.
- `main` ga **ruxsatsiz merge yo‘q**, Google Play ga yuklash yo‘q.
- To‘lov, reklama va AI xizmatlari **faollashtirilmagan**.
- Supabase **Free** tarifida qolamiz.

## Qayerdan davom etish

[`docs/HANDOFF.md`](HANDOFF.md) — muhit, buyruqlar va tuzoqlar.
