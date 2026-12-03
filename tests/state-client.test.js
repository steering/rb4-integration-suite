// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {createStateClient} from '../ui/state-client.js';
test('status reuses configuration and requests logs only when viewing diagnostics',async()=>{
 const calls=[];let configRevision='a',logsRevision='l1';const config={presetEnabled:true};
 const client=createStateClient(async(kind,m)=>{calls.push({kind,...m});return {configRevision,logsRevision,...(m.configRevision!==configRevision?{config}:{}),...(m.includeLogs&&m.logsRevision!==logsRevision?{logs:[{event:'test'}]}:{}),metrics:{accepted:1}};});
 let s=await client.read();assert.deepEqual(s.config,config);assert.deepEqual(s.logs,[]);
 await client.read();assert.equal(calls[1].configRevision,'a');assert.equal(calls[1].includeLogs,false);assert.equal(calls[1].logsRevision,null);
 s=await client.read({includeLogs:true});assert.equal(s.logs.length,1);assert.equal(calls[2].logsRevision,null);
 await client.read({includeLogs:true});assert.equal(calls[3].logsRevision,'l1');
 configRevision='worker-restarted';logsRevision='l2';s=await client.read({includeLogs:true});assert.equal(s.logsRevision,'l2');assert.equal(s.config,config);
});
test('older workers fall back to full state once; transport errors are not hidden',async()=>{
 const calls=[];const client=createStateClient(async kind=>{calls.push(kind);if(kind==='rb4.status')throw new Error('Unknown command.');return {config:{debug:false},logs:[],metrics:{}};});
 await client.read();await client.read();assert.deepEqual(calls,['rb4.status','rb4.get','rb4.get']);
 const broken=createStateClient(async()=>{throw new Error('worker unavailable');});await assert.rejects(broken.read(),/worker unavailable/);
});
