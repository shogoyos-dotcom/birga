# AllWallet lokalizatsiya holati

Qamrov dastur lug‘ati, katalog va 01–10 paketlaridan hisoblanadi. Tekshirilgan qiymatlar qoralama hisobiga kirmaydi. PHASE 06.1F.3 da fr, bn, vi va de tillarida 30 tadan qiymat kontekst bilan solishtirildi. [Tekshiruv qaydi](reviewed-phase06.1F.3.json) manba commitini va kalit, ruscha va inglizcha manba hamda tarjimaning SHA-256 xeshini saqlaydi. Avtomatik audit mazmuniy tahrirdan alohida. Ona tili mutaxassisi tasdig‘i olinmagan. 17 yangi til QA preview’da.

<!-- localization-coverage -->
1082 noyob UI kalit · 17 yangi til · 18394 zarur qiymat · 17939 qoralama · 455 tekshirilgan · 0 yetishmaydi · 0 ochiq kalit.

| Til | Qoralama | Tekshirilgan | Shubhali | Yetishmaydi | Faol i18n | Qo‘llanma | PDF |
|---|---:|---:|---:|---:|---:|---|---|
| uz | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| ru | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| en | — | — | — | 0 | 1082 | 41 bob | Mavjud |
| hi | 1047 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| es | 1067 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| pt-BR | 1047 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| id | 1047 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| ar | 1067 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| tr | 1047 | 35 | 0 | 0 | 0 | 41 bob | Mavjud |
| fr | 1037 | 45 | 0 | 0 | 0 | 41 bob | Mavjud |
| ur | 1067 | 15 | 0 | 0 | 0 | 41 bob | Mavjud |
| bn | 1037 | 45 | 0 | 0 | 0 | 41 bob | Mavjud |
| vi | 1037 | 45 | 0 | 0 | 0 | 41 bob | Mavjud |
| de | 1037 | 45 | 0 | 0 | 0 | 41 bob | Mavjud |
| ja | 1067 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| ko | 1067 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| zh-CN | 1067 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| it | 1067 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| th | 1067 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
| fil | 1067 | 15 | 0 | 0 | 0 | Ochiq | Ochiq |
<!-- /localization-coverage -->

Jadvalni yangilash uchun `node tests/89-localization-catalog.mjs --write-status`. CI `--check-status` orqali tafovutni topadi. `--require-full` barcha 17 yangi tilning umumiy qamrovini tekshiradi.

Qolgan qo‘llanmalar rejasi [USER-GUIDE-PACKETS.md](USER-GUIDE-PACKETS.md) da.
