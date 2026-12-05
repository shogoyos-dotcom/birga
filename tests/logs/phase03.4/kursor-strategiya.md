# Delta kursori — strategiyalarni baholash (PHASE 03.4)

## Muammo

PHASE 03.3 da kursor bitta **global** `change_log.seq` edi.
`bigserial` qiymati **commit tartibiga teng emas**, shuning uchun
yozuv butunlay yo'qolishi mumkin edi:

```
A tranzaksiyasi G1 ga yozdi  → seq 5 oldi, COMMIT qilmadi
B tranzaksiyasi G2 ga yozdi  → seq 6 oldi va COMMIT qildi
mijoz sinxronladi            → kursor = 6
A keyin commit qildi         → seq 5 kursordan ORQADA
A ning yozuvi mijozga HECH QACHON yetib bormaydi
```

Reproduksiya qilindi (ikki mustaqil PostgreSQL ulanishi bilan):

```
A ning seq i (commit qilinmagan): 5
B commit qildi. Jurnal: 1,2,3,4,6
Mijozning yangi kursori: 6
A commit qildi. Jurnal: 1,2,3,4,5,6
Keyingi deltada kelgan yozuvlar: —
✗ A ning yozuvi YO'QOLDI
```

## Ko'rib chiqilgan to'rtta strategiya

### 1. Global `seq` kursori (03.3 — RAD ETILDI)

Yuqoridagi zanjir. Qo'shimcha kamchilik: bitta guruhdagi yozish
butunlay boshqa guruhning kursorini surib ketadi.

### 2. Snapshot kursori — `pg_visible_in_snapshot`

`change_log` ga `xid` (`pg_current_xact_id()`) qo'shiladi, kursor
esa `pg_current_snapshot()::text` bo'ladi. Delta — «shu snapshotda
KO'RINMAGAN» qatorlar.

| | |
|---|---|
| **To'g'riligi** | ✅ to'liq — CDC tizimlari (Debezium va o'xshashlari) aynan shunday ishlaydi |
| **Qo'shimcha qulf** | ❌ yo'q — yozish sekinlashmaydi |
| **Indeks** | ⚠️ `pg_visible_in_snapshot()` indekslanmaydi; `seq > base` bilan chegaralash va `xid` indeksi kerak |
| **Kursor hajmi** | ⚠️ `xmin:xmax:xip_list` — faol tranzaksiyalar ko'p bo'lsa o'sadi |
| **Bo'laklash** | ⚠️ kursor `{snapshot, base, after}` uchligiga aylanadi |
| **Murakkablik** | ❌ yuqori: uchta holat, nozik chegaraviy hollar |

**Rad etildi:** to'g'ri, lekin bu ilova uchun kerak emas —
3-variant bir xil kafolatni ancha sodda beradi.

### 3. Guruh bo'yicha kursor + qulf `seq` DAN OLDIN (TANLANDI)

Ikki o'zgarish birga ishlaydi:

**(a) Kursor `{guruh_id: seq}`.** Boshqa guruhdagi yozish bizning
guruhimizning kursorini surmaydi — yuqoridagi zanjir uziladi.

**(b) `log_change()` guruh qulfini `seq` dan OLDIN oladi.**

```sql
-- QULF (group_rev qatoriga yozish) — tranzaksiya oxirigacha turadi
insert into group_rev(group_id, rev) values (gid, 0)
     on conflict (group_id) do update set at = now();
-- faqat SHUNDAN KEYIN seq olinadi
insert into change_log(...) returning seq into s;
update group_rev set rev = s where group_id = gid;
```

Shunda **bitta guruh ichida `seq` tartibi commit tartibiga teng**:
ikkinchi yozuvchi `seq` ni umuman olmaydi, birinchisi commit
qilgunicha kutadi.

> **03.3 da qulf bor edi, lekin KEYIN olinardi.** O'shanda ham
> ikkinchi yozuvchi kutardi — ammo `seq` ni ALLAQACHON olib
> qo'ygan bo'lardi, ya'ni commit tartibi teskari bo'lishi mumkin
> edi. Mexanik tekshiruv: B kutayotganda
> `change_log_seq_seq.last_value` **o'smaydi**
> (`tests/60-delta-izchillik.mjs` ▸ 2).

