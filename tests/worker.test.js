/** Mock Chrome messaging/storage and the local HTTP endpoint. No real credentials or network. */
import test from 'node:test';import assert from 'node:assert/strict';
const clone=v=>structuredClone(v);
function area(){const data={};return {data,async get(keys){const arr=Array.isArray(keys)?keys:[keys];return Object.fromEntries(arr.filter(k=>k in data).map(k=>[k,clone(data[k])]));},async set(v){Object.assign(data,clone(v));},async remove(k){delete data[k];},async setAccessLevel(){}};}
let receive;const local=area(),session=area();
globalThis.chrome={storage:{local,session},action:{onClicked:{addListener(){}}},runtime:{getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:fn=>receive=fn}},tabs:{async query(){return[];},async get(id){return{id,url:'https://a.iscout.club/'};},async sendMessage(){},onRemoved:{addListener(){}}}};
const posted=[];let reply=()=>new Response(JSON.stringify({success:true}),{status:200});globalThis.fetch=async(url,opts)=>{posted.push({url,opts});if(opts.method==='GET')return new Response(null,{status:405,headers:{Allow:'POST'}});return reply(url,opts);};
await import('../service-worker.js');
const ui={url:'chrome-extension://test/ui/index.html'};const page=id=>({url:'https://a.iscout.club/',frameId:0,tab:{id}});
const send=(kind,fields={},sender=ui)=>new Promise(resolve=>receive({kind,...fields},sender,resolve));
test('worker integration: configuration, ownership, committed queue and sanitized capture diagnostics',async()=>{
 const base=(await send('rb4.get')).value.config;const config={...base,apiKey:'11111111-2222-3333-4444-555555555555',scannerEnabled:true,presetEnabled:true,debug:true,logLevel:'TRACE',presets:[{name:'A',interval:30,days:Array(7).fill(true)},{name:'B',interval:30,days:Array(7).fill(true)}]};
 assert.equal((await send('rb4.save',{config})).success,true);
 const pub=(await send('rb4.state',{},page(1))).value;assert.equal(pub.apiKey,undefined);
 const plan=(await send('rb4.presetPlan',{},page(1))).value;assert.equal(plan.name,'A');assert.ok(plan.token);
 assert.equal((await send('rb4.presetPlan',{},page(2))).value.wait,15000);
 const commit=(await send('rb4.presetDone',{token:plan.token,applied:true},page(1))).value;assert.equal(commit.reload,true);assert.equal(local.data.rb4Queue.index,1);assert.ok(local.data.rb4Queue.nextAt>Date.now());
 assert.equal((await send('rb4.capture',{module:'SCANNER',body:'PRIVATE_TEST_PACKET'},page(1))).value.queued,true);
 assert.equal((await send('rb4.capture',{module:'SCANNER',body:'x'},{...page(1),url:'https://evil.example/'})).success,false);
 await new Promise(r=>setTimeout(r,30));const s=(await send('rb4.get')).value;
 assert.equal(s.metrics.accepted,1);assert.equal(s.metrics.switches,1);assert.equal(posted[0].url,'http://localhost/ScoutPost');assert.equal(JSON.parse(posted[0].opts.body).apiKey,'11111111-2222-3333-4444-555555555555');assert.equal(posted[0].opts.redirect,'error');assert.ok(!JSON.stringify(s.logs).includes('11111111-2222-3333-4444-555555555555'));assert.ok(!JSON.stringify(s.logs).includes('PRIVATE_TEST_PACKET'));
 assert.equal((await send('rb4.clear')).success,true);assert.equal((await send('rb4.get')).value.logs.length,0);
});

