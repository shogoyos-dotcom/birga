import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {qualityFlags,normalizeNumbers} from './localization-quality.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const raw = read('../docs/localization/catalog-04-13.json');
const {locales, messages} = JSON.parse(raw);
assert.deepEqual(locales.map(({code}) => code), ['hi','es','pt-BR','id','ar','tr','fr','ur','bn','vi']);
assert.deepEqual(locales.filter(({dir}) => dir === 'rtl').map(({code}) => code), ['ar','ur']);
assert.ok(locales.every(({name, dir}) => name.trim() && ['ltr','rtl'].includes(dir)));

const source = read('../src/index.html');
const dictionary = source.match(/var I18N = \{([\s\S]*?)\r?\n\};/)[1];
const declaredKeys=[...dictionary.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*\[/gm)].map(([,key])=>JSON.parse(key));
const legacyKeys=new Set(declaredKeys);
const duplicateKeys=declaredKeys.filter((key,index)=>declaredKeys.indexOf(key)!==index);
assert.deepEqual(duplicateKeys,[],'Duplicate runtime i18n keys');
const required = [
  'Sozlamalar','Profil','Asosiy','Guruhlar','A‘zolar','Hisobotlar','Hisoblar','Kirim','Chiqim','Valyuta',
  'Naqd pul','Ombor','Tovarlar','Tovar nomi','Miqdor','Prihod','Rasxod','Foyda','Summa','Jami','Sana','Izoh',
  'Qidirish…','Saqlash','Bekor qilish','Tahrirlash','O‘chirish','Qo‘shish','Yaratish','Yopish','Ulashish',
  'Kirish','Chiqish','Parol','Oflayn',
];
assert.ok(required.every(key => Object.hasOwn(messages, key)), 'Missing required core translation key');
const keys = Object.keys(messages);
const rawKeys = [...raw.matchAll(/^ {4}("(?:[^"\\]|\\.)*"):\s*\[/gm)].map(([, key]) => JSON.parse(key));
assert.equal(rawKeys.length, new Set(rawKeys).size, 'Duplicate catalog keys');
assert.deepEqual(rawKeys, keys, 'Catalog entries must use the canonical JSON row format');

for (const [key, values] of Object.entries(messages)) {
  assert.ok(legacyKeys.has(key), `Unknown application key: ${key}`);
  assert.ok(Array.isArray(values) && values.length === locales.length, `Wrong locale count: ${key}`);
  for (const [index, value] of values.entries()) {
    const {code} = locales[index];
    assert.ok(typeof value === 'string' && value.trim(), `Missing translation: ${key} / ${code}`);
    assert.doesNotMatch(value, /[<>\uFFFD]/u, `Invalid translation: ${key} / ${code}`);
  }
}

const store = JSON.parse(read('../docs/localization/play-short-descriptions.json'));
assert.deepEqual(Object.keys(store), ['uz','en-US','ru-RU','hi-IN','es-ES','es-419','pt-BR','id','ar','tr-TR',
  'fr-FR','ur','bn-BD','vi','de-DE','ja-JP','ko-KR','zh-CN','it-IT','th','fil']);
assert.ok(Object.values(store).every(value => value.trim() && [...value].length <= 80));
assert.equal(new Set(Object.values(store)).size, Object.keys(store).length);
const listings = JSON.parse(read('../docs/localization/play-listing-drafts.json'));
assert.deepEqual(Object.keys(listings),Object.keys(store));
for(const [code,{title,description,updates}] of Object.entries(listings)){
  assert.ok(title.startsWith('AllWallet') && [...title].length<=30,`Invalid app title: ${code}`);
  assert.ok(description.trim() && [...description].length<=4000,`Invalid description: ${code}`);
  assert.ok(updates.trim() && [...updates].length<=500,`Invalid update text: ${code}`);
}
console.log('PASS — 21 listing drafts including both Spanish variants');

const draftDir = new URL('../docs/localization/drafts/', import.meta.url);
const seen = new Map();
const draftLocales = new Set([...locales.map(({code})=>code),'de','ja','ko','zh-CN','it','th','fil']);
const glossary = JSON.parse(read('../docs/localization/finance-glossary.json'));
const reviewed = JSON.parse(read('../docs/localization/reviewed-finance.json'));
assert.deepEqual(Object.keys(glossary.locales),['uz','en','ru',...draftLocales]);
assert.deepEqual(Object.keys(reviewed.locales),[...draftLocales]);
assert.equal(new Set(glossary.terms).size,glossary.terms.length);
for(const row of Object.values(glossary.locales)){
  assert.equal(row.length,glossary.terms.length);
  assert.ok(row.every(term=>term.trim()));
}
for(const [key,term] of Object.entries(reviewed.terms)){
  assert.ok(legacyKeys.has(key) && glossary.terms.includes(term));
}
for(const key of reviewed.keys)assert.ok(legacyKeys.has(key));
const deletionIndex=reviewed.keys.indexOf('Tasdiqlash uchun DELETE yozing');
assert.ok(deletionIndex>=0);
for(const row of Object.values(reviewed.locales)){
  assert.equal(row.length,reviewed.keys.length);
  assert.ok(row.every(value=>value.trim() && !/[<>\uFFFD]/u.test(value)));
  assert.equal(row[deletionIndex].match(/\bDELETE\b/g)?.length,1);
}
assert.equal(glossary.locales.hi[glossary.terms.indexOf('snooze_day')],'एक दिन के लिए टालें');
assert.equal(reviewed.locales.hi[reviewed.keys.indexOf('Ombor qoldig‘ini tekshiring.')],'स्टॉक में बची मात्रा जाँचें।');
const english = new Map([...dictionary.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*(\[\s*"(?:[^"\\]|\\.)*"\s*,\s*"(?:[^"\\]|\\.)*"\s*\])/gm)]
  .map(([,key,pair])=>[JSON.parse(key),JSON.parse(pair)[1]]));
