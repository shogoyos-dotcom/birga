# STATUS — Birga Hamyon

**Oxirgi yangilanish:** 2026-12-08 · **Shox:** `claude/phase-01-dashboard-hisobotlar` ·
**PR:** [#47](https://github.com/shogoyos-dotcom/birga/pull/47) · **Main ga birlashtirilmagan**

## Hozirgi bosqich

**PHASE 04.5 — Smart Check.**
Guruh chek rasmini qurilmada o‘qiydi. Qatorlar tahrirlanadi va
qatnashchilar qo‘lda tasdiqlanadi. Ikki xizmat haqi usuli, chegirma,
soliq va bir necha to‘lovchi hisoblanadi. Yakuniy saqlash bitta
atomar INSERT orqali.

Admin hisobotida faol to‘langan obuna verified, state va paid_until
bilan tekshiriladi. Tarif davri joriy token bilan bog‘lanadi. Faol
sinov va amaldagi pullik obuna bir-biridan ajratiladi.

- `SMART_CHECK_AI_ON=false`, `BILLING_ON=false`, `ADS_ON=false`, `TIERS_PENDING=true`.
- 77 regressiya to‘plami va 5 Edge testi.
- Jismoniy Android kamera, real chek korpusi va jonli Admin MFA **NOT VERIFIED**.

[Smart Check sozlash](SMART-CHECK-SETUP.md) · [Skrinshotlar](../screenshots/phase04.5/README.md)
