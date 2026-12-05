# HISOBOT — PHASE 03.4: DELTA IZCHILLIGI va YAKUNIY DARVOZA

> Boshlang‘ich commit: `8d9d56f`. Hamma o‘lchov va test **vaqtincha
> mahalliy PostgreSQL** va **izolyatsiyalangan brauzer muhitida**
> olingan — production bazasiga ulanilmagan, production SQL ishga
> tushirilmagan, pullik xizmat ulanmagan.
>
> Bu bosqichda **yangi funksiya qo‘shilmadi** va **UI o‘zgarmadi**:
> faqat auditda aniqlangan sinxronizatsiya kamchiliklari tuzatildi.

---

## Qisqa xulosa

| | |
|---|---|
| Reproduksiya qilingan **ma‘lumot yo‘qotuvchi** xatolar | **2** |
| Shu bosqichda topilgan qo‘shimcha xato | **2** |
| Yangi test to‘plami | **2** (`60`, `61`) |
| Yangilangan test to‘plami | **4** (`56`, `57`, `58`, `59`) |
| Jami | **61 to‘plam, 1 790 tekshiruv — hammasi o‘tdi** |

---

## 1. XATO: global kursor commit tartibini hisobga olmaydi

### Reproduksiya (avval)

`change_log.seq` — global `bigserial`. Uning qiymati **commit
tartibiga teng emas**, shuning uchun yozuv **butunlay yo‘qolardi**:

```
A tranzaksiyasi G1 ga yozdi → seq 5 oldi, COMMIT qilmadi
B tranzaksiyasi G2 ga yozdi → seq 6 oldi va COMMIT qildi
mijoz sinxronladi           → kursor = 6
A keyin commit qildi        → seq 5 kursordan ORQADA qoldi
```

Ikki mustaqil PostgreSQL ulanishi bilan olingan natija:

```
A ning seq i (commit qilinmagan): 5
B commit qildi. Jurnal: 1,2,3,4,6
Mijozning yangi kursori: 6
A commit qildi. Jurnal: 1,2,3,4,5,6
Keyingi deltada kelgan yozuvlar: —
✗ A ning yozuvi YO‘QOLDI
```

### Tuzatish — ikki qism, ikkisi ham kerak

**(a) Kursor guruh bo‘yicha** — `{guruh_id: seq}`. Boshqa guruhdagi
yozish bizning guruhimizning kursorini surmaydi.

**(b) `log_change()` guruh qulfini `seq` dan OLDIN oladi:**

```sql
-- QULF (tranzaksiya oxirigacha turadi)
insert into group_rev(group_id, rev) values (gid, 0)
     on conflict (group_id) do update set at = now();
-- faqat SHUNDAN KEYIN raqam olinadi
insert into change_log(...) returning seq into s;
update group_rev set rev = s where group_id = gid;
```

Shunda **bitta guruh ichida `seq` tartibi commit tartibiga teng**:
ikkinchi yozuvchi raqamni **umuman olmaydi**, birinchisi commit
qilgunicha kutadi.

> **03.3 da qulf bor edi, lekin KEYIN olinardi.** Ikkinchi yozuvchi
> kutardi — ammo raqamni allaqachon olib qo‘ygan bo‘lardi.

### Keyin

```
✓ G2 ning kursori B gacha surildi: 6
✓ G1 ning kursori A dan O‘TIB KETMADI: 3 < 5
✓ A commit qilgach yozuvi YETIB KELDI
✓ Kutayotgan yozuvchi `seq` ni OLMADI: 7 → 7 (qulf seq dan oldin)
```

Qulf invarianti `change_log_seq_seq.last_value` bilan **mexanik**
tekshiriladi: commit qilinmagan qator ko‘rinmaydi, shuning uchun
«ikkinchi yozuvchi raqam oldimi?» degan savolga faqat
ketma-ketlikning o‘zi javob beradi.

Boshqa strategiyalar (snapshot kursori `pg_visible_in_snapshot`
bilan, `pg_xact_commit_timestamp`) ko‘rib chiqildi va nega rad
etilgani yozildi — [`kursor-strategiya.md`](../../tests/logs/phase03.4/kursor-strategiya.md).

