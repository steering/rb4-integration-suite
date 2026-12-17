import {language,translate,readLanguage,saveLanguage,applyLanguage} from './i18n.js';
import {destinationStatus} from './destination-status.js';
import {appendPreset} from './preset-editor.js';
import {createStateClient} from './state-client.js';
/** Popup and detached diagnostics window share the same interface and RPC layer. */
import {saveAndConfirm} from './save-settings.js';
import {OUTCOMES} from '../core/transport.js';
import {renderHowTo} from './help.js';
import {getHubAddress} from '../core/model.js';
import {requestHubAccess} from './hub-access.js';
const $=id=>document.getElementById(id);
let connectionDraft={};
function keepConnection(){connectionDraft={apiKey:$('apiKey').value,postUrl:$('postUrl').value,iscopeApiKey:$('iscopeApiKey').value,iscopePostUrl:$('iscopePostUrl').value,rb3PostUrl:$('rb3PostUrl').value,rb3CacheName:$('rb3CacheName').value};}
function displayAddress(value){try{return getHubAddress(value);}catch{return String(value??'');}}
function drawConnection(){syncDestinationButtons();}
function loadConnectionFields(){
 for(const id of ['apiKey','iscopeApiKey','rb3CacheName','rb3PostUrl'])$(id).value=connectionDraft[id]??'';
 for(const id of ['postUrl','iscopePostUrl'])$(id).value=displayAddress(connectionDraft[id]);
}