| | |
|---|---|
| **To'g'riligi** | ✅ guruh ichida tartib kafolatlangan, guruhlar mustaqil |
| **Qo'shimcha qulf** | ⚠️ bitta guruhga yozish navbatga tushadi |
| **Indeks** | ✅ mavjud `change_log(group_id, seq)` indeksi yetadi |
| **Kursor hajmi** | ✅ guruh soniga mos (odatda 1–10 ta son) |
| **Bo'laklash** | ✅ `seq` bo'yicha, oddiy |
| **Murakkablik** | ✅ past |

**Qulfning narxi.** Ilovada har yozish — bitta qator (PostgREST
har so'rovni alohida tranzaksiyada bajaradi), shuning uchun navbat
amalda sezilmaydi. Nazariy xavf: BITTA tranzaksiya IKKI guruhga
teskari tartibda yozsa deadlock bo'lishi mumkin — PostgreSQL buni
aniqlaydi va bittasini rad etadi. Ilovada bunday kod yo'q.

### 4. Commit vaqti (`pg_xact_commit_timestamp`)

`track_commit_timestamp` sozlamasi kerak, Supabase da uni yoqib
bo'lmaydi. **Rad etildi.**

## Qaror

**3-variant.** Qo'shimcha sabab: kursor allaqachon guruh kesimida
yuborilayotgan `rev` xaritasi bilan bir xil shaklda, ya'ni
`DELTA_REV` degan ikkinchi holat ham kerak bo'lmay qoldi —
mijozda bitta manba (`DELTA_CUR`) qoldi.

## Jurnal tozalanishi — retention watermark

03.3 da `too_old` `min(seq)` bilan tekshirilardi va ikkita teshigi
bor edi:

- jurnal **butunlay** tozalansa `min(seq)` `NULL` bo'ladi va
  tekshiruv o'tkazib yuboriladi — mijoz «hammasini ko'rdim» deb
  o'ylaydi;
- guruhda hech qachon o'zgarish bo'lmagan bo'lsa ham shunday.

Endi tozalangan nuqta **alohida** jadvalda (`change_log_floor`) va
tozalashning yagona yo'li — `change_log_prune(interval)`:
watermark o'chirishdan **oldin**, bitta tranzaksiyada yoziladi.
EXECUTE huquqi hech kimga berilmagan (faqat baza egasi).

**Qo'lda `delete from change_log` yozish taqiqlanadi** va test shu
xavfni ham ko'rsatadi: watermark yozilmasa `too_old` chiqmaydi
(`tests/56-delta-server.mjs` ▸ 11a).

Tozalashdan keyin kursorni **faqat `sync_rev()`** beradi: jurnal
bo'shagani uchun `sync_delta()` baribir `too_old` deydi. Mijozdagi
zanjir ham shunday — to'liq sinxron, keyin `sync_rev()` dan urug'.

## Mijoz tomonidagi urug' (seed) — 03.4 da tuzatilgan ikkinchi xato

03.3 da kursor to'liq sinxrondan **KEYIN** o'qilardi:

```
1) to'liq sinxron so'rovi bajarildi (holat T1 dagi)
2) boshqa a'zo yozuv qo'shdi (T2 > T1)
3) sync_rev() KEYIN o'qildi va T2 ni ko'rsatdi
4) kursor T2 ga qo'yildi — lekin 2-qadamdagi yozuv mijozda YO'Q
5) delta T2 dan keyingisini beradi: o'sha yozuv hech qachon kelmaydi
```

Endi urug' sinxrondan **OLDIN** o'qiladi (ketma-ket, parallel
emas), ya'ni kursor T0 ≤ T1 bo'ladi. Oradagi o'zgarish ikki marta
qo'llanishi mumkin — `putRow()` id bo'yicha almashtirgani uchun
zararsiz. Xato faqat **xavfsiz** tomonga ketadi.

Narxi: har to'liq sinxronda bitta qo'shimcha 58 baytlik so'rov.
To'liq sinxron endi kamdan-kam (zaxira yo'l, 6 soatda bir marta),
shuning uchun trafikka ta'siri sezilmaydi.

Reproduksiya va qo'riqchi: `tests/61-delta-urug.mjs` ▸ 1.
