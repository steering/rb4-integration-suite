// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeConfig,ENDPOINT} from '../core/model.js';
const scoutKey='11111111-2222-3333-4444-555555555555';
const scopeKey='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
test('legacy connection migrates once, preserving explicit ports and preset configuration',()=>{
 const c=normalizeConfig({apiKey:scoutKey,postUrl:'http://localhost:81',scannerEnabled:true,iscopeEnabled:true,presets:[{name:'A',interval:30,days:Array(7).fill(true)}]});
 assert.equal(c.iscopeApiKey,scoutKey);assert.equal(c.postUrl,'http://localhost:81/ScoutPost');assert.equal(c.iscopePostUrl,c.postUrl);
 const edited=normalizeConfig({...c,apiKey:scopeKey,postUrl:'https://other.example:8080'});
 assert.equal(edited.iscopeApiKey,scoutKey);assert.equal(edited.iscopePostUrl,c.postUrl);assert.deepEqual(edited.presets,c.presets);
 assert.equal(normalizeConfig().postUrl,ENDPOINT);assert.equal(ENDPOINT,'http://localhost/ScoutPost');
 assert.equal(normalizeConfig({...c,iscopeEnabled:false,iscopeApiKey:''}).iscopeApiKey,'');
 assert.throws(()=>normalizeConfig({...c,iscopeApiKey:''}));
});
function area(initial={}){const data=structuredClone(initial);return {data,async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in data).map(k=>[k,structuredClone(data[k])]));},async set(v){Object.assign(data,structuredClone(v));},async remove(k){delete data[k];},async setAccessLevel(){}};}
let receive;const legacy={apiKey:scoutKey,postUrl:'http://localhost:81/ScoutPost',scannerEnabled:true,iscopeEnabled:true};
const bytes=new TextEncoder().encode(JSON.stringify([legacy.apiKey,legacy.postUrl,true,true]));
const tag=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
const local=area({rb4Config:legacy}),session=area({rb4Transport:{tag,pause:{code:'network_error',time:'old'},lastPost:{module:'SCANNER',accepted:false,code:'network_error'}}});
globalThis.chrome={storage:{local,session},runtime:{getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:fn=>receive=fn}},tabs:{async query(){return[];},async sendMessage(){},onRemoved:{addListener(){}}}};
const sent=[];let respond=()=>new Response('{"success":true}');
globalThis.fetch=async(url,opts)=>{sent.push({url,opts});return respond(url,opts);};
await import('../service-worker.js');
const send=(kind,fields={},sender={url:'chrome-extension://test/ui/index.html'})=>new Promise(resolve=>receive({kind,...fields},sender,resolve));
const capture=module=>send('rb4.capture',{module,body:'SYNTHETIC_TEST_PACKET',url:'https://iscope.online/api',status:200},{url:module==='SCANNER'?'https://iscout.club/':'https://iscope.online/',frameId:0,tab:{id:module==='SCANNER'?1:2}});
const idle=async()=>{for(let i=0;i<200;i++){const s=(await send('rb4.get')).value;if(!s.active)return s;await new Promise(r=>setTimeout(r,5));}throw new Error('Did not drain');};
test('upgrade preserves a legacy pause and persists migrated settings before captures',async()=>{
 const s=(await send('rb4.get')).value;
 assert.equal(s.connections.SCANNER.pause.code,'network_error');assert.equal(s.connections.ISCOPE.pause.code,'network_error');
 assert.equal(s.connections.ISCOPE.lastPost,null);assert.equal(local.data.rb4Config.iscopePostUrl,legacy.postUrl);
 assert.equal((await capture('ISCOPE')).value.paused,true);assert.equal(sent.length,0);
});
test('simultaneous connections isolate saturation, failures, revisions, resume and probes',async()=>{
 const base=(await send('rb4.get')).value.config;
 assert.equal((await send('rb4.save',{config:{...base,postUrl:'https://scout.example',iscopePostUrl:'https://scope.example:8443',iscopeApiKey:scopeKey}})).success,true);
 const releases=[];respond=(url,opts)=>opts.method==='GET'?new Response(null,{status:405,headers:{Allow:'POST'}}):url.includes('scout.example')?new Promise(r=>releases.push(r)):new Response('{"success":true}');
 for(let i=0;i<33;i++)await capture('SCANNER');
 assert.equal((await capture('ISCOPE')).value.queued,true);
 await new Promise(r=>setTimeout(r,10));
 let s=(await send('rb4.get')).value;
 assert.equal(s.connections.SCANNER.active,3);assert.equal(s.connections.SCANNER.waiting,29);assert.equal(s.connections.ISCOPE.metrics.accepted,1);
 const scopePost=sent.find(p=>p.url.includes('scope.example'));
 assert.equal(JSON.parse(scopePost.opts.body).ApiKey,scopeKey);assert.equal(JSON.parse(sent[0].opts.body).apiKey,scoutKey);
 // Saving only iScout must leave iScope's completed diagnostics and pause untouched.
 await send('rb4.save',{config:{...s.config,postUrl:'https://scout-new.example'}});
 for(const release of releases)release(new Response('{"success":false}'));
 s=await idle();assert.equal(s.connections.SCANNER.pause,null);assert.equal(s.connections.SCANNER.lastPost,null);assert.equal(s.connections.ISCOPE.lastPost.accepted,true);
 respond=(url,opts)=>opts.method==='GET'?new Response(null,{status:405,headers:{Allow:'POST'}}):new Response(url.includes('scope.example')?'{"success":true}':'{"success":false}');
 await capture('SCANNER');await idle();await capture('ISCOPE');s=await idle();
 assert.equal(s.connections.SCANNER.pause.code,'rb4_rejected');assert.equal(s.connections.ISCOPE.pause,null);assert.equal(s.connections.ISCOPE.metrics.accepted,2);
 const r=(await send('rb4.test',{module:'ISCOPE',formKey:scopeKey,formUrl:'https://scope.example:8443'})).value;
 assert.equal(r.formMatches,true);assert.equal(r.storedMatches,true);assert.equal(r.endpointMatches,true);assert.equal(r.pause,null);assert.equal(sent.at(-1).opts.method,'GET');
 await send('rb4.resume',{module:'ISCOPE'});assert.equal((await send('rb4.get')).value.connections.SCANNER.pause.code,'rb4_rejected');
 await import('../service-worker.js?independent-restart');s=(await send('rb4.get')).value;
 assert.equal(s.connections.SCANNER.pause.code,'rb4_rejected');assert.equal(s.connections.ISCOPE.lastPost.accepted,true);
 const metadata=JSON.stringify({connections:s.connections,logs:s.logs});assert.ok(!metadata.includes(scopeKey));assert.ok(!metadata.includes(scoutKey));assert.ok(!metadata.includes('SYNTHETIC_TEST_PACKET'));
});
test('a pending diagnostic is invalidated only by changes to its selected connection',async()=>{
 for(const changedModule of ['ISCOPE','SCANNER']){
  let release,started;const begun=new Promise(r=>started=r);
  respond=()=>{started();return new Promise(r=>release=r);};
  const probe=send('rb4.test',{module:'SCANNER'});await begun;
  const base=(await send('rb4.get')).value.config;
  await send('rb4.save',{config:{...base,[changedModule==='SCANNER'?'postUrl':'iscopePostUrl']:'https://'+changedModule.toLowerCase()+'-changed.example'}});
  release(new Response(null,{status:405,headers:{Allow:'POST'}}));
  assert.equal((await probe).value.current,changedModule!=='SCANNER');
 }
});
test('one invalid independent key at startup preserves the other capture and preset schedule',async()=>{
 const base=(await send('rb4.get')).value.config;
 await local.set({rb4Config:{...base,apiKey:'INVALID_SYNTHETIC_KEY',scannerEnabled:true,iscopeEnabled:true,iscopeApiKey:scopeKey,presetEnabled:true,presets:[{name:'A',interval:40,days:Array(7).fill(true)}]}});
 await import('../service-worker.js?invalid-independent-key');const s=(await send('rb4.get')).value;
 assert.equal(s.startupIssue,true);assert.equal(s.config.scannerEnabled,false);assert.equal(s.config.iscopeEnabled,true);assert.equal(s.config.presets[0].name,'A');assert.equal(s.config.presetEnabled,true);
});

