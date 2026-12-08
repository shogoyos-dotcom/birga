# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-08 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 04.3F — premium dizayn va billing lifecycle.**
Sakkiz mavzu asl vizual namunalar asosida takomillashtirildi.
Dashboard, chap-o‘ng navbatdagi olti bo‘lim va markaziy qo‘shish,
Prihod/Rasxod, Sozlamalar va qolgan ekranlar umumiy shisha yuzalaridan
foydalanadi. Mavzu katalogi Sozlamalarda.

Google Play token almashishida `linkedPurchaseToken` zanjiri va
Play so‘rovi boshlangan tartib hisobga olinadi. PostgreSQL bir hisobdagi
o‘zgarishlarni ketma-ket qo‘llaydi. SQL va Edge Functions taklif sifatida
Git’da. Production bazasiga qo‘llanmagan.

- `BILLING_ON = false`, `ADS_ON = false`, `TIERS_PENDING = true`.
- 72 regressiya to‘plami va 5 Edge tekshiruvi.
- Haqiqiy Google Play, UMP va Xiaomi 14T Pro sinovlari **NOT VERIFIED**.

[Asl maketlar](design-references/README.md) · [Dizayn tizimi](DESIGN_SYSTEM.md)
· [Skrinshotlar](../screenshots/phase04.3F/README.md) · [Tarix](CHANGELOG.md)