Qo‘riqchi: [`60-delta-izchillik.mjs`](../../tests/60-delta-izchillik.mjs)
(**ikki mustaqil ulanish**, 38 tekshiruv).

---

## 2. XATO: kursor urug‘i ma‘lumotdan KEYIN o‘qilardi

03.3 da `deltaSeed()` to‘liq sinxrondan **keyin** `sync_rev()` ni
o‘qirdi:

```
1) to‘liq sinxron bajarildi (holat T1 dagi)
2) boshqa a‘zo yozuv qo‘shdi (T2 > T1)
3) sync_rev() KEYIN o‘qildi va T2 ni ko‘rsatdi
4) kursor T2 ga qo‘yildi — lekin 2-qadamdagi yozuv mijozda YO‘Q
5) delta T2 dan keyingisini beradi: o‘sha yozuv hech qachon kelmaydi
```

**Tuzatish:** urug‘ sinxrondan **OLDIN** o‘qiladi (ketma-ket,
parallel emas — parallel so‘rovda revisiya serverda ma‘lumotdan
keyin o‘qilishi mumkin). Kursor endi T0 ≤ T1, ya‘ni oradagi
o‘zgarish **ikki marta** qo‘llanishi mumkin (`putRow()` id bo‘yicha
almashtirgani uchun zararsiz), **o‘tkazib yuborish** esa yo‘q.

Narxi: har to‘liq sinxronda bitta 58 baytlik so‘rov. To‘liq sinxron
endi zaxira yo‘l (6 soatda bir marta), shuning uchun trafikka
ta‘siri sezilmaydi.

```
✓ Urug‘ to‘liq sinxrondan OLDIN o‘qildi: rev → list
✓ Oradagi o‘zgarishdan keyin ham kursor 10 da
✓ ORADAGI yozuv delta bilan YETIB KELDI: 605 000
```

---

## 3. XATO (shu bosqichda topildi): jurnal tozalanganda `too_old` ishlamasdi

03.3 da `too_old` `min(seq)` bilan tekshirilardi. Ikkita teshigi
bor edi:

- jurnal **butunlay** tozalansa `min(seq)` `NULL` bo‘ladi va
  tekshiruv o‘tkazib yuboriladi — mijoz «hammasini ko‘rdim» deb
  o‘ylaydi va o‘zgarishlar **jim** yo‘qoladi;
- guruhda hech qachon o‘zgarish bo‘lmagan bo‘lsa ham shunday.

**Tuzatish:** tozalangan nuqta alohida jadvalda —
`change_log_floor` (**retention watermark**). Tozalashning yagona
yo‘li `change_log_prune(interval)`: watermark o‘chirishdan
**oldin**, bitta tranzaksiyada yoziladi. EXECUTE huquqi hech kimga
berilmagan (faqat baza egasi, SQL Editor dan).

**Qo‘lda `delete from change_log ...` yozish taqiqlanadi** va test
shu xavfni ham ko‘rsatadi:

```
✓ Qo‘lda o‘chirishda watermark YOZILMAYDI (shuning uchun u taqiqlangan)
✓ Watermark yo‘q — `too_old` chiqmaydi: qo‘lda tozalash XAVFLI
✓ change_log_prune() jurnalni tozaladi: 16
✓ Jurnal tozalangan bo‘lsa `too_old = true`
✓ Jurnal BO‘SH bo‘lganda ham eski kursor aniqlandi
✓ `sync_rev()` urug‘i bilan `too_old` chiqmaydi (tiklanish yo‘li)
```

---

## 4. XATO (shu bosqichda topildi): runtime dagi o‘qish xatosi ustiga yozilardi

`save()` da diskdagi nusxa shunday o‘qilardi:

```js
try{ disk = localStorage.getItem(STORE_KEY); }catch(e){ disk = null; }
```

Ya‘ni **o‘qish xatosi** va **disk bo‘sh** bir xil ko‘rinardi, va
ilova mavjud nusxa **ustiga yozib yuborardi**. `AGENTS.md` aynan
buni taqiqlaydi.

**Tuzatish:** xato alohida ajratildi — o‘shanda **yozilmaydi** va
foydalanuvchiga aytiladi:

