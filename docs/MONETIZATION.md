# Monetizatsiya va AI rejasi

> **Bu hujjat — FAQAT REJA.** Hozircha kodda birorta tarif, reklama,
> to‘lov yoki AI chaqiruvi **yo‘q** va bu bosqichda qo‘shilmaydi.
> Hujjat shuning uchun yoziladi: qaror oldindan yozilib qo‘yilsa,
> keyin shoshib noto‘g‘ri yechim tanlanmaydi.
>
> ## ⚠️ HAMMA NARX VA LIMIT — **TASDIQLANMAGAN**
>
> Pastdagi **hamma** son — narx, oylik limit, trafik chegarasi,
> AI so‘rovlari soni — **taxmin va muhokama uchun**. Birortasi ham
> tasdiqlanmagan va e‘lon qilinmagan. Ular quyidagilarsiz
> yakunlanmaydi:
>
> | Nima kerak | Nega |
> |---|---|
> | Supabase tariflarining **joriy** narxi | hujjatdagi 5 GB / 250 GB raqamlari eskirishi mumkin |
> | **Haqiqiy** server xarajati o‘lchovi | hozirgi raqamlar mahalliy HISOB (`tests/logs/phase03.3/trafik.md`) |
> | AI provayderining **joriy** narxi | token narxi tez o‘zgaradi |
> | Google Play va AdMob **komissiyasi** | daromadga bevosita ta‘sir qiladi |
> | Soliq va to‘lov tizimi talablari | O‘zbekistonda alohida tartib |
>
> **Shuning uchun hech kimga hech narsa va‘da qilinmaydi.** Ilovada
> narx ko‘rsatiladigan ekran paydo bo‘lishidan oldin bu jadval
> to‘ldirilishi shart.
>
> `AGENTS.md` dagi ma‘lumot daxlsizligi qoidalari bu rejaning
> **har bir bandiga** tatbiq etiladi. Pullik xizmatlar
> foydalanuvchining **bevosita ruxsatisiz ulanmaydi**.

---

## 0. Uchta qoida — hammasidan ustun

| № | Qoida | Nega |
|---|---|---|
| 1 | **AI faqat ANIQLAYDI va TAKLIF qiladi** | Til modeli raqamni ham, nomni ham xato o‘qishi mumkin |
| 2 | **Moliyaviy hisob-kitob DETERMINISTIK algoritmda** | Bir xil kirish → har safar bir xil natija. Model «fikri» pul taqsimlamaydi |
| 3 | **Foydalanuvchi tasdiqlamaguncha HECH NARSA saqlanmaydi** | Yozuv faqat odam «Saqlash» bosganda paydo bo‘ladi |

Ya‘ni zanjir **doim** shunday:

```
rasm / ovoz  →  AI  →  TAKLIF (tahrirlanadigan jadval)
                          ↓  odam tekshiradi, tuzatadi
                   DETERMINISTIK hisob (splitBill / splitWeighted)
                          ↓  odam «Saqlash» bosadi
                       yozuv saqlanadi
```

AI javobi hech qachon to‘g‘ridan-to‘g‘ri `commit()` ga bormaydi.

---

## 1. Tariflar

> **«Cheksiz» so‘zi ataylab ishlatilmagan.** Har bir bulut resursi
> va har bir AI so‘rovi **real pul turadi**, shuning uchun hamma
> qatorda aniq son bor. Cheksiz deb e‘lon qilib, keyin cheklangan
> qilish — foydalanuvchini aldash.

| | **Free** | **Premium** | **Business** |
|---|---|---|---|
| Shaxsiy hamyon, ombor, guruhlar | ✓ | ✓ | ✓ |
| Guruh soni | 3 ta | 25 ta | 100 ta |
| Guruhdagi a‘zo | 8 ta | 50 ta | 200 ta |
| Ombor tovarlari | 50 ta | 2 000 ta | 20 000 ta |
| Guruhdagi amaliyot | 1 000 ta | 25 000 ta | 100 000 ta |
| Hisobotlar | asosiylari | hammasi + eksport | hammasi + eksport |
| Chek rasmlari | 20 ta/oy | 300 ta/oy | 2 000 ta/oy |
| **Reklama (AdMob)** | bor | **yo‘q** | **yo‘q** |
| AI Smart Check | 5 ta/oy | 100 ta/oy | 500 ta/oy |
| AI Voice | — | 100 ta/oy | 500 ta/oy |
| AI Finance Assistant | — | 200 savol/oy | 1 000 savol/oy |
| AI Business (prognoz, ombor tavsiyasi) | — | — | 100 hisobot/oy |
| Ko‘p qurilma / rol boshqaruvi | — | ✓ | ✓ + audit jurnali |
| Qo‘llab-quvvatlash | hujjat | email | email + ustuvor |

