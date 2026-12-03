// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {createSessionBatcher} from '../core/session-batcher.js';
function fixture(write){let next=0,value=0;const timers=new Map(),writes=[];const batch=createSessionBatcher(keys=>({keys,value}),{write:async v=>{writes.push(v);await write?.(v);},setTimer:fn=>{timers.set(++next,fn);return next;},clearTimer:id=>timers.delete(id)});return {batch,timers,writes,set value(v){value=v;}};}
test('a burst of 400 noncritical changes produces one snapshot/write with latest values',async()=>{
 const f=fixture();for(let i=1;i<=400;i++){f.value=i;f.batch.schedule('transport');f.batch.schedule('diagnostics');}
 assert.equal(f.timers.size,1);assert.equal(f.writes.length,0);await f.batch.flush();
 assert.deepEqual(f.writes,[{keys:['transport','diagnostics'],value:400}]);assert.equal(f.timers.size,0);
});
test('critical flush waits for earlier writes and retains changes arriving during them',async()=>{
 let release;const f=fixture(()=>new Promise(r=>release=r));f.value=1;f.batch.schedule('transport');const first=f.batch.flush();
 await Promise.resolve();await Promise.resolve();assert.equal(f.writes.length,1);
 f.value=2;f.batch.schedule('diagnostics');const second=f.batch.flush();let completed=false;void second.then(()=>completed=true);
 assert.equal(f.writes.length,1);assert.equal(completed,false);release();await first;
 for(let i=0;i<8&&f.writes.length<2;i++)await Promise.resolve();assert.equal(f.writes[1].value,2);release();await second;assert.equal(completed,true);
});
test('failed session write can be retried from current state without dropping dirty keys',async()=>{
 let failed=true;const f=fixture(async()=>{if(failed)throw new Error('storage unavailable');});f.value=1;f.batch.schedule('transport');
 await assert.rejects(f.batch.flush(),/storage unavailable/);failed=false;f.value=2;await f.batch.flush();
 assert.deepEqual(f.writes[1],{keys:['transport'],value:2});
});