test('connection diagnostics: no synthetic POST, key comparison, current-revision result and redaction',async()=>{
 const key='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
 const base=(await send('rb4.get')).value.config;
 assert.equal((await send('rb4.save',{config:{...base,apiKey:key,scannerEnabled:true}})).success,true);
 let before=posted.length;
 let report=(await send('rb4.test',{formKey:key})).value;
 assert.equal(report.status,405);assert.equal(report.routeAvailable,true);assert.equal(report.canonicalGuid,true);
 assert.equal(report.storedMatches,true);assert.equal(report.formMatches,true);assert.equal(report.lastPost,null);
 assert.equal(posted.length,before+1);assert.equal(posted.at(-1).opts.method,'GET');
 await send('rb4.capture',{module:'SCANNER',body:'TEST_PACKET'},page(1));
 await new Promise(r=>setTimeout(r,30));
 report=(await send('rb4.test',{formKey:'different'})).value;
 assert.equal(report.formMatches,false);assert.equal(report.lastPost.accepted,true);assert.equal(report.lastPost.status,200);
 assert.ok(!JSON.stringify(report).includes(key));
 assert.ok(!JSON.stringify((await send('rb4.get')).value.logs).includes(key));
 await local.set({rb4Config:{...local.data.rb4Config,apiKey:'out-of-sync'}});
 assert.equal((await send('rb4.test',{formKey:key})).value.storedMatches,false);
 await send('rb4.save',{config:{...base,apiKey:'bbbbbbbb-cccc-dddd-eeee-ffffffffffff',scannerEnabled:true}});
 assert.equal((await send('rb4.test')).value.lastPost,null);
});