**Limitlar qanday tanlanadi:** har bir son **server xarajatidan**
kelib chiqadi, raqobatchidan emas. Hisob: `trafik.md` dagi kunlik
trafik × 30 kun × tarif narxi + AI tokenlari narxi. Xarajat
oshsa — **narx emas, limit** qayta ko‘riladi (§4.4).

**Chegaraga yetganda nima bo‘ladi:** ochiq xabar va «keyingi oyda
yangilanadi» yoziladi. Mavjud yozuvlar **o‘chirilmaydi,
yashirilmaydi va faqat o‘qishga o‘tkazilmaydi** — faqat yangisini
qo‘shish so‘raladi.

**Free hech qachon cheklanmaydi:** bugun ishlayotgan hamma narsa
(hamyon, ombor, guruhlar, hisobotlar, oflayn ish, zaxira) Free da
**qoladi**. Yuqoridagi chegaralar faqat **yangi** imkoniyatlarga va
katta hajmlarga tegishli. Mavjud foydalanuvchining ma‘lumoti
chegaradan oshib ketgan bo‘lsa — **o‘chirilmaydi va yashirilmaydi**,
faqat yangisini qo‘shish so‘raladi.

### 30 kunlik bepul sinov

- Premium va Business uchun **30 kun bepul**;
- sinov **avtomatik to‘lovga aylanmaydi** — 30 kun tugagach ilova
  to‘lovni **so‘raydi**, foydalanuvchi tasdiqlasa kartadan pul olinadi;
- tasdiqlamasa — hisob **Free ga qaytadi**, ma‘lumot **joyida qoladi**
  (chegaradan oshgan yozuvlar ko‘rinadi, lekin yangisi qo‘shilmaydi);
- sinovni **bir marta** olish mumkin, hisob (auth uid) bo‘yicha;
- sinov boshlanganda ham, tugashiga 3 kun qolganda ham **eslatma**
  ko‘rsatiladi — «sizdan so‘ramasdan pul olinmaydi» deb ochiq yoziladi.

### To‘lov — Google Play Billing

- Android ilovasida obuna **faqat Google Play Billing** orqali
  (Play qoidalari tashqi to‘lovni taqiqlaydi);
- ilova **karta ma‘lumotini ko‘rmaydi va saqlamaydi**;
- obuna holati serverda `subscriptions` jadvalida: `{user_id, tier,
  trial_ends_at, current_period_end, source:'play', purchase_token}`;
- tekshiruv **serverda** (Play Developer API orqali), ilovadagi
  bayroq faqat ko‘rsatish uchun — aks holda uni telefonda almashtirib
  qo‘yish mumkin bo‘lardi;
- RLS: `subscriptions` ni **faqat egasi o‘qiydi**, yozishni esa faqat
  server funksiyasi (service role) qiladi;
- **PWA/veb versiyada obuna sotilmaydi** — Play dan tashqari to‘lov
  yo‘li qo‘shilsa, bu alohida qaror va alohida PHASE.

### Reklama — Google AdMob

- **faqat Free** tarifida va **faqat Android ilovada**;
- joyi: Asosiy ekranning **eng pastida** bitta banner va Hisobotlar
  ekranida ro‘yxatdan keyin bitta banner. **Modal ichida, summa
  maydoni yonida, FAB ustida reklama BO‘LMAYDI**;
- **interstitial va rewarded reklama yo‘q** — ular ish jarayonini
  uzadi, moliyaviy ilovada bu xato;
- reklama **shaxsiylashtirilmagan** (non-personalized) rejimda
  boshlanadi; shaxsiylashtirishni foydalanuvchi o‘zi yoqishi mumkin
  (GDPR/UMP oynasi);
- AdMob SDK ga **hech qanday moliyaviy ma‘lumot berilmaydi**: summalar,
  guruh nomlari, ism, email — hech biri;
- reklama bloklangan yoki yuklanmagan bo‘lsa ilova **normal ishlaydi**
  (bo‘sh joy ham qolmaydi, element butunlay yashiriladi);
- CSP ga AdMob domenlari **faqat Android buildda** qo‘shiladi, veb
  versiyada emas.

---

## 2. Admin panel

