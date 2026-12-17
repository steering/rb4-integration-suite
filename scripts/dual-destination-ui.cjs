// SPDX-License-Identifier: GPL-3.0-only
// Synthetic, local-only Hub fixtures for the actual unpacked extension check.
const http=require('node:http');const assert=require('node:assert/strict');
module.exports=async function checkDualDestinations(context,page){
 const saved=await page.evaluate(async()=>(await chrome.storage.local.get('rb4Config')).rb4Config);
 const packets=[];let legacyOnline=true;
 const server=http.createServer((req,res)=>{
  const legacy=req.url==='/PostScoutData';
  if(req.method==='GET'){res.writeHead(legacy&&!legacyOnline?404:405,{Allow:'POST'}).end();return;}
  let body='';req.on('data',chunk=>body+=chunk);req.on('end',()=>{packets.push({legacy,body:JSON.parse(body)});if(legacy)res.writeHead(204).end();else res.writeHead(200,{'Content-Type':'application/json'}).end('{"success":true}');});
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const address='http://127.0.0.1:'+server.address().port;let source;
 const save=async config=>{const result=await page.evaluate(config=>chrome.runtime.sendMessage({kind:'rb4.save',config}),config);assert.equal(result.success,true,result.error);};
 const waitPackets=async count=>{for(let i=0;i<300&&packets.length<count;i++)await new Promise(r=>setTimeout(r,10));assert.equal(packets.length,count);};
 try{
  await save({...saved,deliveryMode:'BOTH',postUrl:address,rb3PostUrl:address,rb3CacheName:'Synthetic legacy cache'});
  await context.route('https://iscout.club/dual-destination-check',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic dual delivery check</title>'}));
  source=await context.newPage();await source.addInitScript(()=>{window.control=[];window.addEventListener('message',e=>{if(e.data?.source==='RB4_SUITE_CONTROL_12')control.push(e.data.enabled);});});await source.goto('https://iscout.club/dual-destination-check');await source.waitForFunction(()=>window.control.at(-1)===true);
  await source.evaluate(()=>{window.WebSocket=class extends EventTarget{};window.socket=new WebSocket();socket.addEventListener('message',e=>{void e.data;});window.emit=()=>socket.dispatchEvent(new MessageEvent('message',{data:'SYNTHETIC_DUAL_PACKET'}));emit();});
  await waitPackets(2);const legacy=packets.find(p=>p.legacy).body,modern=packets.find(p=>!p.legacy).body;assert.deepEqual(legacy,{Data:Buffer.from('SYNTHETIC_DUAL_PACKET').toString('base64'),CacheName:'Synthetic legacy cache',Type:1,Version:2});assert.equal(modern.apiKey,saved.apiKey);assert.equal(modern.Data,legacy.Data);
  legacyOnline=false;await save({...saved,deliveryMode:'BOTH',postUrl:address,rb3PostUrl:address,rb3CacheName:'Force fresh revision'});await source.evaluate(()=>emit());await waitPackets(3);assert.equal(packets[2].legacy,false);
  let state=await page.evaluate(async()=>(await chrome.runtime.sendMessage({kind:'rb4.get'})).value);assert.equal(state.connections.SCANNER_RB3.metrics.captured,0);assert.equal(state.connections.SCANNER_RB3.metrics.failed,0);
  legacyOnline=true;await save({...saved,deliveryMode:'RB3',apiKey:'',iscopeApiKey:'',rb3PostUrl:address,rb3CacheName:'Legacy only'});await source.evaluate(()=>emit());await waitPackets(4);assert.equal(packets[3].legacy,true);assert.equal(packets[3].body.CacheName,'Legacy only');
  state=await page.evaluate(async()=>(await chrome.runtime.sendMessage({kind:'rb4.get'})).value);assert.equal(state.config.deliveryMode,'RB3');assert.equal(state.config.presets.length,saved.presets.length);
  console.log('Real dual delivery passed: exact RB3/RB4 packets, both active, quiet missing RB3, RB4 still delivers, RB3-only needs no key.');
 }finally{await source?.close();await save(saved);await new Promise(resolve=>server.close(resolve));}
};
