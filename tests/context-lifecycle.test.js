// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
function fixture(file,{invalid=false}={}){
 const events=new Map(),configs=new Set(),timers=new Map(),sent=[],published=[],clicks=[];let nextTimer=0,handler=m=>Promise.resolve({success:true,value:m.kind==='rb4.state'?{scannerEnabled:true,presetEnabled:true}:{}});
 const runtime={id:invalid?undefined:'test-extension',onMessage:{addListener:f=>configs.add(f),removeListener:f=>configs.delete(f)},sendMessage:m=>{sent.push(m);return handler(m);}};
 const window={addEventListener(t,f){if(!events.has(t))events.set(t,new Set());events.get(t).add(f);},removeEventListener(t,f){events.get(t)?.delete(f);},postMessage:m=>published.push(m),location:{reload(){clicks.push('reload');}}};
 const button=name=>({innerText:name,dispatchEvent(){clicks.push(name);}});
 const document={readyState:'complete',querySelectorAll(selector){return selector==='button'?[button('Presets list'),button('Apply')]:[{querySelector:()=>({textContent:'A',dispatchEvent(){clicks.push('A');}})}];}};
 vm.runInNewContext(fs.readFileSync(new URL('../modules/'+file,import.meta.url),'utf8'),{chrome:{runtime},window,document,location:{hostname:'www.iscout.club',origin:'https://www.iscout.club'},Date,MouseEvent:class{},setTimeout(f,ms){const id=++nextTimer;timers.set(id,{f,ms});return id;},clearTimeout:id=>timers.delete(id)});
 return {runtime,configs,timers,sent,published,clicks,setHandler(fn){handler=fn;},async tick(){const [id,t]=timers.entries().next().value||[];assert.ok(t,'Expected scheduled timer');timers.delete(id);t.f();await flush();},emit(data){for(const f of [...events.get('message')||[]])f({source:window,origin:'https://www.iscout.club',data});},eventCount:t=>events.get(t)?.size||0};
}
const packet={source:'RB4_SUITE_CAPTURE_12',module:'SCANNER',body:'TEST_PACKET'};
test('bridge shuts down when runtime id disappears, disabling capture and detaching listeners',async()=>{
 const f=fixture('bridge.js');await flush();f.runtime.id=undefined;
 assert.doesNotThrow(()=>f.emit({...packet,drop:true}));await flush();
 assert.equal(f.sent.length,1);assert.equal(f.published.at(-1).enabled,false);assert.equal(f.eventCount('message'),0);assert.equal(f.configs.size,0);
 f.emit(packet);assert.equal(f.sent.length,1);
});
for(const asyncFailure of [false,true])for(const drop of [false,true])test(`bridge handles ${asyncFailure?'rejected':'synchronously thrown'} context errors during ${drop?'drop reporting':'capture'}`,async()=>{
 const f=fixture('bridge.js');await flush();f.setHandler(()=>{const error=new Error('Extension context invalidated.');if(asyncFailure)return Promise.reject(error);throw error;});
 assert.doesNotThrow(()=>f.emit({...packet,drop}));await flush();
 assert.equal(f.sent.length,2);assert.equal(f.published.at(-1).enabled,false);assert.equal(f.eventCount('message'),0);assert.equal(f.configs.size,0);
 f.emit(packet);assert.equal(f.sent.length,2);
});
test('transient messaging rejection does not permanently disable a valid bridge',async()=>{
 const f=fixture('bridge.js');await flush();f.setHandler(()=>Promise.reject(new Error('Receiving end does not exist.')));f.emit(packet);await flush();
 f.setHandler(()=>Promise.resolve({success:true}));f.emit(packet);await flush();assert.equal(f.sent.length,3);assert.equal(f.eventCount('message'),1);
});
test('already-invalid bridge and preset contexts register no listeners or timers and send nothing',async()=>{
 for(const file of ['bridge.js','preset.js']){const f=fixture(file,{invalid:true});await flush();assert.equal(f.sent.length,0);assert.equal(f.configs.size,0);assert.equal(f.timers.size,0);assert.equal(f.eventCount('message'),0);assert.equal(f.eventCount('pageshow'),0);}
});
test('preset timer stops when context disappears without touching page controls',async()=>{
 const f=fixture('preset.js');await flush();f.runtime.id=undefined;await f.tick();assert.equal(f.sent.length,1);assert.equal(f.timers.size,0);assert.equal(f.configs.size,0);assert.equal(f.eventCount('pageshow'),0);assert.deepEqual(f.clicks,[]);
});
for(const asyncFailure of [false,true])test(`preset stops after a ${asyncFailure?'rejected':'synchronously thrown'} invalid-context plan request`,async()=>{
 const f=fixture('preset.js');await flush();f.setHandler(()=>{const error=new Error('Extension context invalidated.');if(asyncFailure)return Promise.reject(error);throw error;});await f.tick();assert.equal(f.sent.length,2);assert.equal(f.timers.size,0);assert.equal(f.configs.size,0);assert.deepEqual(f.clicks,[]);
});
test('context loss while applying a preset prevents further clicks, commit and reload',async()=>{
 const f=fixture('preset.js');await flush();f.setHandler(()=>Promise.resolve({success:true,value:{token:'token',name:'A'}}));await f.tick();assert.deepEqual(f.clicks,['Presets list']);
 f.runtime.id=undefined;await f.tick();assert.deepEqual(f.clicks,['Presets list']);assert.equal(f.timers.size,0);assert.equal(f.sent.length,2);assert.equal(f.configs.size,0);
});
test('capture pause disables the page hook without changing saved enable flags or preset control',async()=>{
 const f=fixture('bridge.js');await flush();
 for(const fn of f.configs)fn({kind:'rb4.config',state:{scannerEnabled:true,presetEnabled:true,scannerCaptureEnabled:false}});
 assert.equal(f.published.at(-1).enabled,false);const before=f.sent.length;
 for(let i=0;i<50;i++)f.emit(packet);await flush();assert.equal(f.sent.length,before);
 for(const fn of f.configs)fn({kind:'rb4.config',state:{scannerEnabled:true,presetEnabled:true,scannerCaptureEnabled:true}});
 f.emit(packet);await flush();assert.equal(f.sent.length,before+1);assert.equal(f.published.at(-1).enabled,true);
});
