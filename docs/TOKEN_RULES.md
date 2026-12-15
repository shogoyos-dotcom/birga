# TOKEN RULES — kontekstni tejash

Bu qoidalar **PHASE 04 va barcha keyingi bosqichlarda doimiy** amal
qiladi. Maqsad: ish sifatini pasaytirmasdan minimal kontekst bilan
ishlash.

> **4-bo‘lim ustun:** token tejash qoidalari **hech qachon** ma‘lumot
> xavfsizligidan ustun turmaydi ([`DATA_SAFETY.md`](DATA_SAFETY.md)).

## 1. Asosiy qoidalar

1. Butun repozitoriyni sababsiz tahlil qilma.
2. Avval [`STATUS.md`](STATUS.md) va joriy vazifaga tegishli
   yo‘riqnomani o‘qi.
3. Faqat vazifaga aloqador fayllarni och.
4. Katta fayllarni to‘liq o‘qish o‘rniga kerakli funksiya va
   qatorlarni **qidir** (`grep`).
5. Bir xil faylni zaruratsiz qayta o‘qima.
6. To‘liq kodni chatga chiqarma — o‘zgarishni bevosita faylga kirit.
7. Skrinshot, video va rasmni faqat alohida talab qilinganda yoki
   vizual tekshiruv zarur bo‘lganda yarat.
8. Keraksiz tahlil, uzun tushuntirish va takroriy hisobotdan voz kech.
9. Loglardan faqat muhim xato va yakuniy natijani chiqar.
10. Vazifaga aloqasi bo‘lmagan refactoring qilma.
11. Avval **tegishli** testlarni bajar; to‘liq to‘plamni yakuniy
    tekshiruvda yoki o‘zgarish keng ta‘sir qilganda.
12. Har PHASE yakunida [`STATUS.md`](STATUS.md) va
    [`HANDOFF.md`](HANDOFF.md) ni **qisqa** yangila.
13. Keraksiz subagent va parallel agent ishga tushirma.
14. Mavjud foydalanuvchi ma‘lumoti, xavfsizlik va loyiha qoidalarini
    saqla.
15. Token tejash uchun zarur test yoki xavfsizlik tekshiruvini
    **tashlab ketma**.

## 2. Hajm chegaralari

| Fayl | Chegara |
|---|---|
| [`STATUS.md`](STATUS.md) | 80 qator |
| [`HANDOFF.md`](HANDOFF.md) | 100 qator |
| [`../AGENTS.md`](../AGENTS.md) | qisqa asosiy qoidalar + havolalar |

Katta tarixiy hisobotlar — [`../HISOBOT-ARXIV.md`](archive/HISOBOT-ARXIV.md)
va `HISOBOT-<bosqich>.md` fayllarida.

## 3. Amaliy odatlar

- O‘zgarishni `git diff` orqali, faqat o‘zgargan joy bo‘yicha tekshir.
- Test loglari repoda (`tests/logs/`) saqlanadi, chatga to‘liq
  chiqarilmaydi.
- Har kichik o‘zgarishdan keyin uzun hisobot yozma.
- CI holatini keraksiz takroriy so‘rov bilan tekshirma.
- O‘zgarmagan skrinshotni qayta yaratma; zarur bo‘lsa GitHub ga yuklab,
  faqat havolasini ber.
- Agent almashganda ish [`HANDOFF.md`](HANDOFF.md) asosida davom etadi —
  oldingi bosqichlarni qayta tahlil qilish talab etilmaydi.
- Xavfsizlikka oid muhim kontekst hajm chekloviga sig‘masa, alohida
  hujjatda saqlanadi (`DATA_SAFETY.md`).

## 4. Yakuniy hisobot formati

Qisqa, oltita sarlavha bilan. Batafsil ma‘lumot **faqat so‘ralganda**:

1. Bajarilgan ishlar
2. O‘zgartirilgan fayllar
3. Test natijalari
4. Aniqlangan muammolar
5. Commit / PR holati
6. Keyingi vazifa
