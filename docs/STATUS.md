# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-07 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 04.3 — tasdiqlashga tayyorlangan prototiplar va tekshiruv.**
Billing tekshiruvi sessiya va Google Play javobiga bog‘langan, RTDN
autentifikatsiya va qayta urinish bilan ishlaydi. Android Billing va
debug AdMob adapterlari qo‘shildi. Miqdor, qoralama va Back oqimlari
yangilandi. Sakkiz mavzu Sozlamalardan tanlanadi. Butun ilovaga yakuniy
dizayn tatbiqi prototiplar tasdiqlangach bajariladi.

- `BILLING_ON = false`, `ADS_ON = false`, `TIERS_PENDING = true`.
- Edge Functions va SQL takliflari Git’da. Production joylash bajarilmagan.
- 69 mavjud brauzer to‘plami, yana 3 regressiya to‘plami va 4 Edge tekshiruvi.
- Haqiqiy Google Play, UMP va Xiaomi 14T Pro sinovlari **NOT VERIFIED**.
- Narx va limitlar tasdiqlanishi, izolyatsiyalangan Play Console sinovi va
  dizayn tasdig‘i ochiq.

[Dizayn tizimi](DESIGN_SYSTEM.md) · [24 skrinshot](../screenshots/phase04.3-design/README.md)
· [AdMob sozlamalari](ADMOB-SETUP.md) · [Tarix](CHANGELOG.md)
