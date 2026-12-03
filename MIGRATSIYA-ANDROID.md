# PWA → Android: ma‘lumotni xavfsiz ko‘chirish rejasi

> Bu **reja**, kod emas. Hech narsa avtomatik bajarilmaydi.
> `AGENTS.md` ▸ «0.0» ning hamma bandi bu yerda ham kuchda.

## Nimani ko‘chirish kerak

| Manba | Nima turadi | Ko‘chadimi |
|---|---|---|
| `localStorage['birga_v1']` | hamyon: hisoblar, amaliyotlar, tovarlar, ombor, byudjet, sozlamalar, `entryTx` | **ha** — asosiy ma‘lumot |
| `localStorage['birga_groups_cache_<uid>']` | guruhlarning oflayn nusxasi | yo‘q — serverdan qayta keladi |
| `localStorage['birga_lock']` | PIN / grafik kalit / WebAuthn | **yo‘q** — qurilmaga bog‘liq, yangisida qaytadan qo‘yiladi |
| `localStorage['sb-*-auth-token']` | Supabase sessiyasi | **yo‘q** — Androidda qaytadan kiriladi (email + parol) |
| `localStorage['birga_rates']`, `['birga_sync']` | kesh | yo‘q |
| Supabase | guruhlar, a‘zolar, amaliyotlar, ombor, zametkalar | **o‘zi joyida** — hisobga kirilsa ko‘rinadi |

## Qoidalar

1. **Ko‘chirish — nusxa olish, ko‘chirib o‘tkazish emas.** PWA dagi
   ma‘lumot joyida qoladi; foydalanuvchi o‘zi ishonch hosil qilgach
   o‘chiradi.
2. **Avtomatik ko‘chirish yo‘q.** Faqat foydalanuvchining bevosita
   amali: «Ma‘lumotni ko‘chirish» → fayl → Androidda «Joylash».
3. Androiddagi import ham **PHASE 02 dagi tartibni** takrorlaydi:
   tekshir → ogohlantir → yoz → keyin xotirani almashtir.
4. Ikkala ilova **bir xil Supabase hisobidan** foydalanadi, shuning
   uchun guruhlar ikki marta yaratilmaydi.

## Uch yo‘l (eng xavfsizidan)

### 1. Fayl orqali (tavsiya etiladi)
Hozirgi «Shaxsiy ma‘lumot» oynasidagi JSON — to‘liq zaxira
(`42-zaxira.mjs` buni qo‘riqlaydi). Android ilovasi shu faylni o‘qiydi.
Internet ham, server ham kerak emas.

### 2. WebView bilan bitta ilovada
Android ilovasi PWA ni **aynan o‘sha origin** bilan WebView ichida
ochsa, `localStorage` o‘zi ko‘rinadi — hech narsa ko‘chirish shart emas.
Shart: origin (`https://shogoyos-dotcom.github.io`) **o‘zgarmasligi**.

### 3. Bulut orqali
Shaxsiy hamyonni ham Supabase ga yozish — bu **alohida PHASE** ishi:
yangi jadvallar, RLS, konfliktlarni hal qilish. Hozir rejada yo‘q.

## Tekshiruv ro‘yxati (ko‘chirishdan oldin va keyin)

Ikkala tomonda ham bir xil bo‘lishi shart (`35` va `39` testlardagidek):

- amaliyotlar soni va ID lari
- hisoblar, ochilish qoldiqlari va hisoblangan balans
- tovarlar, ombor harakatlari (miqdor, narx, sana, `txId`)
- `entryTx` bog‘lanishlari
- kategoriyalar, byudjet, sozlamalar
- butun `birga_v1` ning canonical JSON hash i

Farq chiqsa — **ko‘chirish bekor qilinadi**, eski ilova tegilmaydi.