```
✓ O‘qish xatosida disk USTIGA YOZILMADI (bayt-baytigacha o‘sha)
✓ Foydalanuvchiga «saqlanmadi» deb AYTILDI (amal jim o‘tmadi)
```

---

## 5. Kursor va kesh atomarligi

| Talab | Qanday bajarildi |
|---|---|
| Kesh yozilmasa kursor siljimasin | `gcacheWrite()` endi `true`/`false` qaytaradi; kesh yozilmasa holat **qaytariladi** va kursor surilmaydi |
| Kursor saqlanmasa ham siljimasin | `deltaSave()` yiqilsa `DELTA_CUR` oldingi qiymatiga qaytariladi |
| Kesh va kursor bir-biriga mos bo‘lsin | `birga_delta` da guruhlar ro‘yxati ham saqlanadi va keshdagi ro‘yxat bilan solishtiriladi; mos kelmasa kursor bekor qilinadi |
| Buzilgan kursor | qiymatlar son bo‘lishi tekshiriladi (diskdan o‘qishda ham, serverdan kelganda ham) |
| Buzilgan javob kursorni surmasin | `okCursor(d.cur)` o‘tmasa javob **muvaffaqiyatli hisoblanmaydi** |
| Pagination o‘rtasida uzilish | har bo‘lak atomar (kesh → kursor); kamida bitta bo‘lak o‘tgan bo‘lsa kursor **saqlanadi** va keyingi tekshiruv o‘sha joydan davom etadi |
| To‘liqsiz hisobot yakuniy deb ko‘rsatilmasin | bo‘laklash tugamagan bo‘lsa `syncStale = true` — ekranda «YAKUNIY emas» |
| Xotira to‘lishi / jarayon yopilishi | `61-delta-urug.mjs` ▸ 2, 7 |
| Bir vaqtda to‘liq va delta | `GLOAD_P` birlashtirish + `reqUid`/`GLOAD_APPLIED` qo‘riqchilari (03.1 dan) |
| A → B → A va kechikkan javoblar | `61-delta-urug.mjs` ▸ 6 |

```
✓ Kesh yozilmaganda kursor 11 ga SURILMADI
✓ Buzilgan kursorda TO‘LIQ sinxron qilindi
✓ Kursor keshga mos kelmasa TO‘LIQ sinxron
✓ Birinchi bo‘lakning kursori SAQLANDI: 14
✓ Natija «YAKUNIY emas» deb ogohlantirildi
✓ Delta 14 dan davom etdi (boshidan emas)
✓ A ga qaytganda B ning guruhi kursorda yo‘q
```

---

## 6. Huquqlar va validatsiya

| Talab | Holati |
|---|---|
| Ombor huquqi olib tashlanganda maxfiy kesh ko‘rinmasin | **avvaldan** (`applyDelta` keshni tozalaydi) — `56` ▸ 8, `57` |
| Ombor huquqi QAYTA berilganda tarix yuklansin | **TUZATILDI**: delta faqat `members` qatorini keltiradi, ombor qatorlarining jurnal yozuvlari esa kursordan ESKI — ya‘ni delta ularni **hech qachon** keltirmaydi. Endi huquq yo‘qdan borga o‘tsa `applyDelta()` `{full:true}` qaytaradi va **to‘liq sinxron** bo‘ladi |
| A‘zolik bekor qilinishi va qayta tiklanishi | bekor qilinish — `sync_rev()` ro‘yxatidan tushadi (`dropGoneGroups`); qayta tiklanish — guruh «yangi» bo‘lib ko‘rinadi va `revPlan()` **to‘liq sinxron** talab qiladi |
| Noto‘g‘ri delta maydoni / moliyaviy qator | `sMoney()` + `BAD_ROWS` (03.4 dan beri) va `okCursor()` — javob muvaffaqiyatli hisoblanmaydi |
| Buzilgan javob kursorni surmasin | ✅ |
| Retention watermark | ✅ (3-bo‘lim) |
| RLS va RPC xavfsizligi | `58-sql-xavfsizligi.mjs` + `60` ▸ 6–7: `change_log_prune()` ni **hech kim** chaqira olmaydi, watermark jadvaliga yozib bo‘lmaydi, begona guruh kursori hech narsa sizdirmaydi |

