import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {qualityFlags} from './localization-quality.mjs';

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
      assert.ok(value.trim() && ![key,english.get(key)].some(original=>original.toLowerCase()===value.toLowerCase()),
        `Missing or copied translation: ${code}/${key}`);
      assert.doesNotMatch(value, /[<>\uFFFD]/u);
      assert.ok(!/\bDELETE\b/.test(english.get(key)) || /\bDELETE\b/.test(value), 'Account confirmation token changed');
      if(['09.json','10.json'].includes(filename)){
        const requiredTokens=english.get(key).match(preservedTokens)||[];
        const actual=value.match(preservedTokens)||[];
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
  console.log(`PASS — draft packet ${filename}, ${packet.size} source keys; quality review pending`);
}

const reviewedKeys=new Set([...reviewed.keys,...Object.keys(reviewed.terms)]);
const financialReview=JSON.parse(read('../docs/localization/reviewed-phase06.1F.2.json'));
const phaseF3=JSON.parse(read('../docs/localization/reviewed-phase06.1F.3.json'));
assert.match(phaseF3.sourceCommit,/^[0-9a-f]{40}$/);
assert.deepEqual(Object.keys(phaseF3.locales),['fr','bn','vi','de']);
const sourcePairs=new Map([...dictionary.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*(\[\s*"(?:[^"\\]|\\.)*"\s*,\s*"(?:[^"\\]|\\.)*"\s*\])/gm)]
  .map(([,key,pair])=>[JSON.parse(key),JSON.parse(pair)]));
assert.equal(sourcePairs.get('+ shaxsiy')[1],'+ personal');
assert.deepEqual(Object.keys(financialReview),['hi','pt-BR','id','tr']);
const total=legacyKeys.size;
const app=vm.createContext({state:{settings:{lang:'uz'}}});
vm.runInContext(source.slice(source.indexOf('var LANGS ='),source.indexOf('/* harf hisoblanadigan')),app);
const guideManifest=JSON.parse(read('../docs/user-guide/locales.json'));
assert.deepEqual(guideManifest,['uz','ru','en',...draftLocales]);
const coverage=[...draftLocales].map(code=>{
  const baseline=locales.some(locale=>locale.code===code)?keys:[];
  const verified=new Set([...reviewedKeys,...(financialReview[code]||[])]);
  for(const [key,digest] of Object.entries(phaseF3.locales[code]||{})){
    const value=catalogRows.get(code).get(key);
    assert.ok(value&&sourcePairs.has(key)&&!verified.has(key),`Invalid semantic review: ${code}/${key}`);
    const actual=createHash('sha256').update(JSON.stringify([key,...sourcePairs.get(key),value])).digest('hex');
    assert.equal(actual,digest,`Source or translation changed; re-review ${code}/${key}`);
    assert.doesNotMatch(value,/\bOwed\b|\p{Script=Cyrillic}/u,`Foreign wording in semantic review: ${code}/${key}`);
    verified.add(key);
  }
  for(const key of financialReview[code]||[]){
    assert.ok(!reviewedKeys.has(key)&&catalogRows.get(code).has(key),`Invalid manual review entry: ${code}/${key}`);
  }
  const draft=new Set([...baseline,...(seen.get(code)||[])].filter(key=>!verified.has(key)));
  const missing=[...legacyKeys].filter(key=>!draft.has(key)&&!verified.has(key));
  app.state.settings.lang=code;
  const active=app.LANGS.some(([locale])=>locale===code)&&app.lang()===code;
  const combined=catalogRows.get(code);
  for(const [key,term] of Object.entries(reviewed.terms))combined.set(key,glossary.locales[code][glossary.terms.indexOf(term)]);
  reviewed.keys.forEach((key,i)=>combined.set(key,reviewed.locales[code][i]));
  const suspicious=[...combined].filter(([key,value])=>qualityFlags(code,key,value,english.get(key)||key).length).length;
  return {code,draft:draft.size,reviewed:verified.size,suspicious,missing,integrated:active?draft.size+verified.size:0};
});
const missingTotal=coverage.reduce((sum,row)=>sum+row.missing.length,0);
const missingKeys=new Set(coverage.flatMap(row=>row.missing));
if(process.argv.includes('--require-full')){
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
const totals=coverage.reduce((all,row)=>({draft:all.draft+row.draft,reviewed:all.reviewed+row.reviewed}),{draft:0,reviewed:0});
const table=[
  total+' noyob UI kalit · '+coverage.length+' yangi til · '+total*coverage.length+' zarur qiymat · '+totals.draft+
    ' qoralama · '+totals.reviewed+' tekshirilgan · '+missingTotal+' yetishmaydi · '+missingKeys.size+' ochiq kalit.',
  '',
  '| Til | Qoralama | Tekshirilgan | Shubhali | Yetishmaydi | Faol i18n | Qo‘llanma | PDF |',
  '|---|---:|---:|---:|---:|---:|---|---|',
  ...guideManifest.slice(0,3).map(code=>'| '+code+' | — | — | — | 0 | '+total+' | '+guideColumns(code)+' |'),
  ...coverage.map(row=>'| '+row.code+' | '+row.draft+' | '+row.reviewed+' | '+row.suspicious+' | '+row.missing.length+' | '+row.integrated+' | '+guideColumns(row.code)+' |'),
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
console.log(`PASS — ${total} keys, ${totals.draft} drafts, ${totals.reviewed} reviewed values, ${missingTotal} gaps over ${missingKeys.size} keys`);
