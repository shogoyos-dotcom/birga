# Chek rasmlari — har sinxronda yuklanmasligi (PHASE 03.3 REJASI)

> ⚠️ **Bu REJA. Kodda hali yo‘q va Storage production da
> YOQILMAYDI.** Hozircha rasmlar avvalgidek `entries.receipt`
> ustunida base64 bo‘lib turadi va ishlaydi.
>
> O‘lchovlar: [`chek-hajm.md`](chek-hajm.md) (brauzerda),
> [`tekshirgich.md`](tekshirgich.md) (serverda).

## Muammo — o‘lchangan

| Nima | Qiymat | Qayerdan |
|---|---:|---|
| Kameradan olingan chek, base64 | **4 491 KB** | `chek-hajm.md` |
| base64 ning xom baytdan ortig‘i | **+33 %** | o‘lchangan |
| 200 ta rasm bitta foydalanuvchining javobida | **~480 kB** … **23 MB** | `yuklama-oldin.md`, `tekshirgich.md` |
| `sync_probe()` 23 MB rasm bilan (50 000 qator) | **512 ms** | `tekshirgich.md` |
| `sync_probe()` shu bazada rasm hash ga kirmasa | **1,3 ms** (`sync_rev()`) | `tekshirgich.md` |

Ya‘ni rasmlar **ikki marta** zarar qiladi: sinxron javobining
hajmini oshiradi **va** nazorat summasini qimmatlashtiradi.

Delta sinxron (PHASE 03.3) birinchi qismni allaqachon
yumshatdi — rasm faqat **o‘zgargan** amaliyot bilan keladi, har
sinxronda emas. Lekin bitta rasm baribir 4,5 MB bo‘lishi mumkin.

## Reja — besh qadam

### 1-qadam. Yuborishdan OLDIN siqish (eng arzon yutuq)

Telefonda, yuborishdan oldin:

| Maqsad | O‘lcham | base64 | Nega shunday |
|---|---|---:|---|
| **Ko‘rish uchun** (asosiy) | uzun tomoni **1600 px**, JPEG **q = 0,7** | **194 KB** | chek matni o‘qiladi; 4 491 KB dan **23 barobar** kichik |
| **Ro‘yxatdagi kichkina rasm** | uzun tomoni **320 px**, q = 0,45 | **12 KB** | ro‘yxatda shu yetarli |

**Nega 1600 px:** chek odatda A7–A5 o‘lchamda, matn balandligi
~2 mm. 1600 px da bu ~8–10 piksel — odam ham, OCR ham o‘qiydi.
1024 px da (65 KB) mayda raqamlar chalkashadi, shuning uchun
**asosiy nusxa 1600 px dan kichik qilinmaydi**.

**AI Smart Check uchun (`ROADMAP.md` ▸ 3):** model ham **1600 px**
nusxani oladi. Asl 4 491 KB lik faylni **saqlamaymiz va
yubormaymiz** — u 23 barobar qimmat, aniqlik esa sezilarli
oshmaydi. Agar sinovda 1600 px da aniqlik yetmasa, **faqat
skanerlash paytida** vaqtincha 2048 px nusxa yuborilib, keyin
tashlanadi (saqlanmaydi).

### 2-qadam. Rasmni javobdan AJRATISH

```
entries.receipt   →  'storage:<bucket>/<group_id>/<entry_id>.jpg'
entries.receipt_t →  thumbnail yo‘li (320 px)
```

Sinxron javobida endi **faqat yo‘l** keladi (~60 bayt), baytlar
emas. Shuning uchun:

- `sync_delta()` javobi kichrayadi;
- `sync_probe()` (eski server uchun zaxira) rasmni hash qilmaydi;
- 23 MB lik hash muammosi butunlay ketadi.

### 3-qadam. LAZY LOADING — rasm faqat KERAK BO‘LGANDA

| Qayerda | Nima yuklanadi |
|---|---|
| Amaliyotlar ro‘yxati | **hech narsa** — faqat «📎» belgisi |
| Ro‘yxat ko‘rinishiga kirgan qator | **thumbnail** (12 KB), `loading="lazy"` |
| Amaliyot oynasi ochilsa | **asosiy nusxa** (194 KB), alohida so‘rov |
| Rasm oynasi (`openImage`) | o‘sha nusxa, keshdan |

Ya‘ni 100 ta amaliyotli guruhni ochish **0 bayt** rasm
yuklaydi (hozir: hammasi javob ichida keladi).

Texnik: `<img loading="lazy">` + `IntersectionObserver` zaxira
sifatida. Rasm `Cache-Control: private, max-age=604800` bilan
beriladi, ya‘ni ikkinchi marta tarmoqqa chiqmaydi.

### 4-qadam. Supabase Storage — PRIVATE bucket

```
bucket:  cheklar            (public = false)
yo'l:    <group_id>/<entry_id>.jpg
         <group_id>/<entry_id>.t.jpg      (thumbnail)
```

**Nega yo‘lda `group_id` birinchi:** Storage siyosatlari yo‘lning
birinchi bo‘lagi bo‘yicha yoziladi, ya‘ni ruxsat tekshiruvi
guruhga bog‘lanadi.

**RLS siyosatlari** (`storage.objects` da):

