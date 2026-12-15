# HANDOFF — AllWallet

**06.1G · 522 QA** · [PR #47](https://github.com/shogoyos-dotcom/birga/pull/47). [STATUS](STATUS.md), [TOKEN_RULES](TOKEN_RULES.md), [DATA_SAFETY](DATA_SAFETY.md).

[QA til sinovi va ochiq ishlar](localization/QA-06.1G.md). QA rejimida 20 til, ommaviy tanlov va ovoz/OCR menyularida UZ/RU/EN. [Qo‘llanmalar](localization/USER-GUIDE-PACKETS.md) hamda PDFlar 0.5.22. Asosiy manba src/index.html. Generatsiya uchun tools/build.py ishlating. UI satri o‘zgarsa, [xeshlarni](localization/LOCALIZATION-STATUS.md) mazmuniy tekshiruvdan keyingina yangilang. F paketlari tarixini saqlang.

[Yangilanish](../tests/upgrade-release.json) uchun 521 manbasi e86996c. [Yakuniy imzoli reliz](https://github.com/shogoyos-dotcom/birga/releases/tag/allwallet-v0.5.22-debug-r3) jurnalida brauzer, emulyator va install -r natijalarini ajrating. Ochiq ishlar — mutaxassislar tahriri, barcha xato oynalarini qo‘lda ko‘rish va ajratilgan Xiaomi QA profilida yangilash, kamera, mikrofon hamda biometrika. Production, Play va main o‘zgartirilmaydi.

Birinchi 522 APK va teg 0988f4b manbasiga tegishli. [Birinchi imzoli tekshiruv](https://github.com/shogoyos-dotcom/birga/actions/runs/49637124254/job/152876885502) 521 konfiguratsiyasini 522 bilan solishtirib o‘rnatishdan oldin to‘xtadi. Ikkala APK o‘z manbasiga mos. Faqat QA tekshiruvi tuzatildi. Har bir APK o‘z versiyasidagi config.debug.js bilan solishtiriladi. Yangilanish sinovi yangi yig‘ilgan vaqtinchalik APKni qabul qilmaydi, relizdagi ikkala xeshni talab qiladi.

109-test inglizcha importda o‘zbekcha almashtirish ogohlantirishini aniqladi. Ilova matni tuzatilgani uchun **522 r2** alohida teg va yangi APK bilan tekshirildi. Dastlabki 522 tegi o‘zgarmaydi. Asosiy yangilanish yo‘li 521 → 522 r3. Bir xil kodli 522 nashrlari orasidagi o‘tish NOT VERIFIED.

[522 r2 manbasi](https://github.com/shogoyos-dotcom/birga/commit/98f4d8c00a69b79fb0abe34d44c133ef96f2dba0) va APK xeshi R2 sinovi vaqtida mahkamlangan edi. 107–109 brauzer testlari uchun ilova o‘zgartirilmadi. Playwright 1.49.1 da 107 qayta chizilgan tugmani bosadi va tanlangan bo‘limni tekshiradi. 108 va 109 xavfsizlik siyosatini o‘zgartirmasdan kutadi. Androidda [imzoli yangilanish](https://github.com/shogoyos-dotcom/birga/actions/runs/49640183619/job/152887944897) o‘tdi.

CI brauzer serverida -s dan keyingi yo‘l parametr sifatida yutilgan. Sinovlar to‘xtatildi. Endi server QA papkasidan ochiladi, asosiy config.js arxivga kirmaydi va HTTP orqali berilgan fayl config.debug.js bilan baytma-bayt solishtiriladi. Avvalgi ishga tushirishlarda serverga tashqi so‘rov yuborilganligi tasdiqlanmadi. Reliz manbasi o‘zgarmadi.

R3 da balans kartasi o‘zgardi. Yangi APK va imzo bilan sinov 521 dan boshlanadi. 107-test hamyon rasmi bilan pul matni va tugma kesishmasligini tekshiradi. CI faqat alohida QA papkasidan ishlaydi va brauzerga berilayotgan sozlamani oldindan solishtiradi.
