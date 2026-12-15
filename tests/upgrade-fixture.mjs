// Offline QA only. Data shared by the PWA and fresh emulator upgrade checks.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

import {release} from './upgrade-config.mjs';

export const profile='QA '+release.target.code;
const date='2026-12-10';
const paymentId='00000000-0000-4000-8000-'+String(release.target.code).padStart(12,'0');
const pending='birga_cash_pending_v1:qa:g:payment:qa-gm:paid:400000';
const args={p_group:'g',p_move:'qa-gm',p_amount:200000};
export const entries={
  birga_v1:{
    version:1,currency:'UZS',me:{id:'qa',name:profile},
    accounts:[{id:'a',name:'QA Wallet',opening:500000}],
    categories:[],budget:{monthly:0},entryTx:{},
    transactions:[{id:'t',accountId:'a',type:'income',amount:30000,date,note:profile}],
    items:[{id:'i',name:'QA Item',unit:'dona'}],
    stock:[{id:'qa-m',itemId:'i',type:'in',qty:3,price:12000,date}],
    groups:[{id:'g',name:'QA Group',currency:'UZS',members:[{id:'qa',name:profile},{id:'b',name:'QA 2'}],
      expenses:[{id:'e',type:'expense',amount:80000,paidBy:'qa',splits:[{memberId:'b',share:80000}],date}],
      settlements:[{id:'s',from:'b',to:'qa',amount:10000,date}]}],
    settings:{lang:'uz',theme:'dark',omborScope:'local',glassDefault:'emerald'}
  },
  birga_appearance_v1:{theme:'pearl',motion:false},
  [pending]:{id:paymentId,needsRevisionCheck:true,signature:JSON.stringify(args)},
  'birga_cash_queue_v2:qa:g':{[pending]:{operation:'payment:qa-gm',args,idField:'p_payment',draftId:paymentId}}
};
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value && typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
  return value;
}
export function verifySnapshot(data,label,locale='uz'){
  // Compare every field. Only the explicit language selection may change.
  const expected=structuredClone(entries);
  expected.birga_v1.settings.lang=locale;
  assert.deepEqual(data,expected,label+' stored records changed');
  const hash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
  const {me,settings,...finance}=data.birga_v1;
  const group=finance.groups[0];
  const result={
    finance:hash(finance),all:hash(data),lang:settings.lang,profile:me.name,theme:data.birga_appearance_v1.theme,
    cash:finance.accounts[0].opening+finance.transactions[0].amount,stock:finance.stock[0].qty,
    debt:group.expenses[0].splits[0].share-group.settlements[0].amount,pending:JSON.parse(data[pending].signature).p_amount
  };
  assert.deepEqual([result.cash,result.stock,result.debt,result.pending],[530000,3,70000,200000]);
  console.log(label,JSON.stringify(result));
  return result;
}
