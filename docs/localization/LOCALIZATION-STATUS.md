# AllWallet lokalizatsiya holati

## PHASE 06.1G · 20 ta QA interfeys tili

Sozlamalar → Til endi 20 tilda haqiqiy interfeysni almashtiradi. Ommaviy tanlov UZ, RU, EN. Tarjima namunasi alohida. [Ko‘rsatmalar va inson tekshiruvi ro‘yxati](QA-06.1G.md).

Asosiy katalog, 01–10 paketlar va ustuvor moliyaviy lug‘atga [160 kalit](ui-g.json) qo‘shildi. [2 720 ta yangi xesh](reviewed-phase06.1G.json) AI tahririga tegishli. Ona tili mutaxassislari hali tasdiqlamagan. Joriy jadval 89-test orqali yangilanadi. Quyidagi F bo‘limlari o‘sha paytdagi nashrlar tarixidir.

## PHASE 06.1F.10 · HI, PT-BR, ID va TR

[520 manbasi](https://github.com/shogoyos-dotcom/birga/commit/1e54efa711ddadb07d12f9f415633575691d59f0) va [F.10 qaydlari](reviewed-phase06.1F.10.json). Har til uchun avvalgi 9 xesh saqlandi. Qolgan 1 038 qoralama va 35 eski qayd o‘zbekcha kalit, RU/EN juftligi, amaldagi vazifa va moliyaviy lug‘atga solishtirildi. Eski qaydlar 15 ta lug‘at qiymati va F.2 dagi 20 ta matndan iborat. Asosiy katalog, paketlar va lug‘at ustuvorligidan so‘ng ekranga chiqadigan matnlar 520 bilan solishtirildi.

| Til | Tekshirildi | Tuzatildi | Saqlandi | Eski → xeshli | Shundan tuzatildi |
|---|---:|---:|---:|---:|---:|
| hi | 1073 | 816 | 257 | 35 | 3 |
| pt-BR | 1073 | 841 | 232 | 35 | 3 |
| id | 1073 | 857 | 216 | 35 | 4 |
| tr | 1073 | 864 | 209 | 35 | 0 |
| Jami | 4292 | 3378 | 914 | 140 | 10 |

- AI tahririda hindcha rasmni qirqish, indonezcha o‘ng tomon, portugalcha yangilash va pauzadan qaytish, turkcha saqlamasdan chiqish, to‘lov yo‘nalishi, ovozli tasdiq va ombor atamalari tuzatildi. Avvalgi «एक दिन के लिए टालें» va «स्टॉक में बची मात्रा जाँचें।» saqlandi. Tarixiy umumiy natija matnida RU/EN izohi boshqa mazmunda bo‘lgani sababli o‘zbekcha formula va FIFO saqlandi.
- [89-test](../../tests/89-localization-catalog.mjs) har tilda 0 qoralama, 0 eski, 0 bo‘sh qiymat va barcha manba kalitlarining xeshini talab qiladi. F.9 dagi 60 va F.10 dagi 140 o‘tish alohida hisoblanadi. [88-test](../../tests/88-user-guide-browser.mjs) ekranda chiqqan matnni manba juftligi bilan xeshlaydi. [Dalillar](../../screenshots/phase06.1F.10/).
- Bu QA kataloglari uchun mazmuniy AI tahriri va avtomatik tekshiruv. Ona tili mutaxassislari tasdig‘i olinmagan. Yangi 17 tilni barcha ilova oqimlariga ulash, to‘liq RTL va qurilma sinovlari ochiq.

## PHASE 06.1F.9 · FR, BN, VI va DE

[519 manbasi](https://github.com/shogoyos-dotcom/birga/commit/2566a91923f8f1490fa65d9f58d87085ab9856e5) va [F.9 qaydi](reviewed-phase06.1F.9.json). Har tilda manba va ko‘rsatiladigan matn bilan mos 38 ta avvalgi xesh saqlandi. Qolgan 1 029 qoralama va 15 eski qayd o‘zbekcha kalit, RU/EN matnlari, amal va moliyaviy lug‘at bilan mazmunan solishtirildi. Eski qaydlar tekshirilganlar ichiga kiradi. AI tahriri bajarildi. Ona tili mutaxassisi tasdig‘i olinmagan.

| Til | Tekshirildi | Tuzatildi | O‘zgarmadi | Shundan eski qayddan xeshga |
|---|---:|---:|---:|---:|
| fr | 1044 | 855 | 189 | 15 |
| bn | 1044 | 880 | 164 | 15 |
| vi | 1044 | 837 | 207 | 15 |
| de | 1044 | 826 | 218 | 15 |
| Jami | 4176 | 3398 | 778 | 60 |

- Yangilash «Réfrigérer» → «Actualiser», ovozli yozuv «Pâques» → «Pause», «Résumé» → «Reprendre». Bengalchada bildirishnoma va reklama farqlandi. Mart «biển» → «thg 3», dastlabki hisobot «Vorbeugung» → «Vorläufiges Ergebnis».
- Pul tushumi va tovar kirimi, qarzning ikki yo‘nalishi, to‘lovchi va oluvchi, tovar qaytishi va pul qaytarilishi, qoralamani tekshirib saqlash va tasdiqlanmagan so‘rovni takrorlash farqlandi. Eski umumiy natija kalitida RU/EN izohi boshqa mazmunda. O‘zbekcha formula, FIFO va amal belgilari saqlandi.
- [89-test](../../tests/89-localization-catalog.mjs) manba va yakuniy matn xeshi, oylar, raqamlar, maxsus belgilar va 60 ta eski qaydning bir marta hisoblanishini tekshiradi. [88-test](../../tests/88-user-guide-browser.mjs) xeshni ekranga chiqqan matndan hisoblaydi. [Dalillar](../../screenshots/phase06.1F.9/) QA namunasi va oflayn qo‘llanmaga tegishli. 17 til ommaviy tanlovga qo‘shilmadi.
- F.9 dan keyin HI, PT-BR, ID va TR qoldi. F.10 da ushbu paket yakunlandi.

## PHASE 06.1F.8 · JA, KO va zh-CN

[Manba 9a91234](https://github.com/shogoyos-dotcom/birga/commit/9a912340df0530a3ade4713d5599b8d13c674d80) katalogidan har tilda avval tekshirilgan 758 qiymat ajratildi. Ularning xeshlari saqlandi. [F.8 qaydi](reviewed-phase06.1F.8.json) qolgan matnlarni ekran vazifasi, o‘zbekcha kalit, RU/EN matnlari va moliyaviy lug‘at bilan solishtiradi. AI tahriri, ona tili mutaxassisi tasdig‘i olinmagan.

| Til | Ko‘rib chiqildi | Tuzatildi | O‘zgarmadi |
|---|---:|---:|---:|
| ja | 324 | 241 | 83 |
| ko | 324 | 256 | 68 |
| zh-CN | 324 | 252 | 72 |
| Jami | 972 | 749 | 223 |

- Chek rasmini kesish, o‘ng tomon, oylar, natijaning dastlabki holati va ovozli yozuvdagi pauza, davom ettirish, oxirgi o‘zgarishni qaytarish hamda noaniq ism xabarlari qayta ko‘rildi. Umumiy natija formulasida o‘zbekcha manbaning FIFO va amal belgilari saqlandi.
- [89-test](../../tests/89-localization-catalog.mjs) yakuniy katalogni, [88-test](../../tests/88-user-guide-browser.mjs) DOM matni va manba bilan bog‘langan xeshlarni tekshiradi. Han belgilari CJK yozuvining bir qismidir. [320 px va 150% matn](../../screenshots/phase06.1F.8/) sinovi namuna va qo‘llanmani qamraydi. Yangi tillar faqat QA rejimida.

## PHASE 06.1F.7 · IT, TH va FIL

[Manba ee42f95](https://github.com/shogoyos-dotcom/birga/commit/ee42f95d3da9d33075826bbcc362c7eed3e1aca0) dagi kalitlardan oldingi xeshli to‘plamlar ayirildi. Har tilda avvalgi 831 xesh saqlandi. [F.7 qaydlari](reviewed-phase06.1F.7.json) qolgan to‘qqiz mavzuni qamraydi. AI yordamida o‘zbekcha kalit, ruscha va inglizcha matn, ekrandagi vazifa va moliyaviy lug‘at solishtirildi. Ona tili mutaxassisi tasdig‘i olinmagan.

| Til | Tuzatildi | O‘zgarishsiz qoldi | Misol |
|---|---:|---:|---|
| IT | 184 | 67 | Yangilash — Rifresco → Aggiorna. Zametkalar — Notizie → Note. |
| TH | 180 | 71 | Qolish — อื่น ๆ → อยู่ในแอปต่อ. Yangilash — การทําความสะอาด → รีเฟรช. |
| FIL | 242 | 9 | Yangilash — Mga Refrigerator → I-refresh. Rasm tanlash — Pumili ng larawang hindi lalampas sa 20 MB. |

Yangilash buyrug‘i bilan uning bajarilayotgan holati, guruh taklifi bilan a’zo bo‘lish, ovoz yozish bilan qoralamani saqlash, chiqishni bekor qilish bilan tahrirni tashlash ajratildi. Oy qisqartmalari, Android (Chrome), App va Link kabi mos yozuvlar faqat aniq til va kalit uchun xesh bilan tekshiriladi.

Avtomatik auditda [89-test](../../tests/89-localization-catalog.mjs) kalitlarning yagona kontekstga tegishliligini, yakuniy qiymat va manba xeshini hamda maxsus belgilarni tekshiradi. [88-test](../../tests/88-user-guide-browser.mjs) barcha xeshli paketlarni o‘qib, asl DOM matnlarini solishtiradi. [Namuna va qo‘llanma sinovlari](../../screenshots/phase06.1F.7/) faqat QA rejimida.

## PHASE 06.1F.6 · Tekshiruv manbalari

- [ES, AR, UR va obuna matnlari](reviewed-phase06.1F.6.json) ilova konteksti va [moliyaviy lug‘at](finance-glossary.json) bilan AI yordamida solishtirildi. Uch tilning barcha kalitlari, jumladan eski qaydlari qayta ko‘rildi. Ona tili mutaxassisi tasdig‘i olinmagan. 17 tilning barchasi faqat sinov namunalari sifatida ochiladi.
- Boshqa tillarda faqat obuna sinovi, tugmalar, qolgan kunlar va foydalanilgan muddatga tegishli so‘zlar tekshirildi. Oldingi xeshli qiymatlar takroran yozilmadi. “Sinov katalogi” alohida kontekst. Ispancha Plan, Total, No, Manual va oy qisqartmalari kabi tabiiy mosliklar kalit va xesh bilan himoyalangan.
- [F.6](reviewed-phase06.1F.6.json) va [F.3](reviewed-phase06.1F.3.json), [F.4](reviewed-phase06.1F.4.json), [F.5](reviewed-phase06.1F.5.json) qaydlarida SHA-256 uchun UTF-8 dagi bo‘shliqsiz JSON massivi ishlatiladi — `[uzKalit, ruManba, enManba, ko‘rsatiladiganTarjima]`. Katalog, paket, lug‘at va maxsus tuzatmalar shu tartibda qo‘llanadi. [89-test](../../tests/89-localization-catalog.mjs) manba yoki yakuniy matn o‘zgarsa to‘xtaydi. [88-test](../../tests/88-user-guide-browser.mjs) xeshni DOM dagi matndan tekshiradi. Mazmunan qayta ko‘rmasdan xesh yangilanmaydi.
- [Eski moliyaviy lug‘at](reviewed-finance.json) va [F.2](reviewed-phase06.1F.2.json) dagi qaydlar yangi xeshli hisob bilan kesishsa, avtomatik ravishda eski ustundan chiqariladi. [Avtomatik audit](../../tests/localization-quality.mjs) aniqlagan ochiq belgilar “Shubhali” ustunida. Bu test mazmuniy yoki mutaxassis tasdig‘ini bermaydi.
- [RTL sinovi](../../tests/106-rtl-preview.mjs) arab va urdu namunalari hamda mahalliy qo‘llanmalarni qamraydi. To‘liq ilova oqimlari faqat faol tillarda mavjud. Qo‘llanma va PDF ustunlari boblar soni va fayl mavjudligini bildiradi. [Mazmun va ko‘rinish tekshiruvlari](USER-GUIDE-PACKETS.md).

### Ekran bo‘yicha tekshiruv

| Kontekst | Ajratilgan ma’nolar |
|---|---|
| Guruh balansi va hisob-kitob | «Sizga qaytariladi» — olinadigan, «Siz qaytarasiz» — beriladigan summa. Chekdagi to‘lovchi va tushumni qabul qiluvchi boshqa-boshqa rollar. |
| Ombor, guruh kassasi va FIFO | Kirim va chiqim pul oqimida daromad va xarajat, omborda tovar kirishi va chiqishi. Tovar qaytarish, harakatni teskari yozish va haqiqiy pulni qaytarish ajratildi. |
| AI Business va hisobot | Tushumdan FIFO tannarxi ayiriladi. Yalpi foydadan belgilangan operatsion xarajatlar ayirilsa taxminiy sof foyda chiqadi. Miqdor, birlik narxi va jami alohida. |
| Tarif va xavfsizlik | Bepul sinov, to‘lov kutilishi, avtomatik uzaytirishni bekor qilish, pul qaytarilishi va huquq bekor bo‘lishi ajratildi. PIN, biometrika, guruh huquqlari, zaxira, tiklash hamda DELETE buyrug‘i tekshirildi. |

<!-- localization-coverage -->
1242 noyob UI kalit · 17 yangi til · 21114 zarur qiymat · 0 qoralama · 21114 xeshli · 0 eski qayd · 0 yetishmaydi · 0 ochiq kalit.

| Til | Qoralama | Xeshli | Eski qayd | Shubhali | Yetishmaydi | QA interfeysi | Qo‘llanma | PDF |
|---|---:|---:|---:|---:|---:|---:|---|---|
| uz | — | — | — | — | 0 | 1242 | 41 bob | Mavjud |
| ru | — | — | — | — | 0 | 1242 | 41 bob | Mavjud |
| en | — | — | — | — | 0 | 1242 | 41 bob | Mavjud |
| hi | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| es | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| pt-BR | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| id | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| ar | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| tr | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| fr | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| ur | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| bn | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| vi | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| de | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| ja | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| ko | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| zh-CN | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| it | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| th | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
| fil | 0 | 1242 | 0 | 0 | 0 | 1242 | 41 bob | Mavjud |
<!-- /localization-coverage -->

Jadvalni yangilash uchun `node tests/89-localization-catalog.mjs --write-status`. CI `--check-status` orqali tafovutni topadi. `--require-full` 17 tilning har biri uchun to‘liq xeshli qamrovni tekshiradi.

Qo‘llanmalar tarixi [USER-GUIDE-PACKETS.md](USER-GUIDE-PACKETS.md) da.
