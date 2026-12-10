import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const raw = read('../docs/localization/catalog-04-13.json');
const {locales, messages} = JSON.parse(raw);
assert.deepEqual(locales.map(({code}) => code), ['hi','es','pt-BR','id','ar','tr','fr','ur','bn','vi']);
assert.deepEqual(locales.filter(({dir}) => dir === 'rtl').map(({code}) => code), ['ar','ur']);
assert.ok(locales.every(({name, dir}) => name.trim() && ['ltr','rtl'].includes(dir)));

const source = read('../src/index.html');
const dictionary = source.match(/var I18N = \{([\s\S]*?)\r?\n\};/)[1];
const legacyKeys = new Set([...dictionary.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*\[/gm)]
  .map(([, key]) => JSON.parse(key)));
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

const missing = [...legacyKeys].filter(key => !Object.hasOwn(messages, key));
if (process.argv.includes('--require-full')) {
  assert.equal(missing.length, 0, `Missing application keys: ${missing.join(', ')}`);
}
console.log(`PASS — ${keys.length} complete rows across ${locales.length} locales; ${missing.length} existing keys still missing per locale`);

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
      seen.get(code).add(key);
      packet.add(key);
    }
  }
  assert.ok(packet.size>=100 && packet.size<=200, `Invalid packet size: ${filename}/${packet.size}`);
  console.log(`PASS — draft packet ${filename}, ${packet.size} source keys; quality review pending`);
}

const reviewedKeys=new Set([...reviewed.keys,...Object.keys(reviewed.terms)]);
const total=legacyKeys.size;
const format=value=>`${value}/${total} (${(100*value/total).toFixed(1)}%)`;
const summary=[...draftLocales].map(code=>{
  const baseline=locales.some(locale=>locale.code===code)?keys:[];
  const unreviewed=new Set([...baseline,...(seen.get(code) || [])].filter(key=>!reviewedKeys.has(key)));
  const missingCount=total-unreviewed.size-reviewedKeys.size;
  return {code,unreviewed:unreviewed.size,reviewed:reviewedKeys.size,integrated:0,missing:missingCount};
});
if(process.argv.includes('--write-status')){
  const statusPath=new URL('../docs/localization/LOCALIZATION-STATUS.md',import.meta.url);
  const table=[
    '| Til | Qoralama va tekshirilmagan katalog | Mazmuni tekshirilgan | Faol i18n | Yetishmaydi |',
    '|---|---:|---:|---:|---:|',
    ...summary.map(({code,unreviewed,reviewed,integrated,missing})=>
      `| ${code} | ${format(unreviewed)} | ${format(reviewed)} | ${format(integrated)} | ${format(missing)} |`),
  ].join('\n');
  const status=read('../docs/localization/LOCALIZATION-STATUS.md');
  const block=/<!-- localization-coverage -->[\s\S]*?<!-- \/localization-coverage -->/;
  assert.ok(block.test(status),'Missing status markers');
  writeFileSync(statusPath,status.replace(block,`<!-- localization-coverage -->\n${table}\n<!-- /localization-coverage -->`));
}
console.log(`PASS — ${reviewedKeys.size} reviewed UI keys per new locale; ${summary.reduce((sum,row)=>sum+row.missing,0)} values missing`);
