/** Popup and detached diagnostics window share the same interface and RPC layer. */
import {OUTCOMES} from '../core/transport.js';
import {renderHowTo} from './help.js';
import {getHubAddress} from '../core/model.js';
import {requestHubAccess} from './hub-access.js';
const $=id=>document.getElementById(id);
let snapshot=null, dirty=false, refreshing=false, lastRendered='', currentPage='dashboard';
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
async function rpc(kind,fields={}){const r=await chrome.runtime.sendMessage({kind,...fields});if(!r?.success)throw new Error(r?.error||'Service worker unavailable.');return r.value;}
function notice(message,error=false){$('notice').textContent=message;$('notice').className=error?'error':'';}
function page(id){currentPage=id;document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==id);document.querySelectorAll('nav button').forEach(b=>{const selected=b.dataset.page===id;b.classList.toggle('selected',selected);b.setAttribute('aria-current',selected?'page':'false');});if(id==='diagnostics')renderLogs();}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function addPreset(p={name:'',interval:20,days:Array(7).fill(true)}){
 const row=el('div',undefined,'preset-row');const name=el('input');name.className='preset-name';name.value=p.name;name.placeholder='Preset name';name.setAttribute('aria-label','Preset name');const nlabel=el('label','Preset name');nlabel.append(name);const interval=el('input');interval.type='number';interval.className='preset-interval';interval.min=1;interval.max=86400;interval.value=p.interval;const ilabel=el('label','Interval (seconds)');ilabel.append(interval);const d=el('div',undefined,'days');days.forEach((day,i)=>{const label=el('label');const c=el('input');c.type='checkbox';c.checked=!!p.days[i];label.append(c,document.createTextNode(day));d.append(label);});const remove=el('button','Remove preset');remove.addEventListener('click',()=>{row.remove();dirty=true;});row.append(nlabel,ilabel,d,remove);$('presets').append(row);
}
function loadConfig(c){for(const k of ['presetEnabled','scannerEnabled','iscopeEnabled','debug'])$(k).checked=c[k];for(const k of ['apiKey','resetTime','logLevel'])$(k).value=c[k];$('postUrl').value=getHubAddress(c.postUrl);$('presets').replaceChildren();c.presets.forEach(addPreset);dirty=false;}
function readConfig(){const c={};for(const k of ['presetEnabled','scannerEnabled','iscopeEnabled','debug'])c[k]=$(k).checked;for(const k of ['apiKey','postUrl','resetTime','logLevel'])c[k]=$(k).value;c.presets=Array.from($('presets').children).map(row=>({name:row.querySelector('.preset-name').value,interval:Number(row.querySelector('.preset-interval').value),days:[...row.querySelectorAll('.days input')].map(x=>x.checked)}));return c;}
function renderMetrics(s){const m=s.metrics||{};const list=[['Captured',m.captured||0],['HTTP accepted',m.accepted||0],['Failed',m.failed||0],['Dropped*',m.dropped||0],['Preset switches',m.switches||0],['Mean accepted RTT',m.accepted?`${Math.round(m.httpMs/m.accepted)} ms`:'—'],['In flight',s.active||0],['Waiting',s.waiting||0]];$('metrics').replaceChildren(...list.map(([name,value])=>{const item=el('div');item.append(el('span',name),el('strong',value));return item;}));}
function renderLogs(force=false){if(!snapshot||currentPage!=='diagnostics')return;const filter=$('filter').value,term=$('search').value.toLowerCase();const rows=snapshot.logs.filter(l=>(filter==='ALL'||l.module===filter)&&JSON.stringify(l).toLowerCase().includes(term));const signature=JSON.stringify(rows);if(!force&&signature===lastRendered)return;lastRendered=signature;const box=$('logs');const old=box.scrollTop;box.replaceChildren(...rows.map(l=>{const time=new Date(l.time).toLocaleTimeString('en-GB',{hour12:false});const details=Object.entries(l.details||{}).map(([k,v])=>`${k}=${v}`).join(' ');return el('div',`${time} [${l.level}] [${l.module}] ${l.event}${details?' · '+details:''}`,`log ${l.level}`);}));box.scrollTop=$('follow').checked?box.scrollHeight:old;$('logSummary').textContent=`${rows.length} shown / ${snapshot.logs.length} retained`;}
async function refresh(){if(refreshing||document.hidden)return;refreshing=true;try{const s=await rpc('rb4.get');if(!snapshot||!dirty)loadConfigIfChanged(s.config);snapshot=s;$('health').textContent=s.startupIssue?'Saved settings need review; capture disabled':s.transport?.pause?'Delivery paused; check Connection':'Service worker connected';$('pState').textContent=s.config.presetEnabled?'Enabled':'Disabled';$('sState').textContent=s.config.scannerEnabled?'Enabled':'Disabled';$('iState').textContent=s.config.iscopeEnabled?'Enabled':'Disabled';$('keyState').textContent=s.config.apiKey?'Configured':'Not configured';$('debugBadge').textContent=s.config.debug?'ON':'';
const pause=s.transport?.pause,last=s.transport?.lastPost;
$('deliveryState').textContent=pause?(OUTCOMES[pause.code]||'Delivery paused'):last?`${OUTCOMES[last.code]||'Last POST completed'} (HTTP ${last.status||'none'}).`:'Waiting for a real captured packet.';
$('resume').hidden=!pause;
const q=s.queue||{};$('queueState').textContent=`Owner tab: ${s.owner??'None'} | Next index: ${q.index??0} | Next execution: ${q.nextAt?new Date(q.nextAt).toLocaleTimeString('en-GB'):'Not scheduled'}`;renderMetrics(s);renderLogs();}catch{$('health').textContent='Service worker unavailable';}finally{refreshing=false;}}
let loaded='';function loadConfigIfChanged(c){const serial=JSON.stringify(c);if(serial!==loaded){loadConfig(c);loaded=serial;}}
async function action(fn){try{await fn();await refresh();}catch(e){notice(e.message,true);}}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>page(b.dataset.page)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>page(b.dataset.go)));document.querySelectorAll('main input,main select').forEach(n=>{if(!['debug','logLevel','filter','search','follow','showKey','helpLanguage'].includes(n.id))n.addEventListener('input',()=>dirty=true);});$('presets').addEventListener('input',()=>dirty=true);
$('addPreset').addEventListener('click',()=>{addPreset();dirty=true;});$('showKey').addEventListener('change',()=>{$('apiKey').type=$('showKey').checked?'text':'password';});
document.querySelectorAll('.save').forEach(b=>b.addEventListener('click',()=>action(async()=>{const config=readConfig();await requestHubAccess(chrome,config.postUrl);await rpc('rb4.save',{config});dirty=false;loaded='';notice('Settings saved.');})));
for(const k of ['debug','logLevel'])$(k).addEventListener('change',()=>action(async()=>{await rpc('rb4.debug',{enabled:$('debug').checked,level:$('logLevel').value});notice('Diagnostics updated.');}));
for(const k of ['filter','search','follow'])$(k).addEventListener('input',()=>renderLogs(true));
$('clear').addEventListener('click',()=>action(async()=>{await rpc('rb4.clear');notice('Logs cleared.');}));
$('resetQueue').addEventListener('click',()=>action(async()=>{await rpc('rb4.resetQueue');notice('Rotation reset.');}));
$('resume').addEventListener('click',()=>action(async()=>{await rpc('rb4.resume');notice('Delivery resumed for future captures. Failed packets were not resent.');}));
// Display only status metadata; the key is never copied into the report or logs.
$('probe').addEventListener('click',()=>action(async()=>{
  const button=$('probe');button.disabled=true;
  $('probeResult').textContent='Running read-only diagnostics...';
  try{
    const r=await rpc('rb4.test',{formKey:$('apiKey').value,formUrl:$('postUrl').value});
    const rows=[
      ['Service worker','Connected'],
      ['RB4 Hub',r.reachable?`Reachable (HTTP ${r.status}, ${r.ms} ms)`:'No HTTP response'],
      ['ScoutPost route',r.routeAvailable?'POST listed in Allow header; GET not allowed':'POST route not verified by this GET probe'],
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
$('export').addEventListener('click',()=>action(async()=>{const s=await rpc('rb4.get');const report={version:chrome.runtime.getManifest().version,exportedAt:new Date().toISOString(),metrics:s.metrics,logs:s.logs,transport:s.transport,startupIssue:s.startupIssue,limitations:'HTTP acceptance is not cache insertion confirmation. Drop counts may be sampled.'};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download=`rb4-diagnostics-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Diagnostics export requested.');}));
if(location.hash==='#diagnostics')page('diagnostics');
void refresh();setInterval(refresh,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});

// The guide is local to the extension; it does not send settings or keys.
$('helpLanguage').value=navigator.language.toLowerCase().startsWith('pt')?'pt-BR':'en';
const drawHelp=()=>renderHowTo($('howToContent'),$('helpLanguage').value,page);
$('helpLanguage').addEventListener('change',drawHelp);drawHelp();