const catalogRows=new Map(locales.map(({code},index)=>[
  code,new Map(Object.entries(messages).map(([key,values])=>[key,values[index]]))
]));
const phaseF6=JSON.parse(read('../docs/localization/reviewed-phase06.1F.6.json'));
const phaseF7=JSON.parse(read('../docs/localization/reviewed-phase06.1F.7.json'));
const phaseF8=JSON.parse(read('../docs/localization/reviewed-phase06.1F.8.json'));
const phaseF9=JSON.parse(read('../docs/localization/reviewed-phase06.1F.9.json'));
const phaseF10=JSON.parse(read('../docs/localization/reviewed-phase06.1F.10.json'));
const packet10=['hi','pt-BR','id','tr'];
const packet9=['fr','bn','vi','de'];
const completeLocales=['es','ar','ur'];
const packet7=['it','th','fil'];
const cjk=['ja','ko','zh-CN'];
const allComplete=new Set([...completeLocales,...packet7,...cjk,...packet9,...packet10]);
assert.deepEqual(allComplete,draftLocales,"Every QA language needs full hash coverage");
// Spanish cognates, abbreviations and literal platform names. Every allowed
// match must still pass the per-key digest of its effective reviewed text.
const sourcePairs=new Map([...dictionary.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*(\[\s*"(?:[^"\\]|\\.)*"\s*,\s*"(?:[^"\\]|\\.)*"\s*\])/gm)]
  .map(([,key,pair])=>[JSON.parse(key),JSON.parse(pair)]));
function literal(code,key,value) {
  // These labels are identical across languages. Never exempt an unreviewed
  // spelling, a masked draft with different text, or a different source pair.
  if(phaseF10.locales[code]?.[key]){
    const identical={
      'pt-BR':['Android (Chrome)','Havola','Jami','Oflayn'],
      id:['Restoran','yan','fev','mar','apr','iyn','iyl','sen','okt','noy','Android (Chrome)',
          'Kafe / Restoran','Holati','Tahrirlash','Sentabr','Noyabr','Profil','Aprel','Email','gramm','Jami',"so'm"],
      tr:['mar','may','Android (Chrome)','Kafe / Restoran','Profil','(siz)','gramm','Mart','litr','metr','Hafta','Tarif']
    };
    return !!identical[code]?.includes(key) &&
      reviewHash(key,sourcePairs.get(key),value)===phaseF10.locales[code][key];
  }
  if(phaseF9.locales[code]?.[key]){
    const identical={
      fr:['Klient','Jami',"so'm",'— qoldiq','litr','Manba','Restoran','Pauza','Sana',
          'Android (Chrome)','Animatsiya','Zametkalar','Zametka','Zametka +','Profil','Izoh','Turi'],
      vi:["so'm",'Android (Chrome)'],
      de:['Tarif','qop','Sentabr','Avgust','Noyabr','Aprel','Oltin','Holati','Havola',
          'Profil','Nomi (A → Z)','Nomi (Z → A)','Ilova','Ism']
    };
    return !!identical[code]?.includes(key) &&
      reviewHash(key,sourcePairs.get(key),value)===phaseF9.locales[code][key];
  }
  // Natural month abbreviations and borrowed UI labels in the AI-reviewed subset.
  // Require the exact reviewed value and its source digest, even for a literal.
  if(phaseF7.locales[code]?.[key]){
    const identical={
      it:['fev','mar','apr','noy','Android (Chrome)','Havola','Asosiy','Ilova'],
      fil:['Android (Chrome)','Havola','Profil','Email','Ilova'],
    };
    return identical[code]?.includes(key);
  }
  if(!phaseF6.locales[code]?.[key])return false;
  if(key==='Android (Chrome)')return value===key;
  return code==='es' && ['Tarif','yo‘q','+ shaxsiy','Jami','YAKUNIY emas','fev','mar','may','iyn','iyl','okt','noy','Xatolik:','Qo‘lda'].includes(key);
}
const findings=[];
function inspect(code,key,value){
  const flags=qualityFlags(code,key,value,english.get(key)||key);
  if(flags.length)findings.push({code,key,value,flags});
}
const preservedTokens=/AllWallet|SQLite|Supabase|Google Play|AI Smart Check|AI Voice|Android|Chrome|(?<![A-Za-z0-9])(?:SQL|UZS|USD|EUR|RUB|KZT|SHA-256|XLSX|CSV|PDF|FIFO|OCR|PIN|DELETE)(?![A-Za-z0-9])|[←→›+]|\{[^{}]+\}|%[sd]|[0-9]+(?:[.,][0-9]+)*/gu;
for (const filename of existsSync(draftDir) ? readdirSync(draftDir).filter(name=>/^\d{2}\.json$/.test(name)) : []) {
  const drafts = JSON.parse(read(`../docs/localization/drafts/${filename}`));
  const packet = new Set();
  for (const [code, rows] of Object.entries(drafts)) {
    assert.ok(draftLocales.has(code), `Unknown draft locale: ${code}`);
    if (!seen.has(code)) seen.set(code,new Set());
    for (const [key, value] of Object.entries(rows)) {
      assert.ok(legacyKeys.has(key) && !seen.get(code).has(key), `Unknown or repeated draft: ${code}/${key}`);
      assert.ok(!locales.some(locale=>locale.code===code) || !Object.hasOwn(messages,key), `Existing core translation overwritten: ${code}/${key}`);
      assert.ok(value.trim() && (literal(code,key,value) || ![key,english.get(key)].some(original=>original.toLowerCase()===value.toLowerCase())),
        `Missing or copied translation: ${code}/${key}`);
      assert.doesNotMatch(value, /[<>\uFFFD]/u);
      assert.ok(!/\bDELETE\b/.test(english.get(key)) || /\bDELETE\b/.test(value), 'Account confirmation token changed');
      if(['09.json','10.json'].includes(filename)){
        const requiredTokens=english.get(key).match(preservedTokens)||[];
        const actual=(['bn','hi'].includes(code)?normalizeNumbers(value):value).match(preservedTokens)||[];
        for(const token of new Set(requiredTokens)){
          assert.ok(actual.filter(item=>item===token).length>=requiredTokens.filter(item=>item===token).length,
            `Changed protected token ${token}: ${code}/${key}`);
        }
      }
      seen.get(code).add(key);
      packet.add(key);
      inspect(code,key,value);
      if(!catalogRows.has(code))catalogRows.set(code,new Map());
      catalogRows.get(code).set(key,value);
    }
  }
  assert.ok(packet.size>=100 && packet.size<=200, `Invalid packet size: ${filename}/${packet.size}`);
  console.log(`PASS — draft packet ${filename}, ${packet.size} source keys; automatic checks`);
}

