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

## Testlar

**65 ta to‘plam, 1 891 tekshiruv** — mahalliy yurgizishda hammasi o‘tadi
(`tests/logs/phase04/00-xulosa.txt`). Mexanik qo‘riqchilar:
`tests/boot-xavfsizligi.py`, `tools/build.py --check`,
`tools/csp-hash.py --check`, `tools/build.py --dist[--debug]`.

## Ochiq ishlar (PHASE 04.1 ga)

| # | Nima | Qayerda yozilgan |
|---|---|---|
| 1 | Native SQLite, kamera, WebView — **qurilmada** tekshirish (`/dev/kvm` kerak) | [`HISOBOT-04.md`](archive/HISOBOT-04.md) ▸ 8 |
| 2 | Eksport 100 000 yozuvda 18,7 s — matn maydonisiz, to‘g‘ridan-to‘g‘ri faylga | [`benchmark.md`](../tests/logs/phase04/benchmark.md) |
| 3 | Fayl tanlagich orqali import (hozir matn maydoniga joylash) | [`HISOBOT-04.md`](archive/HISOBOT-04.md) ▸ 6 |
| 4 | Sessiya tokenini Android Keystore bilan shifrlash | [`HISOBOT-04.md`](archive/HISOBOT-04.md) ▸ 6 |
| 5 | R8/minify release da — APK hajmini o‘lchash | [`ANDROID-IMZOLASH.md`](../ANDROID-IMZOLASH.md) ▸ 5 |
| 6 | `schema-03-delta.sql` — **taklif**, foydalanuvchi o‘zi run qiladi | [`AGENTS.md`](../AGENTS.md) ▸ 4.3 |

## Doimiy cheklovlar

- Production Supabase bazasiga **tegilmaydi**, haqiqiy hisobda test yo‘q.
- `main` ga **ruxsatsiz merge yo‘q**, Google Play ga yuklash yo‘q.
- To‘lov, reklama va AI xizmatlari **faollashtirilmagan**.
- Supabase **Free** tarifida qolamiz.

## Qayerdan davom etish

[`docs/HANDOFF.md`](HANDOFF.md) — muhit, buyruqlar va tuzoqlar.
