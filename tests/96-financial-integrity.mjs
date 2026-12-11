import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=process.env.BIRGA_REGRESSION_BASE
  ? execFileSync('git',['show',process.env.BIRGA_REGRESSION_BASE+':src/index.html'],{encoding:'utf8',maxBuffer:4000000})
  : readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const cut=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const records=new Map(),sent=[];
let offline=true,reject=false;
const ctx=vm.createContext({
  document:{addEventListener(){}}, navigator:{}, SB_UID:'qa',SB_GEN:1,
  ST:{get:k=>records.get(k),set:(k,v)=>records.set(k,v),del:k=>records.delete(k)},
  BE:{rpc:async (_,args)=>{sent.push(args);return reject?{error:{code:'22023'}}:{data:args.p_payment||args.p_reversal||args.p_move};}},
  crypto:{randomUUID:(()=>{let n=0;return ()=>String(++n);})()},
  smartStorageIdle:async()=>true,sameSess:()=>true,onlineNow:()=>!offline,
  state:{transactions:[{id:'tx',amount:100}]}
});
vm.runInContext(cut('function isPlainNum','function fmtMoney')+cut('function parseQty','function fmtQty')
  +cut('function splitWeighted(','function exactShares(')+cut('var VOICE_AI_ON','function voiceOption')
  +cut('function moveSum(type','function isLow')+cut('function moveTxData','function dropMove')+cut('async function cashRequest','async function openGroupCash'),ctx);
const tests={
  'stock-linked-cash':()=>{
    const move={txId:'tx',qty:10,price:0};
    ctx.syncMoveTx(move,true);
    assert.equal(move.txId,'tx');
    assert.equal(ctx.state.transactions[0].amount,100);
  },
  'stock-decimal':()=>{
    assert.equal(ctx.calcEval('0,1 + 0,2'),0.3);
    assert.equal(ctx.calcEval('0,29 × 100'),29);
    assert.equal(ctx.stockAmount(1.13,2550),2882);
    assert.equal(ctx.stockAmount(200000,5),1000000);
    assert.equal(ctx.stockUnitPrice(1.1,1100),1000);
    ctx.curStock=()=>[
      {type:'in',qty:1.13,price:2550},{type:'in',qty:1.13,price:2550}
    ];
    assert.equal(ctx.moveSum('in'),5764);
  },
  'voice-negation-zero-stock':()=>{
    assert.equal(ctx.VOICE.parse('Kirim summa 150 ming emas','wallet').amount,null);
    assert.equal(ctx.VOICE.parse('Summa nol ming','wallet').amount,0);
    const stock=ctx.VOICE.parse('Kirim tovar 15 ga 15 miqdor 200 ming dona narxi 5 so‘m','stock');
    assert.deepEqual([stock.type,stock.item,stock.qty,stock.price,stock.amount],['in','15×15',200000,5,1000000]);
  },
  'receipt-suffix':()=>{
    for(const currency of ['UZS','so‘m',"so'm",'soʻm','som','сум','сўм']){
      for(const header of ['','QA TEST RESTORAN\n']){
        const draft=ctx.SMART_CHECK.parse(header+'Osh 2 × 45 000 = 90 000 '+currency
          +'\nChoy\n1 × 12 000 = 12 000 '+currency+'\nJami 102 000 '+currency);
        assert.deepEqual(Array.from(draft.lines,x=>[x.name,x.qty,x.amount]),[['Osh','2','90 000'],['Choy','1','12 000']]);
        assert.equal(draft.total,'102000');
        assert.equal(draft.currency,'UZS');
      }
    }
  },
  'legacy-cash-recovery':async()=>{
    offline=false;
    for(const [operation,idField] of [['move','p_move'],['payment:move','p_payment'],['reverse:move','p_reversal']]){
      const key='birga_cash_pending_v1:qa:legacy:'+operation;
      const args={p_group:'legacy'};
      records.set(key,JSON.stringify({signature:JSON.stringify(args),id:'original-'+operation}));
      await ctx.cashRequest('legacy',operation,args,idField,undefined,key);
      assert.equal(sent.at(-1)[idField],'original-'+operation);
      const before=sent.length;
      await ctx.cashRequest('legacy',operation,args,idField,undefined,key);
      assert.equal(sent.length,before);
    }
    sent.length=0;
    offline=true;
  },
  'payment-retry':async()=>{
    const pay=(amount,rev=0)=>ctx.cashRequest('group','payment:move',{p_group:'group',p_move:'move',p_amount:amount},'p_payment',null,null,rev);
    await assert.rejects(pay(200000),/offline_cash/);
    offline=false;
    await Promise.all([pay(200000),pay(200000)]);
    await pay(200000);
    assert.equal(new Set(sent.map(x=>x.p_payment)).size,1);
    reject=true;
    await assert.rejects(pay(100000,200000),/cash_invalid/);
    reject=false;
    await pay(80000,200000);
    assert.equal(sent.at(-1).p_amount,80000);
  }
};
let failures=0;
for(const [name,test] of Object.entries(tests)){
  try{await test();console.log('PASS',name);}
  catch(error){failures++;console.error('FAIL',name,error.message);}
}
process.exitCode=failures?1:0;