Alohida, ichki vosita (`/admin`, faqat `service_role` bilan).
**Foydalanuvchi ma‘lumotini ko‘rmaydi va o‘zgartirmaydi.**

| Bo‘lim | Nima ko‘rsatadi | Nimaga tegadi |
|---|---|---|
| Obunalar | tarif bo‘yicha soni, sinovdagilar, bekor qilganlar | hech narsaga |
| AI sarfi | kun/oy bo‘yicha chaqiruv soni va **xarajat** | limitlarni o‘zgartirish |
| Server | so‘rov soni, p95, xato foizi, baza hajmi | hech narsaga |
| Xatolar | ilovadan kelgan xato xabarlari (shaxssizlashtirilgan) | hech narsaga |
| Bayroqlar | yangi imkoniyatni yoqish/o‘chirish (feature flag) | faqat bayroq |

**Qat‘iy taqiq:** admin panelda foydalanuvchining amaliyotlari,
balanslari, chek rasmlari va guruh yozuvlarini **ko‘rish ham,
o‘zgartirish ham mumkin emas**. Faqat agregat sonlar. Buzilish
holatida yordam kerak bo‘lsa — foydalanuvchining **o‘zi** zaxira
faylini yuboradi.

---

## 3. AI Smart Check — chekni rasmdan o‘qish

Eng kerakli AI imkoniyati: restoran chekini suratga olib, qatorlarini
va kim nima yeganini **taklif** qilish. Hozirgi «Chek» rejimi
(`splitBill`) qo‘lda to‘ldiriladi — AI faqat shu jadvalni **oldindan
to‘ldiradi**.

### 3.1 Zanjir

```
1. rasm        → telefonda SIQILADI (pastga qarang, §5)
2. AI (vision) → {lines:[{name, qty, price, amt}], svc, discount, total}
3. TAKLIF      → tahrirlanadigan jadval: har qatorda kim yegani
                 belgilanadi (hozirgi `billHtml()` ning o‘zi)
4. HISOB       → `splitBill` / `splitService` — DETERMINISTIK
5. odam «Saqlash» bosadi → yozuv
```

AI **kim nima yeganini bilmaydi** — chekda bunday ma‘lumot yo‘q.
Shuning uchun belgilashni **odam** qiladi; AI faqat taomlar
ro‘yxatini, narxlarni, xizmat haqi foizini va jamini o‘qiydi.

**Tekshiruv qoidasi:** AI o‘qigan `total` bilan qatorlar yig‘indisi +
xizmat − chegirma **mos kelmasa**, taklif «tekshirilmagan» deb
belgilanadi va qizil izoh chiqadi. Jim tuzatib qo‘yilmaydi.

### 3.2 Xizmat haqini hisoblashning IKKI MAJBURIY usuli

Restoranda xizmat haqi (10–15 %) chekning **jamiga** yoziladi, lekin
uni a‘zolar orasida ikki xil taqsimlash mumkin va **ikkisi ham
haqiqatda ishlatiladi**. Shuning uchun ikkalasi ham **majburiy**:
foydalanuvchi oynada tanlaydi, tanlov `state.settings.svcMode` da
saqlanadi (`'equal'` yoki `'pro'`).

#### Usul A — xizmat haqi QATNASHCHILAR ORASIDA TENG bo‘linadi

> «Xizmat — stol uchun, taom uchun emas. Kim nima yeganidan qat‘i
> nazar, ofitsiant hammaga birdek xizmat qildi.»

```
xizmat_jami = taomlar_jami × svc%
har_kimga   = xizmat_jami / qatnashchilar_soni      (splitEqual)
a‘zo_ulushi = o‘z_taomlari + har_kimga
```

#### Usul B — xizmat haqi HAR KIMNING O‘Z TAOMIGA nisbatan

> «Ko‘p yegan ko‘proq to‘laydi — xizmat ham shunday.»

```
a‘zo_xizmati = o‘z_taomlari × svc%
a‘zo_ulushi  = o‘z_taomlari + a‘zo_xizmati
             = o‘z_taomlari × (1 + svc%)
```

**Hozir kodda B bor:** `splitBill()` `total = sum × (1 + svc/100)` ni
hisoblab, uni `splitWeighted` bilan **taom summasiga nisbatan**
tarqatadi — bu aynan B usuli. **A usuli qo‘shilishi kerak** va
oynada tanlagich chiqishi kerak.

#### Misol (ikkala usul bir xil jamini beradi)

