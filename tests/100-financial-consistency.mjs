import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const ctx=vm.createContext({document:{addEventListener(){}},sId:x=>x,sMoney:x=>x,sText:x=>x,sDate:x=>x,stockReportAmount:m=>Math.round(m.qty*m.price)});
vm.runInContext(src.slice(src.indexOf('function rowToMove('),src.indexOf('\n}',src.indexOf('function rowToMove('))+2),ctx);
vm.runInContext(cut('function fifoOrder(','function itemValue(')+cut('function stockFlow(','function isLow(')
  +cut('function moveSumP(','function moveCountP(')+cut('var VOICE_AI_ON','function voiceOption'),ctx);
const buy={id:'a',itemId:'qa',type:'in',qty:1,price:10000,date:'2026-01-01',createdAt:'2026-01-01T08:00:00Z'};
const sale={...buy,id:'b',type:'out',price:15000,createdAt:'2026-01-01T09:00:00Z'};
const refund={...sale,id:'c',type:'in',cashReverses:'b',date:'2026-02-01'};
const tests={
 'fifo-sync-order':()=>{
   const convert=m=>ctx.rowToMove({id:m.id,item_id:m.itemId,type:m.type,qty:m.qty,price:m.price,occurred_on:m.date,created_at:m.createdAt});
   const f=ctx.fifoMoves([sale,buy].map(convert));
   assert.deepEqual([f.leftValue,f.cogs,f.profit],[0,10000,5000]);
   const old=ctx.fifoMoves([{...sale,createdAt:''},{...buy,createdAt:''}]);
   assert.deepEqual([old.leftValue,old.cogs,old.profit],[10000,0,15000]);
   const same=new Date(buy.createdAt).toISOString();
   assert.equal(ctx.fifoMoves([{...sale,createdAt:same},{...buy,createdAt:same}]).cogs,10000);
 },
 'reversal-reports':()=>{
   ctx.curStock=()=>[buy,sale,refund];ctx.inPeriod=(date,p)=>date.startsWith(p);
   ctx.omborCanSee=()=>true;ctx.curItems=()=>[{id:'qa'}];ctx.fifo=()=>ctx.fifoMoves(ctx.curStock());
   const f=ctx.fifoMoves(ctx.curStock());
   assert.deepEqual([f.leftValue,f.sale,f.cogs,f.profit],[10000,0,0,0]);
   assert.deepEqual([ctx.moveSum('in'),ctx.moveSum('out'),ctx.moveSumP('out','2026-02')],[10000,0,-15000]);
   const feb=ctx.monthStock('2026-02'),year=ctx.monthStock('2026');
   assert.deepEqual([feb.sale,feb.cogs,feb.profit,year.sale,year.cogs,year.profit],[-15000,-10000,-5000,0,0,0]);
   ctx.curStock=()=>[buy,{...buy,id:'d',type:'out',cashReverses:'a'}];
   assert.deepEqual([ctx.moveSum('in'),ctx.moveSum('out')],[0,0]);
 },
 'voice-apostrophes':()=>{
   for(const apostrophe of ['‘',"'",'’','ʻ','ʼ']){
     for(const comma of [',','']){
       const parsed=ctx.VOICE.parse('Chiqim 150 ming'+comma+' To'+apostrophe+"lovchi Bex, Qatnashchilar Ali, Bek, Izoh Oʼtkir's qahva",'group');
       assert.deepEqual([parsed.amount,parsed.payer,parsed.participants,parsed.note],[150000,'Bex','Ali, Bek',"Oʼtkir's qahva"]);
     }
     assert.equal(ctx.VOICE.parse('To'+apostrophe+'lovchi Bek','group').payer,'Bek');
   }
 }
};
for(const [name,test] of Object.entries(tests)){
 try{test();console.log('PASS',name);}
 catch(e){console.error('FAIL',name,e.message);process.exitCode=1;}
}
