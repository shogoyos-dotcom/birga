# Delta sinxron — tezlik va aniqlik

> Vaqtincha mahalliy PostgreSQL da (production ga ulanilmagan).
> Har o'lchov uch marta bajarilib, eng yaxshisi olingan.
> Baza: **20000** amaliyot, 10000 ombor harakati, 50 guruh,
> 200 ta chek rasmi (120 KB).

## 1. Tezlik va javob hajmi

To'liq sinxron: **5.720 ms** serverda, javobi
**705 KB**. `sync_rev()`: **2.434 ms**, **58 bayt**.

| O'zgarish | Delta: server vaqti | Delta: javob | To'liq sinxron javobi | Trafik tejami |
|---:|---:|---:|---:|---:|
| **0** (o'zgarmadi) | — (chaqirilmaydi) (+ rev 2.434 ms) | **58 bayt** | 722189 bayt | **12452×** |
| 1 | 7.664 ms (+ rev 2.434 ms) | **123738 bayt** | 722189 bayt | **6×** |
| 10 | 12.669 ms (+ rev 2.434 ms) | **496124 bayt** | 722189 bayt | **1×** |
| 100 | 14.217 ms (+ rev 2.434 ms) | **533037 bayt** | 722189 bayt | **1×** |
| 400 | 23.258 ms (+ rev 2.434 ms) | **656305 bayt** | 722189 bayt | **1×** |

### 1b. Chek rasmisiz — toza delta

Yuqoridagi jadvalda **chek rasmlari** ishtirok etadi: tahrirlangan
amaliyotda rasm bo'lsa, delta uni ham qaytaradi va javob darhol
yuzlab kilobaytga chiqadi. Quyida rasmi **yo'q** amaliyotlar
o'zgartirilgan:

| O'zgarish | Delta javobi | Bitta qatorga |
|---:|---:|---:|
| 1 | 784 bayt | ~784 bayt |
| 10 | 4466 bayt | ~447 bayt |
| 100 | 41381 bayt | ~414 bayt |
| 396 | 163011 bayt | ~412 bayt |
Ya'ni **delta mexanizmining o'zi** juda arzon (bitta qatorga ~514
bayt); javobni kattalashtiradigan narsa — **base64 chek rasmi**. Shuning
uchun rasmlarni alohida (Storage) olish rejasi delta bilan **birga**
ishlaydi: `chek-reja.md`.

### Nimani ko'rsatadi

**1. Eng ko'p uchraydigan holat — 0 ta o'zgarish.** O'shanda
umuman hech narsa yuklanmaydi: faqat `sync_rev()` ning 58 bayti
ketadi, to'liq sinxronning 705 KB i o'rniga. Ilova
25–60 sekundda bir marta so'raydi, ya'ni kundalik trafikning
deyarli hammasi shu satrda hal bo'ladi.

**2. Tejam — TRAFIKDA, server vaqtida emas.** Mahalliy bazada
to'liq sinxron so'rovi 5.720 ms da bajariladi (hammasi bitta
mashinada, tarmoq yo'q), `sync_delta()` esa ba'zan **sekinroq**
(`change_log` ni o'qish + yettita jadvalga so'rov). Ya'ni delta
serverni emas, **tarmoqni** tejaydi. Server vaqti bo'yicha asosiy
yutuq boshqa joyda — `sync_rev()` `sync_probe()` dan
59–405 barobar arzon (`tekshirgich.md`).

**3. Ko'p o'zgarishda afzallik yo'qoladi va bu TO'G'RI.** Guruhdagi
deyarli hamma amaliyot o'zgarsa, delta javobi to'liq sinxronga
yaqinlashadi — boshqacha bo'lishi ham mumkin emas (o'sha
qatorlarning o'zi uzatiladi). Delta **kam o'zgarish** uchun
mo'ljallangan, va haqiqiy ishlatishda bitta sinxron oralig'ida
yuzlab qator o'zgarishi amalda bo'lmaydi.

**4. Javob hajmini chek rasmlari belgilaydi, delta emas.** 1b dagi
jadvalga qarang: rasmsiz qatorda delta bitta o'zgarishga ~514
bayt, rasmli qatorda esa darhol 120 KB dan oshadi. Shuning uchun
`chek-reja.md` dagi reja (Storage + eskiz + alohida so'rov) delta
bilan **birga** ishlashi kerak — biri ikkinchisini almashtirmaydi.

## 2. Aniqlik

Savol: deltani qo'llagandan keyin ma'lumot to'liq sinxron bilan
**aynan** bir xil bo'ladimi? Tekshirish usuli: har bir holatdan
keyin `sync_delta()` qaytargan qatorlarni asl jadvalning o'sha
qatorlari bilan solishtiramiz (kanonik matn).

| Amal | Delta nima dedi | Bazada nima | Mos |
|---|---|---|---|
| Summani 777001 ga o'zgartirish | amount = 777001 | amount = 777001 | ✅ |
| Amaliyotni o'chirish | del da 1 ta yozuv | bazada 0 ta qator | ✅ |
| Qo'shib, darhol o'chirish | upd: 0, del: 1 | bazada yo'q | ✅ |
| Delta o'qish (ma'lumotga tegmasligi) | xesh: cf2945b82d24… | xesh: cf2945b82d24… | ✅ |

Mexanik tekshiruv (har CI da): `tests/56-delta-server.mjs` —
46 ta tekshiruv, shu jumladan o'chirish, o'chirib-qayta qo'shish,
a'zolik va ombor huquqi bekor qilinishi, bo'laklash va `too_old`.
Mijoz tomoni: `tests/57-delta-mijoz.mjs` (40 ta tekshiruv).
