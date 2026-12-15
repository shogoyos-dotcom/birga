const protectedToken=/\b(?:UZS|USD|EUR|RUB|KZT|DELETE)\b|\{[^{}]+\}|%[sd]|[0-9]+(?:[.,][0-9]+)*/gu;
const repeated=/(\S{1,15})(?:\s*\1){8,}/u;
const corrupt=/[⁇�]/u;
const expectedScript={
  hi:/\p{Script=Devanagari}/u, ar:/\p{Script=Arabic}/u, ur:/\p{Script=Arabic}/u,
  bn:/\p{Script=Bengali}/u, ja:/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  ko:/\p{Script=Hangul}/u, 'zh-CN':/\p{Script=Han}/u, th:/\p{Script=Thai}/u,
};
const documentedTerms=new Map([
  ['hi/Rasmni kesish','तस्वीर क्रॉप करें'],['hi/Oxirgi o‘zgarishni qaytarish','आखिरी बदलाव पूर्ववत करें'],
  ['pt-BR/Yangilash','Atualizar'],['pt-BR/Davom etish','Retomar'],
  ['pt-BR/Oxirgi o‘zgarishni qaytarish','Desfazer a última alteração'],
  ['id/O‘ng','Kanan'],['id/Yangilash','Perbarui'],['id/Oxirgi o‘zgarishni qaytarish','Urungkan perubahan terakhir'],
  ['tr/YAKUNIY emas','Ön sonuç (kesin değil)'],['tr/Saqlamasdan chiqish','Kaydetmeden çık'],
  ['tr/Oxirgi o‘zgarishni qaytarish','Son değişikliği geri al'],
  ['fr/Yangilash','Actualiser'],['fr/Yangilanmoqda…','Actualisation en cours…'],
  ['fr/Davom etish','Reprendre'],['fr/Pauza','Pause'],
  ['bn/Yangi bildirishnomalar yo‘q.','নতুন কোনো বিজ্ঞপ্তি নেই।'],
  ['bn/Balansni ko‘rsatish','ব্যালেন্স দেখান'],['bn/Balansni yashirish','ব্যালেন্স লুকান'],
  ['bn/Saqlamasdan chiqasizmi?','সংরক্ষণ না করেই বের হবেন?'],
  ['vi/mar','thg 3'],['de/YAKUNIY emas','Vorläufiges Ergebnis'],
  ['fr/Oxirgi o‘zgarishni qaytarish','Annuler la dernière modification'],
  ['bn/Oxirgi o‘zgarishni qaytarish','শেষ পরিবর্তনটি আগের অবস্থায় ফিরিয়ে নিন'],
  ['vi/Oxirgi o‘zgarishni qaytarish','Hoàn tác thay đổi gần nhất'],
  ['de/Oxirgi o‘zgarishni qaytarish','Letzte Änderung rückgängig machen'],
  // Crop handles, provisional totals and speech controls refer to distinct actions.
  ['ja/Rasmni kesish','画像を切り抜く'],['ko/Rasmni kesish','이미지 자르기'],['zh-CN/Rasmni kesish','裁剪图片'],
  ['ja/O‘ng','右'],['zh-CN/O‘ng','右侧'],
  ['ja/YAKUNIY emas','暫定値（未確定）'],['zh-CN/YAKUNIY emas','非最终结果'],
  ['ja/Davom etish','再開'],['ko/Davom etish','음성 입력 재개'],['zh-CN/Davom etish','继续录音'],
  ['ja/Oxirgi o‘zgarishni qaytarish','直前の変更を元に戻す'],
  ['ko/Oxirgi o‘zgarishni qaytarish','마지막 변경 되돌리기'],
  ['zh-CN/Oxirgi o‘zgarishni qaytarish','撤销上次更改'],
  ['ko/Noaniq nom. Ro‘yxatdan tanlang.','이름을 정확히 확인할 수 없습니다. 목록에서 선택하세요.'],
  ['ko/Ovozdan qoralama tayyorlanadi. Amaliyotni saqlashdan oldin maydonlarni tekshiring.',
    '음성으로 초안을 만듭니다. 거래를 저장하기 전에 각 항목을 확인하세요.'],
  ['tr/Sizga qaytariladi','Size geri ödenecek'],
  ['tr/Siz qaytarasiz','Geri ödeyeceksiniz'],
  ['pt-BR/Sizga qaytariladi','Você receberá de volta'],
  ['id/Barmoq izi / Face ID','Sidik jari / Face ID'],
  ['it/Yangilash','Aggiorna'],
  ['it/Yangilanmoqda…','Aggiornamento in corso…'],
  ['it/Zametkalar','Note'],
  ['th/Yangilash','รีเฟรช'],
  ['th/Yangilanmoqda…','กำลังรีเฟรช…'],
  ['th/Qolish','อยู่ในแอปต่อ'],
  ['fil/Yangilash','I-refresh'],
  ['fil/Qolish','Manatili sa app'],
  ['fil/20 MB gacha rasm tanlang.','Pumili ng larawang hindi lalampas sa 20 MB.'],
]);

