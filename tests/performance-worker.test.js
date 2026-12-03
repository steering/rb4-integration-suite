// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
function area(){const data={},writes=[];return {data,writes,async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in data).map(k=>[k,structuredClone(data[k])]));},async set(value){writes.push(structuredClone(value));Object.assign(data,structuredClone(value));},async remove(k){delete data[k];},async setAccessLevel(){}};}
const local=area(),session=area(),broadcasts=[];let receive,reply=()=>new Response('{"success":true}');
const url=module=>module==='SCANNER'?'https://iscout.club/':'https://iscope.online/';
globalThis.chrome={storage:{local,session},runtime:{getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:fn=>receive=fn}},tabs:{async query(){return [{id:1,url:url('SCANNER')},{id:2,url:url('ISCOPE')}];},async sendMessage(id,m){broadcasts.push({id,...structuredClone(m)});},async get(id){return {id,url:url('SCANNER')};},onRemoved:{addListener(){}}}};
globalThis.fetch=async()=>reply();await import('../service-worker.js');
const send=(kind,fields={},sender={url:'chrome-extension://test/ui/index.html'})=>new Promise(resolve=>receive({kind,...fields},sender,resolve));
const capture=module=>send('rb4.capture',{module,body:'SYNTHETIC_PACKET',url:url(module)+'api',status:200},{frameId:0,tab:{id:module==='SCANNER'?1:2},url:url(module)});
const idle=async()=>{for(let i=0;i<100;i++){const s=(await send('rb4.get')).value;if(!s.active)return s;await new Promise(r=>setTimeout(r,5));}throw new Error('Did not drain');};
test('light status omits unchanged settings and logs, but a new logs view still fetches retained events',async()=>{
 const base=(await send('rb4.get')).value.config;
 await send('rb4.save',{config:{...base,apiKey:'11111111-2222-3333-4444-555555555555',iscopeApiKey:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',scannerEnabled:true,iscopeEnabled:true,presetEnabled:true,debug:true,logLevel:'TRACE',presets:[{name:'A',interval:30,days:Array(7).fill(true)}]}});
 const first=(await send('rb4.status')).value;assert.ok(first.config);assert.equal(first.logs,undefined);
 const small=(await send('rb4.status',{configRevision:first.configRevision})).value;assert.equal(small.config,undefined);assert.equal(small.logs,undefined);assert.ok(!JSON.stringify(small).includes(first.config.apiKey));
 const logs=(await send('rb4.status',{configRevision:first.configRevision,includeLogs:true})).value;assert.ok(logs.logs.length);
 assert.equal((await send('rb4.status',{configRevision:first.configRevision,includeLogs:true,logsRevision:logs.logsRevision})).value.logs,undefined);
 await send('rb4.debug',{enabled:true,level:'DEBUG'});
 assert.ok((await send('rb4.status',{configRevision:first.configRevision})).value.config);
 assert.equal((await send('rb4.status',{}, {frameId:0,tab:{id:1},url:url('SCANNER')})).success,false);
});
test('a pause is saved immediately and disables only that capture while PresetClicker still plans',async()=>{
 reply=()=>new Response('{"success":false}');await capture('SCANNER');const s=await idle();
 assert.equal(session.data.rb4Connections.SCANNER.pause.code,'rb4_rejected');assert.equal(s.config.scannerEnabled,true);
 const state=broadcasts.at(-1).state;assert.equal(state.scannerCaptureEnabled,false);assert.equal(state.iscopeCaptureEnabled,true);assert.equal(state.presetEnabled,true);
 const plan=(await send('rb4.presetPlan',{}, {frameId:0,tab:{id:1},url:url('SCANNER')})).value;assert.equal(plan.name,'A');
 await send('rb4.resume',{module:'SCANNER'});assert.equal(session.data.rb4Connections.SCANNER.pause,null);assert.equal(broadcasts.at(-1).state.scannerCaptureEnabled,true);
 reply=()=>new Response('{"success":true}');await capture('SCANNER');await capture('ISCOPE');await idle();
 // Save is also a barrier for outstanding successful transport/diagnostic snapshots.
 await send('rb4.save',{config:(await send('rb4.get')).value.config});
 assert.equal(session.data.rb4Connections.SCANNER.lastPost.accepted,true);assert.equal(session.data.rb4Connections.ISCOPE.lastPost.accepted,true);assert.ok(session.data.rb4Diagnostics.metrics.accepted>=2);
});
test('restart invalidates UI revision tokens and restored pause disables a newly attached bridge',async()=>{
 reply=()=>new Response('{"success":false}');await capture('ISCOPE');await idle();
 const old=(await send('rb4.status')).value;await import('../service-worker.js?performance-restart');
 const restarted=(await send('rb4.status',{configRevision:old.configRevision,includeLogs:true,logsRevision:old.logsRevision})).value;
 assert.ok(restarted.config);assert.notEqual(restarted.configRevision,old.configRevision);assert.ok(restarted.logs);
 const state=(await send('rb4.state',{}, {frameId:0,tab:{id:2},url:url('ISCOPE')})).value;assert.equal(state.iscopeEnabled,true);assert.equal(state.iscopeCaptureEnabled,false);assert.equal(state.scannerCaptureEnabled,true);
});
