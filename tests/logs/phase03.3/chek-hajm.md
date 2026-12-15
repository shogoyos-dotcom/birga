# Chek rasmlari — hajm va trafik

> Haqiqiy brauzerda o‘lchandi (Chromium, canvas). Haqiqiy chek
> rasmi ishlatilmagan — hammasi o‘ylab topilgan namuna.

## Bitta rasm qancha joy oladi

| Qanday saqlansa | base64 | xom bayt | base64 ortig‘i |
|---|---:|---:|---:|
| Kameradan (3024×4032, q=0,92) | **4491 KB** | 3368 KB | +33 % |
| 1536×2048, q=0,8 | **429 KB** | 322 KB | +33 % |
| 1200×1600, q=0,7 | **194 KB** | 145 KB | +33 % |
| 960×1280, q=0,6 | **109 KB** | 82 KB | +33 % |
| 768×1024, q=0,5 | **65 KB** | 49 KB | +33 % |
| 360×480, q=0,5 | **22 KB** | 16 KB | +33 % |
| 240×320, q=0,45 | **12 KB** | 9 KB | +34 % |
| 150×200, q=0,4 | **5 KB** | 4 KB | +34 % |

`entries.receipt` ustunida rasm **base64** bo‘lib turadi, ya‘ni
xom baytdan **~33 % katta**. Ilova uni **har sinxron javobida**
qaytadan oladi.

## Siqish nima beradi

Taklif qilinayotgan siqish (**uzun tomoni 1600 px, JPEG q=0,7**) —
`ROADMAP.md` ▸ 5 dagi 1-qadam:

| | Hozir | Siqilgandan keyin |
|---|---:|---:|
| Bitta rasm | 4491 KB | **194 KB** |
| 100 ta rasm | 438.5 MB | **18.9 MB** |
| Supabase Free bazasi (500 MB) ga sig‘adi | ~114 ta rasm | ~2640 ta rasm |

Ya‘ni siqish bilan **23 barobar** ko‘p rasm sig‘adi.
Chekni o‘qish uchun 1600 px yetarli — matn baribir o‘qiladi.

## Trafik: sinxron bilan birga

Yuklama o‘lchovida (`yuklama-oldin.md`) bazaga 200 ta rasm
(~120 KB) qo‘yilgan edi; bitta foydalanuvchining javobiga
ulardan **~480 kB** tushdi. Ilova avval har **25 s** da to‘liq
sinxron qilardi — ya‘ni soatiga **144 marta**.

| Holat | Bitta javob | Soatiga | Kuniga (8 soat faol) |
|---|---:|---:|---:|
| **Avval:** har 25 s da to‘liq sinxron | ~720 kB | 101.3 MB | 0.8 GB |
| **Endi:** `sync_probe()` bilan (o‘zgarmasa yuklanmaydi) | 32 bayt | ~4,6 kB | ~37 kB |
| **Endi:** kuniga 20 marta haqiqiy o‘zgarish bo‘lsa | ~720 kB × 20 | — | 14.1 MB |

Eng katta tejamkorlik **tekshirgichdan** keldi (o‘zgarmagan
holatda umuman yuklanmaydi), rasmlarni Storage ga ajratish esa
**o‘zgargan** holatdagi javobni kichraytiradi.

## Saqlash joyi: Supabase Storage yoki S3 mos keluvchi

| | Supabase Storage | S3 mos keluvchi (R2, B2, …) |
|---|---|---|
| RLS bilan bog‘lanish | **bor** (siyosat bilan) | o‘zimiz yozamiz (imzolangan havola) |
| Backend ko‘chirishga ta‘sir | Supabase ga bog‘liqlik **ortadi** | **mustaqil** qoladi |
| Bepul hajm | Free: 1 GB | R2: 10 GB |
| Chiqish trafigi | tarifga kiradi | R2 da **bepul** |
| Murakkablik | kam | ko‘p (imzo, CORS, muddat) |

**Qaror:** birinchi qadam — Supabase Storage, chunki RLS tayyor.
Chaqiruvlar **faqat `BE` adapteri orqali** bo‘ladi
(`BACKEND-KOCHIRISH.md` ▸ 1), shuning uchun keyinroq S3 ga
o‘tish ilovaning qolgan qismiga tegmaydi.

## Maxfiylik va ruxsat

| Qoida | Qanday |
|---|---|
| Rasmni faqat guruh a‘zosi ko‘radi | Storage siyosati: yo‘l `group_id/entry_id`, o‘qish — `is_member(group_id)` |
| Yozish — faqat `owner`/`editor` | `member_role(group_id) in (owner, editor)` |
| Havola taxmin qilinmasin | fayl nomi `entry_id` (UUID) — ketma-ket raqam emas |
| Ommaviy havola berilmaydi | bucket **private**, faqat imzolangan (muddatli) havola |
| Rasm manbasi tozalanadi | `safeImgSrc()` — faqat `data:image/<png\|jpeg\|gif\|webp>;base64,…` yoki `https://…` |

## Nima QILINMAYDI

- mavjud base64 rasmlar **avtomatik ko‘chirilmaydi**;
- mavjud rasmlar **o‘chirilmaydi** (`AGENTS.md` ▸ 1-qoida);
- ko‘chirish faqat foydalanuvchi **o‘zi so‘raganda**, natijasi
  oldindan ko‘rsatilib;
- ilova **ikkala shaklni ham** o‘qiydi, ya‘ni eski rasm ishlashda
  davom etadi.