let formRevision=0,saving=false;
let snapshot=null, dirty=false, refreshing=false, lastRendered='', currentPage='dashboard';
function markDirty(){dirty=true;formRevision++;syncDestinationButtons();}
function formLoading(loading){document.querySelectorAll('main input,main select,.save,#defaultHub,#addPreset,[data-mode],[data-destination],[data-choice]').forEach(n=>n.disabled=loading);}
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
async function rpc(kind,fields={}){const r=await chrome.runtime.sendMessage({kind,...fields});if(!r?.success)throw new Error(r?.error||'Service worker unavailable.');return r.value;}
const stateClient=createStateClient(rpc);
const healthCache=new Map();
const dashboardHealthPending=new Set();
function modeLabel(mode){return mode==='RB3'?'RB3 only':mode==='BOTH'?'RB3 + RB4':'RB4 only';}
function syncDestinationButtons(){
 const mode=$('deliveryMode').value||'RB4';
 document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
 const applied=modeLabel(snapshot?.config.deliveryMode);
 $('rb3Settings').hidden=mode==='RB4';$('rb4Settings').hidden=mode==='RB3';
 document.querySelectorAll('#dashboard [data-destination]').forEach(button=>button.hidden=button.dataset.destination==='SCANNER_RB3'?mode==='RB4':mode==='RB3');
 $('dashboardModeNote').textContent=dirty?`Unsaved changes · selected: ${modeLabel(mode)} · applied: ${applied}`:`Applied: ${applied}`;
 $('connectionModeNote').textContent=$('dashboardModeNote').textContent;
}
function renderDestinationDashboard(s){
 for(const id of ['SCANNER_RB3','SCANNER','ISCOPE']){
  const connection=s.connections?.[id]||{},status=destinationStatus(s.config,id,{...connection,health:healthCache.get(id)||connection.health});
  document.querySelectorAll(`[data-status="${id}"]`).forEach(n=>{if(n.textContent!==status)n.textContent=status;n.dataset.state=/^(Hub responding|HTTP accepted|Sending)/.test(status)?'online':/^(Delivery paused|Hub needs attention)/.test(status)?'attention':'neutral';});
  const metrics=connection.metrics||{},text=`Accepted: ${metrics.accepted||0} · Failed: ${metrics.failed||0}`;
  document.querySelectorAll(`[data-counts="${id}"]`).forEach(n=>{if(n.textContent!==text)n.textContent=text;});
  document.querySelectorAll(`[data-resume="${id}"]`).forEach(n=>n.hidden=!connection.pause);
 }
}
async function refreshDashboardHealth(){
 if(!['dashboard','connection'].includes(currentPage)||!snapshot||document.hidden)return;
 const config=snapshot.config;
 await Promise.all(['SCANNER_RB3','SCANNER','ISCOPE'].map(async id=>{
  const status=destinationStatus(config,id,snapshot.connections?.[id]);
  if(['Not selected','Monitor disabled','API key missing','Cache name missing','Delivery paused'].includes(status)||dashboardHealthPending.has(id))return;
  const cached=healthCache.get(id);if(cached&&Date.now()-cached.fetchedAt<30000)return;
  dashboardHealthPending.add(id);
  try{const result=await rpc('rb4.health',{module:id});if(snapshot?.config===config)healthCache.set(id,{state:result.state,fetchedAt:Date.now()});}
  catch{if(snapshot?.config===config)healthCache.set(id,{state:'unknown',unavailable:true,fetchedAt:Date.now()});}
  finally{dashboardHealthPending.delete(id);if(snapshot?.config===config&&['dashboard','connection'].includes(currentPage))renderDestinationDashboard(snapshot);}
 }));
}
function notice(message,error=false){$('notice').textContent=message;$('notice').className=error?'error':'';}
function page(id){currentPage=id;document.querySelector('main').scrollTop=0;document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==id);document.querySelectorAll('nav button').forEach(b=>{const selected=b.dataset.page===id;b.classList.toggle('selected',selected);b.setAttribute('aria-current',selected?'page':'false');});if(id==='diagnostics')renderLogs();void refresh();}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function addPreset(p={name:'',interval:20,days:Array(7).fill(true),enabled:true}){appendPreset($('presets'),p,markDirty);}
function loadConfig(c){$('deliveryMode').value=c.deliveryMode??'RB4';healthCache.clear();formLoading(false);for(const k of ['presetEnabled','scannerEnabled','iscopeEnabled','debug'])$(k).checked=c[k];connectionDraft={apiKey:c.apiKey,postUrl:c.postUrl,iscopeApiKey:c.iscopeApiKey,iscopePostUrl:c.iscopePostUrl,rb3PostUrl:c.rb3PostUrl??'http://localhost/PostScoutData',rb3CacheName:c.rb3CacheName??'Default Cache'};for(const k of ['resetTime','logLevel'])$(k).value=c[k];syncChoices();loadConnectionFields();drawConnection();$('presets').replaceChildren();c.presets.forEach(addPreset);dirty=false;syncDestinationButtons();}
function readConfig(){keepConnection();const c={...connectionDraft,deliveryMode:$('deliveryMode').value};for(const k of ['presetEnabled','scannerEnabled','iscopeEnabled','debug'])c[k]=$(k).checked;for(const k of ['resetTime','logLevel'])c[k]=$(k).value;c.presets=Array.from($('presets').children).map(row=>({enabled:row.querySelector('.preset-enabled').checked,name:row.querySelector('.preset-name').value,interval:Number(row.querySelector('.preset-interval').value),days:[...row.querySelectorAll('.days input')].map(x=>x.checked)}));return c;}
let metricRows=[],lastMetrics='';
function renderMetrics(s){
 const m=s.metrics||{};const list=[['Captured',m.captured||0],['HTTP accepted',m.accepted||0],['Failed',m.failed||0],['Dropped*',m.dropped||0],['Preset switches',m.switches||0],['Mean accepted RTT',m.accepted?`${Math.round(m.httpMs/m.accepted)} ms`:'—'],['In flight',s.active||0],['Waiting',s.waiting||0]];
 const signature=JSON.stringify(list);if(signature===lastMetrics)return;lastMetrics=signature;
 if(!metricRows.length){metricRows=list.map(([name])=>{const item=el('div'),value=el('strong');item.append(el('span',name),value);return {item,value};});$('metrics').replaceChildren(...metricRows.map(row=>row.item));}
 list.forEach(([,value],i)=>{const text=String(value);if(metricRows[i].value.textContent!==text)metricRows[i].value.textContent=text;});
}
function renderLogs(force=false){
 if(!snapshot||currentPage!=='diagnostics')return;
 const filter=$('filter').value,term=$('search').value.toLowerCase();
 const signature=JSON.stringify([snapshot.logsRevision??snapshot.logs,filter,term]);
 if(!force&&signature===lastRendered)return;lastRendered=signature;
 const rows=snapshot.logs.filter(l=>(filter==='ALL'||l.module===filter)&&JSON.stringify(l).toLowerCase().includes(term));
 const box=$('logs'),old=box.scrollTop;
 box.replaceChildren(...rows.map(l=>{const time=new Date(l.time).toLocaleTimeString('en-GB',{hour12:false});const details=Object.entries(l.details||{}).map(([k,v])=>`${k}=${v}`).join(' ');return el('div',`${time} [${l.level}] [${l.module}] ${l.event}${details?' · '+details:''}`,`log ${l.level}`);}));
 box.scrollTop=$('follow').checked?box.scrollHeight:old;$('logSummary').textContent=`${rows.length} shown / ${snapshot.logs.length} retained`;
}
function renderState(s){snapshot=s;$('health').textContent=s.startupIssue?'Saved settings need review':Object.values(s.connections||{}).some(c=>c.pause)?'Delivery paused; check Connections':'Service worker connected';$('pState').textContent=s.config.presetEnabled?'Enabled':'Disabled';$('sState').textContent=s.config.scannerEnabled?'Enabled':'Disabled';$('iState').textContent=s.config.deliveryMode==='RB3'?'Inactive (RB3 only)':s.config.iscopeEnabled?'Enabled':'Disabled';$('debugBadge').textContent=s.config.debug?'ON':'';
const q=s.queue||{};$('queueState').textContent=`Owner tab: ${s.owner??'None'} | Next index: ${q.index??0} | Next execution: ${q.nextAt?new Date(q.nextAt).toLocaleTimeString('en-GB'):'Not scheduled'}`;renderMetrics(s);renderLogs();renderDestinationDashboard(s);syncDestinationButtons();}
async function refresh(){
 if(refreshing||document.hidden)return;
 refreshing=true;const revision=formRevision;
 try{
  const s=await stateClient.read({includeLogs:currentPage==='diagnostics'});if(saving||revision!==formRevision)return;
  if(!dirty)loadConfigIfChanged(s.config);
  renderState(s);
  // Hub health must never delay or suppress saved settings/status rendering.
  void refreshDashboardHealth();
 }catch{$('health').textContent='Service worker unavailable';}
 finally{refreshing=false;}
}
let loaded='',loadedConfig=null;function loadConfigIfChanged(c){if(c===loadedConfig)return;const serial=JSON.stringify(c);if(serial!==loaded){loadConfig(c);loaded=serial;}loadedConfig=c;}
async function action(fn){try{await fn();await refresh();}catch(e){notice(language==='en'?e.message:translate(e.message)===e.message?'Action failed. Check settings and try again.':e.message,true);}}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>page(b.dataset.page)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>page(b.dataset.go)));document.querySelectorAll('main input,main select').forEach(n=>{if(!['debug','logLevel','filter','search','follow','showKey','showScopeKey','helpLanguage','language'].includes(n.id))n.addEventListener('input',()=>markDirty());});$('presets').addEventListener('input',()=>markDirty());
$('defaultHub').addEventListener('click',()=>{$('postUrl').value='http://localhost';markDirty();notice('Default address selected. Click Save settings to apply.');});
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{
 if(!snapshot||saving)return;
 keepConnection();$('deliveryMode').value=button.dataset.mode;
 markDirty();drawConnection();notice('Destination selection changed. Click Save settings to apply.');
}));
function selectDestination(id){
 if(!snapshot||saving)return;keepConnection();page('connection');
 const target=$(id==='SCANNER_RB3'?'rb3Settings':'rb4Settings');target.scrollIntoView({block:'nearest'});
 const field=$(id==='SCANNER_RB3'?'rb3CacheName':id==='ISCOPE'?'iscopeApiKey':'apiKey');field.focus({preventScroll:true});
}

