// SPDX-License-Identifier: GPL-3.0-only
// Optional browser check: supply PLAYWRIGHT_MODULE and CHROME_PATH locally.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'image/png');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  const page=await browser.newPage({viewport:{width:760,height:580}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let config={presetEnabled:false,scannerEnabled:false,iscopeEnabled:false,debug:false,logLevel:'DEBUG',apiKey:'',postUrl:'http://localhost/ScoutPost',iscopeApiKey:'',iscopePostUrl:'http://localhost/ScoutPost',resetTime:'03:00',presets:[]};config=JSON.parse(localStorage.getItem('testConfig')||'null')||config;let configVersion=0;
   const conn=()=>({pause:null,lastPost:null,active:0,waiting:0,metrics:{captured:0,accepted:0,failed:0,dropped:0,httpMs:0}});
   window.rejectHealth=localStorage.getItem('testRejectHealth')==='true';window.legacyStatus=localStorage.getItem('legacyStatus')==='true';window.offline=true;window.calls=[];window.saved=()=>config;window.grant=true;window.testLogs=[];window.testLogsVersion=0;
   function state(m,light){return {...(!light||m.configRevision!=='v'+configVersion?{config:structuredClone(config)}:{}),configRevision:'v'+configVersion,...(!light||m.includeLogs&&m.logsRevision!=='l'+window.testLogsVersion?{logs:structuredClone(window.testLogs)}:{}),logsRevision:'l'+window.testLogsVersion,queue:{},owner:null,metrics:{},connections:{SCANNER:conn(),ISCOPE:conn()}};}
   window.chrome={permissions:{async request(args){calls.push({permission:args});return window.grant;}},runtime:{getManifest:()=>({version:'1.6.0'}),async sendMessage(m){
    calls.push(m);
    if(m.kind==='rb4.status'&&window.legacyStatus)return {success:false,error:'Unknown command.'};
    if(m.kind==='rb4.health'&&window.rejectHealth)return {success:false,error:'Connection check unavailable (test).'};
    if((m.kind==='rb4.get'||m.kind==='rb4.status')&&window.holdNextGet){window.holdNextGet=false;const frozen=state(m,m.kind==='rb4.status');return new Promise(resolve=>window.releaseGet=()=>{window.releaseGet=null;resolve({success:true,value:frozen});});}
    if(m.kind==='rb4.save'&&window.rejectSave)return {success:false,error:'Storage unavailable (test).'};
    if(m.kind==='rb4.save'){config=(await import('/core/model.js')).normalizeConfig(m.config);configVersion++;localStorage.setItem('testConfig',JSON.stringify(config));}
    return {success:true,value:m.kind==='rb4.save'?(window.legacyAck?{ok:true}:{ok:true,config:structuredClone(config)}):m.kind==='rb4.health'?{state:window.offline?'offline':'online'}:m.kind==='rb4.get'||m.kind==='rb4.status'?state(m,m.kind==='rb4.status'):m.kind==='rb4.test'?{current:true,canonicalGuid:true,storedMatches:true,formMatches:true,endpointMatches:true,reachable:true,routeAvailable:true,status:405,ms:1}:{ok:true}};
   }}};
  });
  const origin='http://127.0.0.1:'+server.address().port;
  await page.goto(origin+'/ui/index.html');await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');
  assert.equal(await page.locator('header .badge').count(),0);assert.equal(await page.locator('#about .badge').count(),1);
  assert.equal(await page.locator('body').evaluate(e=>e.getBoundingClientRect().width),760);
  // Dashboard cards use native buttons and the same navigation as the sidebar.
  for(const id of ['preset','scanner','iscope','connection']){
   await page.locator('nav [data-page="dashboard"]').click();
   await page.locator('#dashboard .cards [data-go="'+id+'"]').click();
   assert.equal(await page.locator('#'+id).isVisible(),true);
   assert.equal(await page.locator('nav [data-page="'+id+'"]').getAttribute('aria-current'),'page');
  }
  for(const key of ['Enter','Space']){
   await page.locator('nav [data-page="dashboard"]').click();
   await page.locator('#dashboard .cards [data-go="preset"]').focus();await page.keyboard.press(key);
   assert.equal(await page.locator('#preset').isVisible(),true);
  }
  for(const id of ['dashboard','preset','scanner','iscope','connection','diagnostics','howto','about']){
   await page.locator('nav [data-page="'+id+'"]').click();assert.equal(await page.locator('#'+id).isVisible(),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow '+id);
  }
  await page.locator('nav [data-page="connection"]').click();
  await page.evaluate(()=>window.offline=true);await page.waitForFunction(()=>['No connection','Sem '].some(t=>document.querySelector('#connectionHealth').textContent.startsWith(t)));
  await page.evaluate(()=>window.offline=false);
  const scout='11111111-2222-3333-4444-555555555555',scope='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  // Wait for the current Save to finish: an earlier success notice can remain visible.
  // A periodic refresh started before Save may return the previous settings later.
  await page.evaluate(()=>window.holdNextGet=true);await page.waitForFunction(()=>typeof window.releaseGet==='function');
  await page.locator('#apiKey').fill(scout);await page.locator('#postUrl').fill('http://localhost:8181');
  await page.locator('#connection .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
  await page.evaluate(()=>window.releaseGet());
  // Wait for the stale request to finish, rather than sampling before its callback runs.
  await page.waitForFunction(()=>window.releaseGet===null);
  await new Promise(r=>setTimeout(r,100));
  assert.equal(await page.locator('#apiKey').inputValue(),scout,'a stale refresh must not clear the key after Save');
  assert.equal(await page.locator('#postUrl').inputValue(),'http://localhost:8181','a stale refresh must not restore the default Hub');

  await page.locator('#apiKey').fill(scout);await page.locator('#postUrl').fill('http://localhost:81');
  await page.locator('#connectionModule').selectOption('ISCOPE');await page.locator('#apiKey').fill(scope);await page.locator('#postUrl').fill('https://scope.example:8443');
  await page.locator('#connectionModule').selectOption('SCANNER');assert.equal(await page.locator('#apiKey').inputValue(),scout);assert.equal(await page.locator('#postUrl').inputValue(),'http://localhost:81');
  await page.locator('#connection .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
  let saved=await page.evaluate(()=>saved());assert.equal(saved.apiKey,scout);assert.equal(saved.iscopeApiKey,scope);assert.equal(saved.iscopePostUrl,'https://scope.example:8443/ScoutPost');
  assert.equal(saved.postUrl,'http://localhost:81/ScoutPost');
  await page.evaluate(()=>window.legacyAck=true);
  // Explicitly restore only iScout's default, then freely edit it again.
  await page.locator('#defaultHub').click();assert.equal(await page.locator('#postUrl').inputValue(),'http://localhost');
  assert.equal((await page.evaluate(()=>saved())).postUrl,'http://localhost:81/ScoutPost');
  await page.locator('#connection .save').click();await page.waitForFunction(()=>saved().postUrl==='http://localhost/ScoutPost'&&!document.querySelector('#connection .save').disabled);
  assert.equal((await page.evaluate(()=>saved())).iscopePostUrl,'https://scope.example:8443/ScoutPost');
  await page.locator('#postUrl').fill('http://192.168.1.50:8080');await page.locator('#connection .save').click();
  await page.waitForFunction(()=>saved().postUrl==='http://192.168.1.50:8080/ScoutPost'&&!document.querySelector('#connection .save').disabled);
  await page.locator('nav [data-page="dashboard"]').click();await page.locator('#dashboard .cards [data-go="connection"]').click();
  assert.equal(await page.locator('#postUrl').inputValue(),'http://192.168.1.50:8080');
  // Reopening the interface must keep both independently saved connections.
  await page.reload();await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');
  await page.locator('nav [data-page="connection"]').click();
  assert.equal(await page.locator('#apiKey').inputValue(),scout);assert.equal(await page.locator('#postUrl').inputValue(),'http://192.168.1.50:8080');
  await page.locator('#connectionModule').selectOption('ISCOPE');
  assert.equal(await page.locator('#apiKey').inputValue(),scope);assert.equal(await page.locator('#postUrl').inputValue(),'https://scope.example:8443');
  await page.evaluate(()=>window.rejectSave=true);await page.locator('#postUrl').fill('https://pending.example:8888');await page.locator('#connection .save').click();
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Storage unavailable'));
  assert.equal(await page.locator('#apiKey').inputValue(),scope);assert.equal(await page.locator('#postUrl').inputValue(),'https://pending.example:8888');
  assert.equal((await page.evaluate(()=>saved())).iscopePostUrl,'https://scope.example:8443/ScoutPost');
  await page.evaluate(()=>window.rejectSave=false);await page.locator('#postUrl').fill('https://scope.example:8443');await page.locator('#connection .save').click();
  await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
  await page.locator('#connectionModule').selectOption('ISCOPE');await page.locator('#probe').click();await page.waitForFunction(()=>document.querySelector('#probeResult').textContent.includes('Hub delivery support'));
  assert.equal((await page.evaluate(()=>calls.filter(c=>c.kind==='rb4.test').at(-1))).module,'ISCOPE');
  await page.locator('#connectionModule').selectOption('ISCOPE');await page.locator('#apiKey').fill(scout);await page.locator('#connection .save').click();
  await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
  await page.evaluate(()=>{window.rejectHealth=true;localStorage.setItem('testRejectHealth','true');});
  for(const [id,checkbox] of [['preset','presetEnabled'],['scanner','scannerEnabled'],['iscope','iscopeEnabled']]){
   await page.locator('nav [data-page="'+id+'"]').click();await page.locator('#'+checkbox).check();await page.locator('#'+id+' .save').click();
   await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
  }
  await page.locator('nav [data-page="dashboard"]').click();
  for(const id of ['pState','sState','iState'])assert.equal(await page.locator('#'+id).textContent(),'Enabled','saved flags must render even when health fails');
  assert.equal(await page.locator('#metrics>div').count(),8);
  await page.reload();await page.waitForFunction(()=>document.querySelector('#pState').textContent==='Enabled');
  for(const id of ['pState','sState','iState'])assert.equal(await page.locator('#'+id).textContent(),'Enabled');
  await page.locator('nav [data-page="connection"]').click();await page.locator('#connectionModule').selectOption('ISCOPE');
  await page.locator('#apiKey').fill(scope);await page.locator('#connection .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&!document.querySelector('#connection .save').disabled);
  // Opening saves pending edits first. Denied host access must not open anything.
  await page.locator('#postUrl').fill('https://denied.example');await page.evaluate(()=>window.grant=false);await page.locator('#openWindow').click();
  await page.waitForFunction(()=>document.querySelector('#notice').className==='error');assert.equal(await page.evaluate(()=>calls.filter(c=>c.kind==='rb4.open').length),0);
  assert.equal(await page.locator('#apiKey').inputValue(),scope);assert.equal(await page.locator('#postUrl').inputValue(),'https://denied.example');
  await page.evaluate(()=>window.grant=true);await page.locator('#openWindow').click();await page.waitForFunction(()=>calls.some(c=>c.kind==='rb4.open'));
  assert.equal((await page.evaluate(()=>saved())).iscopePostUrl,'https://denied.example/ScoutPost');
  await page.locator('#openTab').click();assert.equal((await page.evaluate(()=>calls.filter(c=>c.kind==='rb4.open').at(-1))).mode,'tab');
  await page.locator('nav [data-page="howto"]').click();await page.locator('#helpLanguage').selectOption('pt-BR');assert.equal(await page.locator('#howToContent').getAttribute('lang'),'pt-BR');
  assert.ok(!(await page.locator('body').innerText()).includes('ScoutPost'));
  fs.mkdirSync(path.join(root,'test-results'),{recursive:true});await page.screenshot({path:path.join(root,'test-results','popup.png')});
  for(const width of [1366,768,390]){await page.setViewportSize({width,height:900});await page.goto(origin+'/ui/index.html?window=1');await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');for(const id of ['dashboard','connection','preset','about']){await page.locator('nav [data-page="'+id+'"]').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow '+width+' '+id);} }
  await page.setViewportSize({width:1100,height:800});await page.goto(origin+'/ui/index.html?window=1');await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');await page.screenshot({path:path.join(root,'test-results','window.png')});
  const metricsNode=await page.locator('#metrics>div').first().elementHandle();
  await page.locator('nav [data-page="about"]').click();await page.locator('nav [data-page="dashboard"]').click();
  assert.equal(await metricsNode.evaluate(node=>node===document.querySelector('#metrics>div')),true);
  await page.evaluate(()=>{window.testLogs=[{time:new Date().toISOString(),level:'INFO',module:'CORE',event:'DIAGNOSTICS_ONLY_TEST',details:{}}];window.testLogsVersion++;});
  await page.locator('nav [data-page="diagnostics"]').click();await page.waitForFunction(()=>document.querySelector('#logs').textContent.includes('DIAGNOSTICS_ONLY_TEST'));
  await page.locator('nav [data-page="dashboard"]').click();await page.evaluate(()=>window.calls=[]);
  await page.waitForFunction(()=>window.calls.some(c=>c.kind==='rb4.status'));
  assert.ok((await page.evaluate(()=>window.calls.filter(c=>c.kind==='rb4.status'))).every(c=>c.includeLogs===false));
  // A still-running 1.4.x worker is supported until the extension is reloaded.
  await page.evaluate(()=>localStorage.setItem('legacyStatus','true'));await page.reload();
  await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');
  assert.equal(await page.locator('#pState').textContent(),'Enabled');
  await page.evaluate(()=>{const c=JSON.parse(localStorage.getItem('testConfig'));c.presets=Array.from({length:6},(_,i)=>({name:'Preset '+i,interval:20,days:Array(7).fill(true)}));localStorage.setItem('testConfig',JSON.stringify(c));});
  await page.reload();await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');await page.locator('nav [data-page="preset"]').click();
  assert.equal(await page.locator('.preset-enabled:checked').count(),6);
  await page.locator('.preset-enabled').first().uncheck();
  await page.locator('.preset-actions button').filter({hasText:'Edit'}).first().click();
  await page.locator('.preset-name').first().fill('Preserved name');
  await page.locator('.preset-actions button[aria-label="Move preset down"]').first().click();
  await page.locator('#preset .save').click();await page.waitForFunction(()=>!document.querySelector('#preset .save').disabled&&document.querySelector('#notice').textContent==='Settings saved.');
  assert.equal((await page.evaluate(()=>saved())).presets[1].enabled,false);
  await page.reload();await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');await page.locator('nav [data-page="preset"]').click();
  assert.equal(await page.locator('.preset-name').nth(1).inputValue(),'Preserved name');assert.equal(await page.locator('.preset-enabled').nth(1).isChecked(),false);
  for(const width of [1900,1366,760,390]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);if(width===1900)assert.equal(await page.locator('#presets').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),4);}
  assert.deepEqual(errors,[]);console.log('UI passed: preset migration, enable/edit/reorder/save/reopen, 4 wide columns and narrow layouts, plus existing navigation/connections/performance regressions.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
