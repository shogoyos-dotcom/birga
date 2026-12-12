# AllWallet lokalizatsiya holati

Qamrov dastur lug‘ati, katalog va 01–10 qoralama paketlaridan hisoblanadi. Tekshirilgan qiymatlar qoralama hisobiga kirmaydi. PHASE 06.1F.2 da hi, pt-BR, id va tr tillarida 20 tadan moliyaviy va xavfsizlik atamasi mazmunan tahrir qilindi. Qolgan 17 til QA namunasida ko‘rinadi. Avtomatik auditda shubhali qiymat 0 bo‘lishi to‘liq semantik tahrir yakunlanganini bildirmaydi.

<!-- localization-coverage -->
1081 noyob UI kalit · 17 yangi til · 18377 zarur qiymat · 18042 qoralama · 335 tekshirilgan · 0 yetishmaydi · 0 ochiq kalit.

| Til | Qoralama | Tekshirilgan | Shubhali | Yetishmaydi | Faol i18n | Qo‘llanma | PDF |
|---|---:|---:|---:|---:|---:|---|---|
| uz | — | — | — | 0 | 1081 | 41 bob | Mavjud |
| ru | — | — | — | 0 | 1081 | 41 bob | Mavjud |
| en | — | — | — | 0 | 1081 | 41 bob | Mavjud |
| hi | 1046 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| es | 1066 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| pt-BR | 1046 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| id | 1046 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| ar | 1066 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| tr | 1046 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| fr | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| ur | 1066 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| bn | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| vi | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| de | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| ja | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| ko | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| zh-CN | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| it | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| th | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| fil | 1066 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
<!-- /localization-coverage -->

Jadvalni yangilash uchun `node tests/89-localization-catalog.mjs --write-status`. CI `--check-status` orqali tafovutni topadi. `--require-full` barcha 17 yangi tilning umumiy qamrovini tekshiradi.

Qolgan qo‘llanmalar rejasi [USER-GUIDE-PACKETS.md](USER-GUIDE-PACKETS.md) da.
