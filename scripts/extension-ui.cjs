// SPDX-License-Identifier: GPL-3.0-only
// Optional real-extension check. Uses a disposable browser profile, no Hub data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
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
   for(const [module,address] of [['SCANNER','http://localhost:8181'],['ISCOPE','http://127.0.0.1:8182']]){
    await page.locator('#connectionModule').selectOption(module);await page.locator('#apiKey').fill(key);await page.locator('#postUrl').fill(address);await page.locator('#connection .save').click();
    await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.');
    assert.equal(await page.locator('#apiKey').inputValue(),key);assert.equal(await page.locator('#postUrl').inputValue(),address);
   }
   for(const [id,flag] of [['preset','presetEnabled'],['scanner','scannerEnabled'],['iscope','iscopeEnabled']]){
    await page.locator('nav [data-page="'+id+'"]').click();await page.locator('#'+flag).check();await page.locator('#'+id+' .save').click();
    await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.');
   }
   const persisted=await page.evaluate(async()=>{const {rb4Config}=await chrome.storage.local.get('rb4Config');return {sameKey:rb4Config.apiKey===rb4Config.iscopeApiKey,postUrl:rb4Config.postUrl,iscopePostUrl:rb4Config.iscopePostUrl};});
   assert.deepEqual(persisted,{sameKey:true,postUrl:'http://localhost:8181/ScoutPost',iscopePostUrl:'http://127.0.0.1:8182/ScoutPost'});
   await context.close();context=await chromium.launchPersistentContext(profile,options);
   page=await context.newPage();await page.goto('chrome-extension://'+id+'/ui/index.html?window=1');await page.waitForFunction(()=>document.querySelector('#pState').textContent==='Enabled');
   for(const id of ['pState','sState','iState'])assert.equal(await page.locator('#'+id).textContent(),'Enabled');
   await page.locator('nav [data-page="connection"]').click();assert.equal(await page.locator('#postUrl').inputValue(),'http://localhost:8181');assert.equal(await page.locator('#apiKey').inputValue(),key);
   await page.locator('#connectionModule').selectOption('ISCOPE');assert.equal(await page.locator('#postUrl').inputValue(),'http://127.0.0.1:8182');assert.equal(await page.locator('#apiKey').inputValue(),key);
   console.log('Real extension passed: '+(legacy?'legacy ok-only acknowledgment / no health RPC':'current worker')+'; both connections, same key, enabled cards and browser-restart persistence.');
  }finally{await context?.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