test('offline health is quiet, shared and freezes capture/drop counters until availability returns',async()=>{
 const base=(await send('rb4.get')).value.config;
 await send('rb4.save',{config:{...base,apiKey:scoutKey,scannerEnabled:true,postUrl:'http://offline.example'}});
 respond=async()=>{throw new TypeError('PRIVATE_NETWORK_DETAILS');};
 const before=sent.length;
 const checks=await Promise.all([send('rb4.health'),send('rb4.health'),send('rb4.health')]);
 assert.ok(checks.every(r=>r.value.state==='offline'));assert.equal(sent.length,before+1);
 const snapshot=(await send('rb4.get')).value;
 for(let i=0;i<50;i++)assert.equal((await capture('SCANNER')).value.unavailable,true);
 await send('rb4.hookDrop',{}, {url:'https://iscout.club/',frameId:0,tab:{id:1}});
 const after=(await send('rb4.get')).value;
 assert.deepEqual(after.metrics,snapshot.metrics);assert.deepEqual(after.connections.SCANNER.metrics,snapshot.connections.SCANNER.metrics);assert.equal(sent.length,before+1);assert.deepEqual(after.logs,snapshot.logs);
 assert.ok(!JSON.stringify(after.logs).includes('PRIVATE_NETWORK_DETAILS'));
});
test('a delivery failure is recorded once and further captures do not increase any counter',async()=>{
 const base=(await send('rb4.get')).value.config;
 await send('rb4.save',{config:{...base,postUrl:'http://new-offline.example'}});
 await capture('SCANNER');await idle();const before=(await send('rb4.get')).value;
 for(let i=0;i<50;i++)assert.equal((await capture('SCANNER')).value.paused,true);
 const after=(await send('rb4.get')).value;assert.deepEqual(after.metrics,before.metrics);assert.deepEqual(after.logs,before.logs);assert.equal(after.connections.SCANNER.metrics.failed,1);
});
test('save acknowledges persisted settings and both modules can use the same key',async()=>{
 const base=(await send('rb4.get')).value.config;
 const r=await send('rb4.save',{config:{...base,apiKey:scoutKey,iscopeApiKey:scoutKey,postUrl:'http://localhost:8181',iscopePostUrl:'http://localhost:8181',scannerEnabled:true,iscopeEnabled:true}});
 assert.equal(r.success,true);assert.deepEqual(r.value.config,local.data.rb4Config);
 assert.equal(r.value.config.postUrl,'http://localhost:8181/ScoutPost');assert.equal(r.value.config.iscopeApiKey,scoutKey);
 respond=()=>new Response('{"success":true}');const before=sent.length;
 await capture('SCANNER');await capture('ISCOPE');await idle();
 assert.equal(sent.length,before+2);assert.equal(JSON.parse(sent[before].opts.body).apiKey,scoutKey);assert.equal(JSON.parse(sent[before+1].opts.body).ApiKey,scoutKey);
});
