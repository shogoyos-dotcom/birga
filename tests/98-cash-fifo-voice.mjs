import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const context=vm.createContext({document:{addEventListener(){}}});
vm.runInContext(slice('function fifoMoves(','function monthStock(')+slice('function monthStock(','function itemValue(')+slice('var VOICE_AI_ON','function voiceOption'),context);
const move=(id,type,qty,price,extra={})=>({id,type,qty,price,date:'2026-01-'+id,...extra});
const buys=[move('01','in',1.13,2550),move('02','in',1.13,2550)];
const sale=move('03','out',2.26,2550);
const half=[move('01','in',1,10001),move('02','out',.5,11000),move('03','out',.5,11000)];
const tests={
 'fifo-inventory':()=>assert.equal(context.fifoMoves(buys).leftValue,5764),
 'fifo-sale':()=>{const f=context.fifoMoves([...buys,sale]);assert.deepEqual([f.sale,f.cogs,f.profit],[5763,5764,-1]);},
 'fifo-partial':()=>{const f=context.fifoMoves(half);assert.equal(f.cogs,10001);assert.equal(context.fifoMoves(half.slice(0,-1)).leftValue+f.perMove['02'].cost,10001);},
 'fifo-reversal':()=>{const f=context.fifoMoves([...half,move('04','in',.5,11000,{cashReverses:'02'})]);assert.equal(f.leftValue+f.cogs,10001);assert.equal(f.leftValue,f.perMove['02'].cost);},
 'fifo-reports-and-import':()=>{
   context.omborCanSee=()=>true;context.curItems=()=>[{id:'item'}];
   context.curStock=()=>[...buys,sale];context.fifo=()=>context.fifoMoves(context.curStock());
   context.inPeriod=(date,period)=>date.startsWith(period);
   const report=context.monthStock('2026-01');
   assert.deepEqual([report.sale,report.cogs,report.profit],[5763,5764,-1]);
   const ledger=[move('01','in',1.13,2550.49),move('02','out',.5,2700),
     move('03','out',.63,2700,{cashReverses:'01'})];
   const bought=context.fifoMoves(ledger.slice(0,1)).leftValue;
   const partial=context.fifoMoves(ledger.slice(0,2));
   const returned=context.fifoMoves(ledger);
   assert.equal(bought,2882.0537);
   assert.ok(Math.abs(partial.cogs+partial.leftValue-bought)<1e-9);
   assert.equal(returned.leftValue,0);
   assert.equal(returned.cogs,partial.cogs);
 },
 'voice-commas':()=>{
   for(const [input,expected] of [['Qatnashchilar Ali va Bek','Ali va Bek'],['Qatnashchilar Ali, Bek','Ali, Bek'],
     ['Qatnashchilar Ali, Bek va Aziz','Ali, Bek va Aziz'],['Qatnashchilar Ali, Bek, Aziz','Ali, Bek, Aziz'],
     ['Участники Али, Бек и Азиз','Али, Бек и Азиз'],['Participants Ali, Bek and Aziz','Ali, Bek and Aziz']])
     assert.equal(context.VOICE.parse(input,'group').participants,expected);
   assert.equal(context.VOICE.parse('Miqdor 1,13','stock').qty,1.13);
 }
};
for(const [name,test] of Object.entries(tests)){
 try{test(); console.log('PASS',name);}
 catch(error){console.error('FAIL',name,error.message);process.exitCode=1;}
}