const reviewedKeys=new Set([...reviewed.keys,...Object.keys(reviewed.terms)]);
const financialReview=JSON.parse(read('../docs/localization/reviewed-phase06.1F.2.json'));
const phaseF3=JSON.parse(read('../docs/localization/reviewed-phase06.1F.3.json'));
const phaseF5=JSON.parse(read('../docs/localization/reviewed-phase06.1F.5.json'));
const phaseF4=JSON.parse(read('../docs/localization/reviewed-phase06.1F.4.json'));
assert.equal(phaseF4.sourceCommit,'cc820dbfb370cb37a090b2cf1b011fb53fc27f35');
assert.deepEqual(Object.keys(phaseF4.locales),['ja','ko','zh-CN']);
const phaseG=JSON.parse(read('../docs/localization/reviewed-phase06.1G.json'));
const extension=JSON.parse(read('../docs/localization/ui-g.json'));
assert.equal(phaseG.sourceCommit,'e86996c3bcda4eca84d8f146e958523ecd3df7c1');
const gKeys=Object.values(phaseG.topics).flat();
assert.deepEqual(gKeys,Object.keys(extension));
assert.deepEqual(Object.keys(phaseG.locales),[...draftLocales]);
for(const code of draftLocales)assert.deepEqual(Object.keys(phaseG.locales[code]),gKeys);
for(const [key,translations] of Object.entries(extension)){
  assert.deepEqual(Object.keys(translations),[...draftLocales]);
  for(const [code,text] of Object.entries(translations)){
    assert.ok(!catalogRows.get(code).has(key) && !reviewedKeys.has(key));
    assert.ok(text.trim() && !/[<>�⁇]/u.test(text));
    const pair=sourcePairs.get(key);
    assert.ok(pair?.every(t=>t.trim()));
    assert.equal(reviewHash(key,pair,text),phaseG.locales[code][key],code+'/'+key);
    assert.deepEqual(f9Tokens(text),f9Tokens(pair[1]),code+'/'+key+' functional tokens');
    inspect(code,key,text);
    catalogRows.get(code).set(key,text);
  }
}
const reviewSets=[phaseF3,phaseF4,phaseF5,phaseF6,phaseF7,phaseF8,phaseF9,phaseF10,phaseG];
assert.equal(phaseF6.sourceCommit,'2d6e8c671d52a7f105d66c295c109baa03d71f40');
const allTopics=Object.values(phaseF6.topics).flat();
assert.equal(allTopics.length,1082,'historical F.6 source set');
assert.deepEqual([...allTopics,...gKeys].sort(),declaredKeys.slice().sort(),'Every key must have exactly one context');
for(const code of completeLocales)assert.deepEqual(Object.keys(phaseF6.locales[code]),allTopics);
assert.equal(phaseF7.sourceCommit,'ee42f95d3da9d33075826bbcc362c7eed3e1aca0');
assert.equal(phaseF8.sourceCommit,'9a912340df0530a3ade4713d5599b8d13c674d80');
// Reconstruct the outstanding keys at the time of each review. Later
// packets cannot fill holes in earlier reviews or count a key twice.
assert.equal(phaseF9.sourceCommit,'2566a91923f8f1490fa65d9f58d87085ab9856e5');
assert.equal(phaseF10.sourceCommit,'1e54efa711ddadb07d12f9f415633575691d59f0');
for(const [packet,codes] of [[phaseF7,packet7],[phaseF8,cjk],[phaseF9,packet9],[phaseF10,packet10]]){
  assert.deepEqual(Object.keys(packet.locales),codes);
  const prior=reviewSets.slice(0,reviewSets.indexOf(packet));
  for(const code of codes){
    const earlier=new Set(prior.flatMap(p=>Object.keys(p.locales[code]||{})));
    const remaining=Object.entries(phaseF6.topics)
      .map(([topic,keys])=>[topic,keys.filter(key=>!earlier.has(key))]).filter(([,keys])=>keys.length);
    assert.deepEqual(packet.topics,Object.fromEntries(remaining),code+' context mismatch');
    assert.deepEqual(Object.keys(packet.locales[code]),remaining.flatMap(([,keys])=>keys),code+' pending reviews');
  }
}
const trialKeys=['Bepul sinov','Sinov','30 kunlik bepul sinov','Premium ni 30 kun sinash','Business ni 30 kun sinash','Qolgan kun','kun qoldi','bepul','ishlatilgan'];
assert.deepEqual(phaseF6.trialKeys,trialKeys);
for(const code of draftLocales){
  for(const key of trialKeys){
    assert.equal(reviewSets.filter(set=>set.locales[code]?.[key]).length,1,'Missing or repeated trial review '+code+'/'+key);
  }
  if(!completeLocales.includes(code))assert.ok(Object.keys(phaseF6.locales[code]||{}).every(key=>trialKeys.includes(key)));
}
assert.ok(Object.keys(phaseF6.locales).every(code=>draftLocales.has(code)));
const priorityKeys=Object.values(phaseF4.topics).flat();
assert.equal(new Set(priorityKeys).size,priorityKeys.length,'Duplicate CJK review topic entry');
assert.equal(priorityKeys.length,758,'F.4 topic manifest lost a source key');
for(const [code,rows] of Object.entries(phaseF4.locales)){
  assert.deepEqual(Object.keys(rows).sort(),priorityKeys.slice().sort(),code+' must cover the entire CJK topic list');
  assert.ok([...reviewedKeys].every(key=>Object.hasOwn(rows,key)),code+' legacy keys must be rechecked');
}
assert.equal(phaseF5.sourceCommit,'bec8e9ab5ad2bad58f1ed274832f347700561bfa');
assert.deepEqual(Object.keys(phaseF5.locales),['it','th','fil']);
for(const [topic,keys] of Object.entries(phaseF4.topics))assert.deepEqual(phaseF5.topics[topic],keys);
const nextKeys=Object.values(phaseF5.topics).flat();
assert.equal(new Set(nextKeys).size,nextKeys.length,'Repeated F.5 context');
for(const [code,rows] of Object.entries(phaseF5.locales)){
  assert.deepEqual(Object.keys(rows),nextKeys,code+' review must cover every assigned key');
  assert.ok(['Bepul sinov','Sizga qaytariladi','Zaxira va tiklash','Sozlamalar','Parolni takrorlang'].every(k=>rows[k]));
}
assert.match(phaseF3.sourceCommit,/^[0-9a-f]{40}$/);
assert.deepEqual(Object.keys(phaseF3.locales),['fr','bn','vi','de']);
assert.equal(sourcePairs.get('+ shaxsiy')[1],'+ personal');
assert.deepEqual(Object.keys(financialReview),['hi','pt-BR','id','tr']);
const total=legacyKeys.size;
const qaContext=enabled=>vm.createContext({window:{ALLWALLET_QA_LANGUAGES:enabled,ALLWALLET_LOCALE_CATALOG:{locales}},state:{settings:{lang:'uz'}}});
const app=qaContext(true),publicApp=qaContext(false);
vm.runInContext(source.slice(source.indexOf('var LANGS ='),source.indexOf('/* harf hisoblanadigan')),publicApp);
assert.deepEqual(Array.from(publicApp.LANGS,row=>row[0]),['uz','ru','en']);
vm.runInContext(source.slice(source.indexOf('var LANGS ='),source.indexOf('/* harf hisoblanadigan')),app);
const guideManifest=JSON.parse(read('../docs/user-guide/locales.json'));
assert.deepEqual(guideManifest,['uz','ru','en',...draftLocales]);
// Match build.py and openLocalePreview: core, then packets, then terminology overrides.
// A draft masked by an override must never be used to validate the displayed translation.
function reviewHash(key,sources,value){
  return createHash('sha256').update(JSON.stringify([key,...sources,value])).digest('hex');
}
const monthLabels=new Map();
for(const names of ['yan fev mar apr may iyn iyl avg sen okt noy dek','Yanvar Fevral Mart Aprel May Iyun Iyul Avgust Sentabr Oktabr Noyabr Dekabr']){
  const short=names.startsWith('yan ');
  const fr=short?'janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.':'janvier février mars avril mai juin juillet août septembre octobre novembre décembre';
  const bn=short?'জানু ফেব মার্চ এপ্রি মে জুন জুলাই আগ সেপ্টে অক্টো নভে ডিসে':'জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর';
  const de=short?'Jan. Feb. März Apr. Mai Juni Juli Aug. Sept. Okt. Nov. Dez.':'Januar Februar März April Mai Juni Juli August September Oktober November Dezember';
  const hi=short?'जन॰ फ़र॰ मार्च अप्रैल मई जून जुल॰ अग॰ सित॰ अक्टू॰ नव॰ दिस॰':'जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर';
  const pt=short?'jan. fev. mar. abr. mai. jun. jul. ago. set. out. nov. dez.':'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro';
  const id=short?'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des':'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember';
  const tr=short?'Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara':'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık';
  const chinese='一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ');
  names.split(' ').forEach((key,i)=>monthLabels.set(key,{
    hi:hi.split(' ')[i],'pt-BR':pt.split(' ')[i],id:id.split(' ')[i],tr:tr.split(' ')[i],
    fr:fr.split(' ')[i],bn:bn.split(' ')[i],de:de.split(' ')[i],vi:(short?'thg ':'Tháng ')+(i+1),
    ja:(i+1)+'月',ko:(i+1)+'월','zh-CN':(names.startsWith('yan ')?i+1:chinese[i])+'月',
  }));
}
function f9Tokens(text){
  const normalized=normalizeNumbers(text);
  return [...(normalized.match(preservedTokens)||[]),
    ...(normalized.match(/⟳|✓|°|\bMB\b|Samsung Internet|Safari|iPhone|iPad|SETUP\.md|=|%|−|AI Business|🔒/gu)||[])].sort();
}
assert.deepEqual(f9Tokens('১৬০,০০০ UZS + ১০% = ০'),f9Tokens('160,000 UZS + 10% = 0'));
assert.notDeepEqual(f9Tokens('১০ − ১'),f9Tokens('10 + 1'));
assert.notDeepEqual(f9Tokens('১০ − ১'),f9Tokens('10 − 2'));
assert.deepEqual(f9Tokens('१६०,००० UZS + १०% = ०'),f9Tokens('160,000 UZS + 10% = 0'));
for(const changed of ['१० + १%', '१० − १', '१० − २%']){
  assert.notDeepEqual(f9Tokens('१० − १%'),f9Tokens(changed));
}
const coverage=[...draftLocales].map(code=>{
  const legacy=new Set([...reviewedKeys,...(financialReview[code]||[])]);
  const combined=catalogRows.get(code);
  for(const [key,term] of Object.entries(reviewed.terms))combined.set(key,glossary.locales[code][glossary.terms.indexOf(term)]);
  reviewed.keys.forEach((key,i)=>combined.set(key,reviewed.locales[code][i]));
  for(const key of financialReview[code]||[]){
    assert.ok(!reviewedKeys.has(key)&&combined.has(key),`Invalid manual review entry: ${code}/${key}`);
  }
  const hashed=new Set();
  let upgraded=0;
  for(const phase of reviewSets){
    for(const [key,digest] of Object.entries(phase.locales[code]||{})){
      const value=combined.get(key);
      assert.ok(value&&sourcePairs.has(key)&&!hashed.has(key),`Invalid semantic review: ${code}/${key}`);
      const pair=sourcePairs.get(key);
      assert.equal(reviewHash(key,pair,value),digest,`Source or translation changed; re-review ${code}/${key}`);
      assert.doesNotMatch(value,/\bOwed\b|\p{Script=Cyrillic}/u,`Foreign wording in semantic review: ${code}/${key}`);
      if(phase===phaseF9||phase===phaseF10){
        if([key,pair[1]].some(text=>text.toLowerCase()===value.toLowerCase()))
          assert.ok(literal(code,key,value),'Unreviewed literal '+code+'/'+key);
        const month=monthLabels.get(key);
        if(month)assert.equal(value,month[code],code+' calendar '+key);
        else{
          // Preserve the explicit zero and legacy calculation from the Uzbek UI.
          const origin=key==='Har bir a’zoga summa yoki 0 kiriting.' || key.startsWith('Umumiy natija = sotuv +') ? key : pair[1];
          assert.deepEqual(f9Tokens(value),f9Tokens(origin),'Functional tokens '+code+'/'+key);
        }
        if(key.startsWith('Nomi ('))assert.equal(value.match(/[AZ] → [AZ]/u)?.[0],key.slice(6,-1),key);
        assert.doesNotMatch(value,/\b(?:Owed|yourself|sign up|free trial|please|income|inventory|yours|qaytariladi|sinov|zaxira|mahsulot)\b|\p{Script=Han}/iu,code+'/'+key);
      }
      if(phase===phaseF4){
        const residual=value.replace(/AI Smart Check|AI Voice|AI Business|Face ID|Google Play|Premium|Business|AllWallet|DELETE|PIN|OCR|UZS|FIFO|AI|XLSX|CSV|PDF/gu,'');
        assert.doesNotMatch(residual,/[A-Za-z]/u,`Unexpected untranslated text: ${code}/${key}`);
        // The Japanese glossary spells ‘one day’ as 1日. The amount prompt uses
        // the source key's explicit 0 even though English spells it out.
        const protectedValues=text=>(text.match(preservedTokens)||[]).sort();
        const expected=key==='Bir kun kechiktirish'&&code==='ja'?['1']:
          key==='Har bir a’zoga summa yoki 0 kiriting.'?['0']:protectedValues(pair[1]);
        assert.deepEqual(protectedValues(value),expected,`CJK functional tokens: ${code}/${key}`);
      }
      if(phase===phaseF8){
        // Month labels naturally introduce a numeric month in all three languages.
        const residual=value.replace(/Samsung Internet|SETUP\.md|Supabase|iPhone|iPad|Safari|Chrome|Android|SQL|FIFO|MB|AI|OCR|[AZ] → [AZ]/gu,'');
        assert.doesNotMatch(residual,/[A-Za-z]/u,'Untranslated CJK: '+code+'/'+key);
        const month=monthLabels.get(key);
        if(month){
          assert.equal(value,month[code],code+' '+key);
        }else{
          // This former formula has a different legacy description in RU/EN.
          const origin=key.startsWith('Umumiy natija = sotuv +')?key:pair[1];
          const tokens=s=>[...(s.match(preservedTokens)||[]),
            ...(s.match(/⟳|✓|°|MB|Samsung Internet|Safari|iPhone|iPad|SETUP\.md|=|<[^>]*>/gu)||[])].sort();
          assert.deepEqual(tokens(value),tokens(origin),'CJK UI tokens: '+code+'/'+key);
        }
        if(key.startsWith('Nomi ('))assert.equal(value.match(/[AZ] → [AZ]/u)?.[0],key.slice(6,-1),key);
        assert.doesNotMatch(value,/[\u202a-\u202e\u2066-\u2069]/u,'Unexpected bidi override');
      }
      if(phase===phaseF5 || phase===phaseF6 || phase===phaseF7){
        // Italian thousands grouping differs from English. The amount prompt
        // spells out zero in English, the old report key only lists FIFO in uz.
        const tokens=text=>(text.replace(/2[., ]500/g,'2500').match(preservedTokens)||[]).sort();
        const origin=key==='Har bir a’zoga summa yoki 0 kiriting.' || key.startsWith('Umumiy natija = sotuv +') ? key : pair[1];
        assert.deepEqual(tokens(value),tokens(origin),'Functional tokens: '+code+'/'+key);
        assert.doesNotMatch(value,/\b(?:Owed|your|yourself|sign up|free trial|please|income|revenue|inventory|debt|yours|qaytariladi|sinov|zaxira|mahsulot)\b|\p{Script=Han}/iu,code+'/'+key);
      }
      if(phase===phaseF7){
        const markers=s=>(s.match(/⟳|✓|°|\bMB\b|Samsung Internet|Safari|<[^>]*>/gu)||[]).sort();
        assert.deepEqual(markers(value),markers(pair[1]),'UI tokens: '+code+'/'+key);
      }
      if(phase===phaseF6){
        assert.doesNotMatch(value,/[\u202a-\u202e\u2066-\u2069]/u,'Use markup for bidi isolation');
        if(key.includes('30 kun sinash'))assert.ok(value.includes(key.split(' ')[0]),'Preserve the plan name');
      }
      if(legacy.delete(key))upgraded++;
      hashed.add(key);
    }
  }
  const missing=[...legacyKeys].filter(key=>!combined.has(key));
  const draft=combined.size-legacy.size-hashed.size;
  if(allComplete.has(code)){
    assert.deepEqual([draft,hashed.size,legacy.size,missing.length],[0,total,0,0],code);
  }
  app.readyLanguages.set(code,Object.fromEntries(combined));
  app.state.settings.lang=code;
  const active=app.LANGS.some(([locale])=>locale===code)&&app.lang()===code;
  assert.equal(active,true,code+' not selectable in QA');
  const suspicious=[...combined].filter(([key,value])=>qualityFlags(code,key,value,english.get(key)||key).length).length;
  return {code,draft,hashed:hashed.size,legacy:legacy.size,upgraded,suspicious,missing,integrated:active?combined.size:0};
});
const newlyBound=coverage.filter(({code})=>packet9.includes(code));
assert.equal(newlyBound.length,packet9.length);
for(const {code,upgraded} of newlyBound){
  for(const key of reviewedKeys)assert.ok(Object.hasOwn(phaseF9.locales[code],key),code+' unbound legacy '+key);
  assert.equal(upgraded,reviewedKeys.size,code+' legacy count');
}
assert.equal(newlyBound.reduce((n,r)=>n+r.upgraded,0),60);
const lastLegacy=coverage.filter(row=>packet10.includes(row.code));
for(const {code,upgraded} of lastLegacy){
  const previous=new Set([...reviewedKeys,...financialReview[code]]);
  assert.equal(previous.size,35,code+' financial and F.2 history');
  for(const key of previous)assert.ok(Object.hasOwn(phaseF10.locales[code],key),code+' unbound legacy '+key);
  assert.equal(upgraded,previous.size,code+' must migrate each legacy value once');
}
assert.equal(lastLegacy.reduce((n,r)=>n+r.upgraded,0),140);
const missingTotal=coverage.reduce((sum,row)=>sum+row.missing.length,0);
const missingKeys=new Set(coverage.flatMap(row=>row.missing));
function requireFull(rows){
  assert.deepEqual(new Set(rows.map(row=>row.code)),draftLocales);
  for(const {code,draft,legacy,missing,hashed} of rows){
    assert.deepEqual([draft,legacy,missing.length,hashed],[0,0,0,total],code+' has incomplete hash coverage');
  }
}
if(process.argv.includes('--require-full')){
  requireFull(coverage);
  // A catalog with every key present but one unreviewed value must fail.
  assert.throws(()=>requireFull(coverage.map((r,i)=>i?r:{...r,hashed:r.hashed-1,draft:1})),/incomplete hash/);
  assert.equal(missingTotal,0,coverage.filter(row=>row.missing.length).map(row=>row.code+': '+row.missing.join(', ')).join('\n'));
}
function guideColumns(code){
  const guide=existsSync(new URL('../docs/user-guide/'+code+'.md',import.meta.url));
  const pdf=existsSync(new URL('../docs/user-guide/pdf/AllWallet-User-Guide-'+code.toUpperCase()+'.pdf',import.meta.url));
  if(guide){
    const chapters=[...read('../docs/user-guide/'+code+'.md').matchAll(/^## (\d\d)\. /gm)].map(([,n])=>Number(n));
    assert.deepEqual(chapters,Array.from({length:41},(_,i)=>i+1),code+' guide chapter sequence');
  }
  return (guide?'41 bob':'Ochiq')+' | '+(pdf?'Mavjud':'Ochiq');
}
const sum=field=>coverage.reduce((n,row)=>n+row[field],0);
const totals={draft:sum('draft'),hashed:sum('hashed'),legacy:sum('legacy'),upgraded:sum('upgraded')};
const priorCount=draftLocales.size*reviewedKeys.size+Object.values(financialReview).flat().length;
assert.equal(totals.hashed,reviewSets.flatMap(p=>Object.values(p.locales)).reduce((n,m)=>n+Object.keys(m).length,0));
assert.equal(totals.legacy+totals.upgraded,priorCount);
for(const row of coverage.filter(row=>phaseF4.locales[row.code]||phaseF5.locales[row.code])){
  assert.equal(row.legacy,0);
  assert.equal(row.upgraded,reviewedKeys.size);
}
assert.equal(totals.draft+totals.legacy+totals.hashed+missingTotal,total*coverage.length);
const table=[
  total+' noyob UI kalit · '+coverage.length+' yangi til · '+total*coverage.length+' zarur qiymat · '+totals.draft+
    ' qoralama · '+totals.hashed+' xeshli · '+totals.legacy+' eski qayd · '+missingTotal+' yetishmaydi · '+missingKeys.size+' ochiq kalit.',
  '',
  '| Til | Qoralama | Xeshli | Eski qayd | Shubhali | Yetishmaydi | QA interfeysi | Qo‘llanma | PDF |',
  '|---|---:|---:|---:|---:|---:|---:|---|---|',
  ...guideManifest.slice(0,3).map(code=>'| '+code+' | — | — | — | — | 0 | '+total+' | '+guideColumns(code)+' |'),
  ...coverage.map(row=>'| '+row.code+' | '+row.draft+' | '+row.hashed+' | '+row.legacy+' | '+row.suspicious+' | '+row.missing.length+' | '+row.integrated+' | '+guideColumns(row.code)+' |'),
].join('\n');
const statusFile=new URL('../docs/localization/LOCALIZATION-STATUS.md',import.meta.url);
const status=read('../docs/localization/LOCALIZATION-STATUS.md').replace(/\r\n/g,'\n');
const block=/<!-- localization-coverage -->[\s\S]*?<!-- \/localization-coverage -->/;
assert.ok(block.test(status),'Missing status markers');
const updated=status.replace(block,()=>`<!-- localization-coverage -->
${table}
<!-- /localization-coverage -->`);
if(process.argv.includes('--write-status'))writeFileSync(statusFile,updated);
if(process.argv.includes('--check-status'))assert.equal(status,updated,'Regenerate LOCALIZATION-STATUS.md with --write-status');
for(const {code} of locales)for(const [key,value] of Object.entries(messages))inspect(code,key,value[locales.findIndex(locale=>locale.code===code)]);
if(process.argv.includes('--quality-report'))console.log(JSON.stringify(findings,null,2));
assert.deepEqual(findings,[],'Repair flagged packet translations; use --quality-report');
assert.ok(coverage.every(row=>row.suspicious===0),'Repair flags in the effective locale catalogs');
assert.deepEqual(qualityFlags('hi','test','⁇ �','Example'),['corrupt','no-text']);
assert.ok(qualityFlags('tr','test','söz '.repeat(10),'Example').includes('repetition'));
assert.ok(qualityFlags('id','test','nilai','Value UZS 20 {amount}').includes('protected-token'));
assert.ok(qualityFlags('hi','test','English despite locale','Example').includes('script'));
assert.ok(qualityFlags('tr','Sizga qaytariladi','Sizin için öfkeli','Owed to you').includes('reviewed-meaning'));
for(const [code,key,value] of [['ja','Ombor','発明'],['ja','+ Yangi ombor','+ 新しいインベンチャー'],['ko','Yangi ombor','새로운 인테리어'],['ko','Obuna','서명'],['zh-CN','Sizga qaytariladi','向你发誓'],['ko','Bepul sinov','자유재판']]){
  assert.ok(qualityFlags(code,key,value,english.get(key)).includes('reviewed-meaning'));
}
for(const [code,key,value] of [['it','Bepul sinov','Il processo libero'],['th','Sizga qaytariladi','โซฟาสําหรับคุณ'],['fil','Zaxira va tiklash','Backup at pag-aaral']]){
  assert.ok(qualityFlags(code,key,value,english.get(key)).includes('reviewed-meaning'));
}
for(const [code,key,bad] of [
  ['ja','Rasmni kesish','植物イメージ'],['ko','Rasmni kesish','식물 이미지'],['zh-CN','Rasmni kesish','植物图像'],
  ['ja','O‘ng','正しい'],['zh-CN','O‘ng','正确的'],['ja','YAKUNIY emas','予防'],['zh-CN','YAKUNIY emas','预防性'],
  ['hi','Rasmni kesish','फसल की छवि'],['id','O‘ng','yang benar'],['tr','YAKUNIY emas','Provansal'],
  ['id','Yangilash','Bersihkan'],['pt-BR','Yangilash','Refresco'],['pt-BR','Davom etish','Resumo'],
  ['tr','Saqlamasdan chiqish','Değişimleri kaydetmek.'],['tr','Oxirgi o‘zgarishni qaytarish','Son Değişim'],
  ['fr','Yangilash','Réfrigérer'],['fr','Yangilanmoqda…','Réfrigérations...'],
  ['fr','Pauza','Pâques'],['fr','Davom etish','Résumé'],
  ['bn','Yangi bildirishnomalar yo‘q.','নতুন কোনো বিজ্ঞাপন নেই।'],
  ['vi','mar','biển'],['de','YAKUNIY emas','Vorbeugung'],
  ['ja','Davom etish','リズム'],['ko','Davom etish','리스본'],['zh-CN','Davom etish','回复'],
  ['ja','Oxirgi o‘zgarishni qaytarish','最後の変化'],['ko','Oxirgi o‘zgarishni qaytarish','마지막 변화'],
  ['zh-CN','Oxirgi o‘zgarishni qaytarish','最后的变化'],
  ['ko','Noaniq nom. Ro‘yxatdan tanlang.','명확한 이름 : 목록에서 선택합니다.'],
  ['ko','Ovozdan qoralama tayyorlanadi. Amaliyotni saqlashdan oldin maydonlarni tekshiring.','연설은 프로젝트를 만듭니다.이 필드를 검토하기 전에 저장합니다.'],
  ['it','Yangilash','Rifresco'],['it','Yangilanmoqda…','Riflessioni...'],['it','Zametkalar','Notizie'],
  ['th','Yangilash','การทําความสะอาด'],['th','Yangilanmoqda…','การทําความเย็น'],['th','Qolish','อื่น ๆ'],
  ['fil','Yangilash','Mga Refrigerator'],['fil','Qolish','Tingnan'],
  ['fil','20 MB gacha rasm tanlang.','Mag-aalis ng isang larawan hanggang sa 20 MB.'],
  ['es','Sizga qaytariladi','Oved a ti'],['ur','Men qaytaraman','میں چاہتا ہوں'],['ar','Yalpi foyda','الربح الكبير'],['ar','Bepul sinov','محاكمة مجانية'],['fr','Sinov','procès'],['id','Sinov','Pengadilan']]){
  assert.ok(qualityFlags(code,key,bad,english.get(key)).includes('reviewed-meaning'),code+'/'+key);
}
for(const code of allComplete){
  const row=catalogRows.get(code);
  for(const [a,b] of [['Sizga qaytariladi','Siz qaytarasiz'],['Kim to‘ladi','Kim oldi'],['Yalpi foyda','Sof foyda (taxminiy)'],['Qaytarish','Qaytgan pul'],['Qaytarilgan','Bekor qilingan'],['Kirim','Prihod'],['Chiqim','Rasxod']]){
    assert.notEqual(row.get(a),row.get(b),code+' must distinguish '+a+' and '+b);
  }
}
console.log(`PASS — ${total} keys, ${totals.draft} drafts, ${totals.hashed} hash-bound, ${totals.legacy} legacy (${totals.upgraded} upgraded), ${missingTotal} gaps over ${missingKeys.size} keys`);
