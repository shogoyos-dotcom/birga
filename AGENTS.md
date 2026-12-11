# AGENTS.md — Birga Hamyon ustida ishlaydigan har qanday agent uchun

Bu fayl — **qisqa indeks**. Batafsil qoidalar tegishli hujjatlarda
(«yagona asosiy manba»), bu yerda takrorlanmaydi.

## Avval shu uchtasini o‘qing

Foydalanuvchiga ko‘rinadigan funksiya o‘zgarsa, tegishli tarjima va
[foydalanish qo‘llanmasi](docs/user-guide/uz.md) bo‘limini ham yangilang.

| Fayl | Nima uchun |
|---|---|
| [`docs/STATUS.md`](docs/STATUS.md) | qayerdamiz, nima ochiq (80 qatorgacha) |
| [`docs/TOKEN_RULES.md`](docs/TOKEN_RULES.md) | kontekstni tejash qoidalari |
| [`docs/DATA_SAFETY.md`](docs/DATA_SAFETY.md) | ma‘lumot daxlsizligi — **hammasidan ustun** |

## Olti qoida — buzilmaydi

1. **Mavjud foydalanuvchi ma‘lumotini o‘chirma, o‘zgartirma,
   takrorlama.** Yangilanish hech narsa qo‘shmaydi va o‘chirmaydi;
   boot paytida `save()` chaqirilmaydi.
2. **Production Supabase bazasiga tegma**, haqiqiy foydalanuvchi
   hisobida test o‘tkazma. Testlar faqat izolyatsiyalangan muhitda.
3. **Avtomatik moliyaviy yozuv yaratma**, bo‘sh hisobga demo
   ma‘lumot yuklama.
4. **LocalStorage, IndexedDB va Supabase ma‘lumotlarini tozalama.**
   Diskka faqat `ST` orqali tegiladi, serverga faqat `BE` orqali.
5. **Ruxsatsiz `main` ga merge qilma**, Google Play ga yuklama,
   pullik xizmat ulama.
6. **Token tejash hech qachon xavfsizlikdan ustun turmaydi**: zarur
   test yoki tekshiruvni tashlab ketma.

To‘liq 12 band va har bandning qo‘riqchisi:
[`docs/DATA_SAFETY.md`](docs/DATA_SAFETY.md).

## Har o‘zgarishdan keyin MAJBURIY

```bash
python3 tools/build.py            # FAQAT src/ tahrirlanadi → ildiz
python3 tests/boot-xavfsizligi.py # boot, ST va SW qoidalari
python3 tools/csp-hash.py --check # CSP qat'iy
```

Keyin **tegishli** testlarni yurgizing; to‘liq 65 to‘plam — yakuniy
tekshiruvda yoki o‘zgarish keng ta‘sir qilganda
(`cd tests && ./run.sh`).

## PHASE yakunida debug APK relizi

Har PHASE yakunida tekshirilgan commitdan yig‘ilgan yangi debug APK va
uning SHA-256 faylini Birga Hamyon GitHub Releases bo‘limiga alohida
fayllar sifatida yuklang. Commitga bog‘langan yangi tag va pre-release
ishlating. Batafsil tartib [HANDOFF](docs/HANDOFF.md) da.

## Hujjatlar xaritasi

| Mavzu | Manba |
|---|---|
| Ishni davom ettirish, muhit, buyruqlar, tuzoqlar | [`docs/HANDOFF.md`](docs/HANDOFF.md) |
| **Batafsil ish qoidalari** (boot, sinxron, SW, test, xavfsizlik) | [`docs/AGENT_RULES.md`](docs/AGENT_RULES.md) |
| Qatlamlar va mavzu → manba xaritasi | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Bosqichlar tarixi | [`docs/CHANGELOG.md`](docs/CHANGELOG.md) |
| Keyingi texnik vazifalar | [`docs/ROADMAP.md`](docs/ROADMAP.md) |
| Monetizatsiya va AI (faqat reja) | [`docs/MONETIZATION.md`](docs/MONETIZATION.md) |
| Tariflar, huquqlar (`ENT`) va 30 kunlik sinov | [`CLAUDE.md`](CLAUDE.md) ▸ «Tariflar va huquqlar» |
| Google Play Billing (`BILL`, **o‘chiq**) | [`CLAUDE.md`](CLAUDE.md) ▸ «Google Play Billing» · [`docs/PLAY-BILLING-SETUP.md`](docs/PLAY-BILLING-SETUP.md) |
| Kod tuzilishi va ekranlar | [`CLAUDE.md`](CLAUDE.md) |
| Oldin uchragan tuzoqlar (50 band) | [`CLAUDE.md`](CLAUDE.md) ▸ «Oldin uchragan tuzoqlar» |
| Test konvensiyalari | [`tests/README.md`](tests/README.md) |
| Qurilmada sinov yo‘riqnomasi | [`docs/ANDROID-SINOV.md`](docs/ANDROID-SINOV.md) |
| Bosqich hisobotlari (arxiv) | [`docs/archive/`](docs/archive/README.md) |

> **Birorta daxlsizlik talabi buzilsa, yangilanishni `main` branchga
> birlashtirma va nashr qilma.**
