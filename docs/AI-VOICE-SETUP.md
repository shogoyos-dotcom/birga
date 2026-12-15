# AI Voice

Yangi shaxsiy amaliyot, ombor harakati yoki guruh xarajatini ochib,
**Ovozli qoralama** ni tanlang. Tilni belgilang, matnni tekshiring va
qoralamani odatiy shaklda to‘ldiring. Moliyaviy saqlash odatiy shaklda
foydalanuvchi tasdig‘idan so‘ng boshlanadi.

- Mahalliy rejim Android 12 va undan yuqorida mavjud on-device
  SpeechRecognizer paketidan foydalanadi. Til mavjudligi qurilmaga bog‘liq.
- Tizim rejimi Android xizmatidan foydalanadi. Xizmat internet orqali
  ovozni uzatishi mumkin. Shu oynada belgilangan rozilik talab etiladi.
- Qurilma ruxsati yozish bosilganda so‘raladi. Fon rejimiga o‘tish, hisob
  almashishi yoki oynani yopish faol so‘rovni bekor qiladi.
- Ovoz va transkript xotirada ishlanadi. Qurilma kunlik va oylik so‘rov,
  muvaffaqiyat, xato hamda davomiylik agregatlarini saqlaydi.
  Admin modeli `voice_seconds` metrikasini qabul qiladi. Masofaviy
  agregat jo‘natish sozlanmagan. Tokenlar va API xarajati nol.
- `VOICE_AI_ON=false` masofaviy AI providerlarini o‘chiq saqlaydi.
  Whisper, OpenAI va Gemini kelajakda narx, maxfiylik va rozilik
  alohida tasdiqlanganda bir xil adapterga ulanishi mumkin.

78–79 sinovlari deterministik parser hamda brauzerda mock mikrofonni
tekshiradi. Android nutq paketlari va haqiqiy mikrofon qurilmada
alohida tekshiriladi.
