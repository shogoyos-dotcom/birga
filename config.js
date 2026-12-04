/* ============ BIRGA HAMYON — BACKEND KONFIGURATSIYASI ================
   Ilovaning serverga tegishli HAMMA sozlamasi SHU FAYLDA. Kod ichida
   manzil ham, kalit ham qotirilmagan — backend almashtirilganda faqat
   shu fayl va (kerak bo‘lsa) `BE` adapteri o‘zgaradi
   (`BACKEND-KOCHIRISH.md`).

   ⚠️ Bu yerda FAQAT OCHIQ (anon/public) kalit bo‘ladi. Serverning
   maxfiy kaliti brauzerga ham, repoga ham TUSHMAYDI —
   `41-xavfsizlik.mjs` buni har safar tekshiradi.

   | Maydon     | Nima                                                   |
   |------------|--------------------------------------------------------|
   | `backend`  | `supabase` (Cloud) yoki `supabase-selfhosted`          |
   | `apiUrl`   | Project URL / self-hosted Kong manzili                 |
   | `anonKey`  | ochiq `anon` kaliti                                    |

   Eski nomlar (`supabaseUrl`, `supabaseAnonKey`) ham ishlaydi —
   adapter ikkalasini ham tushunadi, ya‘ni eski nusxadagi `config.js`
   bilan ham ilova ishga tushaveradi. */
window.BIRGA_CONFIG = {
  backend: "supabase",
  apiUrl:  "https://smvbzyenejnqrncfjelu.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNtdmJ6eWVuZWpucXJuY2ZqZWx1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkwMzAzMTQsImV4cCI6MjEwNDYwNjMxNH0.wHtnavC9-oXDMDT0aZFlR-neQkBhe3-ORZDQ5FUXDN0",

  /* --- eski nomlar (moslik uchun; yangi kodda ishlatilmaydi) --- */
  supabaseUrl:     "https://smvbzyenejnqrncfjelu.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNtdmJ6eWVuZWpucXJuY2ZqZWx1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkwMzAzMTQsImV4cCI6MjEwNDYwNjMxNH0.wHtnavC9-oXDMDT0aZFlR-neQkBhe3-ORZDQ5FUXDN0"
};
