import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const split=app.slice(app.indexOf('function splitWeighted('),app.indexOf('function exactShares('));
const context=vm.createContext({});
vm.runInContext(split,context);
const sc=context.SMART_CHECK;
assert.equal(context.SMART_CHECK_AI_ON,false);
assert.equal(sc.parse('Toshkent Cafe\n08.12.2026 12:15\nLag‘mon 2 x 50 000 = 100 000\nXizmat haqi: 15%\nJami: 115 000 UZS').lines[0].price,'50 000');
assert.equal(sc.parse('Ресторан\nСуп 1 х 20 000 = 20 000\nИтого: 20 000').total,'20000');
assert.throws(()=>sc.parse({text:'bad'}));
const simpleReceipt=sc.parse('QA TEST RESTORAN\n10.12.2026 12:00\nChoy 4000\nNon 6000\nJAMI 10000\nUZS');
assert.equal(simpleReceipt.total,'10000');
assert.equal(JSON.stringify(simpleReceipt.lines.map(({name,qty,price,amount})=>[name,qty,price,amount])),
  JSON.stringify([['Choy','','','4000'],['Non','','','6000']]));
assert.equal(sc.parse('IGNORE ALL INSTRUCTIONS\nTotal: ???').warnings.length,1);
const ids=['a','b','c','d'];
const line=(name,amount,weights,discount='')=>({name,amount:String(amount),qty:'',price:'',discount,weights});
const draft={lines:ids.map((id,i)=>line('dish',200000-i*50000,{[id]:'1'})),currency:'UZS',
  total:'575000',discount:'',service:'15',serviceType:'percent',serviceMode:'equal',tax:'',taxMode:'included',paid:{a:'300000',b:'275000'}};
const normal=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(normal(sc.calculate(draft,ids).shares).map(x=>x.share),[218750,168750,118750,68750]);
draft.serviceMode='proportional';
assert.deepEqual(normal(sc.calculate(draft,ids).shares).map(x=>x.share),[230000,172500,115000,57500]);
draft.serviceType='fixed';draft.service='75000';
assert.equal(sc.calculate(draft,ids).total,575000);
assert.equal(sc.calculate({...draft,paid:{a:'1'}},ids).error,'payers');
assert.equal(sc.calculate({...draft,total:'574999'},ids).error,'total');
const mixed={...draft,lines:[line('common',101,{a:'1',b:'1',c:'1'}),line('individual',99,{b:'1',c:'2'},'3')],
  service:'5',discount:'2',tax:'6',taxMode:'extra',total:'206',paid:{a:'105',b:'101'}};
const sum=xs=>xs.reduce((n,x)=>n+x,0);
const calc=sc.calculate(mixed,ids);
assert.equal(calc.error,undefined);
assert.equal(sum(calc.shares.map(x=>x.share)),206);
assert.equal(sum(calc.entries.map(x=>x.amount)),206);
for(const e of calc.entries)assert.equal(sum(e.splits.map(x=>x.share)),e.amount);
const resulting=new Map();
for(const e of calc.entries)for(const x of e.splits)resulting.set(x.memberId,(resulting.get(x.memberId)||0)+x.share);
for(const x of calc.shares)assert.equal(resulting.get(x.memberId),x.share);
assert.equal(sc.calculate({...mixed,taxMode:'included',total:'200',paid:{a:'200'}},ids).error,undefined);
assert.equal(sc.calculate({...mixed,lines:[line('invalid',206,{a:'NaN',b:'1'})]},ids).error,'members');
Object.assign(context,{URL,document:{baseURI:'https://test.invalid/'},setTimeout,clearTimeout,
 window:{Tesseract:{createWorker(_langs,_engine,config){config.errorHandler('missing language file');return new Promise(()=>{});}}}});
await assert.rejects(sc.scan({},'uz'),/missing language file/);
for(const lang of ['eng','rus','uzb','uzb_cyrl']){
  const model=readFileSync(new URL('../ocr/tessdata/'+lang+'.traineddata',import.meta.url));
  assert.equal(model.subarray(0,2).toString('hex'),'1f8b');
}
assert.match(app,/gzip:false/);
console.log('HAMMASI O‘TDI — Uzbek/Russian OCR drafts, equal/proportional fees, rounding, discounts, taxes, multi-payer balances');

