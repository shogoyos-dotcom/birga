import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
const a=source.indexOf('function toolOccurrence(');
const b=source.indexOf('function openToolReminders(',a);
const entry={id:'example',due:'2026-12-08'};
const row={id:'payment-example-2026-12-08',type:'expense',amount:20};
let release, committed=[], advanced=0, calls=0, owner='a';
const context=vm.createContext({
  bootIssue:false, STORE_KEY:'ledger',
  ST:{get:()=>JSON.stringify({transactions:committed})},
  SMART_TOOLS:{read:()=>({reminders:[entry]})},
  sameSess:user=>user===owner,
  smartStorageIdle(){calls++;return new Promise(resolve=>{release=resolve;});}
});
vm.runInContext(source.slice(a,b),context);
context.advanceReminder=()=>advanced++;
const begin=()=>context.completeToolPayment(entry,'a',1);
const first=begin();
assert.equal(await begin(),false);
assert.equal(advanced,0);
assert.equal(calls,1);
release(true);
assert.equal(await first,false,'rollback must not advance reminder');
const second=begin();
assert.equal(advanced,0);
committed=[row];release(true);
assert.equal(await second,true,'persisted row advances even after restart');
assert.equal(advanced,1);
const switched=begin();
owner='b';release(true);
assert.equal(await switched,false,'pending completion belongs to the original account');
assert.equal(advanced,1);
console.log('PASS — pending commit, duplicate click, rollback, durable retry and account switch');
