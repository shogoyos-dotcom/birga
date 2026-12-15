import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const start=source.indexOf('var VOICE_AI_ON');
const end=source.indexOf('function voiceOption',start);
const listeners={};
const context=vm.createContext({setTimeout,clearTimeout,document:{hidden:false,addEventListener:(name,callback)=>{listeners[name]=callback;}},SB_UID:'a'});
vm.runInContext(source.slice(source.indexOf('function isPlainNum'),source.indexOf('function fmtMoney'))+source.slice(start,end),context);
const {VOICE}=context;
for(const [text,value] of [
  ['yuz ellik ming',150000],['ikki million besh yuz ming',2500000],
  ['yarim million',500000],['bir yarim million',1500000],['2,5 mln',2500000],
  ['250 ming',250000],['икки миллиард',2000000000],['два с половиной',2.5],
  ['два миллиона пятьсот тысяч',2500000],['two million five hundred thousand',2500000]
])assert.equal(VOICE.number(text),value,text);
const now=new Date(2026,11,8,12);
assert.equal(VOICE.parse('Benzinga 150 ming so‘m sarfladim','wallet').amount,150000);
assert.equal(VOICE.parse('Bugun savdodan ikki million besh yuz ming tushdi','wallet',now).type,'income');
const stock=VOICE.parse('15x15 tovardan yuz ming dona, besh so‘mdan oldim','stock');
assert.deepEqual([stock.type,stock.qty,stock.price,stock.amount],['in',100000,5,500000]);
const fractional=VOICE.parse('sold 15x15 1.5 units for 20','stock');
assert.deepEqual([fractional.type,fractional.qty,fractional.amount],['out',1.5,30]);
assert.equal(VOICE.parse('Kecha ovqatga sakson besh ming sarfladim','wallet',now).date,'2026-12-07');
assert.equal(VOICE.parse('spent 20 on 07.12.2026','wallet',now).date,'2026-12-07');
assert.equal(VOICE.parse('spent 25 for 30','wallet').amount,null);
assert.equal(VOICE.parse('spent $1,000','wallet',now,'en-US').amount,1000);
assert.equal(VOICE.parse('spent $1,000.50','wallet',now,'en-US').amount,null);
assert.equal(VOICE.parse('spent 25 on food and fuel','wallet').category,'');
assert.equal(VOICE.parse('купил 15x15 1 000,5 штук по 10','stock',now,'ru-RU').qty,1000.5);

assert.equal(VOICE.parse('maybe later','wallet').type,null);
assert.equal(VOICE.parse('spent 25','group').type,'expense');
for(const phrase of ['Kirim','Kirim 150 ming','Tushum','Доход 150 тысяч'])assert.equal(VOICE.parse(phrase,'group',now).type,'income',phrase);
assert.equal(VOICE.parse('150 ming','group',now).type,null);
assert.equal(VOICE.parse('Расход','group',now).type,'expense');
const sentence=VOICE.parse('Chiqim summa yuz ellik ming kategoriya transport hisob naqd sana bugun izoh taksi','group',now);
assert.deepEqual([sentence.type,sentence.amount,sentence.category,sentence.account,sentence.date,sentence.note],['expense',150000,'transport','naqd','2026-12-08','taksi']);
let complete,cancelled=0;
const plugin={record:()=>new Promise(resolve=>{complete=resolve;}),cancel:()=>{cancelled++;}};
let pending=VOICE.record(plugin,{},'a');
context.SB_UID='b';complete({text:'late'});
assert.equal(await pending,null);
pending=VOICE.record(plugin,{},'b');
context.document.hidden=true;listeners.visibilitychange();complete({text:'late'});
assert.equal(await pending,null);
assert.equal(cancelled,1);
for(const text of ['spent -120','I didn’t spend 120','не потратил 120','120 ming sarflamadim','spent 5 60','spent five two','spent five two or 30']){
  assert.equal(VOICE.parse(text,'wallet').amount,null,text);
}
assert.equal(VOICE.parse('bought 15x15 1.5 units for 5','stock').amount,null);
let timeout;
const clock=vm.createContext({document:{hidden:false,addEventListener(){}},SB_UID:'a',setTimeout:f=>{timeout=f;return 1;},clearTimeout(){}});
vm.runInContext(source.slice(start,end),clock);
let stopped=false;
const timed=clock.VOICE.record({record:()=>new Promise(()=>{}),cancel:()=>{stopped=true;}},{},'a');
timeout();
await assert.rejects(timed,/timeout/);
assert.equal(stopped,true);
const sequential=VOICE.parse('Chiqim\nSumma bir yuz ellik ming\nKategoriya transport\nHisob naqd\nSana bugun\nIzoh taksi\nSummani 160 mingga tuzat','wallet',now,'uz-UZ');
assert.deepEqual([sequential.type,sequential.amount,sequential.category,sequential.account,sequential.date,sequential.note],
  ['expense',160000,'transport','naqd','2026-12-08','taksi']);
const note=VOICE.parse('Chiqim\nKategoriya ovqat, izoh kirim tushgandan keyin','wallet',now,'uz-UZ');
assert.equal(note.type,'expense');
assert.equal(note.note,'kirim tushgandan keyin');
const inventory=VOICE.parse('Kirim\nTovar 15 ga 15\nMiqdor 200 ming\nDona narxi 5 so‘m','stock',now,'uz-UZ');
assert.deepEqual([inventory.item,inventory.qty,inventory.price,inventory.amount,inventory.currency],['15×15',200000,5,1000000,'UZS']);
assert.equal(VOICE.parse('Chiqim\nSumma -5','wallet').amount,null);
console.log('PASS — voice numbers, draft parsing and cancelled or stale results');
