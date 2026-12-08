# Smart Tools

Hisobotlar → Aqlli vositalar. Guruh ekranida Smart Debt mavjud.

- Qarzlar bir valyutadagi butun pul birliklarida hisoblanadi. 12
  faol a’zogacha eng kam o‘tkazma soni qidiriladi. Kattaroq guruhda
  kamaytiruvchi deterministik algoritm ishlaydi. To‘lov mavjud
  hisob-kitob shaklida alohida saqlanadi.
- Byudjetning oylik limiti avvalgi mexanizmda saqlanadi. Kategoriya
  limitlari va jamg‘arma maqsadlari qurilmada saqlanadi.
- Eslatmani kechiktirish summaga yoki to‘lov davriga tegmaydi.
  To‘lov tasdiqlanganda odatiy kirim-chiqim shakli ochiladi.
  Takroriy to‘lov identifikatori eslatma va davrga bog‘langan.
- Android shtrix-kod rasmi ZXing bilan qurilmada o‘qiladi. PWA
  brauzerda mavjud BarcodeDetector yoki qo‘lda kiritishni ishlatadi.
  Bir tovarga bir nechta matnli kod bog‘lanadi. Nollar saqlanadi.
- Android tizim bildirishnomalari ruxsat berilganda mahalliy
  rejalashtiriladi. Ular shaxsiy summa, guruh yoki to‘lov nomini
  uzatmaydi. Ilova bildirishnomalar oynasida tafsilot ko‘rinadi.
- CSV, XLSX va PDF bir filtrlangan modeldan olinadi. XLSX matnni
  formula sifatida yozmaydi. CSV xavfli matnga apostrof qo‘shadi.
  PDF tasvirli sahifalardan iborat va 2 500 qatorgacha.
- Smart Purchase prognoz, qoldiq va minimal zaxirani hisobga oladi.
  Xarajat so‘nggi ma’lum kirim narxidan taxmin qilinadi. To‘liqsiz
  hisobotda xarid miqdori tavsiya qilinmaydi.

## Qurilmalararo savdo tasnifi rejasi

Mahalliy tasniflar moliyaviy yozuvlardan alohida. Kelajak sinxroni uchun
har bir belgi ombor, harakat IDsi, harakat qiymatlarining xeshi, tur,
qaytarishning asl savdo IDsi va versiya bilan saqlanadi. Server a’zolik
va muharrir huquqini tekshiradi. Yangilanish kutilgan oldingi versiya
bilan atomar bajariladi. Tafovut foydalanuvchi tanloviga beriladi.
Harakat o‘zgargan bo‘lsa eski tasnif qo‘llanmaydi. Oflayn navbat
takroriy yuborishda bir xil amal IDsi ishlatadi. Eski mahalliy
belgilar ko‘chirilishidan oldin foydalanuvchi ko‘rib chiqadi.
Ushbu bosqichda server sinxroni va production SQL qo‘llanmagan.

Haqiqiy Android kamera, bildirishnoma va fayl ulashish **NOT VERIFIED**.
