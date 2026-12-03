import {createStateClient} from './state-client.js';
/** Popup and detached diagnostics window share the same interface and RPC layer. */
import {saveAndConfirm} from './save-settings.js';
import {OUTCOMES} from '../core/transport.js';
import {renderHowTo} from './help.js';
import {getHubAddress} from '../core/model.js';
import {requestHubAccess} from './hub-access.js';
const $=id=>document.getElementById(id);
const selectedModule=()=>$('connectionModule').value;
const keyField=()=>selectedModule()==='ISCOPE'?'iscopeApiKey':'apiKey';
const urlField=()=>selectedModule()==='ISCOPE'?'iscopePostUrl':'postUrl';
let connectionDraft={};
function keepConnection(){connectionDraft[keyField()]=$('apiKey').value;connectionDraft[urlField()]=$('postUrl').value;}
function displayAddress(value){try{return getHubAddress(value);}catch{return String(value??'');}}
function drawConnection(){ $('apiKey').value=connectionDraft[keyField()]||'';$('postUrl').value=displayAddress(connectionDraft[urlField()]);$('probeResult').textContent='Run diagnostics for the selected module.';$('connectionHealth').textContent=healthMessage('unknown');}
const portuguese=navigator.language.toLowerCase().startsWith('pt');
function healthMessage(state){return portuguese?({online:'Hub respondendo.',offline:'Sem conexão. Abra o Hub do RB4 e confira o endereço.',needs_attention:'O Hub respondeu, mas a comunicação precisa de atenção.',unknown:'Verificando conexão…'}[state]||'Verificando conexão…'):({online:'Hub responding.',offline:'No connection. Start the RB4 Hub and check the address.',needs_attention:'The Hub responded, but communication needs attention.',unknown:'Checking connection…'}[state]||'Checking connection…');}
let formRevision=0,saving=false;
let snapshot=null, dirty=false, refreshing=false, lastRendered='', currentPage='dashboard';
function markDirty(){dirty=true;formRevision++;}
function formLoading(loading){document.querySelectorAll('main input,main select,.save,#defaultHub,#addPreset').forEach(n=>n.disabled=loading);}
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
async function rpc(kind,fields={}){const r=await chrome.runtime.sendMessage({kind,...fields});if(!r?.success)throw new Error(r?.error||'Service worker unavailable.');return r.value;}
const stateClient=createStateClient(rpc);
const healthCache=new Map();
function notice(message,error=false){$('notice').textContent=message;$('notice').className=error?'error':'';}
function page(id){currentPage=id;document.querySelector('main').scrollTop=0;document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==id);document.querySelectorAll('nav button').forEach(b=>{const selected=b.dataset.page===id;b.classList.toggle('selected',selected);b.setAttribute('aria-current',selected?'page':'false');});if(id==='diagnostics')renderLogs();void refresh();}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function addPreset(p={name:'',interval:20,days:Array(7).fill(true)}){
 const row=el('div',undefined,'preset-row');const name=el('input');name.className='preset-name';name.value=p.name;name.placeholder='Preset name';name.setAttribute('aria-label','Preset name');const nlabel=el('label','Preset name');nlabel.append(name);const interval=el('input');interval.type='number';interval.className='preset-interval';interval.min=1;interval.max=86400;interval.value=p.interval;const ilabel=el('label','Interval (seconds)');ilabel.append(interval);const d=el('div',undefined,'days');days.forEach((day,i)=>{const label=el('label');const c=el('input');c.type='checkbox';c.checked=!!p.days[i];label.append(c,document.createTextNode(day));d.append(label);});const remove=el('button','Remove preset');remove.addEventListener('click',()=>{row.remove();markDirty();});row.append(nlabel,ilabel,d,remove);$('presets').append(row);
}
function loadConfig(c){healthCache.clear();formLoading(false);for(const k of ['presetEnabled','scannerEnabled','iscopeEnabled','debug'])$(k).checked=c[k];connectionDraft={apiKey:c.apiKey,postUrl:c.postUrl,iscopeApiKey:c.iscopeApiKey,iscopePostUrl:c.iscopePostUrl};for(const k of ['resetTime','logLevel'])$(k).value=c[k];drawConnection();$('presets').replaceChildren();c.presets.forEach(addPreset);dirty=false;}
function readConfig(){keepConnection();const c={...connectionDraft};for(const k of ['presetEnabled','scannerEnabled','iscopeEnabled','debug'])c[k]=$(k).checked;for(const k of ['resetTime','logLevel'])c[k]=$(k).value;c.presets=Array.from($('presets').children).map(row=>({name:row.querySelector('.preset-name').value,interval:Number(row.querySelector('.preset-interval').value),days:[...row.querySelectorAll('.days input')].map(x=>x.checked)}));return c;}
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
function renderState(s){snapshot=s;$('health').textContent=s.startupIssue?'Saved settings need review':Object.values(s.connections||{}).some(c=>c.pause)?'Delivery paused; check Connections':'Service worker connected';$('pState').textContent=s.config.presetEnabled?'Enabled':'Disabled';$('sState').textContent=s.config.scannerEnabled?'Enabled':'Disabled';$('iState').textContent=s.config.iscopeEnabled?'Enabled':'Disabled';$('keyState').textContent=`${s.config.apiKey?'iScout ready':'iScout missing'} / ${s.config.iscopeApiKey?'iScope ready':'iScope missing'}`;$('debugBadge').textContent=s.config.debug?'ON':'';
const transport=s.connections?.[selectedModule()];const pause=transport?.pause,last=transport?.lastPost;
$('deliveryState').textContent=pause?(OUTCOMES[pause.code]||'Delivery paused'):last?`${OUTCOMES[last.code]||'Last POST completed'} (HTTP ${last.status||'none'}).`:'Waiting for a real captured packet.';
$('resume').hidden=!pause;
$('connectionMetrics').textContent=transport?`Captured: ${transport.metrics.captured} | Accepted: ${transport.metrics.accepted} | Failed: ${transport.metrics.failed} | Dropped: ${transport.metrics.dropped} | In flight: ${transport.active} | Waiting: ${transport.waiting}`:'';
const q=s.queue||{};$('queueState').textContent=`Owner tab: ${s.owner??'None'} | Next index: ${q.index??0} | Next execution: ${q.nextAt?new Date(q.nextAt).toLocaleTimeString('en-GB'):'Not scheduled'}`;renderMetrics(s);renderLogs();}
let checkingHealth=false;
async function refreshConnectionHealth(){
 if(currentPage!=='connection'||checkingHealth)return;
 const selected=selectedModule(),revision=formRevision,cached=healthCache.get(selected);
 if(cached&&Date.now()-cached.fetchedAt<30000){$('connectionHealth').textContent=cached.message||healthMessage(cached.state);return;}
 checkingHealth=true;
 try{
  const health=await rpc('rb4.health',{module:selected});
  if(revision===formRevision){healthCache.set(selected,{state:health.state,fetchedAt:Date.now()});if(selected===selectedModule())$('connectionHealth').textContent=healthMessage(health.state);}
 }catch{
  if(revision===formRevision){const message=portuguese?'Verificação de conexão indisponível. Recarregue a extensão.':'Connection check unavailable. Reload the extension.';healthCache.set(selected,{message,fetchedAt:Date.now()});if(selected===selectedModule())$('connectionHealth').textContent=message;}
 }finally{checkingHealth=false;}
}
async function refresh(){
 if(refreshing||document.hidden)return;
 refreshing=true;const revision=formRevision;
 try{
  const s=await stateClient.read({includeLogs:currentPage==='diagnostics'});if(saving||revision!==formRevision)return;
  if(!dirty)loadConfigIfChanged(s.config);
  renderState(s);
  // Hub health must never delay or suppress saved settings/status rendering.
  void refreshConnectionHealth();
 }catch{$('health').textContent='Service worker unavailable';}
 finally{refreshing=false;}
}
let loaded='',loadedConfig=null;function loadConfigIfChanged(c){if(c===loadedConfig)return;const serial=JSON.stringify(c);if(serial!==loaded){loadConfig(c);loaded=serial;}loadedConfig=c;}
async function action(fn){try{await fn();await refresh();}catch(e){notice(e.message,true);}}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>page(b.dataset.page)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>page(b.dataset.go)));document.querySelectorAll('main input,main select').forEach(n=>{if(!['debug','logLevel','filter','search','follow','showKey','helpLanguage','connectionModule'].includes(n.id))n.addEventListener('input',()=>markDirty());});$('presets').addEventListener('input',()=>markDirty());
$('defaultHub').addEventListener('click',()=>{$('postUrl').value='http://localhost';markDirty();notice(portuguese?'Endereço padrão selecionado. Clique em Save settings para aplicar.':'Default address selected. Click Save settings to apply.');});
$('addPreset').addEventListener('click',()=>{addPreset();markDirty();});$('showKey').addEventListener('change',()=>{$('apiKey').type=$('showKey').checked?'text':'password';});
async function saveSettings(){
 if(saving)throw new Error('Saving settings. Please wait.');
 if(!snapshot)throw new Error('Settings are still loading. Please try again.');
 const config=readConfig(),revision=++formRevision;saving=true;
 document.querySelectorAll('.save').forEach(b=>b.disabled=true);
 try{
  await requestHubAccess(chrome,[config.postUrl,config.iscopePostUrl]);
  const saved=await saveAndConfirm(rpc,config);
  // Render the configuration acknowledged after storage succeeds, never a stale poll.
  if(revision===formRevision){loadConfig(saved);loaded=JSON.stringify(saved);loadedConfig=saved;renderState({...snapshot,config:saved,startupIssue:false});}
  notice('Settings saved.');
 }finally{saving=false;document.querySelectorAll('.save').forEach(b=>b.disabled=false);}
}
document.querySelectorAll('.save').forEach(b=>b.addEventListener('click',()=>action(saveSettings)));
let previousModule=selectedModule();
$('connectionModule').addEventListener('change',()=>{
 const next=selectedModule();$('connectionModule').value=previousModule;keepConnection();
 $('connectionModule').value=next;previousModule=next;drawConnection();void refresh();
});
for(const [id,mode] of [['openWindow','window'],['openTab','tab']])$(id).addEventListener('click',()=>action(async()=>{if(dirty)await saveSettings();await rpc('rb4.open',{mode});notice('Suite opened.');}));
for(const k of ['debug','logLevel'])$(k).addEventListener('change',()=>action(async()=>{await rpc('rb4.debug',{enabled:$('debug').checked,level:$('logLevel').value});notice('Diagnostics updated.');}));
for(const k of ['filter','search','follow'])$(k).addEventListener('input',()=>renderLogs(true));
$('clear').addEventListener('click',()=>action(async()=>{await rpc('rb4.clear');notice('Logs cleared.');}));
$('resetQueue').addEventListener('click',()=>action(async()=>{await rpc('rb4.resetQueue');notice('Rotation reset.');}));
$('resume').addEventListener('click',()=>action(async()=>{await rpc('rb4.resume',{module:selectedModule()});notice('Delivery resumed for future captures. Failed packets were not resent.');}));
// Display only status metadata; the key is never copied into the report or logs.
$('probe').addEventListener('click',()=>action(async()=>{
  const button=$('probe'),module=selectedModule();button.disabled=true;
  $('probeResult').textContent='Running read-only diagnostics...';
  try{
    const r=await rpc('rb4.test',{module,formKey:$('apiKey').value,formUrl:$('postUrl').value});
    if(module!==selectedModule())return;
    const rows=[
      ['Service worker','Connected'],
      ['RB4 Hub',r.reachable?`Reachable (HTTP ${r.status}, ${r.ms} ms)`:'No HTTP response'],
      ['Hub delivery support',r.routeAvailable?'POST listed in Allow header; GET not allowed':'POST route not verified by this GET probe'],
      ['API key format',!r.keyConfigured?'Missing':r.canonicalGuid?'Canonical GUID':'Non-canonical GUID; check RB4 configuration'],
      ['Saved vs runtime key',r.storedMatches?'Match':'Mismatch or not saved'],
      ['Input vs runtime key',r.formMatches?'Match':'Mismatch; save settings first'],
      ['Input vs runtime endpoint',r.endpointMatches?'Match':'Mismatch; save settings first'],
      ['Last real POST',r.lastPost?`${r.lastPost.module}: ${r.lastPost.accepted?'Accepted':'Failed'} (HTTP ${r.lastPost.status||'none'}, ${r.lastPost.ms} ms) at ${new Date(r.lastPost.time).toLocaleTimeString('en-GB')}`:'None for this connection in the current browser session'],
      ['Delivery',r.pause?(OUTCOMES[r.pause.code]||'Paused'):'Ready for future captures'],
      ['API key recognized by RB4','Unverified; unknown keys are ignored by RB4'],
      ['Cache association / insertion','Unverified; check the RB4 Scouter log']
    ];
    if(!r.current)rows.unshift(['Configuration','Changed during probe; run again']);
    $('probeResult').replaceChildren(...rows.map(([label,value])=>{
      const line=el('div');line.append(el('strong',label+': '),document.createTextNode(value));return line;
    }));
  }catch(e){$('probeResult').textContent='Connection diagnostics failed.';throw e;}
  finally{button.disabled=false;}
}));
$('export').addEventListener('click',()=>action(async()=>{const s=await rpc('rb4.get');const report={version:chrome.runtime.getManifest().version,exportedAt:new Date().toISOString(),metrics:s.metrics,logs:s.logs,connections:s.connections,startupIssue:s.startupIssue,limitations:'HTTP acceptance is not cache insertion confirmation. Drop counts may be sampled.'};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download=`rb4-diagnostics-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Diagnostics export requested.');}));
if(!location.search)document.body.classList.add('compact');
if(location.hash==='#diagnostics')page('diagnostics');
formLoading(true);void refresh();setInterval(refresh,2000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
// The guide is local to the extension; it does not send settings or keys.
$('helpLanguage').value=navigator.language.toLowerCase().startsWith('pt')?'pt-BR':'en';
const drawHelp=()=>renderHowTo($('howToContent'),$('helpLanguage').value,page);
$('helpLanguage').addEventListener('change',drawHelp);drawHelp();
