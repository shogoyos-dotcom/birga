import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const buy={id:'b',itemId:'i',type:'in',qty:1,price:10000,party:'QA tavar',date:'2026-01-01'};
const sale={...buy,id:'s',type:'out',price:15000,party:'Bek',date:'2026-01-02'};
const reverse={...sale,id:'r',type:'in',cashReverses:'s',date:'2026-02-03'};
let stock=[buy,sale,reverse];
const ctx=vm.createContext({curStock:()=>stock,route:{mc:'Bek',mi:'i'},stockReportAmount:m=>m.qty*m.price,
  inPeriod:(date,p)=>typeof p==='string'?date.startsWith(p):date>=p.from&&date<=p.to});
vm.runInContext(cut('function priceMoves','function itemValue')+cut('function stockFlow','function isLow')+cut('function mvFilter','function viewMoves'),ctx);
const tests={
 'reversal-filters':()=>{
   for(const period of ['2026',{from:'2026-01-01',to:'2026-02-03'}]){
     const rows=Array.from(ctx.mvMoves(period));
     assert.deepEqual(rows.map(r=>r.id),['r','s']);
     const f=ctx.fifoMoves(stock);
     assert.equal(rows.reduce((value,r)=>value+(f.perMove[r.id]?.profit||0),0),0);
     assert.equal(rows.reduce((value,r)=>value+ctx.stockFlow(r).amount,0),0);
   }
   assert.deepEqual(Array.from(ctx.partyHints('in')),['QA tavar']);
   assert.deepEqual(Array.from(ctx.mvMoves('2026-02'),r=>r.id),['r']);
   stock=[{...buy,party:''},{...sale,party:''},{...reverse,party:''}];ctx.route={mc:'__none'};
   assert.equal(ctx.mvMoves('2026').length,2);
   stock=[buy,{...buy,id:'rr',type:'out',cashReverses:'b'}];ctx.route={ms:'QA tavar'};
   assert.equal(ctx.mvMoves('2026').length,2);
   assert.equal(ctx.partyHints('out').length,0);
 },
 'purchase-price':()=>{
   stock=[buy,sale,reverse];
   assert.deepEqual([ctx.lastInPrice('i'),ctx.avgInPrice('i'),ctx.lastPriceOf('i','in')],[10000,10000,10000]);
   const cancelled={...buy,id:'b2',price:19000,date:'2026-02-02'};
   stock.push(cancelled,{...cancelled,id:'r2',type:'out',cashReverses:'b2'});
   assert.deepEqual([ctx.lastInPrice('i'),ctx.avgInPrice('i')],[10000,10000]);
 }
};
for(const [name,test] of Object.entries(tests)){try{test();console.log('PASS',name);}catch(e){console.error('FAIL',name,e.message);process.exitCode=1;}}
