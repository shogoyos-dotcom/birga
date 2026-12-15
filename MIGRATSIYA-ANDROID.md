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

## ⚠️ WebView va Chrome — BOSHQA-BOSHQA xotira

Bu eng ko‘p chalkashtiradigan joy, shuning uchun ochiq yozamiz:

> **Android System WebView va Chrome brauzeri — ikki boshqa ilova.**
> Origin bir xil bo‘lsa ham (`https://shogoyos-dotcom.github.io`),
> ularning `localStorage` i **ALOHIDA**. Telefonning Chrome idagi PWA
> ma‘lumoti WebView ichida **ko‘rinmaydi**.

| | Chrome / PWA | Capacitor WebView |
|---|---|---|
| Jarayon | Chrome ilovasi | **bizning ilovamiz** |
| Ma‘lumot joyi | Chrome profili | `/data/data/uz.birga.hamyon/app_webview/` |
| Origin | `https://shogoyos-dotcom.github.io` | `https://localhost` |
| Bir-birini ko‘radimi | **yo‘q** | **yo‘q** |

Shuning uchun «WebView ichida ochsak, ma‘lumot o‘zi ko‘chadi» degan
yo‘l **ishlamaydi**. Yagona ishonchli yo‘l — **fayl orqali eksport va
import**.

## Yo‘l: FAYL ORQALI (yagona tavsiya etiladigan)

Hozirgi «Shaxsiy ma‘lumot» oynasidagi JSON — to‘liq zaxira
(`42-zaxira.mjs` buni qo‘riqlaydi). Android ilovasi shu faylni o‘qiydi.
Internet ham, server ham kerak emas.

### Eksportda nima bo‘lishi SHART

Tekshiruv ro‘yxati (`42-zaxira.mjs` da qo‘riqlanadi):

| Nima | Maydon |
|---|---|
| Amaliyotlar | `transactions[]` — **id**, sana, summa, turi, hisob, kategoriya, izoh |
| Hisoblar | `accounts[]` — id, nom, **ochilish qoldig‘i** |
| Kategoriyalar | `categories[]` — id, nom, turi |
| Tovarlar | `items[]` — id, nom, birlik, min, turkum |
| Ombor harakatlari | `stock[]` — id, tovar id, turi, miqdor, narx, sana, izoh, **`party`**, **`txId`** |
| **Mahalliy guruhlar** | `groups[]` — bulutdagi guruhlarning oxirgi nusxasi (oflaynda ko‘rinishi uchun) |
| **Cheklar** | guruh amaliyotidagi `receipt` (data URL) |
| Bog‘lanishlar | **`entryTx`** — guruh amaliyoti ↔ kassadagi pul harakati |
| Byudjet va sozlamalar | `budget`, `settings` (valyuta, mavzu, til, ombor profili) |
| Foydalanuvchi | `me` |

**Qulf (`birga_lock`) va Supabase sessiyasi eksportga KIRMAYDI** —
ular qurilmaga bog‘liq (CLAUDE.md ▸ «Qulf»).

### Canonical hash — import OLDIDAN va KEYIN

Ko‘chirish «ishladi» deb aytishdan oldin **o‘lchanadi**:

```js
/* ikkala tomonda ham bir xil: kalitlar tartiblanadi, keyin SHA-256 */
function canon(v){
  if(v === null || typeof v !== 'object') return JSON.stringify(v);
  if(Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function(k){
    return JSON.stringify(k) + ':' + canon(v[k]);
  }).join(',') + '}';
}
```

1. PWA da: `canon(state)` → SHA-256 → **yozib olinadi**;
2. fayl Androidga ko‘chiriladi va import qilinadi;
3. Androidda yana `canon(state)` → SHA-256;
4. **hashlar teng bo‘lmasa — ko‘chirish muvaffaqiyatsiz** deb
   hisoblanadi, PWA dagi ma‘lumotga tegilmaydi.

Shu solishtiruvni ilovaning o‘zi ko‘rsatadi: «Shaxsiy ma‘lumot»
oynasida zaxiraning hashi yoziladi, Androiddagi import oynasida esa
ikkala hash yonma-yon chiqadi (`35` va `39` testlaridagi usul).

### Anonim hisobdan emailga bog‘lash (ko‘chirishdan OLDIN)

Guruhlar serverda, shaxsiy hamyon esa faylda. Anonim hisob
**qurilmaga bog‘langan**: Androidда u boshqa hisob bo‘ladi va
guruhlar ko‘rinmaydi. Shuning uchun tartib:

1. PWA da: Sozlamalar ▸ Hisob ▸ **«Emailga bog‘lash»**
   (`openLinkEmail` → `updateUser({email, password})`). Hisob
   **o‘sha hisobligicha qoladi**, guruhlar va ombor saqlanadi.
2. Email tasdiqlangani tekshiriladi (`SB_EMAIL` ko‘rinadi).
3. Androidда **o‘sha email bilan kiriladi** → guruhlar o‘zi keladi.
4. Faqat shundan keyin fayl orqali shaxsiy hamyon ko‘chiriladi.

**Bog‘lamasdan ko‘chirilsa:** shaxsiy hamyon ko‘chadi, guruhlar esa
**faqat PWA da qoladi**. Bu ma‘lumot yo‘qolishi emas — lekin
foydalanuvchiga **oldindan aytilishi shart**.

## Boshqa yo‘llar — nega tanlanmadi

| Yo‘l | Nega yo‘q |
|---|---|
| **WebView «o‘zi ko‘radi»** | yuqoridagi jadval: WebView va Chrome xotirasi alohida |
| **`adb backup` / fayl nusxasi** | Android 12+ da ishlamaydi, root talab qiladi |
| **Bulut orqali** (shaxsiy hamyonni ham Supabase ga) | alohida PHASE ishi: yangi jadvallar, RLS, konflikt hal qilish. Hozir rejada yo‘q |
| **`localStorage` ni WebView ichiga ko‘chirish** | ilova boshqa origin da; ko‘chirish uchun baribir fayl kerak |

## PWA dagi ma‘lumot O‘CHIRILMAYDI

Ko‘chirish — **nusxa olish**. PWA dagi `localStorage` joyida qoladi,
ilova uni o‘chirmaydi va Android ilovasi ham unga tegolmaydi (boshqa
ilova, boshqa xotira). Foydalanuvchi ikkala tomonni solishtirib
ishonch hosil qilgach, PWA ni o‘zi o‘chirishi mumkin.

## Tekshiruv ro‘yxati (ko‘chirishdan oldin va keyin)

Ikkala tomonda ham bir xil bo‘lishi shart (`35` va `39` testlardagidek):

- amaliyotlar soni va ID lari
- hisoblar, ochilish qoldiqlari va hisoblangan balans
- tovarlar, ombor harakatlari (miqdor, narx, sana, `txId`)
- `entryTx` bog‘lanishlari
- kategoriyalar, byudjet, sozlamalar
- butun `birga_v1` ning canonical JSON hash i

Farq chiqsa — **ko‘chirish bekor qilinadi**, eski ilova tegilmaydi.
