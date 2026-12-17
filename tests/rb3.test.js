// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeConfig,connectionFor,makeRb3Payload,normalizeRb3Endpoint} from '../core/model.js';
import {confirmRb3Reply,confirmReply} from '../core/transport.js';
const key='11111111-2222-3333-4444-555555555555';
test('RB3 payload matches original scanner contract, including UTF-8 and exact field case',()=>{
 assert.deepEqual(makeRb3Payload('ação 日本','Default Cache'),{Data:Buffer.from('ação 日本').toString('base64'),CacheName:'Default Cache',Type:1,Version:2});
 assert.equal(normalizeRb3Endpoint('http://localhost:81/anything'),'http://localhost:81/PostScoutData');
 assert.throws(()=>normalizeRb3Endpoint('http://user:password@localhost'));assert.throws(()=>makeRb3Payload('x',''));
});
test('RB3 HTTP acceptance differs from RB4 JSON confirmation without claiming cache insertion',async()=>{
 assert.equal(await confirmRb3Reply(new Response(null,{status:204})),true);
 assert.equal(await confirmRb3Reply(new Response('OK')),true);
 await assert.rejects(confirmRb3Reply(new Response('not found',{status:404})),e=>e.code==='route_missing');
 await assert.rejects(confirmReply(new Response('OK')),e=>e.code==='unconfirmed');
});
function area(initial={}){const data=structuredClone(initial);return {data,async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in data).map(k=>[k,structuredClone(data[k])]));},async set(v){Object.assign(data,structuredClone(v));},async remove(k){delete data[k];},async setAccessLevel(){}};}
const old={scannerEnabled:true,iscopeEnabled:true,apiKey:key,iscopeApiKey:key,postUrl:'http://localhost:81',iscopePostUrl:'http://localhost:82',presetEnabled:true,presets:[{name:'Barbs',interval:30,days:Array(7).fill(true)}]};
const local=area({rb4Config:old}),session=area();let receive;const sent=[];let reply=(url,opts)=>opts.method==='GET'?new Response(null,{status:405,headers:{Allow:'POST'}}):new Response('{"success":true}');
globalThis.chrome={storage:{local,session},runtime:{getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:fn=>receive=fn}},tabs:{async query(){return[];},async sendMessage(){},onRemoved:{addListener(){}}}};
globalThis.fetch=async(url,opts)=>{sent.push({url,opts});return reply(url,opts);};await import('../service-worker.js');
const send=(kind,fields={},sender={url:'chrome-extension://test/ui/index.html'})=>new Promise(resolve=>receive({kind,...fields},sender,resolve));
const capture=(module='SCANNER')=>send('rb4.capture',{module,body:'SYNTHETIC_ação',url:'https://iscope.online/api',status:200},{url:module==='SCANNER'?'https://iscout.club/':'https://iscope.online/',frameId:0,tab:{id:1}});
const state=async()=>(await send('rb4.get')).value;
const idle=async()=>{for(let i=0;i<200;i++){const s=await state();if(!s.active)return s;await new Promise(r=>setTimeout(r,5));}throw new Error('Queues did not drain');};
async function save(config){const result=await send('rb4.save',{config});assert.equal(result.success,true,result.error);sent.length=0;return result.value.config;}
test('existing RB4 settings migrate with RB3 unselected and no surprise dual delivery',async()=>{
 const c=(await state()).config;assert.equal(c.deliveryMode,'RB4');assert.equal(c.postUrl,'http://localhost:81/ScoutPost');assert.equal(c.iscopePostUrl,'http://localhost:82/ScoutPost');assert.equal(c.apiKey,key);assert.equal(c.presets[0].name,'Barbs');assert.equal(connectionFor(c,'SCANNER_RB3').enabled,false);
 await capture();await idle();assert.equal(sent.filter(p=>p.opts.method==='POST').length,1);assert.ok(sent[0].url.endsWith('/ScoutPost'));
});
test('RB3-only requires no API key, retains cache/port and does not send iScope or RB4 traffic',async()=>{
 const c=await save({...old,deliveryMode:'RB3',apiKey:'',iscopeApiKey:'',rb3CacheName:'My cache',rb3PostUrl:'http://legacy.example:8181'});
 reply=(url,opts)=>opts.method==='GET'?new Response(null,{status:405}):new Response(null,{status:204});
 await capture();await capture('ISCOPE');const s=await idle();const posts=sent.filter(p=>p.opts.method==='POST');assert.equal(posts.length,1);assert.equal(posts[0].url,'http://legacy.example:8181/PostScoutData');assert.deepEqual(JSON.parse(posts[0].opts.body),makeRb3Payload('SYNTHETIC_ação','My cache'));assert.equal(s.connections.SCANNER_RB3.metrics.accepted,1);
 assert.equal(connectionFor(c,'ISCOPE').enabled,false);assert.equal((await send('rb4.state',{}, {frameId:0,tab:{id:1},url:'https://iscout.club/'})).value.scannerCaptureEnabled,true);
 const diagnostic=(await send('rb4.test',{module:'SCANNER_RB3',formUrl:c.rb3PostUrl,formCache:'My cache'})).value;assert.equal(diagnostic.cacheMatches,true);assert.equal(diagnostic.endpointMatches,true);assert.equal(diagnostic.rb3,true);
});
test('both destinations receive new captures, while a failed RB4 cannot pause RB3',async()=>{
 await save({...old,deliveryMode:'BOTH',rb3PostUrl:'http://legacy2.example'});
 reply=(url,opts)=>opts.method==='GET'?new Response(null,{status:405}):url.includes('PostScoutData')?new Response('OK'):new Response('{"success":false}');
 await capture();await idle();await capture();const s=await idle();assert.equal(s.connections.SCANNER.pause.code,'rb4_rejected');assert.equal(s.connections.SCANNER_RB3.pause,null);assert.equal(s.connections.SCANNER_RB3.metrics.accepted,2);assert.equal(s.connections.SCANNER.metrics.captured,1);
 const bridge=(await send('rb4.state',{}, {frameId:0,tab:{id:1},url:'https://iscout.club/'})).value;assert.equal(bridge.scannerCaptureEnabled,true);
 const posts=sent.filter(p=>p.opts.method==='POST');assert.equal(posts.filter(p=>p.url.includes('ScoutPost')).length,1);assert.equal(posts.filter(p=>p.url.includes('PostScoutData')).length,2);
});
test('offline RB3 is probed once, stays quiet and never blocks live RB4 deliveries',async()=>{
 await save({...old,deliveryMode:'BOTH',rb3PostUrl:'http://offline.example',postUrl:'http://live.example'});
 reply=(url,opts)=>{if(url.includes('offline.example'))throw new TypeError('OFFLINE');return new Response('{"success":true}');};
 for(let i=0;i<20;i++){await capture();await idle();}
 const s=await state();assert.equal(sent.filter(p=>p.url.includes('offline.example')).length,1);assert.equal(s.connections.SCANNER_RB3.metrics.captured,0);assert.equal(s.connections.SCANNER_RB3.metrics.failed,0);assert.equal(s.connections.SCANNER.metrics.accepted,20);
});
test('independent bounded queues and revisions prevent slow RB4 or a changed RB3 cache contaminating the other',async()=>{
 const c=await save({...old,deliveryMode:'BOTH',rb3PostUrl:'http://fast.example',postUrl:'http://slow.example'});const held=[];
 reply=(url,opts)=>opts.method==='GET'?new Response(null,{status:405}):url.includes('slow.example')?new Promise(resolve=>held.push(resolve)):new Response('OK');
 for(let i=0;i<33;i++)await capture();
 let s=await state();for(let i=0;i<100&&s.connections.SCANNER_RB3.active;i++){await new Promise(r=>setTimeout(r,5));s=await state();}
 assert.equal(s.connections.SCANNER.active,3);assert.equal(s.connections.SCANNER.waiting,29);assert.equal(s.connections.SCANNER_RB3.metrics.accepted,33);assert.equal(s.connections.SCANNER.metrics.dropped,1);
 await save({...c,postUrl:'http://changed.example',rb3CacheName:'New cache'});held.forEach(resolve=>resolve(new Response('{"success":false}')));await idle();
 assert.equal((await state()).connections.SCANNER.pause,null);
 reply=(url,opts)=>opts.method==='GET'?new Response(null,{status:405}):url.includes('PostScoutData')?new Response(null,{status:500}):new Response('{"success":true}');
 await capture();await idle();s=await state();assert.equal(s.connections.SCANNER_RB3.pause.code,'server_error');assert.equal(s.connections.SCANNER.pause,null);
 await capture();s=await idle();assert.equal(s.connections.SCANNER.metrics.accepted,2);assert.equal(s.connections.SCANNER_RB3.metrics.failed,1);
 await import('../service-worker.js?rb3-restart');s=await state();assert.equal(s.connections.SCANNER_RB3.pause.code,'server_error');assert.equal(s.config.rb3CacheName,'New cache');
 await send('rb4.resume',{module:'SCANNER_RB3'});assert.equal((await state()).connections.SCANNER_RB3.pause,null);
 const report=JSON.stringify({logs:s.logs,connections:s.connections});assert.ok(!report.includes(key));assert.ok(!report.includes('SYNTHETIC_ação'));assert.ok(!report.includes('New cache'));
});
test('missing RB4 in both mode stays quiet while RB3 continues, including a changed cache on recovery',async()=>{
 const c=await save({...old,deliveryMode:'BOTH',rb3PostUrl:'http://only-rb3.example',postUrl:'http://missing-rb4.example'});
 reply=(url,opts)=>url.includes('missing-rb4')?new Response(null,{status:404}):opts.method==='GET'?new Response(null,{status:405}):new Response('OK');
 for(let i=0;i<5;i++){await capture();await idle();}
 let s=await state();assert.equal(s.connections.SCANNER.metrics.captured,0);assert.equal(s.connections.SCANNER.metrics.failed,0);assert.equal(s.connections.SCANNER_RB3.metrics.accepted,5);assert.equal(sent.filter(p=>p.url.includes('missing-rb4')).length,1);
 await save({...c,postUrl:'http://recovered.example'});reply=(url,opts)=>opts.method==='GET'?new Response(null,{status:405}):url.includes('PostScoutData')?new Response('OK'):new Response('{"success":true}');await capture();s=await idle();assert.equal(s.connections.SCANNER.metrics.accepted,1);assert.equal(s.connections.SCANNER_RB3.metrics.accepted,6);
});
