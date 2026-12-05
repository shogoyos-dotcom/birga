# Haqiqiy Android qurilmasida sinov — qisqa yo‘riqnoma

> Bu ro‘yxatdagi hech bir band **hali bajarilmagan**: konteynerda
> `/dev/kvm` yo‘q, emulatorda freymvork yuklanmaydi
> ([bayoni](../tests/logs/phase04/emulator.md)). Shuning uchun native
> qism **tekshirilmagan** deb hisoblanadi.

## 0. Nimani o‘rnatish

**Sinov (debug) APK** — GitHub Actions ▸ `android-debug-apk` ▸ oxirgi
run ▸ Artifacts ▸ `birga-hamyon-debug-apk`. Ichida APK va
`...apk.sha256`. Hozirgi nusxa:
[run 47551933997](https://github.com/shogoyos-dotcom/birga/actions/runs/47551933997/artifacts/15946510447) —
`8c0aaa7a96f9bd9575a750fc1ccc3c7b76fce5ca40c8ba23ece94ab1864c31a6`.
Yuklab olgach xeshni solishtiring:

```bash
sha256sum -c birga-hamyon-debug.apk.sha256
```

| | |
|---|---|
| Application ID | `uz.birga.hamyon.debug` — haqiqiy ilova **ustiga yozilmaydi** |
| Backend | **sozlanmagan** — guruhlar o‘chiq, production bazaga ulanmaydi |
| minSdk | 23 (Android 6.0) |

Telefonda: Sozlamalar ▸ Xavfsizlik ▸ «Noma‘lum manbalar» ni vaqtincha
yoqish, keyin APK ni o‘rnatish (`adb install -r -t <apk>` ham bo‘ladi).

## 1. Birinchi ochilish (5 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 1 | Ilovani ochish | ochilish ekrani brend rangida, **oq chaqnash yo‘q** |
| 2 | Asosiy ekran | hamyon **bo‘sh**, namuna amaliyot/tovar/guruh **yo‘q** |
| 3 | Status bar | mavzu rangi bilan bir xil, matn o‘qiladi |
| 4 | Pastki menyu | tizim navigatsiya paneli ustiga chiqmaydi |
| 5 | Sozlamalar ▸ Mavzu ▸ qorong‘i | status bar ham darhol o‘zgaradi |

## 2. Saqlash va tranzaksiya (10 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 6 | Hisob qo‘shib, 3 ta amaliyot kiritish | har biri darhol ko‘rinadi |
| 7 | Kiritish paytida ekranga qarash | **«Saqlanmoqda…»** belgisi bir lahza chiqib, keyin yo‘qoladi |
| 8 | Ilovani **majburan yopish** (Recent ▸ swipe) va qayta ochish | uchala amaliyot ham joyida, qoldiq to‘g‘ri |
| 9 | Aviarejimni yoqib amaliyot kiritish | saqlanadi; holat chizig‘ida «Internet yo‘q» |
| 10 | Aviarejimni o‘chirish | holat chizig‘i o‘zgaradi, ma‘lumot o‘zgarmaydi |
| 11 | Telefonni qayta ishga tushirib ilovani ochish | hamma ma‘lumot joyida |

## 3. Qulf va barmoq izi (5 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 12 | Sozlamalar ▸ Qulf ▸ PIN qo‘yish | fonga o‘tib qaytganda PIN so‘raladi |
| 13 | Barmoq izini yoqish | **tizimning BiometricPrompt i** chiqadi (WebAuthn oynasi emas) |
| 14 | Qulfni barmoq izi bilan ochish | ochiladi; bekor qilsa PIN so‘raladi |
| 15 | Barmoq izi sozlanmagan telefonda yoqish | ochiq xabar, PIN zaxira bo‘lib qoladi |

## 4. Fayllar (10 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 16 | Sozlamalar ▸ Shaxsiy ma‘lumot ▸ **Faylga saqlash** | fayl «Documents» ga tushadi va «Ulashish» oynasi ochiladi |
| 17 | Shu faylni **«Fayldan tanlash»** bilan qaytarib joylash | ikki marta tasdiq so‘raladi, keyin «Joylandi: …» |
| 18 | Aynan shu faylni **ikkinchi marta** joylash | «allaqachon joylangan» deb ogohlantiradi, yozuvlar **takrorlanmaydi** |
| 19 | Faylni qo‘lda bitta raqamini o‘zgartirib joylash | **xesh mos kelmadi** deb rad etadi, ma‘lumot o‘zgarmaydi |

## 4a. Kamera va bulut — SINOV APK SI BILAN MUMKIN EMAS

**Chek rasmi faqat GURUH amaliyotida bor**, guruhlar esa bulutda. Sinov
APK sida backend **ataylab sozlanmagan** (`config.debug.js`), ya‘ni:

| Imkoniyat | Sinov APK sida |
|---|---|
| Shaxsiy hamyon, ombor, hisobotlar, zaxira | ✅ to‘liq ishlaydi |
| Guruhlar, a‘zolar, taklif havolasi | ❌ o‘chiq |
| **Chek rasmi (kamera / galereya)** | ❌ guruh kerak → o‘chiq |
| Sinxronizatsiya, delta, RLS | ❌ o‘chiq |

Shuning uchun kamera va bulut qismini sinash uchun **ALOHIDA,
IZOLYATSIYALANGAN test muhiti** kerak:

1. Supabase da **yangi, bo‘sh** loyiha yarating (Free tarif).
   Production loyihaga **tegmaysiz**.
2. Unda `schema.sql` ni run qiling (xohlasangiz
   `schema-03-indekslar.sql` va `schema-03-delta.sql` takliflarini ham).
3. Mahalliy nusxada `config.debug.js` ga **shu sinov loyihasining**
   `apiUrl` va `anonKey` sini yozing. **Repoga commit qilmang** —
   fayl sinov APK siga tushadi va qo‘ldan qo‘lga o‘tadi.
4. Qayta yig‘ing va o‘rnating:

   ```bash
   python3 tools/build.py --dist --debug
   npx cap sync android
   cd android && ./gradlew assembleDebug
   ```

5. Sinovdan keyin `config.debug.js` ni **asl holiga qaytaring**
   (`git checkout config.debug.js`) — aks holda CI dagi qo‘riqchi
   «sinov buildida backend SOZLANGAN» deb yiqitadi.

Shu muhitda qo‘shimcha tekshiriladi:

| # | Qadam | Kutilgan natija |
|---|---|---|
| 20 | Guruh yaratish, a‘zo qo‘shish | taklif havolasi ishlaydi |
| 21 | Guruh amaliyotida «Chek rasmini biriktirish» | **kamera / galereya** tanlovi chiqadi |
| 22 | Kamera ruxsatini **rad etish** | ilova yiqilmaydi, amaliyot rasmsiz saqlanadi |
| 23 | Suratga olish | rasm siqilib biriktiriladi va sinxronlanadi |
| 24 | Aviarejimda amaliyot, keyin tarmoqni qaytarish | yozuv yo‘qolmaydi, takrorlanmaydi |

> **Production bazasida bu sinovlarni o‘tkazish taqiqlangan**
> ([`DATA_SAFETY.md`](DATA_SAFETY.md) ▸ 5-6).

## 5. Ko‘chirish: PWA → Android (5 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 25 | Brauzerdagi PWA da zaxira olib, faylni telefonga ko‘chirish | — |
| 26 | Androidda «Fayldan tanlash» bilan joylash | yozuvlar soni va pul qoldig‘i **brauzerdagi bilan bir xil** |
| 27 | Brauzerdagi asl ma‘lumot | **o‘chirilmagan**, joyida |

## 6. Interfeys (5 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 28 | Orqaga tugmasi: modal → ekran → asosiy → chiqish | tartib buzilmaydi, ilova so‘ramasdan yopilmaydi |
| 29 | Qulf ochiq turganda orqaga | **hech narsa bo‘lmaydi** |
| 30 | Summa maydonini bosish | klaviatura maydonni **berkitmaydi**, kalkulyator tugmalari ko‘rinadi |
| 31 | Ekranni aylantirish | holat yo‘qolmaydi, ochiq modal yopilmaydi |
| 32 | Tizim shrifti kattalashtirilgan holda | matn kesilmaydi |

## 7. Nimani YOZIB qo‘yish kerak

- Qurilma modeli, Android versiyasi, ekran o‘lchami.
- Har bir yiqilgan band raqami va **nima bo‘lgani**.
- `adb logcat | grep -i birga` chiqishidagi xatolar.
- Ilovaning ochilish vaqti va 1 000+ amaliyotda sekinlashish bo‘lsa — qayerda.

## 8. Qilinmaydigan ishlar

- **Production hisobida test o‘tkazish** — sinov APK sida backend
  umuman sozlanmagan, shunday qolishi kerak.
- Release (imzolangan) APK ni sinov uchun tarqatish.
- Haqiqiy shaxsiy yoki moliyaviy ma‘lumot kiritish — faqat o‘ylab
  topilgan sonlar.
