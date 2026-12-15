# Birga Hamyon Admin — izolyatsiyalangan sozlash

Admin saytini `admin/` papkasidan alohida HTTPS origin sifatida joylang.
Sotuv ilovasi yoki Android paketiga bu katalog kiritilmaydi.
Hosting javobida `Content-Security-Policy: frame-ancestors 'none'`,
`X-Content-Type-Options: nosniff` va `Referrer-Policy: no-referrer`
sarlavhalarini sozlang. JavaScript CDN fayli SRI bilan qotirilgan.

## Auth va vakolatlar

`config.example.json` nusxasini `config.json` deb saqlang va izolyatsiyalangan
Supabase URL bilan **publishable/anon** kalitini yozing.
Admin uchun alohida tasdiqlangan Supabase Auth hisobini yarating va
TOTP faktorini Supabase MFA oqimida ro‘yxatdan o‘tkazing. Owner
`birga_admin.members` ga huquqli DBA orqali qo‘shiladi.

| Amal | Owner | Admin | Analyst |
|---|---|---|---|
| Agregatlar, biznes CSV, qoralama tarixi | Ha | Ha | Ha |
| Qoralama saqlash | Ha | Ha |  |
| Rollback, audit, bildirishnomani tasdiqlash | Ha |  |  |

RPC imzolangan JWT’dagi AAL2 va server jadvalidagi faollikni tekshiradi.
Har hisobga bir daqiqada 60 ta ruxsatli RPC. Adminning to‘g‘ridan-to‘g‘ri
jadval imtiyozlari berilmagan. Brauzer sessiyasi xotirada va autentifikatsiya
Bearer orqali, avtomatik yuboriladigan cookie orqali emas.
Auditga parol, token va so‘rov payloadi kirmaydi. Audit bo‘limi takroriy
amallarni ko‘rish uchun oxirgi 40 ta operatsiyani ko‘rsatadi.

## SQL va ma’lumot manbalari

`schema-04-4-admin.sql` — oldingi obuna sxemalaridan keyin izolyatsiyalangan
sinov muhitiga mo‘ljallangan taklif. `schema-04-4-admin-rollback.sql` faqat
admin obyektlarini olib tashlaydi. Rollbackdan oldin zarur admin audit va
qoralamalarni zaxiralang. Productionga SQL qo‘llash alohida tasdiq talab qiladi.

Ro‘yxatlar Auth va obunalar jadvalidan serverda sanaladi. Biznes metrikalari
`birga_admin.metrics` ga sana, ruxsat etilgan kalit va son sifatida kiritiladi.
Serverga xos agregat yuklash operator orqali sozlanadi. Moliyaviy qiymatlar UZS,
komissiya, refund, soliq, AI va server xarajatlari alohida. Sof foyda faqat
davrdagi hamma zarur qiymat mavjud bo‘lsa ko‘rsatiladi. Nol aniq kuzatilgan
qiymat. Wallet, ombor va guruh ma’lumotlari admin RPC orqali olinmaydi.

Supabase monitoring rejasi — [Metrics API](https://supabase.com/docs/guides/observability/metrics)
va [Management API](https://supabase.com/docs/reference/api/introduction) orqali
izolyatsiyalangan yig‘uvchi, keshlangan agregatlar, paneldan doimiy polling yo‘q.
Rasmiy manbada aniqlanmagan trafik, Realtime yoki latency metrikalari bo‘sh qoladi.
AdMob va AI providerlari ulanmagan. Bildirishnoma tasdiqlansa ham yuborilmaydi.
Tarif va bayroq qoralamasi mobil ilova konfiguratsiyasini o‘zgartirmaydi.

## Lokal demo

`python -m http.server 8099 --bind 127.0.0.1` va
`http://127.0.0.1:8099/admin/index.html?demo=1`. Mock rejim localhost’da
alohida belgilangan va xotiradagi namunaviy agregatlarni ishlatadi.