export function normalizeNumbers(text){
  return text.replace(/[০-৯٠-٩۰-۹०-९]/gu,digit=>String(
    digit.codePointAt(0)-[0x09e6,0x0660,0x06f0,0x0966].find(zero=>digit.codePointAt(0)>=zero&&digit.codePointAt(0)<zero+10)
  )).replace(/\b2[.,\u00a0\u202f ]500\b/g,'2500');
}
function tokens(text){
  return normalizeNumbers(text).match(protectedToken)||[];
}

// These flags require language review. A clean score does not establish meaning.
export function qualityFlags(code,key,value,source){
  const flags=[];
  if(corrupt.test(value))flags.push('corrupt');
  if(!/\p{L}/u.test(value))flags.push('no-text');
  if(repeated.test(value))flags.push('repetition');
  const script=expectedScript[code];
  const body=value.replace(/\b(?:AllWallet|Google|Android|Chrome|Face ID|PIN|FIFO|CSV|XLSX|PDF|OCR|[A-Z]{2,})\b/g,'');
  if(script && /\p{L}/u.test(body) && !script.test(body))flags.push('script');
  if(!script && /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Thai}\p{Script=Bengali}\p{Script=Hangul}]/u.test(body))flags.push('script');
  const actual=tokens(value);
  for(const token of tokens(source)){
    const index=actual.indexOf(token);
    if(index<0){flags.push('protected-token');break;}
    actual.splice(index,1);
  }
  // False friends in F.4. These are wrong in inventory, debt and plan contexts.
  const stockOrShare=/ombor|tovar|qoldiq|zaxira|ulush|nisbat|harakat|sotilgan|guruh to‘lovlari/i.test(key);
  if(['ja','ko','zh-CN'].includes(code) && (
    (stockOrShare && /株式|주식|股票|発明|发明|발명|インベンチャー|인테리어/u.test(value)) ||
    (/sinov|obuna|kirish|chiqish|kirilyapti/i.test(key) && /裁判|審判|审判|재판|서명/u.test(value)) ||
    (/qaytar/i.test(key) && /发誓/u.test(value))
  ))flags.push('reviewed-meaning');
  if((code==='it' && /sinov/i.test(key) && /processo|giudizio/i.test(value)) ||
     (code==='th' && /qaytar/i.test(key) && /โซฟา/.test(value)) ||
     (code==='fil' && /tiklash/i.test(key) && /pag-aaral/i.test(value)))flags.push('reviewed-meaning');
  if((/^(?:Bepul sinov|Sinov|30 kunlik bepul sinov)$/.test(key) &&
     /juicio|julgamento|pengadilan|yargılama|soruşturma|procès|verhandlung|verfahren|phiên tòa|বিচার|मुकदमा|अदालत|محاكمة|عدالت|جرائم|مقدمے/iu.test(value)) ||
     (code==='ar' && key==='Yalpi foyda' && /الربح الكبير/u.test(value)) ||
     (code==='es' && key==='Sizga qaytariladi' && /Oved|Owed/iu.test(value)) ||
     (code==='ur' && key==='Men qaytaraman' && /میں چاہتا ہوں/u.test(value)))flags.push('reviewed-meaning');
  const expected=documentedTerms.get(code+'/'+key);
  if(expected && value!==expected)flags.push('reviewed-meaning');
  return flags;
}
