# Haqiqiy Android qurilmasida sinov — qisqa yo‘riqnoma

> Bu ro‘yxatdagi hech bir band **hali bajarilmagan**: konteynerda
> `/dev/kvm` yo‘q, emulatorda freymvork yuklanmaydi
> ([bayoni](../tests/logs/phase04/emulator.md)). Shuning uchun native
> qism **tekshirilmagan** deb hisoblanadi.

## 0. Nimani o‘rnatish

**Sinov (debug) APK** — GitHub Actions ▸ `android-debug-apk` ▸ oxirgi
run ▸ Artifacts ▸ `birga-hamyon-debug-apk`. Ichida APK va
`...apk.sha256`. Yuklab olgach xeshni solishtiring:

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

## 4. Kamera va fayllar (10 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 16 | Guruh amaliyotida «Chek rasmini biriktirish» | **kamera / galereya** tanlovi chiqadi |
| 17 | Ruxsatni **rad etish** | ilova yiqilmaydi, xato chiqmaydi, amaliyot rasmsiz saqlanadi |
| 18 | Suratga olish | rasm siqilib biriktiriladi |
| 19 | Sozlamalar ▸ Shaxsiy ma‘lumot ▸ **Faylga saqlash** | fayl «Documents» ga tushadi va «Ulashish» oynasi ochiladi |
| 20 | Shu faylni **«Fayldan tanlash»** bilan qaytarib joylash | ikki marta tasdiq so‘raladi, keyin «Joylandi: …» |
| 21 | Aynan shu faylni **ikkinchi marta** joylash | «allaqachon joylangan» deb ogohlantiradi, yozuvlar **takrorlanmaydi** |

## 5. Ko‘chirish: PWA → Android (5 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 22 | Brauzerdagi PWA da zaxira olib, faylni telefonga ko‘chirish | — |
| 23 | Androidda «Fayldan tanlash» bilan joylash | yozuvlar soni va pul qoldig‘i **brauzerdagi bilan bir xil** |
| 24 | Brauzerdagi asl ma‘lumot | **o‘chirilmagan**, joyida |

## 6. Interfeys (5 daqiqa)

| # | Qadam | Kutilgan natija |
|---|---|---|
| 25 | Orqaga tugmasi: modal → ekran → asosiy → chiqish | tartib buzilmaydi, ilova so‘ramasdan yopilmaydi |
| 26 | Qulf ochiq turganda orqaga | **hech narsa bo‘lmaydi** |
| 27 | Summa maydonini bosish | klaviatura maydonni **berkitmaydi**, kalkulyator tugmalari ko‘rinadi |
| 28 | Ekranni aylantirish | holat yo‘qolmaydi, ochiq modal yopilmaydi |
| 29 | Tizim shrifti kattalashtirilgan holda | matn kesilmaydi |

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