| Amal | Kim | Shart |
|---|---|---|
| `select` (o‘qish) | guruh a‘zosi | `(storage.foldername(name))[1]::uuid = any (my_groups())` |
| `insert` | `owner` / `editor` | `member_role(...) in ('owner','editor')` |
| `update` | `owner` / `editor` | shunday |
| `delete` | `owner` / `editor` | shunday |

`my_groups()` allaqachon bor (`schema-03-indekslar.sql`) va
**SECURITY DEFINER** — shuning uchun Storage siyosatida ham
ishlatiladi.

**Qisqa muddatli imzolangan havola:** rasm `createSignedUrl` bilan
olinadi, muddati **60 sekund**. Nega qisqa:

- havola brauzer tarixida, loglarda va `Referer` da qolishi mumkin;
- 60 sekund rasmni yuklab olishga yetadi;
- muddati tugagach havola **yaroqsiz** — ya‘ni tashqariga
  chiqib ketgan havola bilan boshqa odam rasmni ko‘ra olmaydi.

Havola **keshlanmaydi**, rasmning o‘zi keshlanadi.

**Fayl nomi `entry_id` (UUID)** — ketma-ket raqam emas, ya‘ni
boshqa odamning rasm yo‘lini taxmin qilib bo‘lmaydi. Lekin asosiy
himoya baribir **RLS**, nomning tasodifiyligi emas.

### 5-qadam. Eski rasmlar — TEGILMAYDI

| Qoida | Qanday |
|---|---|
| Mavjud base64 rasmlar **o‘z joyida qoladi** | `entries.receipt` ustuni o‘chirilmaydi |
| **Avtomatik ko‘chirilmaydi** | migratsiya skripti yo‘q va bo‘lmaydi |
| Ilova **ikkala shaklni ham** o‘qiydi | `safeImgSrc()` `data:image/...` ni ham, `https://...` ni ham qabul qiladi (allaqachon shunday) |
| Ko‘chirish faqat foydalanuvchi **so‘raganda** | Sozlamalar ▸ «Rasmlarni ixchamlashtirish», natijasi oldindan ko‘rsatiladi |
| Ko‘chirishda **asl nusxa o‘chirilmaydi** | avval Storage ga yoziladi, tekshiriladi, keyin `receipt` da yo‘l qoldiriladi; base64 esa `receipt_old` ga ko‘chiriladi va **qoladi** |

`AGENTS.md` ▸ 1-qoida: mavjud foydalanuvchi ma‘lumotini
o‘chirmaymiz, o‘zgartirmaymiz.

## Supabase Storage yoki S3 mos keluvchi

| | Supabase Storage | S3 mos keluvchi (R2, B2, …) |
|---|---|---|
| RLS bilan bog‘lanish | **bor** — `my_groups()` ni to‘g‘ridan-to‘g‘ri ishlatadi | o‘zimiz yozamiz (imzolangan havola + o‘z server qatlami) |
| Backend ko‘chirishga ta‘sir | Supabase ga bog‘liqlik **ortadi** | **mustaqil** qoladi |
| Bepul hajm | Free: 1 GB (**tasdiqlanmagan**) | R2: 10 GB (**tasdiqlanmagan**) |
| Chiqish trafigi | tarifga kiradi | R2 da bepul (**tasdiqlanmagan**) |
| Murakkablik | kam | ko‘p (imzo, CORS, muddat, o‘z server qatlami) |

**Qaror:** birinchi qadam — **Supabase Storage**, chunki RLS tayyor
va `my_groups()` ishlaydi. Chaqiruvlar **faqat `BE` adapteri
orqali** qo‘shiladi (`BE.fileUrl()`, `BE.filePut()`,
`BE.fileDrop()`), shuning uchun keyinroq S3 ga o‘tish ilovaning
qolgan qismiga **tegmaydi** — bu `BACKEND-KOCHIRISH.md` dagi
adapter shartining aynan maqsadi.

## Nima o‘lchangan, nima o‘lchanmagan

| | Holat |
|---|---|
| Siqish nima beradi (hajm) | ✅ **o‘lchangan** (`chek-hajm.md`) |
| Thumbnail hajmi | ✅ **o‘lchangan** (12 KB, 320 px) |
| `sync_probe()` ga rasmning ta‘siri | ✅ **o‘lchangan** (512 ms vs 1,3 ms) |
| 1600 px da OCR aniqligi | ❌ **o‘lchanmagan** — AI qo‘shilganda sinaladi |
| Storage ning javob vaqti va trafigi | ❌ **o‘lchanmagan** — Storage ulanmagan |
| Imzolangan havolaning narxi (so‘rov soni) | ❌ **o‘lchanmagan** |
| Lazy loading real tejamkorligi | ❌ **o‘lchanmagan** — faqat hisob |

## Nima QILINMAYDI

- Storage **production da yoqilmaydi** (bu bosqichda);
- mavjud rasmlar **avtomatik ko‘chirilmaydi va o‘chirilmaydi**;
- asl 4,5 MB lik nusxa **saqlanmaydi** (23 barobar qimmat,
  aniqlik esa sezilarli oshmaydi);
- rasm **ommaviy** havola bilan berilmaydi — bucket private,
  havola 60 sekundlik;
- chek rasmi **AI ga rozilik so‘ralmasdan** yuborilmaydi
  (`ROADMAP.md` ▸ 3.6).
