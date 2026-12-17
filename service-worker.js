import {createSessionBatcher} from './core/session-batcher.js';
import {createConnectionValidator} from './core/connection-health.js';
import {DEFAULTS,normalizeConfig,normalizeApiKey,normalizeEndpoint,moduleForUrl,queuePlan,completePlan,makePayload,makeRb3Payload,normalizeRb3Endpoint,MAX_CHARS,connectionFor} from './core/model.js';
import {Diagnostics} from './core/diagnostics.js';
import {confirmReply,confirmRb3Reply,failureCode,routeFromGet,OUTCOMES} from './core/transport.js';
import {createWindowLauncher} from './core/window.js';
let config={...DEFAULTS}, queueState={}, owner=null, pending=null;
const modules=['SCANNER','ISCOPE','SCANNER_RB3'];
const uiModule=m=>['ISCOPE','SCANNER_RB3'].includes(m.module)?m.module:'SCANNER';
const connections=Object.fromEntries(modules.map(module=>[module,{revision:0,tag:'',pause:null,lastPost:null,waiting:[],active:0,health:null,metrics:{captured:0,accepted:0,failed:0,dropped:0,httpMs:0}}]));
const validateConnection=createConnectionValidator();
let startupIssue=false,configRevision=crypto.randomUUID();
async function tagFor(c){
  const bytes=new TextEncoder().encode(JSON.stringify([c.apiKey,c.postUrl,c.enabled,...(c.cacheName===undefined?[]:[c.cacheName])]));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
function transportSnapshot(){return Object.fromEntries(modules.map(module=>{const c=connections[module];return [module,{health:c.health,pause:c.pause,lastPost:c.lastPost,active:c.active,waiting:c.waiting.length,metrics:{...c.metrics}}];}));}
function count(module,key,n=1){diag.count(key,n);const c=connections[module];if(c){c.metrics[key]=(c.metrics[key]||0)+n;sessionBatch.schedule('transport');}}
function sessionSnapshot(keys){
 const value={};
 if(keys.includes('transport'))value.rb4Connections=Object.fromEntries(modules.map(module=>{const c=connections[module];return [module,{tag:c.tag,pause:c.pause,lastPost:c.lastPost,metrics:{...c.metrics}}];}));
 if(keys.includes('diagnostics'))value.rb4Diagnostics=diag.snapshot();
 return value;
}
const sessionBatch=createSessionBatcher(sessionSnapshot);
const diag=new Diagnostics(()=>config,{onChange:()=>sessionBatch.schedule('diagnostics')});
function persistTransport({immediate=true}={}){
 sessionBatch.schedule('transport');
 if(!immediate)return Promise.resolve();
 return sessionBatch.flush().catch(()=>{diag.log('WARN','CORE','Transport status could not be saved');});
}
const openSuiteWindow=createWindowLauncher(chrome);
let serial=Promise.resolve();
/** Serialize configuration and queue mutations, including cross-tab ownership. */
function locked(fn){const result=serial.then(fn);serial=result.catch(()=>{});return result;}
const ready=(async()=>{
  await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
  const {rb4Config,rb4Queue}=await chrome.storage.local.get(['rb4Config','rb4Queue']);
  try{config=normalizeConfig(rb4Config);}catch{
    // A legacy invalid key must not silently erase a user's preset schedule.
    startupIssue=true;
    try{config=normalizeConfig({...rb4Config,scannerEnabled:!!rb4Config?.scannerEnabled&&!!normalizeApiKey(rb4Config?.apiKey),iscopeEnabled:!!rb4Config?.iscopeEnabled&&!!normalizeApiKey(rb4Config?.iscopeApiKey??rb4Config?.apiKey)});}
    catch{config=normalizeConfig();}
  }
  queueState=rb4Queue||{};
  const s=await chrome.storage.session.get(['rb4Owner','rb4Connections','rb4Transport']);owner=s.rb4Owner??null;
  const legacyBytes=new TextEncoder().encode(JSON.stringify([config.apiKey,config.postUrl,config.scannerEnabled,config.iscopeEnabled]));
  const legacyTag=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',legacyBytes)),n=>n.toString(16).padStart(2,'0')).join('');
  for(const module of modules){
    const c=connections[module];c.tag=await tagFor(connectionFor(config,module));
    const saved=s.rb4Connections?.[module]??(!rb4Config?.iscopePostUrl&&s.rb4Transport?.tag===legacyTag?{...s.rb4Transport,tag:c.tag,lastPost:s.rb4Transport.lastPost?.module===module?s.rb4Transport.lastPost:null}:null);
    if(saved?.tag===c.tag){
      c.lastPost=saved.lastPost??null;c.metrics={...c.metrics,...saved.metrics};
      if(saved.pause&&Object.hasOwn(OUTCOMES,saved.pause.code))c.pause=saved.pause;
    }
  }
  if(rb4Config&&!startupIssue&&!Object.hasOwn(rb4Config,'iscopePostUrl')){await chrome.storage.local.set({rb4Config:config});await persistTransport();}
  await diag.restore();
  diag.log('INFO','CORE','Service worker initialized');
  if(startupIssue)diag.log('WARN','CORE','Saved configuration needs review; affected capture disabled');
})();
function publicState(){return {presetEnabled:config.presetEnabled,scannerEnabled:config.scannerEnabled,iscopeEnabled:config.iscopeEnabled,scannerCaptureEnabled:['SCANNER','SCANNER_RB3'].some(m=>connectionFor(config,m).enabled&&!connections[m].pause),iscopeCaptureEnabled:connectionFor(config,'ISCOPE').enabled&&!connections.ISCOPE.pause};}
function uiSender(s){return typeof s.url==='string' && s.url.startsWith(chrome.runtime.getURL('ui/'));}
function pageSender(s,mod){return s.frameId===0 && Number.isInteger(s.tab?.id) && moduleForUrl(s.url)===mod;}
async function broadcast(){const tabs=await chrome.tabs.query({});await Promise.allSettled(tabs.filter(t=>moduleForUrl(t.url)).map(t=>chrome.tabs.sendMessage(t.id,{kind:'rb4.config',state:publicState()},{frameId:0})));}
async function setOwner(tab){owner=tab;await chrome.storage.session.set({rb4Owner:tab});}
async function validOwner(){if(owner===null)return false;try{return moduleForUrl((await chrome.tabs.get(owner)).url)==='SCANNER';}catch{return false;}}
const MAX_ACTIVE=3, MAX_PENDING=32;
/** Each module has independent bounded backpressure. Never retry captured packets. */
function submit(packet){
  const c=connections[packet.module];
  if(c.pause){return {ok:false,dropped:true,paused:true};}
  if(c.waiting.length+c.active>=MAX_PENDING){count(packet.module,'dropped');diag.log('WARN',packet.module,'Queue capacity reached');return {ok:false,dropped:true};}
  c.waiting.push({...packet,revision:c.revision});drain(packet.module);return {ok:true,queued:true};
}
function drain(module){const c=connections[module];while(c.active<MAX_ACTIVE&&c.waiting.length){const packet=c.waiting.shift();c.active++;post(packet).finally(()=>{c.active--;drain(module);});}}
async function post(p){
  const c=connections[p.module],target=connectionFor(config,p.module);
  if(c.pause||c.health&&c.health.state!=='online')return;
  if(!target.enabled||(p.module!=='SCANNER_RB3'&&!target.apiKey)||p.revision!==c.revision){count(p.module,'dropped');return;}
  const start=performance.now();let status=0;
  try{
    const payload=p.module==='SCANNER_RB3'?makeRb3Payload(p.body,target.cacheName):makePayload(p.module,p.body,target.apiKey,p.url);
    const res=await fetch(target.postUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
    status=res.status;await (p.module==='SCANNER_RB3'?confirmRb3Reply(res):confirmReply(res));
    const ms=Math.round(performance.now()-start);
    if(p.revision===c.revision){count(p.module,'accepted');count(p.module,'httpMs',ms);c.lastPost={accepted:true,status,ms,module:p.module,code:'accepted',time:new Date().toISOString()};await persistTransport({immediate:false});}
    diag.log('DEBUG',p.module,'HTTP request accepted; cache unverified',{status,ms,characters:p.body.length});
  }catch(error){
    const ms=Math.round(performance.now()-start),code=failureCode(error);
    if(p.revision===c.revision&&!c.pause){
      count(p.module,'failed');c.lastPost={accepted:false,status,ms,module:p.module,code,time:new Date().toISOString()};
      c.pause={code,time:c.lastPost.time};count(p.module,'dropped',c.waiting.splice(0).length);
      await Promise.all([persistTransport(),broadcast().catch(()=>{})]);
      diag.log(['network_error','timeout'].includes(code)?'WARN':'ERROR',p.module,OUTCOMES[code],{status,ms});
    }
  }
}
async function dispatch(m,s){
  await ready;
  if(m.kind==='rb4.state'&&s.frameId===0&&moduleForUrl(s.url)){diag.log('DEBUG',moduleForUrl(s.url),'Page bridge initialized',{tab:s.tab?.id});return publicState();}
  if(m.kind==='rb4.capture'){
    const mod=moduleForUrl(s.url);if(!mod||!pageSender(s,mod)||m.module!==mod)throw new Error('Invalid capture origin.');
    if(!(mod==='SCANNER'?config.scannerEnabled:config.iscopeEnabled))return {ok:true,skipped:true};
    if(typeof m.body!=='string'||m.body.length>MAX_CHARS||(mod==='ISCOPE'&&(m.status<200||m.status>=300||!Number.isInteger(m.status)||moduleForUrl(m.url)!=='ISCOPE'))){
      if(connectionFor(config,mod).enabled&&!connections[mod].pause){count(mod,'captured');count(mod,'dropped');diag.log('WARN',mod,'Invalid, unsupported or oversized capture');}
      return {ok:false,dropped:true};
    }
    const destinations=mod==='SCANNER'?['SCANNER','SCANNER_RB3']:['ISCOPE'];
    const results=await Promise.all(destinations.filter(id=>connectionFor(config,id).enabled).map(async id=>{
      const connection=connections[id],revision=connection.revision,target=connectionFor(config,id);
      if(connection.pause)return {ok:false,skipped:true,paused:true};
      if(config.deliveryMode==='BOTH'||id==='SCANNER_RB3'||connection.health&&connection.health.state!=='online'){
        const health=await validateConnection(id,target.postUrl,revision);
        if(connection.revision!==revision||!connectionFor(config,id).enabled)return {ok:false,skipped:true};
        connection.health=health;if(health.state!=='online')return {ok:false,skipped:true,unavailable:true};
      }
      count(id,'captured');diag.log('TRACE',id,'Packet captured',{characters:m.body.length});
      return submit({module:id,body:m.body,url:m.url});
    }));
    return results.find(r=>r.queued)||results[0]||{ok:true,skipped:true};
  }
  if(m.kind==='rb4.hookDrop'&&pageSender(s,moduleForUrl(s.url))&&moduleForUrl(s.url)){
    const mod=moduleForUrl(s.url);
    for(const id of mod==='SCANNER'?['SCANNER','SCANNER_RB3']:['ISCOPE']){
      if(!connectionFor(config,id).enabled||connections[id].pause||connections[id].health&&connections[id].health.state!=='online')continue;
      count(id,'dropped');diag.log('WARN',id,'Capture skipped: size or bridge capacity limit');
    }return {ok:true};
  }
  if(m.kind==='rb4.presetPlan'&&pageSender(s,'SCANNER'))return locked(async()=>{
    if(!config.presetEnabled)return {wait:null};
    if(owner!==s.tab.id){if(await validOwner())return {wait:15000};pending=null;await setOwner(s.tab.id);diag.log('INFO','PRESET','Tab acquired rotation ownership',{tab:s.tab.id});}
    if(pending&&Date.now()<pending.expires)return {wait:Math.max(250,pending.expires-Date.now())};
    const plan=queuePlan(config,queueState);
    if(plan.current){pending={...plan,token:crypto.randomUUID(),expires:Date.now()+15000};diag.log('DEBUG','PRESET','Preset execution planned',{index:plan.index});return {token:pending.token,name:plan.current.name};}
    return plan;
  });
  if(m.kind==='rb4.presetDone'&&pageSender(s,'SCANNER'))return locked(async()=>{
    if(!config.presetEnabled||owner!==s.tab.id||!pending||m.token!==pending.token||Date.now()>=pending.expires)return {reload:false,wait:1000};
    const plan=pending;pending=null;
    if(Date.now()>=plan.resetAt)return {reload:false,wait:250};
    const next=completePlan(plan,queueState,!!m.applied);
    // Commit storage first. A failed write must never be followed by reload.
    await chrome.storage.local.set({rb4Queue:next.state});queueState=next.state;
    if(m.applied)diag.count('switches');
    diag.log(m.applied?'INFO':'WARN','PRESET',m.applied?'Preset applied; queue committed':'Preset not found or Apply unavailable; advanced queue',{index:plan.index,nextIndex:next.state.index,interval:plan.current.interval,reload:next.reload});
    return {reload:next.reload,wait:Math.max(250,Math.min(next.state.nextAt,plan.resetAt)-Date.now())};
  });
  if(!uiSender(s))throw new Error('Unauthorized request.');
  if(m.kind==='rb4.open')return openSuiteWindow(m.mode==='tab'?'tab':'window');
  if(m.kind==='rb4.health'){
    const module=uiModule(m),c=connections[module],revision=c.revision;
    const health=await validateConnection(module,connectionFor(config,module).postUrl,revision);
    if(c.revision!==revision)return {state:'unknown'};
    c.health=health;return health;
  }
  if(m.kind==='rb4.status'){
    const snapshot=diag.snapshot({includeLogs:!!m.includeLogs&&m.logsRevision!==diag.logsRevision});
    return {configRevision,...(m.configRevision!==configRevision?{config}:{}),queue:queueState,owner,...snapshot,active:modules.reduce((n,m)=>n+connections[m].active,0),waiting:modules.reduce((n,m)=>n+connections[m].waiting.length,0),startupIssue,connections:transportSnapshot()};
  }
  if(m.kind==='rb4.get')return {config,queue:queueState,owner,...diag.snapshot(),active:modules.reduce((n,m)=>n+connections[m].active,0),waiting:modules.reduce((n,m)=>n+connections[m].waiting.length,0),startupIssue,transport:transportSnapshot().SCANNER,connections:transportSnapshot()};
  if(m.kind==='rb4.save')return locked(async()=>{
    const updated=normalizeConfig(m.config);
    const tags=await Promise.all(modules.map(module=>tagFor(connectionFor(updated,module))));
    await chrome.storage.local.set({rb4Config:updated});
    modules.forEach((module,i)=>{const c=connections[module];if(c.tag!==tags[i]){
      c.revision++;c.health=null;c.lastPost=null;c.pause=null;c.tag=tags[i];
      count(module,'dropped',c.waiting.splice(0).length);c.metrics={captured:0,accepted:0,failed:0,dropped:0,httpMs:0};
    }});
    config=updated;configRevision=crypto.randomUUID();pending=null;startupIssue=false;await persistTransport();
    if(!config.presetEnabled){pending=null;await setOwner(null);}
    diag.log('INFO','CORE','Settings saved',{preset:config.presetEnabled,scanner:config.scannerEnabled,iscope:config.iscopeEnabled,keyConfigured:!!config.apiKey});await broadcast();return {ok:true,config};
  });
  if(m.kind==='rb4.resume')return locked(async()=>{
    const module=uiModule(m),c=connections[module];
    if(module!=='SCANNER_RB3'&&!normalizeApiKey(connectionFor(config,module).apiKey))throw new Error('Save a valid RB4 API GUID first.');
    c.health=null;c.revision++;count(module,'dropped',c.waiting.splice(0).length);c.pause=null;
    await persistTransport();await broadcast();diag.log('INFO',module,'Delivery resumed for future captures');return {ok:true};
  });
  if(m.kind==='rb4.debug')return locked(async()=>{config=normalizeConfig({...config,debug:!!m.enabled,logLevel:m.level});await chrome.storage.local.set({rb4Config:config});configRevision=crypto.randomUUID();diag.log('INFO','CORE','Diagnostics configured');return {ok:true};});
  if(m.kind==='rb4.clear'){await diag.clear();await sessionBatch.flush();return {ok:true};}
  if(m.kind==='rb4.resetQueue')return locked(async()=>{pending=null;await chrome.storage.local.remove('rb4Queue');queueState={};await broadcast();diag.log('INFO','PRESET','Queue reset');return {ok:true};});
  if(m.kind==='rb4.test'){
    // Read-only probe: never manufacture scout records or claim cache insertion.
    // Serialize against settings saves so the comparisons use a consistent snapshot.
    const module=uiModule(m),connection=connections[module];
    const report=await locked(async()=>{
      const {rb4Config}=await chrome.storage.local.get('rb4Config');
      const target=connectionFor(config,module),key=target.apiKey;
      let endpointMatches=false;
      try{endpointMatches=(module==='SCANNER_RB3'?normalizeRb3Endpoint(m.formUrl):normalizeEndpoint(m.formUrl))===target.postUrl;}catch{/* Invalid unsaved input. */}
      return {
        keyConfigured:!!key,cacheMatches:module==='SCANNER_RB3'&&m.formCache===target.cacheName&&(rb4Config?.rb3CacheName??'Default Cache')===target.cacheName,
        canonicalGuid:!!normalizeApiKey(key),
        storedMatches:(module==='ISCOPE'?(rb4Config?.iscopeApiKey??rb4Config?.apiKey):rb4Config?.apiKey)===key,
        formMatches:typeof m.formKey==='string'&&(normalizeApiKey(m.formKey)??m.formKey.trim())===key,
        endpointMatches,
        revision:connection.revision,
        endpoint:target.postUrl
      };
    });
    const start=performance.now();let status=0,reachable=false,routeAvailable=false;
    try{
      const r=await fetch(report.endpoint,{method:'GET',redirect:'error',signal:AbortSignal.timeout(5000),credentials:'omit'});
      status=r.status;reachable=true;routeAvailable=routeFromGet(r);
      void r.body?.cancel().catch(()=>{});
    }catch{ /* A network error does not establish server availability. */ }
    const ms=Math.round(performance.now()-start);
    const current=report.revision===connection.revision;
    const result={keyConfigured:report.keyConfigured,canonicalGuid:report.canonicalGuid,
      storedMatches:report.storedMatches,formMatches:report.formMatches,current,
      endpointMatches:report.endpointMatches,cacheMatches:report.cacheMatches,rb3:module==='SCANNER_RB3',
      reachable,routeAvailable,status,ms,lastPost:current?connection.lastPost:null,pause:current?connection.pause:null};
    diag.log(routeAvailable?'INFO':'WARN',module,'Connection diagnostics completed',{
      status,ms,reachable,routeAvailable,keyConfigured:report.keyConfigured,
      canonicalGuid:report.canonicalGuid,storedMatches:report.storedMatches,formMatches:report.formMatches,current
    });
    return result;
  }
  throw new Error('Unknown command.');
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{dispatch(m||{},s).then(v=>reply({success:true,value:v})).catch(e=>{reply({success:false,error:uiSender(s)?String(e.message).slice(0,200):'Request failed'});});return true;});
chrome.tabs.onRemoved.addListener(id=>{ready.then(()=>locked(async()=>{if(owner===id){pending=null;await setOwner(null);}})).catch(()=>{});});