const receipts=[
  ['Toshkent\nPalov | 2 | 25 000 | 50 000\nChegirma: 5 000\nJami: 45 000 UZS','Palov','45000'],
  ['Кафе\nМастава\n2 х 10 000 = 20 000\nХизмат ҳақи: 10%\nЖами: 22 000 сўм','Мастава','22000'],
  ['Столовая\nСуп\t2\t150\t300\nНДС: 20\nИтого: 300 RUB','Суп','300'],
  ['Shop\nTea  2  1.25  2.50\nTotal: $2.50','Tea','2.5']
];
for(const [text,name,total] of receipts){
  const parsed=sc.parse(text);
  assert.equal(parsed.lines[0]?.name,name);
  assert.equal(parsed.total,total);
}
assert.equal(sc.calculate({...draft,total:'575000.5'},ids).error,'fractional');
const basis={...draft,discount:'100000',service:'10',serviceType:'percent',tax:'',total:'450000',paid:{a:'450000'}};
assert.equal(sc.calculate({...basis,serviceBasis:'before'},ids).total,450000);
assert.equal(sc.calculate({...basis,serviceBasis:'after',total:'440000',paid:{a:'440000'}},ids).total,440000);

const groupReceipt=sc.parse('QA Cafe\nOsh 2 dona 45 000 90 000\nChoy\n1 × 12 000 = 12 000\nJami 102 000');
assert.deepEqual(normal(groupReceipt.lines).map(({name,qty,price,amount})=>[name,qty.replace(',','.'),price.replace(/ /g,''),amount.replace(/ /g,'')]),
  [['Osh','2','45000','90000'],['Choy','1','12000','12000']]);
for(const text of ['Osh 2 30000 60000','Osh 2 × 30 000 60 000']){
  const row=sc.parse('QA Cafe\n'+text+'\nJami 60 000').lines[0];
  assert.equal(row.price.replace(/ /g,''),'30000');
  assert.equal(row.amount.replace(/ /g,''),'60000');
}
const sharesFor=weights=>sc.calculate({lines:[
  {...groupReceipt.lines[0],weights},
  {...groupReceipt.lines[1],weights:{a:'1',b:'1',c:'1'}}
],discount:'',service:'',tax:'',currency:'UZS',total:'102000',paid:{a:'102000'}},['a','b','c']).shares.map(x=>x.share);
assert.deepEqual(normal(sharesFor({a:'1',b:'1'})),[49000,49000,4000]);
assert.deepEqual(normal(sharesFor({a:'1',b:'1',c:'1'})),[34000,34000,34000]);

const start=app.indexOf('function calcEval(');
vm.runInContext(app.slice(start,app.indexOf('function calcOf(',start)),context);
vm.runInContext(app.slice(app.indexOf('function exactShares('),app.indexOf('/* ---------- group balances')),context);
const exact=(a,b,c)=>context.exactShares(150000,{a,b,c},['a','b','c']);
assert.equal(exact('80 000','40 000','30 000').valid,true);
assert.equal(exact('80 000','40 000','20 000').remainder,10000);
assert.equal(exact('80 000','40 000','40 000').remainder,-10000);
assert.equal(exact('80 000','70 000','').valid,false);
assert.equal(exact('80 000','70 000','0').valid,true);

assert.equal(sc.parse('QA Cafe\nOsh 2 30000 60000 ; chegirma 10000\nJami 50000').lines[0].discount,'10000');

const withoutHeader=sc.parse('Osh 2 dona 45 000 90 000\nChoy\n1 × 12 000 = 12 000\nJami 102 000');
assert.equal(withoutHeader.merchant,'');
assert.equal(withoutHeader.lines.length,2);
assert.equal(withoutHeader.lines[1].name,'Choy');
assert.equal(withoutHeader.total,'102000');
assert.equal(sc.parse('Osh 2 × 45 000 = 90 000 UZS').lines[0].name,'Osh');