Chek: lagman 45 000 (Izzat), shashlik 60 000 (SHO), osh 50 000
(ikkisi birga), choy 10 000 (ikkisi birga). Xizmat 10 %,
chegirma 5 000.

| | Izzat | SHO | Jami |
|---|---:|---:|---:|
| O‘z taomlari | 75 000 | 90 000 | 165 000 |
| **A:** xizmat (teng) | 8 250 | 8 250 | 16 500 |
| **A:** chegirma (nisbatda) | −2 293 | −2 707 | −5 000 |
| **A: to‘laydi** | **80 957** | **95 543** | **176 500** |
| **B:** xizmat (o‘z taomiga) | 7 500 | 9 000 | 16 500 |
| **B:** chegirma (nisbatda) | −2 273 | −2 727 | −5 000 |
| **B: to‘laydi** | **80 227** | **96 273** | **176 500** |

Ya‘ni **jami o‘zgarmaydi**, faqat kim qancha to‘lashi o‘zgaradi —
shuning uchun usulni **oynada ko‘rsatib** tanlatish kerak, jim
tanlab qo‘ymaslik.

### 3.3 Hisobga olinadigan holatlar

| Holat | Qoida |
|---|---|
| **Umumiy taom** (osh, salat, choy) | qator summasi **belgilangan a‘zolar orasida teng** bo‘linadi. Hech kim belgilanmasa — **hammaga** (hozirgi `splitBill` shunday) |
| **Shaxsiy porsiya** | qatorda faqat bitta a‘zo belgilanadi, summa butunlay unga |
| **Bir xil taom bir necha dona** | `qty × price = amt`. Agar dona turli odamlarga bo‘lsa — **alohida qatorlar** sifatida taklif qilinadi (AI bitta qatorni ikkiga ajratishni taklif qiladi, odam tasdiqlaydi) |
| **Chegirma** (aksiya, kupon) | chekdagi **jami chegirma** a‘zolarning (taom + xizmat) summasiga **nisbatda** tarqatiladi — `splitWeighted` bilan, ya‘ni tiyin yo‘qolmaydi. Chegirma bitta taomga tegishli bo‘lsa — **o‘sha qatordan** ayriladi |
| **Xizmat haqi** | §3.2 — **A yoki B**, foydalanuvchi tanlaydi |
| **Soliq (QQS) alohida qator bo‘lsa** | xizmat haqi bilan **bir xil** usul bo‘yicha (A yoki B), chunki tabiati bir xil |
| **Bir necha to‘lovchi** | §3.4 |
| **Yaxlitlash** | §3.5 |
| **Chekda tanilmagan qator** | summasi 0 deb emas, **«tekshirilmagan»** deb belgilanadi va jamiga qo‘shilmaydi; odam qo‘lda yozadi. Jim 0 qilib qo‘yish — moliyaviy xato |

### 3.4 Bir necha to‘lovchi

Hozir guruh amaliyotida **bitta** to‘lovchi bor (`paid_by`). Chekni
ikki kishi bo‘lib to‘lagan bo‘lsa, ikki yo‘l bor:

1. **Hozir ishlaydigan yo‘l (kod o‘zgarmaydi):** chek **bitta**
   amaliyot bo‘lib yoziladi, to‘lovchi — eng ko‘p to‘lagan odam;
   qolgan to‘lovchi(lar) uchun **«Qarz uzish»** (settlement) yoziladi.
   Natija balanslarda **aynan to‘g‘ri** chiqadi.
2. **Kelajakdagi yo‘l (sxema o‘zgaradi):** `entry_payments`
   jadvali — `{entry_id, member_id, amount}`. Shunda bitta amaliyotda
   bir necha to‘lovchi bo‘ladi. Bu **alohida migratsiya** va alohida
   PHASE: `entries.paid_by` **saqlanib qoladi** (eski yozuvlar uchun),
   yangi jadval esa ustiga qo‘shiladi.

**Qoida:** to‘lovchilar yig‘indisi chek jamisiga teng bo‘lmasa,
saqlashga **yo‘l qo‘yilmaydi** va farq ekranda yoziladi.

### 3.5 Yaxlitlash qoidalari

1. Pul **butun so‘mda** saqlanadi (`parseAmount` shunday qiladi) —
   ya‘ni ekranda ko‘rinadigan son saqlanadigan son bilan **bir xil**.
2. Taqsimlash **faqat `splitWeighted`** orqali: `Math.floor` +
   qoldiqni **eng katta kasr qismdagilarga** bittalab berish. Shuning
   uchun ulushlar yig‘indisi **aynan** jamiga teng — tiyin
   yo‘qolmaydi va ortmaydi.