const idle=async()=>{for(let i=0;i<100;i++){const s=(await send('rb4.get')).value;if(!s.active)return s;await new Promise(r=>setTimeout(r,5));}throw new Error('Worker did not drain');};
test('invalid key save leaves existing settings intact and never sends a packet',async()=>{
 const base=(await send('rb4.get')).value.config,before=posted.length;
 const r=await send('rb4.save',{config:{...base,apiKey:'not-a-guid',scannerEnabled:true}});
 assert.equal(r.success,false);assert.ok(!r.error.includes('not-a-guid'));assert.deepEqual((await send('rb4.get')).value.config,base);assert.equal(posted.length,before);
});
test('failed POST pauses delivery, discards pending work and resumes only future captures',async()=>{
 const base=(await send('rb4.get')).value.config;
 for(const [status,body,code] of [[404,'missing','route_missing'],[500,'server','server_error'],[200,'{"success":false}','rb4_rejected'],[200,'{"success":true,"error":"SiteHandler.GetCache SECRET_PACKET"}','cache_error'],[200,'{}','unconfirmed']]){
  await send('rb4.resume');reply=()=>new Response(body,{status});
  const before=posted.length;await send('rb4.capture',{module:'SCANNER',body:'PRIVATE_PACKET'},page(1));
  let s=await idle();assert.equal(s.transport.pause.code,code);assert.equal(s.transport.lastPost.accepted,false);
  assert.equal((await send('rb4.capture',{module:'SCANNER',body:'PRIVATE_PACKET'},page(1))).value.paused,true);assert.equal(posted.length,before+1);
  // A GET-only diagnostic must not clear the pause or issue a synthetic POST.
  await send('rb4.test');assert.equal((await send('rb4.get')).value.transport.pause.code,code);assert.equal(posted.length,before+2);assert.equal(posted.at(-1).opts.method,'GET');
  assert.ok(!JSON.stringify(s.transport).includes(base.apiKey));assert.ok(!JSON.stringify(s.logs).includes('SECRET_PACKET'));assert.ok(!JSON.stringify(s.logs).includes('PRIVATE_PACKET'));
 }
 const before=posted.length;await send('rb4.resume');await idle();assert.equal(posted.length,before);
 reply=()=>new Response('{"success":true}');await send('rb4.capture',{module:'SCANNER',body:'FUTURE_PACKET'},page(1));
 const s=await idle();assert.equal(s.transport.pause,null);assert.equal(s.transport.lastPost.accepted,true);
});
test('network errors and timeouts are distinguished without leaking exception messages',async()=>{
 for(const [error,code] of [[new TypeError('PRIVATE_SOCKET_DETAILS'),'network_error'],[new DOMException('PRIVATE_SOCKET_DETAILS','TimeoutError'),'timeout']]){
  await send('rb4.resume');reply=()=>{throw error;};await send('rb4.capture',{module:'SCANNER',body:'REAL_PACKET'},page(1));
  const s=await idle();assert.equal(s.transport.pause.code,code);assert.ok(!JSON.stringify(s.logs).includes('PRIVATE_SOCKET_DETAILS'));
 }
});
test('bounded queue and key change cannot transmit stale queued packets',async()=>{
 await send('rb4.resume');const releases=[];reply=()=>new Promise(resolve=>releases.push(resolve));const before=posted.length;
 for(let i=0;i<33;i++)await send('rb4.capture',{module:'SCANNER',body:'QUEUED_'+i},page(1));
 let s=(await send('rb4.get')).value;assert.equal(s.active,3);assert.equal(s.waiting,29);assert.equal(posted.length,before+3);
 await send('rb4.save',{config:{...s.config,apiKey:'22222222-3333-4444-5555-666666666666'}});
 for(const release of releases)release(new Response('{"success":true}'));
 s=await idle();assert.equal(s.waiting,0);assert.equal(s.transport.lastPost,null);assert.equal(s.transport.pause,null);assert.equal(posted.length,before+3);
});
test('iScope capture preserves its original contract through the worker',async()=>{
 const base=(await send('rb4.get')).value.config;await send('rb4.save',{config:{...base,iscopeEnabled:true,iscopeApiKey:base.apiKey}});reply=()=>new Response('{"success":true}');
 const sender={url:'https://iscope.online/',frameId:0,tab:{id:9}};
 await send('rb4.capture',{module:'ISCOPE',url:'https://iscope.online/api',status:200,body:'{ "data": 1 }'},sender);await idle();
 const payload=JSON.parse(posted.at(-1).opts.body);assert.equal(payload.ApiKey,base.apiKey);assert.equal(payload.Type,10);assert.equal(payload.Version,1);assert.equal(Buffer.from(payload.Data,'base64').toString(),'{"data":1}');
 const before=posted.length;assert.equal((await send('rb4.capture',{module:'ISCOPE',url:'https://evil.example/',status:200,body:'{}'},sender)).value.dropped,true);assert.equal(posted.length,before);
});
test('worker restart retains pause and latest POST for the same connection only',async()=>{
 await send('rb4.resume');reply=()=>new Response('{"success":false}');await send('rb4.capture',{module:'SCANNER',body:'REAL_PACKET'},page(1));await idle();
 await import('../service-worker.js?restart-paused');const s=(await send('rb4.get')).value;assert.equal(s.transport.pause.code,'rb4_rejected');assert.equal(s.transport.lastPost.accepted,false);
 const before=posted.length;await send('rb4.capture',{module:'SCANNER',body:'REAL_PACKET'},page(1));assert.equal(posted.length,before);
});
test('a remote HTTPS base address is used by worker POSTs and read-only diagnostics',async()=>{
 const base=(await send('rb4.get')).value.config;
 await send('rb4.save',{config:{...base,postUrl:'https://hub.example:8443'}});
 reply=()=>new Response('{"success":true}');
 await send('rb4.capture',{module:'SCANNER',body:'REAL_PACKET'},page(1));await idle();assert.equal(posted.at(-1).url,'https://hub.example:8443/ScoutPost');
 const report=(await send('rb4.test',{formKey:base.apiKey,formUrl:'https://hub.example:8443/ScoutPost'})).value;assert.equal(report.endpointMatches,true);assert.equal(posted.at(-1).url,'https://hub.example:8443/ScoutPost');assert.equal(posted.at(-1).opts.method,'GET');
 assert.equal((await send('rb4.test',{formKey:base.apiKey,formUrl:'http://localhost:81/ScoutPost'})).value.endpointMatches,false);
});
test('invalid legacy key at startup disables capture and preserves preset settings',async()=>{
 const base=(await send('rb4.get')).value.config;await local.set({rb4Config:{...base,apiKey:'LEGACY_BAD_KEY',iscopeApiKey:'LEGACY_BAD_KEY',scannerEnabled:true,iscopeEnabled:true}});
 await import('../service-worker.js?restart-invalid-key');const s=(await send('rb4.get')).value;
 assert.equal(s.startupIssue,true);assert.equal(s.config.scannerEnabled,false);assert.equal(s.config.iscopeEnabled,false);assert.deepEqual(s.config.presets,base.presets);assert.equal(s.config.presetEnabled,base.presetEnabled);assert.equal(s.transport.pause,null);
});
