import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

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