3. Foiz (xizmat, chegirma) **oraliq natijada yaxlitlanmaydi**: avval
   butun jami hisoblanadi, keyin bir marta taqsimlanadi. Aks holda
   har qatorda 1 so‘m yo‘qolib, jami mos kelmay qolardi.
4. Chekdagi jami bilan hisoblangan jami farq qilsa (restoran o‘zi
   yaxlitlagan bo‘lsa), farq **«Yaxlitlash»** nomli alohida qator
   bo‘lib ko‘rsatiladi va nisbatda taqsimlanadi. Jim yutib
   yuborilmaydi.
5. Valyuta belgisi hisobga **ta‘sir qilmaydi** — kurs bo‘yicha
   o‘girish yo‘q (`CLAUDE.md` ▸ «Valyuta kursi»).

### 3.6 Maxfiylik

- Rasm AI ga **faqat foydalanuvchi «Skanerlash» bosganda** yuboriladi;
- yuborishdan oldin **nima yuborilayotgani aytiladi** va rozilik
  so‘raladi (bir marta, keyin sozlamada o‘zgartiriladi);
- rasm **saqlanmaydi** provayderda (`store: false` / zero-retention
  shartnoma bo‘lgan provayder tanlanadi);
- rasmga **guruh nomi, ism, balans yoki boshqa kontekst
  qo‘shilmaydi** — faqat chekning o‘zi;
- rozilik berilmasa Smart Check **ko‘rinmaydi**, qolgan hammasi
  ishlaydi.

---

## 4. Boshqa AI imkoniyatlari

### 4.1 AI Voice — ovoz bilan yozish

«Non oldim ikki ming besh yuzga» → `{type:'expense', amount:2500,
title:'Non'}` **taklifi**.

- ovoz telefonda yoziladi, matnga aylantiriladi (STT), keyin matndan
  maydonlar ajratiladi;
- natija **to‘ldirilgan oyna** bo‘lib ochiladi — odam ko‘radi,
  tuzatadi, saqlaydi. **Jim saqlanmaydi**;
- summani **model emas, `parseAmount`/`calcEval` o‘qiydi**: model
  faqat «2500» degan satrni qaytaradi;
- oflaynda ishlamaydi va shuni ochiq aytadi;
- o‘zbek tili uchun aniqlik sinovdan o‘tkazilishi kerak (shevalar,
  «ming/mln» qisqartmalari) — **sinovdan o‘tmasa chiqarilmaydi**.

### 4.2 AI Finance Assistant — savol-javob

«Shu oy taksiga qancha ketdi?», «Qaysi kategoriya oshdi?»

- model **hisoblamaydi**: savol **tayyor funksiyalarga** aylantiriladi
  (`myFlow(p)`, `catTotals()`, `fifo()`, `debtNow()`), javobdagi
  raqamlar **shu funksiyalardan** olinadi;
- ya‘ni model «qaysi hisobotni ochish» ni tanlaydi, raqamni esa
  ilovaning o‘zi beradi. Shuning uchun javob **har safar bir xil** va
  hisobotlardagi raqam bilan **mos**;
- javob ostida «Qanday hisoblandi» tugmasi — qaysi funksiya, qaysi
  davr, nechta yozuv;
- model serverga **faqat agregat sonlarni** ko‘radi (masalan
  kategoriya jamilari), **amaliyotlar ro‘yxati yuborilmaydi**.

### 4.3 AI Business — faqat Business tarifida

- ombor bo‘yicha: nima tez tugayapti, nima turib qolgan (FIFO
  ma‘lumotidan);
- sotuv prognozi (oddiy trend, model emas — **deterministik**);
- model faqat **matnli tushuntirish** yozadi, sonlarni emas.

### 4.4 AI xarajati va limitlari

| Nima | Taxminiy o‘lcham | Izoh |
|---|---|---|
| Smart Check (1 rasm) | ~1 500–3 000 kirish tokeni + ~500 chiqish | rasm siqilgan holda |
| Voice (1 jumla) | STT soniya + ~200 token | |
| Assistant (1 savol) | ~800 kirish + ~300 chiqish | agregatlar bilan |

**Pul yo‘qotmaslik uchun qoidalar:**

1. Har tarifda **oylik limit** (yuqoridagi jadval). Limit tugasa —
   ochiq xabar va «keyingi oyda yangilanadi», **jim ishlamay qolish
   emas**;