document.querySelectorAll('[data-destination]').forEach(button=>button.addEventListener('click',()=>selectDestination(button.dataset.destination)));

$('defaultRb3Hub').addEventListener('click',()=>{$('rb3PostUrl').value='http://localhost/PostScoutData';markDirty();});
$('defaultScopeHub').addEventListener('click',()=>{$('iscopePostUrl').value='http://localhost';markDirty();});
$('showScopeKey').addEventListener('change',()=>{$('iscopeApiKey').type=$('showScopeKey').checked?'text':'password';});
$('addPreset').addEventListener('click',()=>{addPreset();markDirty();});$('showKey').addEventListener('change',()=>{$('apiKey').type=$('showKey').checked?'text':'password';});
async function saveSettings(){
 if(saving)throw new Error('Saving settings. Please wait.');
 if(!snapshot)throw new Error('Settings are still loading. Please try again.');
 const config=readConfig(),revision=++formRevision;saving=true;
 document.querySelectorAll('.save,[data-mode],[data-destination],[data-choice]').forEach(b=>b.disabled=true);
 try{
  await requestHubAccess(chrome,config.deliveryMode==='RB3'?[config.rb3PostUrl]:config.deliveryMode==='BOTH'?[config.rb3PostUrl,config.postUrl,config.iscopePostUrl]:[config.postUrl,config.iscopePostUrl]);
  const saved=await saveAndConfirm(rpc,config);
  // Render the configuration acknowledged after storage succeeds, never a stale poll.
  if(revision===formRevision){loadConfig(saved);loaded=JSON.stringify(saved);loadedConfig=saved;renderState({...snapshot,config:saved,startupIssue:false});}
  notice('Settings saved.');
 }finally{saving=false;document.querySelectorAll('.save,[data-mode],[data-destination],[data-choice]').forEach(b=>b.disabled=false);}
}
document.querySelectorAll('.save').forEach(b=>b.addEventListener('click',()=>action(saveSettings)));
for(const [id,mode] of [['openWindow','window'],['openTab','tab']])$(id).addEventListener('click',()=>action(async()=>{if(dirty)await saveSettings();await rpc('rb4.open',{mode});notice('Suite opened.');}));
function syncChoices(){document.querySelectorAll('[data-choice]').forEach(button=>button.setAttribute('aria-pressed',String($(button.dataset.choice).value===button.dataset.value)));}
document.querySelectorAll('[data-choice]').forEach(button=>button.addEventListener('click',()=>action(async()=>{
 if(!snapshot||saving)return;
 $(button.dataset.choice).value=button.dataset.value;syncChoices();
 if(button.dataset.choice==='logLevel'){await rpc('rb4.debug',{enabled:$('debug').checked,level:$('logLevel').value});notice('Diagnostics updated.');}else renderLogs(true);
})));
$('debug').addEventListener('change',()=>action(async()=>{await rpc('rb4.debug',{enabled:$('debug').checked,level:$('logLevel').value});notice('Diagnostics updated.');}));
for(const k of ['filter','search','follow'])$(k).addEventListener('input',()=>renderLogs(true));
$('clear').addEventListener('click',()=>action(async()=>{await rpc('rb4.clear');notice('Logs cleared.');}));
$('resetQueue').addEventListener('click',()=>action(async()=>{await rpc('rb4.resetQueue');notice('Rotation reset.');}));
document.querySelectorAll('[data-check]').forEach(button=>button.addEventListener('click',()=>action(async()=>{
 const id=button.dataset.check,config=snapshot?.config;
 if(!config)return;button.disabled=true;
 try{const result=await rpc('rb4.health',{module:id});if(snapshot?.config===config)healthCache.set(id,{state:result.state,fetchedAt:Date.now()});}
 catch{healthCache.set(id,{state:'unknown',unavailable:true,fetchedAt:Date.now()});}
 finally{button.disabled=false;if(snapshot)renderDestinationDashboard(snapshot);}
})));
document.querySelectorAll('[data-resume]').forEach(button=>button.addEventListener('click',()=>action(async()=>{await rpc('rb4.resume',{module:button.dataset.resume});healthCache.delete(button.dataset.resume);notice('Delivery resumed for future captures.');})));
$('export').addEventListener('click',()=>action(async()=>{const s=await rpc('rb4.get');const report={version:chrome.runtime.getManifest().version,exportedAt:new Date().toISOString(),metrics:s.metrics,logs:s.logs,connections:s.connections,startupIssue:s.startupIssue,limitations:'HTTP acceptance is not cache insertion confirmation. Drop counts may be sampled.'};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download=`rb4-diagnostics-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Diagnostics export requested.');}));
if(!location.search)document.body.classList.add('compact');
if(location.hash==='#diagnostics')page('diagnostics');
formLoading(true);
const drawHelp=()=>{ $('helpLanguage').value=language;renderHowTo($('howToContent'),language,page); };
document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',async()=>{
 try{await saveLanguage(button.dataset.language);drawHelp();if(snapshot)renderState(snapshot);$('languageStatus').textContent='Language saved.';}
 catch{$('languageStatus').textContent='Language could not be saved.';}
}));
async function start(){applyLanguage(await readLanguage());drawHelp();syncChoices();await refresh();}
chrome.storage?.onChanged?.addListener((changes,area)=>{
 const value=changes.rb4UiLanguage?.newValue;
 if(area==='local'&&typeof value==='string'&&value!==language){applyLanguage(value);drawHelp();if(snapshot)renderState(snapshot);}
});
void start();setInterval(refresh,2000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
