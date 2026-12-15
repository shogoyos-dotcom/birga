/* ============ SINOV (debug) BUILD UCHUN KONFIGURATSIYA ==============
   PHASE 04. Sinov APK si PRODUCTION bazasiga ULANMAYDI: shu faylda
   backend ATAYLAB sozlanmagan. Ilova «Bulut sozlanmagan» holatida
   ochiladi — shaxsiy hamyon, ombor va hisobotlar to'liq ishlaydi,
   guruhlar esa o'chiq turadi.

   Nega shunday: sinov APK si qo'ldan qo'lga o'tadi va emulatorda
   ishga tushadi. Unga production anon kalitini qo'ysak, har sinov
   haqiqiy foydalanuvchilarning bazasiga ulanardi — `AGENTS.md`
   buni taqiqlaydi.

   Alohida sinov Supabase loyihasi bilan sinash kerak bo'lsa, shu
   faylga O'SHA loyihaning manzili va anon kaliti yoziladi.
   Production qiymatlarini BU FAYLGA KO'CHIRMANG. */
window.BIRGA_CONFIG = {
  backend: "supabase",
  apiUrl:  "",
  anonKey: ""
};
window.ALLWALLET_QA_LANGUAGES = true;