2. limit hisobi **serverda** (`ai_usage` jadvali: `{user_id, month,
   kind, count, tokens}`), telefonda emas;
3. **AI kaliti frontendda BO‘LMAYDI** — chaqiruv Edge Function
   (yoki o‘z serveri) orqali, kalit faqat o‘sha yerda;
4. bir xil rasm/savol uchun **kesh** (hash bo‘yicha), takror
   chaqiruv pul sarflamaydi;
5. **global kunlik tiyin-chegara** (budget cap): oshsa AI butun
   ilovada **vaqtincha o‘chadi** va admin panelda ko‘rinadi. Shunda
   kutilmagan hisob kelmaydi;
6. Free dagi 5 ta Smart Check **reklama bilan qoplanadi** deb
   taxmin qilinadi — aniq raqam AdMob daromadi o‘lchangandan keyin
   qayta ko‘riladi;
7. AI narxi oshsa yoki provayder o‘zgarsa — **tarif narxi emas,
   limit** o‘zgaradi (foydalanuvchiga kutilmagan qimmatlashish
   bo‘lmaydi).

---

## 5. Chek rasmlari — trafik va saqlash

Bu AI dan **oldin** hal qilinishi kerak, chunki Smart Check rasm
hajmini yana oshiradi.

**Hozir:** rasm `entries.receipt` da **base64** bo‘lib turadi, ya‘ni
`loadGroups()` ning **har bir javobida** qaytadan uzatiladi.
O‘lchov (`tests/logs/phase03.2/yuklama-*.md`): 200 ta rasm = ~480 kB
bitta foydalanuvchining javobida; base64 xom baytdan **~33 % katta**.

| Qadam | Nima | Holat |
|---|---|---|
| 1 | Yuborishdan oldin telefonda siqish (uzun tomoni 1600 px, JPEG q=0.7) | **rejada** |
| 2 | Rasmni javobdan ajratish: `entries.receipt` ga faqat **havola** yozish, baytlar Supabase Storage da | **rejada** |
| 3 | Storage da RLS: fayl yo‘li `group_id/entry_id`, o‘qish — `is_member`, yozish — `owner/editor` | **rejada** |
| 4 | Mavjud base64 rasmlar **o‘z joyida qoladi** — avtomatik ko‘chirilmaydi va o‘chirilmaydi. Ilova ikkala shaklni ham o‘qiydi | **majburiy** |
| 5 | Ko‘chirish faqat foydalanuvchi **o‘zi so‘raganda** (Sozlamalar ▸ «Rasmlarni ixchamlashtirish»), natijasi oldindan ko‘rsatiladi | **rejada** |

**S3 mos keluvchi saqlash bilan solishtirish:**

| | Supabase Storage | S3 mos keluvchi (R2, B2, …) |
|---|---|---|
| RLS bilan bog‘lanish | **bor** (siyosat bilan) | o‘zimiz yozamiz (imzolangan havola) |
| Backend ko‘chirishga ta‘sir | Supabase ga bog‘lanish **ortadi** | **mustaqil** qoladi |
| Bepul hajm | Free: 1 GB | R2: 10 GB |
| Chiqish trafigi | tarifga kiradi | R2 da **bepul** |
| Murakkablik | kam | ko‘p (imzo, CORS, muddat) |

**Qaror:** birinchi qadam — **Supabase Storage** (adapter ichida
`BE.file*` amallari bilan), chunki RLS tayyor. `BACKEND-KOCHIRISH.md`
dagi adapter shartiga ko‘ra chaqiruvlar **faqat `BE` orqali** bo‘ladi,
shuning uchun keyinroq S3 ga o‘tish **ilovaning qolgan qismiga
tegmaydi**.

---

---

## 5.1 Xarajatlar — joriy rasmiy raqamlar (PHASE 04.2)

> **Raqamlar manbadan olingan, narxlar esa HALI TASDIQLANMAGAN.**
> Quyida faqat **xarajat** tomoni bor: Google va Supabase nima
> olishi. Biz **qancha so‘raymiz** degan savolga javob yo‘q va u
> shu hujjatda e‘lon qilinmaydi.
>
> O‘qilgan sana: **2026-12-07**. Ikkala provayder ham narxni
> o‘zgartirishi mumkin — Supabase buni o‘z sahifasida ochiq
> yozgan. Yoqishdan oldin jadval **qayta tekshiriladi**.

### Google Play komissiyasi

