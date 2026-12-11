# Trafik hisobi — PHASE 03.3

> ⚠️ **Bu HISOB, o‘lchov emas.** O‘lchangan yagona raqam — bitta
> foydalanuvchining to‘liq javobi (**720 kB**,
> [`yuklama-oldin.md`](../phase03.2/yuklama-oldin.md)). Qolgani
> ilovadagi kod va HTTP sarlavhalari asosidagi taxmin, va
> **Supabase Free tarifining haqiqiy sig‘imi emas**.
>
> Hisob [`tools/trafik.py`](../../../tools/trafik.py) da — har bir
> taxmin ochiq yozilgan va qayta hisoblash mumkin.

## PHASE 03.2 dagi xato

`solishtirish.md` da «oyiga ~0,45 GB» deb yozilgan edi. O‘sha
hisobda **`FULL_EVERY = 600000`** — har **10 daqiqada** bajariladigan
**majburiy** to‘liq sinxron — **hisobga olinmagan**. U esa eng katta
qism bo‘lib chiqdi: 8 soatlik sessiyada 48 marta × 721 kB ≈ **34 MB**,
ya‘ni kunlik trafikning ~95 %. To‘g‘ri raqam pastda.

## Taxminlar

| Nima | Qiymat | Qayerdan |
|---|---:|---|
| To‘liq javob tanasi | 720 kB | **o‘lchangan** |
| shundan chek rasmlari | 480 kB | **o‘lchangan** |
| Tekshirgich javobi | 34 B | `sync_probe()` → md5 |
| So‘rov sarlavhalari | 1 kB | JWT ~700 B + apikey ~200 B + qolgani |
| Javob sarlavhalari | 410 B | taxmin |
| Realtime ulanish | 2 kB | taxmin |
| Realtime heartbeat | 60 B / 30 s | taxmin |
| Auth token yangilash | 4 kB / 55 daq | taxmin |
| Sinxron oralig‘i | 25 s | koddan (`POLL_BASE`) |
| Sinxron oralig‘i — delta yoqilganda | 60 s | koddan (`POLL_DELTA`) |
| Majburiy to‘liq sinxron | 10 daq | koddan (`FULL_EVERY`) |
| Zaxira to‘liq sinxron — delta yoqilganda | 6 soat | koddan (`FULL_SAFETY`) |

**Ilovaning o‘zi** (HTML + JS + CSS, ~470 kB) **GitHub Pages** dan
keladi va Supabase trafigiga **kirmaydi** — shuning uchun pastdagi
jadvallarda yo‘q. Kesh sababli u kuniga bir martadan ham kam.

## Bitta foydalanuvchi — kunlik trafik

`oldin` = PHASE 03.1 holati (har 25 s da to‘liq sinxron).
`tekshirgich` = PHASE 03.2 (hozirgi kod).
`delta` = PHASE 03.3 **taklifi**. Javob hajmlari endi **o‘lchangan**
(`delta.md`): `sync_rev()` 58 B (bitta guruh), bitta o‘zgargan qator
~514 B. Oraliq va zaxira sinxron davri — koddan. Hisobga **chek
rasmlari kirmaydi**: ular alohida so‘rovga chiqarilishi kerak
(`chek-reja.md`), hozircha esa to‘liq sinxron bilan keladi.

| Kunlik foydalanish | O‘zgarish/kun | oldin | tekshirgich | delta (taklif) |
|---|---:|---:|---:|---:|
| 15 daqiqa | 2 | 27.5 MB | **3.2 MB** | **761 kB** |
| 30 daqiqa | 4 | 54.3 MB | **5.8 MB** | **795 kB** |
| 1 soat | 6 | 106.4 MB | **9.4 MB** | **857 kB** |
| 4 soat | 15 | 417.2 MB | **29.1 MB** | **1.2 MB** |
| 8 soat | 25 | 830.1 MB | **54.0 MB** | **2.6 MB** |

### 8 soatlik sessiyaning tarkibi

| Qism | oldin | tekshirgich | delta (taklif) |
|---|---:|---:|---:|
| Auth (token yangilash) | 31 kB | 31 kB | 31 kB |
| Birinchi yuklash (to‘liq sinxron) | 722 kB | 722 kB | 722 kB |
| Davriy sinxron | 811.7 MB | 0 B | 0 B |
| Davriy tekshirgich | 0 B | 1.7 MB | 814 kB |
| Majburiy to‘liq sinxron (har 10 daq) | 0 B | 33.8 MB | 0 B |
| O‘zgarishdan keyin (delta) | 0 B | 0 B | 75 kB |
| O‘zgarishdan keyin (to‘liq sinxron) | 17.6 MB | 17.6 MB | 0 B |
| Realtime (ulanish + heartbeat + hodisa) | 70 kB | 70 kB | 70 kB |
| Zaxira to‘liq sinxron (har 6 soat) | 0 B | 0 B | 962 kB |

> Majburiy sinxron o‘zgarish bo‘lganda qayta sanaladi (`FULL_AT`
> yangilanadi), shuning uchun yuqoridagi hisob uni **bir oz ortiq**
> ko‘rsatadi. Ortiq ko‘rsatish — xavfsiz tomon.

## Oylik trafik va N ta foydalanuvchi

Oy = 30 kun. Supabase Free: **5 GB/oy**, Pro: **250 GB/oy**
(narxlar **tasdiqlanmagan**, `ROADMAP.md` ga qarang).

### oldin (PHASE 03.1)

