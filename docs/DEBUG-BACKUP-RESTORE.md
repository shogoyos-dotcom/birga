# Debug APK yangilanishi va xavfsiz ko‘chirish

1. Eski APK va yangi APK artefaktlarining SHA-256 qiymatini tekshiring. `apksigner verify --print-certs <apk>` natijasidagi SHA-256 sertifikatlarni solishtiring.
2. Eski ilovada Sozlamalar → zaxira/ko‘chirish orqali JSON zaxira yarating. Uni qurilmadan tashqaridagi shifrlangan joyga nusxalang. Nusxani o‘qish va xeshini tekshiring. Qator sonlari, muhim ID’lar, balans va zaxiradagi canonical SHA-256 ni qayd eting. Guruh ma’lumoti server hisobiga tegishli. Hisobga qayta kirish imkonini oldindan tekshiring.
3. Sertifikatlar mos bo‘lsa, ajratilgan test qurilmasida `adb install -r <apk>` ishlating. Mos kelmasa o‘rnatishni to‘xtating. Eski ilova yoki uning saqlovini avtomatik o‘chirmang. Yangi APKni bir xil imzoli test qurilmasida yoki alohida jismoniy qurilmada oching.
4. Ajratilgan bo‘sh test o‘rnatmasida JSON zaxirani ilova orqali import qiling. Qator soni, ID, balans va canonical SHA-256 ni solishtiring. PIN, biometrik bog‘lanish va sessiya exportga kirmaydi. Guruhlar uchun faqat tegishli staging test hisobida qayta kiring. Farq bo‘lsa eski o‘rnatma va zaxirani saqlang.
