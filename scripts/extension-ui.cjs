// SPDX-License-Identifier: GPL-3.0-only
// Optional real-extension check. Uses a disposable browser profile, no Hub data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const http=require('node:http');
async function checkCaptureControl(context,page){
 let posts=0,accept=false;const server=http.createServer((req,res)=>{res.setHeader('Content-Type','application/json');if(req.method==='GET'){res.writeHead(405,{Allow:'POST'});res.end();return;}req.resume();req.on('end',()=>{posts++;res.end(JSON.stringify({success:accept}));});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const address='http://127.0.0.1:'+server.address().port;
 let capturePage;
 const saved=await page.evaluate(async()=> (await chrome.storage.local.get('rb4Config')).rb4Config);
 try{
  const result=await page.evaluate(async config=>chrome.runtime.sendMessage({kind:'rb4.save',config}),{...saved,postUrl:address});assert.equal(result.success,true);
  await context.route('https://iscout.club/performance-check',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic capture check</title>'}));
  capturePage=await context.newPage();await capturePage.addInitScript(()=>{window.captureStates=[];window.addEventListener('message',e=>{if(e.source===window&&e.data?.source==='RB4_SUITE_CONTROL_12')window.captureStates.push(e.data.enabled);});});
  await capturePage.goto('https://iscout.club/performance-check');await capturePage.waitForFunction(()=>window.captureStates.at(-1)===true);
  await capturePage.evaluate(()=>{window.WebSocket=class extends EventTarget{};window.fakeSocket=new WebSocket();window.nativeReads=0;fakeSocket.addEventListener('message',event=>{void event.data;window.nativeReads++;});window.emitPacket=()=>fakeSocket.dispatchEvent(new MessageEvent('message',{data:'SYNTHETIC_CAPTURE_CHECK'}));window.emitPacket();});
  await capturePage.waitForFunction(()=>window.captureStates.at(-1)===false);assert.equal(posts,1);
  await capturePage.evaluate(()=>{for(let i=0;i<50;i++)window.emitPacket();});await new Promise(r=>setTimeout(r,100));assert.equal(posts,1);assert.equal(await capturePage.evaluate(()=>window.nativeReads),51);
  const paused=await page.evaluate(async()=> (await chrome.runtime.sendMessage({kind:'rb4.get'})).value);
  assert.equal(paused.config.scannerEnabled,true);assert.equal(paused.config.presetEnabled,true);assert.equal(paused.config.iscopeEnabled,true);assert.equal(paused.connections.SCANNER.metrics.captured,1);assert.equal(paused.connections.ISCOPE.pause,null);
  accept=true;const resumed=await page.evaluate(()=>chrome.runtime.sendMessage({kind:'rb4.resume',module:'SCANNER'}));assert.equal(resumed.success,true);
  await capturePage.waitForFunction(()=>window.captureStates.at(-1)===true);await capturePage.evaluate(()=>window.emitPacket());
  for(let i=0;i<200&&posts<2;i++)await new Promise(r=>setTimeout(r,10));assert.equal(posts,2);
  let delivered;for(let i=0;i<200;i++){delivered=await page.evaluate(async()=> (await chrome.runtime.sendMessage({kind:'rb4.get'})).value);if(delivered.connections.SCANNER.metrics.accepted===1)break;await new Promise(r=>setTimeout(r,10));}
  assert.equal(delivered.connections.SCANNER.metrics.accepted,1,JSON.stringify(delivered.connections.SCANNER));
  console.log('Real capture passed: native page delivery preserved, 50 paused messages forwarded zero times, scoped resume accepts only the next capture.');
 }finally{
  await capturePage?.close();await page.evaluate(config=>chrome.runtime.sendMessage({kind:'rb4.save',config}),saved);await new Promise(r=>server.close(r));
 }
}
(async()=>{
 for(const legacy of [false,true]){
  const work=path.join(root,'test-results','extension-check-'+Date.now()+'-'+Number(legacy));fs.mkdirSync(work,{recursive:true});
  const extension=path.join(work,'source');fs.mkdirSync(extension);
  for(const name of ['manifest.json','service-worker.js','core','ui','modules','assets','icons'])fs.cpSync(path.join(root,name),path.join(extension,name),{recursive:true});
  if(legacy){
   const file=path.join(extension,'service-worker.js');let code=fs.readFileSync(file,'utf8');
   assert.ok(code.includes('return {ok:true,config};'));
   code=code.replace('return {ok:true,config};','return {ok:true};');
   const a=code.indexOf("  if(m.kind==='rb4.health')"),b=code.indexOf("  if(m.kind==='rb4.get')",a);assert.ok(a>=0&&b>a);
   code=code.slice(0,a)+code.slice(b);fs.writeFileSync(file,code);
  }
  const profile=path.join(work,'profile');const options={headless:true,executablePath:process.env.EXTENSION_BROWSER_PATH,ignoreDefaultArgs:['--disable-extensions'],args:['--disable-extensions-except='+extension,'--load-extension='+extension]};
  let context;
  try{
   context=await chromium.launchPersistentContext(profile,options);
   const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:10000});const id=new URL(worker.url()).host;
   let page=await context.newPage();await page.goto('chrome-extension://'+id+'/ui/index.html?window=1');
   await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');
   await page.locator('nav [data-page="connection"]').click();
   const key='11111111-2222-3333-4444-555555555555';
   await page.locator('#apiKey').fill(key);await page.locator('#postUrl').fill('http://localhost:8181');await page.locator('#iscopeApiKey').fill(key);await page.locator('#iscopePostUrl').fill('http://127.0.0.1:8182');await page.locator('#connection .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
   for(const [id,flag] of [['preset','presetEnabled'],['scanner','scannerEnabled'],['iscope','iscopeEnabled']]){
    await page.locator('nav [data-page="'+id+'"]').click();await page.locator('#'+flag).check();await page.locator('#'+id+' .save').click();
    await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.');
   }
   const persisted=await page.evaluate(async()=>{const {rb4Config}=await chrome.storage.local.get('rb4Config');return {sameKey:rb4Config.apiKey===rb4Config.iscopeApiKey,postUrl:rb4Config.postUrl,iscopePostUrl:rb4Config.iscopePostUrl};});
   assert.deepEqual(persisted,{sameKey:true,postUrl:'http://localhost:8181/ScoutPost',iscopePostUrl:'http://127.0.0.1:8182/ScoutPost'});
   if(!legacy){
    await page.evaluate(async()=>{const c=(await chrome.storage.local.get('rb4Config')).rb4Config;c.presets=[{name:'Legacy saved preset',interval:35,days:[true,false,true,false,true,false,true]}];await chrome.storage.local.set({rb4Config:c});});
    await context.close();context=await chromium.launchPersistentContext(profile,options);page=await context.newPage();await page.goto('chrome-extension://'+id+'/ui/index.html?window=1');await page.waitForFunction(()=>document.querySelector('#pState').textContent==='Enabled');
    await page.locator('nav [data-page="preset"]').click();assert.equal(await page.locator('.preset-enabled').isChecked(),true);await page.locator('.preset-enabled').uncheck();await page.locator('#preset .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.');
    assert.equal(await page.evaluate(async()=>(await chrome.storage.local.get('rb4Config')).rb4Config.presets[0].enabled),false);
    await checkCaptureControl(context,page);
    await require('./dual-destination-ui.cjs')(context,page);
   }
   await context.close();context=await chromium.launchPersistentContext(profile,options);
   page=await context.newPage();await page.goto('chrome-extension://'+id+'/ui/index.html?window=1');await page.waitForFunction(()=>document.querySelector('#pState').textContent==='Enabled');
   for(const id of ['pState','sState','iState'])assert.equal(await page.locator('#'+id).textContent(),'Enabled');
   await page.locator('nav [data-page="connection"]').click();assert.equal(await page.locator('#postUrl').inputValue(),'http://localhost:8181');assert.equal(await page.locator('#apiKey').inputValue(),key);
   assert.equal(await page.locator('#iscopePostUrl').inputValue(),'http://127.0.0.1:8182');assert.equal(await page.locator('#iscopeApiKey').inputValue(),key);
   if(!legacy){await page.locator('nav [data-page="preset"]').click();assert.equal(await page.locator('.preset-enabled').isChecked(),false);assert.equal(await page.locator('.preset-name').inputValue(),'Legacy saved preset');}
   if(!legacy){
    const beforeLocale=await page.evaluate(async()=>(await chrome.storage.local.get('rb4Config')).rb4Config);
    await page.locator('nav [data-page="language"]').click();await page.locator('[data-language="pt-BR"]').click();await page.waitForFunction(()=>document.documentElement.lang==='pt-BR');
    await context.close();context=await chromium.launchPersistentContext(profile,options);page=await context.newPage();await page.goto('chrome-extension://'+id+'/ui/index.html?window=1');await page.waitForFunction(()=>document.documentElement.lang==='pt-BR'&&document.querySelector('#pState').textContent==='Habilitado');
    assert.deepEqual(await page.evaluate(async()=>(await chrome.storage.local.get('rb4Config')).rb4Config),beforeLocale);await page.locator('nav [data-page="language"]').click();await page.locator('[data-language="en"]').click();await page.waitForFunction(()=>document.documentElement.lang==='en');
   }
   console.log('Real extension passed: '+(legacy?'legacy ok-only acknowledgment / no health RPC':'current worker with migrated preset and separate language preference persistence')+'; both connections, same key, enabled cards and browser-restart persistence.');
  }finally{await context?.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