Manba: [Play service fees](https://support.google.com/googleplay/android-developer/answer/112622).

Google 2026-yilda komissiyani **mintaqa bo‘yicha** ajratdi:

| Mintaqa | Kuchga kirgan | Avtomatik yangilanadigan obuna |
|---|---|---|
| EEA, Buyuk Britaniya, AQSH | 2026-06-30 | 10 % + **5 % to‘lov yig‘imi** |
| Avstraliya, Yaponiya | 2026-09-30 | shu tartibda |
| **Qolgan hamma bozor** (O‘zbekiston shu yerda) | — | **15 %** |

**Biz uchun amaldagi raqam — 15 %.** Ya‘ni 100 birlik tushumdan
**85 birlik** qoladi. Janubiy Koreya va Hindistonda muqobil to‘lov
tizimi ishlatilsa komissiya **4 % ga kamayadi** — bizga tegishli
emas.

> ⚠️ Google «qolgan bozorlarda yangi tartib global yoyilguncha»
> deb yozgan, ya‘ni 15 % **vaqtinchalik**. Yangi tartib
> O‘zbekistonga yetganda **10 % + 5 %** bo‘ladi — jami baribir
> ~15 %, lekin tuzilishi boshqa.

### Supabase xarajati

Manba: [supabase.com/pricing](https://supabase.com/pricing).

| | **Free** (hozir) | **Pro** (keyin) |
|---|---|---|
| Narx | $0 | **$25/oy** dan |
| Baza | 500 MB | 8 GB, keyin $0,125/GB |
| Chiquvchi trafik | 5 GB | 250 GB, keyin $0,09/GB |
| MAU | 50 000 | 100 000, keyin $0,00325/MAU |
| Edge Function chaqiruvi | 500 000 | 2 000 000, keyin $2/1 mln |
| Fayl saqlash | 1 GB | 100 GB, keyin $0,0213/GB |
| Loyiha | 2 ta | — |

**Free dagi eng qattiq chegara — 500 MB baza va 5 GB trafik.**
Delta sinxrondan keyin bitta faol foydalanuvchining oylik trafigi
~1–3 MB (`tests/logs/phase03.3/trafik.md`), ya‘ni 5 GB ≈ **1 700 –
5 000 foydalanuvchi**. Baza esa chek rasmlari Storage ga
chiqarilmaguncha tezroq to‘ladi (§5).

> ⚠️ **Free loyiha bir hafta harakatsiz tursa to‘xtatiladi.**
> Shuning uchun Free da qolish — faqat ishlab chiqish bosqichi
> uchun qaror.

### Obuna tushumi va rentabellik

Narx tasdiqlanmagani uchun quyida **formula** beriladi, son emas:

```
Sof tushum (1 obuna)  = narx × (1 − 0,15)          ← Play komissiyasi
Yillik obuna afzalligi = 12 oylik to‘lov o‘rniga 1 ta
                         → Play yig‘imi 12 marta emas, 1 marta
                         → ushlab qolish (retention) yaxshiroq
Qoplanadi            = Supabase oylik xarajati ÷ sof tushum
```

**Zarur obunachilar soni** — Supabase Pro ($25/oy) ni qoplash
uchun:

| Oylik narx (shartli) | Sof tushum (−15 %) | Kerakli obunachi |
|---|---|---|
| $1 | $0,85 | ~30 |
| $2 | $1,70 | ~15 |
| $3 | $2,55 | ~10 |

> Jadvaldagi narxlar **misol uchun**, taklif emas. Haqiqiy narx
> O‘zbekistondagi to‘lov qobiliyati, soliq va raqobat o‘rganilgach
> qo‘yiladi.

**Yillik obuna nega foydali:** bir martalik to‘lov Play ning
to‘lov yig‘imini kamaytiradi va bekor qilish ehtimolini pasaytiradi.
Lekin pul oldindan kelgani uchun **xizmat majburiyati 12 oyga**
cho‘ziladi — ya‘ni server xarajati oldindan hisoblanishi shart.

### AI xarajati (kelajak)

§4.4 dagi jadval kuchda qoladi: Smart Check ~1 500–3 000 kirish
tokeni, Voice ~200, Assistant ~1 100. **Token narxi tez
o‘zgaradi**, shuning uchun u ham AI yoqilishidan oldin qayta
o‘lchanadi. Qoida o‘zgarmaydi: **limit serverda**, **kunlik
tiyin-chegara** va **kesh** (§4.4).

### Nima HALI noma‘lum

| Savol | Nega kerak |
|---|---|
| O‘zbekistonda Play to‘lovlari qanday yechiladi | tushum valyutasi va kurs |
| Soliq tartibi | sof tushumga bevosita ta‘sir |
| Chek rasmlari Storage ga chiqqach baza o‘sishi | Free ↔ Pro qarori |
| Haqiqiy MAU va trafik | hozirgi raqamlar HISOB, o‘lchov emas |

Shu to‘rtta savolga javob bo‘lmaguncha **narx e‘lon qilinmaydi**.

## 6. Qanday tartibda qilinadi

| Bosqich | Nima | Nega shu tartib |
|---|---|---|
| **A** | Chek rasmlarini Storage ga ajratish (§5) | AI dan oldin trafik hal bo‘lsin |
| **B** | Xizmat haqi **A usuli** + oynada tanlagich (§3.2) | AI siz ham kerak; deterministik qism avval tayyor bo‘ladi |
| **C** | Bir necha to‘lovchi (§3.4, 1-yo‘l hozir, 2-yo‘l keyin) | hisob to‘g‘ri bo‘lsin |
| **D** | Obuna + Play Billing + tarif chegaralari (§1) | AI ni to‘lash uchun — **arxitektura PHASE 04.1/04.2 da tayyor, yoqilmagan** |
| **E** | AdMob (faqat Free, faqat Android) (§1) | |
| **F** | AI Smart Check (§3) | A–C tayyor bo‘lgach |
| **G** | AI Voice (§4.1), Assistant (§4.2) | |
| **H** | Admin panel (§2) | sarfni ko‘rish uchun F dan oldin boshlanadi |
| **I** | AI Business (§4.3) | oxirida |

Har bosqich — **alohida PHASE**, o‘z testlari, skrinshotlari va
hisoboti bilan. **Hech biri hozir boshlanmaydi.**

---

## 7. Nima QILINMAYDI

- foydalanuvchi ma‘lumotini modelni o‘qitishga berish — **yo‘q**;
- reklama tarmog‘iga moliyaviy ma‘lumot berish — **yo‘q**;
- sinov tugagach avtomatik pul olish — **yo‘q**;
- Free dagi mavjud imkoniyatni pullikka ko‘chirish — **yo‘q**;
- chegaradan oshgan eski yozuvni o‘chirish yoki yashirish — **yo‘q**;
- AI javobini tekshirmasdan saqlash — **yo‘q**;
- AI kalitini ilovaga joylash — **yo‘q**;
- admin panelda foydalanuvchi yozuvlarini ko‘rish — **yo‘q**.


## PHASE 05 muhokama qoralamasi

| Tarif | Reja | Oylik / yillik taklif |
| --- | --- | --- |
| Free | Asosiy hamyon, guruh, byudjet va lokal vositalar | 0 / 0 UZS |
| Premium | Kengroq shaxsiy limitlar va reklamasiz tajriba | 29 000 / 290 000 UZS |
| Business | Ombor tahlili va kengaytirilgan biznes limitlari | 69 000 / 690 000 UZS |

Takliflar va 30 kunlik kartasiz sinov egasi tasdig‘iga bog‘liq. Supabase Free
$0, 500 MB DB va 5 GB egress; bo‘sag‘a oshsa rollout to‘xtatilib, rejani qayta
ko‘rib chiqish kerak. Pro $25 dan boshlanadi, hisobda yoqilmaydi. [Supabase pricing](https://supabase.com/pricing)

Masofaviy AI xarajati hozir 0. Model tanlanganda so‘rov narxi
`(input × input_rate + output × output_rate) / 1 000 000`.
Reklama hozir 0. Keyingi taxmin uchun amaldagi AdMob eCPM va
ko‘rsatilgan bannerlar sonidan foydalaniladi. [OpenAI pricing](https://developers.openai.com/api/docs/pricing) · [AdMob eCPM](https://support.google.com/admob/answer/15337570)

Avtomatik yangilanadigan obuna uchun 15% namunaviy Play komissiyasi bilan
oylik sof tushum soliqlardan avval Premium uchun 24 650 UZS, Business uchun
58 650 UZS. Hudud va billing rejimini tekshiring. Xarajatni qoplash soni
`ceil(oylik doimiy xarajat / (sof narx − foydalanuvchi o‘zgaruvchan xarajati))`.
Masalan, 1 000 000 UZS oylik xarajat va o‘zgaruvchan xarajat nol bo‘lsa,
faqat Premiumda 41 yoki faqat Businessda 18 obuna kerak. [Google Play service fees](https://support.google.com/googleplay/android-developer/answer/112622)
