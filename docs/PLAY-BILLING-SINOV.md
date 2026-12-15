# Play Billing — haqiqiy sinov yo‘riqnomasi

> **BU RO‘YXATDAGI HECH BIR BAND BAJARILMAGAN.**
> Sababi: Play Console hisobi, license tester va haqiqiy Android
> qurilmasi bu muhitda yo‘q. Bajarilmagan sinovni «bajarilgan» deb
> yozish taqiqlanadi (`AGENTS.md` ▸ 6).

## Mock sinov ↔ haqiqiy sinov

Ikkisi **boshqa-boshqa narsa** va ularni aralashtirmaslik kerak.

| | **Mock (bajarilgan)** | **Haqiqiy (bajarilmagan)** |
|---|---|---|
| Qayerda | `68-billing-server.mjs`, `69-billing.mjs` | Play Console + qurilma |
| Nimani tekshiradi | server mantig‘i, RLS, holatlar, tartib, oflayn, SHA-256 | Play oynasi, to‘lov, ProductDetails, RTDN yetib kelishi |
| Google Play | **chaqirilmaydi** | haqiqiy API |
| Pul | **yechilmaydi** | test kartasi (license tester — pul yechilmaydi) |
| Natija | 61 + 55 tekshiruv o‘tdi | — |

Mock testlar Play ning **javobini taqlid qiladi**, ya‘ni ular
«bizning kod to‘g‘ri ishlaydimi?» degan savolga javob beradi.
«Google haqiqatan shunday javob beradimi?» degan savolga faqat
haqiqiy sinov javob beradi.

## Tayyorgarlik

1. `PLAY-BILLING-SETUP.md` ▸ 2–5 bajarilgan bo‘lsin.
2. Play Console ▸ Setup ▸ **License testing** — sinov hisoblarining
   email ro‘yxatiga qo‘shing. Shu hisoblarda **pul yechilmaydi**,
   lekin xarid zanjiri to‘liq ishlaydi.
3. Ilova **internal testing** trekiga yuklangan bo‘lsin: Play
   Billing faqat Play dan o‘rnatilgan ilovada ishlaydi.
4. `BILLING_ON = true` bo‘lgan build.

## Qadamlar

| # | Nima | Kutilgan natija |
|---|---|---|
| 1 | Tariflar ekranini oching | Oylik va yillik tugmalar, **narx Play dan** keladi |
| 2 | Premium oylik ni soting | Play oynasi ochiladi, test kartasi ko‘rinadi |
| 3 | Xaridni tasdiqlang | Tarif **darhol emas**, server tekshirgach ochiladi |
| 4 | Supabase ▸ `purchase_tokens` | Bitta qator, `verified = true` |
| 5 | Supabase ▸ `subscriptions` | `state = 'active'`, `paid_until` to‘lgan |
| 6 | Play Console ▸ Order management | Xarid **acknowledged** |
| 7 | Ilovani o‘chirib qayta o‘rnating | «Xaridni tiklash» tarifni qaytaradi |
| 8 | Play da obunani bekor qiling | `state = 'cancelled'`, tarif **muddatgacha ishlaydi** |
| 9 | Play Console ▸ Refund | `state = 'refunded'`, tarif Free |
| 10 | RTDN loglari (Edge Function) | Har o‘zgarishda xabar kelgan |
| 11 | Bitta RTDN ni qo‘lda qayta yuboring | Ikkinchi marta **ishlanmaydi** (`message_id`) |
| 12 | Boshqa hisobdan o‘sha tokenni yuboring | **Rad etiladi** («another account») |
| 13 | Oflayn 8 kun (soatni surmasdan) | Tarif Free ga tushadi, **ma‘lumot joyida** |
| 14 | Tarifni oshiring (Premium → Business) | Play proratsiyani o‘zi hisoblaydi |

## Har sinovdan keyin

- `subscriptions` va `purchase_tokens` qatorlarini **ekranga
  oling** (skrinshot) va natijani shu jadvalga yozing;
- hamyon, guruh va ombor yozuvlarining **soni va SHA-256 i**
  o‘zgarmaganini tekshiring (`Sozlamalar ▸ Ma‘lumotni ko‘chirish`
  dagi konvertdagi `sha256`).

## Taqiqlar

- **Production bazada sinov o‘tkazmang.** Alohida Supabase
  loyihasi va alohida Play Console trekidan foydalaning.
- **Haqiqiy kartani ishlatmang** — faqat license tester.
- Sinov tokenlarini va service account kalitini hech qayerga
  (repo, log, skrinshot) chiqarmang.