| Kunlik foydalanish | Oyiga / foydalanuvchi | 100 ta | 500 ta | 1000 ta | 5000 ta | 10000 ta |
|---|---:|---:|---:|---:|---:|---:|
| 15 daqiqa | **824.6 MB** | ⚠️ 80.53 GB | ❌ 402.64 GB | ❌ 805.28 GB | ❌ 4026.42 GB | ❌ 8052.85 GB |
| 30 daqiqa | **1.59 GB** | ⚠️ 158.98 GB | ❌ 794.88 GB | ❌ 1589.77 GB | ❌ 7948.85 GB | ❌ 15897.69 GB |
| 1 soat | **3.12 GB** | ❌ 311.74 GB | ❌ 1558.72 GB | ❌ 3117.44 GB | ❌ 15587.18 GB | ❌ 31174.36 GB |
| 4 soat | **12.22 GB** | ❌ 1222.17 GB | ❌ 6110.87 GB | ❌ 12221.74 GB | ❌ 61108.69 GB | ❌ 122217.38 GB |
| 8 soat | **24.32 GB** | ❌ 2431.95 GB | ❌ 12159.75 GB | ❌ 24319.50 GB | ❌ 121597.48 GB | ❌ 243194.96 GB |

✅ Free (5 GB) ga sig‘adi · ⚠️ Pro (250 GB) kerak · ❌ Pro ham yetmaydi

### tekshirgich (PHASE 03.2 — hozirgi kod)

| Kunlik foydalanish | Oyiga / foydalanuvchi | 100 ta | 500 ta | 1000 ta | 5000 ta | 10000 ta |
|---|---:|---:|---:|---:|---:|---:|
| 15 daqiqa | **97.0 MB** | ⚠️ 9.47 GB | ⚠️ 47.35 GB | ⚠️ 94.71 GB | ❌ 473.53 GB | ❌ 947.05 GB |
| 30 daqiqa | **172.7 MB** | ⚠️ 16.86 GB | ⚠️ 84.31 GB | ⚠️ 168.61 GB | ❌ 843.05 GB | ❌ 1686.10 GB |
| 1 soat | **281.7 MB** | ⚠️ 27.51 GB | ⚠️ 137.56 GB | ❌ 275.12 GB | ❌ 1375.59 GB | ❌ 2751.18 GB |
| 4 soat | **872.9 MB** | ⚠️ 85.25 GB | ❌ 426.23 GB | ❌ 852.47 GB | ❌ 4262.33 GB | ❌ 8524.66 GB |
| 8 soat | **1.58 GB** | ⚠️ 158.10 GB | ❌ 790.48 GB | ❌ 1580.95 GB | ❌ 7904.76 GB | ❌ 15809.51 GB |

✅ Free (5 GB) ga sig‘adi · ⚠️ Pro (250 GB) kerak · ❌ Pro ham yetmaydi

### delta (PHASE 03.3 taklifi)

| Kunlik foydalanish | Oyiga / foydalanuvchi | 100 ta | 500 ta | 1000 ta | 5000 ta | 10000 ta |
|---|---:|---:|---:|---:|---:|---:|
| 15 daqiqa | **22.3 MB** | ✅ 2.18 GB | ⚠️ 10.89 GB | ⚠️ 21.78 GB | ⚠️ 108.89 GB | ⚠️ 217.77 GB |
| 30 daqiqa | **23.3 MB** | ✅ 2.28 GB | ⚠️ 11.38 GB | ⚠️ 22.76 GB | ⚠️ 113.78 GB | ⚠️ 227.55 GB |
| 1 soat | **25.1 MB** | ✅ 2.45 GB | ⚠️ 12.26 GB | ⚠️ 24.52 GB | ⚠️ 122.60 GB | ⚠️ 245.20 GB |
| 4 soat | **35.9 MB** | ✅ 3.51 GB | ⚠️ 17.54 GB | ⚠️ 35.08 GB | ⚠️ 175.41 GB | ❌ 350.81 GB |
| 8 soat | **78.3 MB** | ⚠️ 7.65 GB | ⚠️ 38.24 GB | ⚠️ 76.49 GB | ❌ 382.43 GB | ❌ 764.87 GB |

✅ Free (5 GB) ga sig‘adi · ⚠️ Pro (250 GB) kerak · ❌ Pro ham yetmaydi

## Nechta faol foydalanuvchi sig‘adi

| Kunlik foydalanish | Free: oldin | tekshirgich | delta | Pro: oldin | tekshirgich | delta |
|---|---:|---:|---:|---:|---:|---:|
| 15 daqiqa | 6 | 52 | **229** | 310 | 2639 | **11479** |
| 30 daqiqa | 3 | 29 | **219** | 157 | 1482 | **10986** |
| 1 soat | 1 | 18 | **203** | 80 | 908 | **10195** |
| 4 soat | 0 | 5 | **142** | 20 | 293 | **7126** |
| 8 soat | 0 | 3 | **65** | 10 | 158 | **3268** |

## Nima hisobga OLINMAGAN

- Supabase ning o‘z ichki trafigi (PostgREST ↔ Postgres);
- TLS va TCP ustamasi (paket sarlavhalari, qayta yuborishlar);
- xato va qayta urinishlar (tarmoq uzilganda);
- Storage trafigi — rasmlar hali `entries.receipt` da, ya‘ni
  to‘liq javobning ichida;
- bir foydalanuvchining **bir necha qurilmasi** — har biri alohida
  sanaladi;
- Realtime ning bir vaqtdagi ulanish chegarasi (Free: 200) — bu
  trafik emas, **ulanish** chegarasi va 200 dan ko‘p ochiq ilovada
  muammo bo‘ladi.