```
✓ Ombor huquqi qaytarilganda TO‘LIQ sinxron qilindi
✓ Ombor TARIXI to‘liq yuklandi: {"items":1,"stock":1}
✓ `authenticated` jurnalni tozalay OLMAYDI
✓ Watermark jadvaliga foydalanuvchi YOZA OLMAYDI
✓ Begona guruhning qatori javobga TUSHMADI
```

---

## 6b. 03.3 taklifini ishga tushirganlar uchun — o‘rnidan yangilanish

03.3 ning SQL taklifini allaqachon qo‘llagan foydalanuvchi bor.
`schema-03-delta.sql` ning 03.4 versiyasi uning **ustiga** toza
qo‘llanadi: eski `sync_delta(bigint, int)` imzosi olib tashlanadi,
`change_log_floor` qo‘shiladi, `log_change()` esa qulfni `seq` dan
oldin oladigan variantga almashadi. Jurnaldagi mavjud qatorlarga
tegilmaydi.

Mexanik tekshiruv — `60-delta-izchillik.mjs` ▸ 8: 03.3 versiyasi
**qotirilgan commitdan** olinadi (`8d9d56f…`), qo‘llanadi, ustiga
03.4 qo‘llanadi va natija tekshiriladi.

```
✓ 03.3 da GLOBAL kursorli imzo bor edi
✓ Yangilangach eski imzo QOLMADI
✓ Yangi (guruh bo‘yicha) imzo qo‘yildi
✓ Watermark jadvali qo‘shildi
✓ Qulf endi `seq` dan OLDIN olinadi
```

## 7. Android uchun qoladigan ishlar

- **Ma‘lumot formatlari o‘zgarmadi**: `birga_v1`, `birga_groups_cache_<uid>`,
  `birga_v1_w`, `birga_v1_j` — hammasi o‘sha. Faqat `birga_delta`
  ichidagi `cur` son o‘rniga xaritaga aylandi; eski qiymat
  **validatsiyadan o‘tmaydi va bekor qilinadi**, ya‘ni ilova bir
  marta to‘liq sinxron qiladi. Ma‘lumot yo‘qolmaydi.
- **Runtime dagi LocalStorage o‘qish xatosi ustiga yozilmaydi**
  (4-bo‘lim).
- Zaxira va tiklash mexanizmlari **tegilmadi**.
- **SQLite migratsiya rejasi tayyor turadi** —
  [`ANDROID-CAPACITOR-REJA.md`](../../ANDROID-CAPACITOR-REJA.md) ▸ 3.1
  (o‘qish → bitta tranzaksiyada yozish → canonical hash bilan
  solishtirish). LocalStorage ning to‘liq tranzaksiyali saqlash
  muammosi **PHASE 04 da** hal qilinadi.

---

## 8. Monetizatsiya

`ROADMAP.md` **tegilmadi**: Free / Premium / Business, 30 kunlik
sinov, ruxsatsiz avtomatik to‘lov yo‘q, Play Billing, AdMob, admin
panel, AI Smart Check / Voice / Finance / Business, xizmat haqini
ikki xil bo‘lish usuli — hammasi o‘z joyida, **narxlar va limitlar
TASDIQLANMAGAN** deb belgilangan holda. AI foydalanuvchi
tasdiqlamaguncha moliyaviy yozuv yaratmaydi.

**Bu funksiyalar kodga qo‘shilmadi.**

---

## 9. Yakuniy holat

- **Mavjud 59 ta to‘plam saqlandi**, ustiga **2 ta yangi**:
  `60-delta-izchillik.mjs` (38 tekshiruv), `61-delta-urug.mjs`
  (31 tekshiruv) — jami **61 to‘plam, 1 790 tekshiruv, hammasi
  o‘tdi** ([`00-xulosa.txt`](../../tests/logs/phase03.4/00-xulosa.txt));
- `56`, `57`, `58`, `59` yangi protokolga moslandi (kursor
  `{gid: seq}`, `change_log_floor`, `change_log_prune`);
- **UI o‘zgarmadi** — skrinshotlar olinmadi (talab shunday edi);
- **production SQL ishga tushirilmadi**, **`main` ga merge
  qilinmadi**, **pullik xizmat ulanmadi**, **mustaqil auditdan
  oldin PHASE 04 ga o‘tilmadi**.
