# ARCHITECTURE — qatlamlar va qaysi mavzu qaysi faylda

Bu hujjat — **xarita**. Har mavzuning batafsil tavsifi bitta joyda
(«yagona asosiy manba» ustunida), bu yerda takrorlanmaydi.

## Qatlamlar

```
          ┌─────────────────────────────────────────┐
  EKRAN   │ viewXxx() → render() → #screen          │
          │ bitta global `click` tinglovchisi       │
          └──────────────┬──────────────────────────┘
                         │
  HOLAT   ┌──────────────┴──────────────────────────┐
          │ `state` (xotirada) · save() · commit()  │
          └──────┬───────────────────────┬──────────┘
                 │                       │
  DISK    ┌──────┴───────┐       SERVER ┌┴─────────────────┐
          │  `ST`        │              │  `BE`            │
          │ Web: LS      │              │ Supabase / PG    │
          │ Android:     │              │ RLS + RPC        │
          │   SQLite     │              │ delta: change_log│
          └──────────────┘              └──────────────────┘
```

**Ikki adapter — ikki yagona kirish nuqtasi.** Ilovaning qolgan qismi
`localStorage` ni ham, `SB` (supabase-js) ni ham **ko‘rmaydi**;
`tests/boot-xavfsizligi.py` buni har CI da tekshiradi.

## Mavzu → manba

| Mavzu | Yagona asosiy manba |
|---|---|
| Ma‘lumot daxlsizligi (12 qoida, qo‘riqchilar) | [`DATA_SAFETY.md`](DATA_SAFETY.md) |
| Kontekstni tejash | [`TOKEN_RULES.md`](TOKEN_RULES.md) |
| Hozirgi holat, ochiq ishlar | [`STATUS.md`](STATUS.md) |
| Ishni davom ettirish, muhit, buyruqlar | [`HANDOFF.md`](HANDOFF.md) |
| Bosqichlar tarixi | [`CHANGELOG.md`](CHANGELOG.md) |
| Batafsil ish qoidalari | [`AGENT_RULES.md`](AGENT_RULES.md) |
| Qurilmada sinov | [`ANDROID-SINOV.md`](ANDROID-SINOV.md) |
| Bosqich hisobotlari | [`archive/`](archive/README.md) |
| Monetizatsiya, tariflar, AI | [`MONETIZATION.md`](MONETIZATION.md) |
| **`ST` Storage Adapter**, boot gate, tranzaksiya | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 4.5 |
| **Zaxira konverti**, kanonik SHA-256 | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 4.6 |
| **`BE` Backend Adapter** | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Backend adapter» |
| Delta sinxron (jurnal, kursor, reviziya) | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 4.3 |
| Sinxronni tejash (`sync_probe`) | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 4.2 |
| Parallel yozish (muhr, Web Locks) | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Parallel yozish» |
| Service worker, kesh, yarim yangilanish | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Service worker» |
| Xavfsizlik (XSS, CSP, SRI, RLS, RPC) | [`AGENT_RULES.md`](AGENT_RULES.md) ▸ 7.1 |
| Pul oqimi — uchta alohida o‘lchov | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Pul oqimi» |
| FIFO, ombor, turkumlar | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Ombor hisobi» |
| Guruhda pulni bo‘lish (besh rejim) | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Guruhda pulni bo‘lish» |
| Hisobotlar, grafiklar, davrlar | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Hisobotlar ekrani» |
| Android: versiyalar, build, debug/release | [`../ANDROID-VERSIYALAR.md`](../ANDROID-VERSIYALAR.md) |
| Android: imzolash, chiqarish, o‘lchamlar | [`../ANDROID-IMZOLASH.md`](../ANDROID-IMZOLASH.md) |
| Android: SQLite ga to‘liq o‘tish rejasi | [`../ANDROID-CAPACITOR-REJA.md`](../ANDROID-CAPACITOR-REJA.md) |
| PWA → Android ma‘lumot ko‘chirish | [`../MIGRATSIYA-ANDROID.md`](../MIGRATSIYA-ANDROID.md) |
| Backend ko‘chirish (Cloud → self-hosted) | [`../BACKEND-MIGRATION.md`](../BACKEND-MIGRATION.md) |
| Test qoidalari va konvensiyalari | [`../tests/README.md`](../tests/README.md) |
| Oldin uchragan tuzoqlar (42 band) | [`../CLAUDE.md`](../CLAUDE.md) ▸ «Oldin uchragan tuzoqlar» |

## Fayllar tuzilishi

| Fayl | Nima |
|---|---|
| `src/index.html` | **MANBA** — HTML + CSS + JS bitta faylda |
| `src/sw.js` | service worker manbasi |
| `tools/build.py` | `src/` → ildiz (PWA) va `dist/` (Android) |
| `index.html`, `app.<hash>.js/.css`, `sw.js` | **yig‘ilgan** — qo‘lda tahrirlanmaydi |
| `config.js` / `config.debug.js` | backend sozlamasi / sinov build i (sozlanmagan) |
| `capacitor.config.json`, `android/` | Android qobig‘i |
| `schema*.sql` | Supabase jadvallari va **takliflar** (avtomatik ishlamaydi) |
| `tests/` | 65 ta brauzer to‘plami + `boot-xavfsizligi.py` |
