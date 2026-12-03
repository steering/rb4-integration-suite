// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {createConnectionValidator} from '../core/connection-health.js';
test('offline checks are deduplicated and cached 30 seconds; recovery uses GET only',async()=>{
 let time=1000,calls=0,online=false;
 const check=createConnectionValidator({now:()=>time,request:async(url,opts)=>{calls++;assert.equal(opts.method,'GET');if(!online)throw new TypeError('private');return new Response(null,{status:405});}});
 const results=await Promise.all([check('SCANNER','http://localhost/ScoutPost',0),check('SCANNER','http://localhost/ScoutPost',0)]);
 assert.ok(results.every(r=>r.state==='offline'));assert.equal(calls,1);
 time+=29999;await check('SCANNER','http://localhost/ScoutPost',0);assert.equal(calls,1);
 time++;online=true;assert.equal((await check('SCANNER','http://localhost/ScoutPost',0)).state,'online');assert.equal(calls,2);
 await check('ISCOPE','http://localhost/ScoutPost',0);assert.equal(calls,3);
 await check('SCANNER','http://localhost/ScoutPost',1);assert.equal(calls,4);
});
test('HTTP errors mean reachable but need attention; no key/cache validity is claimed',async()=>{
 for(const status of [200,401,404,500]){
  const check=createConnectionValidator({request:async()=>new Response(null,{status})});
  const r=await check('SCANNER','http://localhost/ScoutPost',0);
  assert.equal(r.state,status===200?'online':'needs_attention');assert.equal(r.status,status);assert.equal(r.keyValid,undefined);
 }
});
