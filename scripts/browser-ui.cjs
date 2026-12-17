// SPDX-License-Identifier: GPL-3.0-only
// Optional browser check: supply PLAYWRIGHT_MODULE and CHROME_PATH locally.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':file.endsWith('.svg')?'image/svg+xml':'image/png');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  const page=await browser.newPage({viewport:{width:760,height:580}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let config={presetEnabled:false,scannerEnabled:false,iscopeEnabled:false,debug:false,logLevel:'DEBUG',apiKey:'',postUrl:'http://localhost/ScoutPost',iscopeApiKey:'',iscopePostUrl:'http://localhost/ScoutPost',resetTime:'03:00',presets:[]};config=JSON.parse(localStorage.getItem('testConfig')||'null')||config;let configVersion=0;
   const conn=()=>({pause:null,lastPost:null,active:0,waiting:0,metrics:{captured:0,accepted:0,failed:0,dropped:0,httpMs:0}});
   window.rejectHealth=localStorage.getItem('testRejectHealth')==='true';window.legacyStatus=localStorage.getItem('legacyStatus')==='true';window.offline=true;window.calls=[];window.saved=()=>config;window.grant=true;window.testLogs=[];window.testLogsVersion=0;
   function state(m,light){return {...(!light||m.configRevision!=='v'+configVersion?{config:structuredClone(config)}:{}),configRevision:'v'+configVersion,...(!light||m.includeLogs&&m.logsRevision!=='l'+window.testLogsVersion?{logs:structuredClone(window.testLogs)}:{}),logsRevision:'l'+window.testLogsVersion,queue:{},owner:null,metrics:{},connections:Object.fromEntries(['SCANNER','ISCOPE','SCANNER_RB3'].map(id=>[id,{...conn(),...window.testConnections?.[id]}]))};}
   window.chrome={permissions:{async request(args){calls.push({permission:args});return window.grant;}},runtime:{getManifest:()=>({version:'1.7.1'}),async sendMessage(m){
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
  assert.equal(await page.locator('select').count(),0,'all choices use buttons');
  assert.equal(await page.locator('header .badge').count(),0);assert.equal(await page.locator('#about .badge').count(),1);
  for(const id of ['preset','scanner','iscope']){await page.locator('nav [data-page="dashboard"]').click();await page.locator('#dashboard [data-go="'+id+'"]').click();assert.equal(await page.locator('#'+id).isVisible(),true);}
  for(const id of ['dashboard','preset','scanner','iscope','connection','diagnostics','howto','language','about']){await page.locator('nav [data-page="'+id+'"]').click();assert.equal(await page.locator('#'+id).isVisible(),true);}
  const scout='11111111-2222-3333-4444-555555555555',scope='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  const save=async section=>{await page.locator('#'+section+' .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent==='Settings saved.'&&![...document.querySelectorAll('.save')].some(n=>n.disabled));};
  await page.locator('nav [data-page="connection"]').click();assert.equal(await page.locator('#rb3Settings').isVisible(),false);assert.equal(await page.locator('#rb4Settings').isVisible(),true);
  await page.locator('#apiKey').fill(scout);await page.locator('#postUrl').fill('http://localhost:8181');await page.locator('#iscopeApiKey').fill(scope);await page.locator('#iscopePostUrl').fill('http://localhost:8182');await save('connection');
  await page.evaluate(()=>window.holdNextGet=true);await page.waitForFunction(()=>typeof window.releaseGet==='function');await page.locator('#postUrl').fill('http://localhost:81');await save('connection');await page.evaluate(()=>window.releaseGet());await page.waitForTimeout(50);assert.equal(await page.locator('#postUrl').inputValue(),'http://localhost:81');
  await page.evaluate(()=>window.legacyAck=true);await page.locator('#defaultHub').click();await save('connection');assert.equal((await page.evaluate(()=>saved())).postUrl,'http://localhost/ScoutPost');assert.equal((await page.evaluate(()=>saved())).iscopePostUrl,'http://localhost:8182/ScoutPost');
  for(const [id,flag] of [['preset','presetEnabled'],['scanner','scannerEnabled'],['iscope','iscopeEnabled']]){await page.locator('nav [data-page="'+id+'"]').click();await page.locator('#'+flag).check();await save(id);}
  await page.locator('nav [data-page="dashboard"]').click();await page.locator('#dashboard [data-mode="RB3"]').click();assert.equal((await page.evaluate(()=>saved())).deliveryMode,'RB4');assert.match(await page.locator('#dashboardModeNote').textContent(),/Unsaved/);
  await page.locator('nav [data-page="connection"]').click();assert.equal(await page.locator('#rb3Settings').isVisible(),true);assert.equal(await page.locator('#rb4Settings').isVisible(),false);await page.locator('#rb3CacheName').fill('My cache');await page.locator('#rb3PostUrl').fill('http://localhost:8183/PostScoutData');await save('connection');
  await page.locator('nav [data-page="dashboard"]').click();assert.equal(await page.locator('#iState').textContent(),'Inactive (RB3 only)');assert.equal(await page.locator('#dashboard [data-destination="SCANNER"]').isVisible(),false);await page.locator('#dashboard [data-destination="SCANNER_RB3"]').click();assert.equal(await page.locator('#connection').isVisible(),true);assert.equal(await page.locator('#rb3CacheName').evaluate(n=>n===document.activeElement),true);
  await page.locator('#connection [data-mode="BOTH"]').click();assert.equal(await page.locator('#rb3Settings').isVisible(),true);assert.equal(await page.locator('#rb4Settings').isVisible(),true);assert.equal(await page.locator('#apiKey').inputValue(),scout);assert.equal(await page.locator('#iscopeApiKey').inputValue(),scope);await save('connection');
  await page.evaluate(()=>window.rejectSave=true);await page.locator('#rb3CacheName').fill('Unsaved cache');await page.locator('#connection .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Storage unavailable'));assert.equal(await page.locator('#rb3CacheName').inputValue(),'Unsaved cache');await page.evaluate(()=>window.rejectSave=false);await save('connection');
  await page.evaluate(()=>window.grant=false);await page.locator('#postUrl').fill('http://denied.example');await page.locator('#connection .save').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('not granted'));assert.equal(await page.locator('#postUrl').inputValue(),'http://denied.example');await page.evaluate(()=>window.grant=true);await save('connection');
  await page.reload();await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');await page.locator('nav [data-page="connection"]').click();assert.equal(await page.locator('#rb3CacheName').inputValue(),'Unsaved cache');assert.equal(await page.locator('#iscopeApiKey').inputValue(),scope);
  await page.evaluate(()=>{window.offline=false;window.testConnections={SCANNER_RB3:{pause:{code:'server_error'},metrics:{accepted:3,failed:1}},SCANNER:{metrics:{accepted:7,failed:0}},ISCOPE:{metrics:{accepted:5,failed:0}}};});await page.locator('[data-check="SCANNER"]').click();await page.locator('[data-check="ISCOPE"]').click();await page.locator('nav [data-page="dashboard"]').click();await page.waitForFunction(()=>document.querySelector('#dashboard [data-status="SCANNER_RB3"]').textContent==='Delivery paused');assert.match(await page.locator('#dashboard [data-status="SCANNER"]').textContent(),/Hub responding/);assert.match(await page.locator('#dashboard [data-counts="ISCOPE"]').textContent(),/5/);
  await page.locator('#dashboard [data-destination="ISCOPE"]').click();assert.equal(await page.locator('#iscopeApiKey').evaluate(n=>n===document.activeElement),true);assert.equal(await page.locator('#connection [data-resume="SCANNER_RB3"]').isVisible(),true);
  const healthCalls=await page.evaluate(()=>calls.filter(c=>c.kind==='rb4.health').length);await page.waitForTimeout(2200);assert.equal(await page.evaluate(()=>calls.filter(c=>c.kind==='rb4.health').length),healthCalls,'health is cached');
  await page.evaluate(()=>{window.testConnections={};window.testLogs=[{time:new Date().toISOString(),level:'WARN',module:'SCANNER_RB3',event:'Synthetic event',details:{}}];window.testLogsVersion++;});await page.locator('nav [data-page="diagnostics"]').click();await page.waitForFunction(()=>document.querySelector('#logs').textContent.includes('Synthetic event'));await page.locator('[data-choice="filter"][data-value="SCANNER_RB3"]').click();assert.match(await page.locator('#logs').textContent(),/Synthetic/);
  await page.locator('nav [data-page="preset"]').click();await page.locator('#addPreset').click();await page.locator('.preset-actions button').filter({hasText:'Edit'}).first().click();await page.locator('.preset-name').first().fill('Save settings');await page.locator('.preset-enabled').first().uncheck();await save('preset');
  const preserved=await page.evaluate(()=>saved());
  await page.goto(origin+'/ui/index.html?window=1');await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');
  await page.locator('nav [data-page="language"]').click();
  for(const code of ['pt-BR','ar','bg','fr','de','it','ja','ro','es','th','tr','en']){
   await page.locator('[data-language="'+code+'"]').click();await page.waitForFunction(code=>document.documentElement.lang===code,code);
   assert.equal(await page.locator('[data-language="'+code+'"]').getAttribute('aria-pressed'),'true');
   await page.locator('nav [data-page="howto"]').click();assert.equal(await page.locator('#howToContent').getAttribute('lang'),code);assert.equal(await page.locator('#howToContent .help-step').count(),8);
   await page.locator('nav [data-page="connection"]').click();assert.equal(await page.locator('#apiKey').inputValue(),scout);assert.equal(await page.locator('#iscopeApiKey').inputValue(),scope);assert.equal(await page.locator('#rb3CacheName').inputValue(),'Unsaved cache');
   for(const width of [1024,390]){await page.setViewportSize({width,height:1000});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))console.log(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(n=>!n.closest('[hidden]')&&n.getBoundingClientRect().right>innerWidth+1).map(n=>({tag:n.tagName,id:n.id,cls:n.className,text:n.textContent.slice(0,65),right:n.getBoundingClientRect().right})).slice(-12)));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'locale overflow '+code+' '+width);}
   await page.locator('nav [data-page="language"]').click();
  }
  assert.deepEqual(await page.evaluate(()=>saved()),preserved,'language never changes integration settings');
  await page.locator('[data-language="pt-BR"]').click();await page.waitForFunction(()=>document.querySelector('#languageStatus').textContent==='Idioma salvo.');await page.reload();await page.waitForFunction(()=>document.documentElement.lang==='pt-BR');assert.equal(await page.locator('#pState').textContent(),'Habilitado');await page.locator('nav [data-page="language"]').click();await page.locator('[data-language="en"]').click();await page.waitForFunction(()=>document.documentElement.lang==='en');
  await page.locator('nav [data-page="preset"]').click();assert.equal(await page.locator('.preset-name').inputValue(),'Save settings');assert.equal(await page.locator('.preset-card-head strong').textContent(),'Save settings');assert.equal(await page.locator('.preset-enabled').isChecked(),false);
  await page.evaluate(()=>localStorage.setItem('legacyStatus','true'));await page.reload();await page.waitForFunction(()=>document.querySelector('#health').textContent==='Service worker connected');
  await page.setViewportSize({width:1366,height:900});await page.locator('nav [data-page="dashboard"]').click();await page.screenshot({path:path.join(root,'test-results','dashboard-1.7.1.png')});await page.locator('nav [data-page="language"]').click();await page.waitForFunction(()=>[...document.querySelectorAll('#language img')].every(n=>n.complete&&n.naturalWidth>0));await page.screenshot({path:path.join(root,'test-results','languages-1.7.1.png')});
  assert.deepEqual(errors,[]);console.log('UI passed: consolidated monitor and navigation, button-only controls, destination panels, separate live status, shared health cache, stale saves, legacy fallback, failure/permission draft preservation, all 12 languages/guides/RTL, locale persistence and unchanged user data.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
