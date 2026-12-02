import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
function scanner(){
  const listeners=[],published=[];let broken=false;
  class Socket{}
  class Event{constructor(value,socket){this.value=value;this.currentTarget=socket;}get data(){return this.value;}}
  const window={addEventListener(type,fn){if(type==='message')listeners.push(fn);},postMessage(m){if(broken)throw new Error('Bridge gone');published.push(m);}};
  const context={window,location:{origin:'https://www.i5c0ut.club'},MessageEvent:Event,WebSocket:Socket};
  vm.runInNewContext(fs.readFileSync(new URL('../modules/scanner-main.js',import.meta.url),'utf8'),context);
  function enable(value,origin=context.location.origin){for(const fn of listeners)fn({source:window,origin,data:{source:'RB4_SUITE_CONTROL_12',enabled:value}});}
  return {window,Event,Socket,published,enable,breakBridge(){broken=true;}};
}
test('WebSocket hook preserves data, is disabled initially and captures each native event once',()=>{
  const s=scanner(),socket=new s.Socket();
  assert.equal(new s.Event('early',socket).data,'early');assert.equal(s.published.length,1);
  s.enable(true,'https://evil.example');assert.equal(new s.Event('off',socket).data,'off');assert.equal(s.published.length,1);
  s.enable(true);const event=new s.Event('captured',socket);assert.equal(event.data,'captured');assert.equal(event.data,'captured');assert.equal(s.published.filter(p=>p.body==='captured').length,1);
  assert.equal(new s.Event('other target',{}).data,'other target');assert.equal(s.published.length,2);
  s.enable(false);assert.equal(new s.Event('disabled',socket).data,'disabled');assert.equal(s.published.length,2);
});
test('large/binary WebSocket events and a failed bridge do not corrupt page messages',()=>{
  const s=scanner(),socket=new s.Socket();s.enable(true);
  const binary=new Uint8Array([1,2]);assert.equal(new s.Event(binary,socket).data,binary);
  const large='x'.repeat(2_000_001);assert.equal(new s.Event(large,socket).data,large);assert.equal(s.published.at(-1).drop,true);assert.equal(s.published.at(-1).body,undefined);
  s.breakBridge();assert.equal(new s.Event('still native',socket).data,'still native');
});
test('iScope hook returns the original fetch response and captures a textual same-site clone',async()=>{
  const listeners=[],published=[];let url='https://iscope.online/api';
  const response=new Response('{"x":1}',{headers:{'content-type':'application/json'}});Object.defineProperty(response,'url',{get(){return url;}});
  const window={fetch:async()=>response,addEventListener(t,fn){listeners.push(fn);},postMessage(p){published.push(p);}};
  class Xhr{send(){}}
  vm.runInNewContext(fs.readFileSync(new URL('../modules/iscope-main.js',import.meta.url),'utf8'),{window,location:{origin:'https://iscope.online',href:'https://iscope.online/'},XMLHttpRequest:Xhr,URL,TextDecoder});
  for(const fn of listeners)fn({source:window,origin:'https://iscope.online',data:{source:'RB4_SUITE_CONTROL_12',enabled:true}});
  assert.equal(await window.fetch('/api'),response);
  for(let i=0;i<20&&!published.some(p=>p.body);i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(published.find(p=>p.body)?.body,'{"x":1}');
  const before=published.length;url='https://evil.example/api';assert.equal(await window.fetch('/api'),response);await new Promise(r=>setTimeout(r,10));assert.equal(published.length,before);
});
