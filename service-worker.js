import {DEFAULTS,normalizeConfig,normalizeApiKey,normalizeEndpoint,moduleForUrl,queuePlan,completePlan,makePayload,MAX_CHARS} from './core/model.js';
import {Diagnostics} from './core/diagnostics.js';
import {confirmReply,failureCode,routeFromGet,OUTCOMES} from './core/transport.js';
import {createWindowLauncher} from './core/window.js';
let config={...DEFAULTS}, queueState={}, owner=null, pending=null;
let connectionRevision=0;
// Only retain the last completed POST for the current connection revision.
// Never store the key, payload, or response body in diagnostic state.
let lastConnectionPost=null;
let deliveryPause=null,connectionTag='',startupIssue=false,transportWrites=Promise.resolve();
async function tagFor(c){
  const bytes=new TextEncoder().encode(JSON.stringify([c.apiKey,c.postUrl,c.scannerEnabled,c.iscopeEnabled]));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
function persistTransport(){
  const rb4Transport={tag:connectionTag,pause:deliveryPause,lastPost:lastConnectionPost};
  transportWrites=transportWrites.catch(()=>{}).then(()=>chrome.storage.session.set({rb4Transport}));
  return transportWrites.catch(()=>{diag.log('WARN','CORE','Transport status could not be saved');});
}
const diag=new Diagnostics(()=>config);
const openSuiteWindow=createWindowLauncher(chrome);
chrome.action.onClicked.addListener(()=>{void openSuiteWindow().catch(()=>diag.log('ERROR','CORE','Suite window could not be opened'));});
let serial=Promise.resolve();
/** Serialize configuration and queue mutations, including cross-tab ownership. */
function locked(fn){const result=serial.then(fn);serial=result.catch(()=>{});return result;}
const ready=(async()=>{
  await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
  const {rb4Config,rb4Queue}=await chrome.storage.local.get(['rb4Config','rb4Queue']);
  try{config=normalizeConfig(rb4Config);}catch{
    // A legacy invalid key must not silently erase a user's preset schedule.
    startupIssue=true;
    try{config=normalizeConfig({...rb4Config,scannerEnabled:false,iscopeEnabled:false});}
    catch{config={...DEFAULTS};}
  }
  queueState=rb4Queue||{};
  connectionTag=await tagFor(config);
  const s=await chrome.storage.session.get(['rb4Owner','rb4Transport']);owner=s.rb4Owner??null;
  if(s.rb4Transport?.tag===connectionTag){
    lastConnectionPost=s.rb4Transport.lastPost??null;
    if(s.rb4Transport.pause&&Object.hasOwn(OUTCOMES,s.rb4Transport.pause.code))deliveryPause=s.rb4Transport.pause;
  }
  await diag.restore();
  diag.log('INFO','CORE','Service worker initialized');
  if(startupIssue)diag.log('WARN','CORE','Saved configuration needs review; data capture disabled');
})();
function publicState(){return {presetEnabled:config.presetEnabled,scannerEnabled:config.scannerEnabled,iscopeEnabled:config.iscopeEnabled};}
function uiSender(s){return typeof s.url==='string' && s.url.startsWith(chrome.runtime.getURL('ui/'));}
function pageSender(s,mod){return s.frameId===0 && Number.isInteger(s.tab?.id) && moduleForUrl(s.url)===mod;}
async function broadcast(){const tabs=await chrome.tabs.query({});await Promise.allSettled(tabs.filter(t=>moduleForUrl(t.url)).map(t=>chrome.tabs.sendMessage(t.id,{kind:'rb4.config',state:publicState()},{frameId:0})));}
async function setOwner(tab){owner=tab;await chrome.storage.session.set({rb4Owner:tab});}
async function validOwner(){if(owner===null)return false;try{return moduleForUrl((await chrome.tabs.get(owner)).url)==='SCANNER';}catch{return false;}}
const waiting=[];let active=0;const MAX_ACTIVE=3, MAX_PENDING=32;
/** Bounded backpressure. No automatic retries: RB4 idempotency is not documented. */
function submit(packet){if(deliveryPause){diag.count('dropped');return {ok:false,dropped:true,paused:true};}if(waiting.length+active>=MAX_PENDING){diag.count('dropped');diag.log('WARN',packet.module,'Queue capacity reached');return {ok:false,dropped:true};}waiting.push({...packet,revision:connectionRevision});drain();return {ok:true,queued:true};}
function drain(){while(active<MAX_ACTIVE&&waiting.length){const packet=waiting.shift();active++;post(packet).finally(()=>{active--;drain();});}}
async function post(p){
  const enabled=p.module==='SCANNER'?config.scannerEnabled:config.iscopeEnabled;
  if(!enabled||!config.apiKey||deliveryPause||p.revision!==connectionRevision){diag.count('dropped');return;}
  const start=performance.now();let status=0;
  try{
    const payload=makePayload(p.module,p.body,config.apiKey,p.url);
    const res=await fetch(config.postUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
    status=res.status;
    await confirmReply(res);
    const ms=Math.round(performance.now()-start);diag.count('accepted');diag.count('httpMs',ms);
    if(p.revision===connectionRevision){lastConnectionPost={accepted:true,status,ms,module:p.module,code:'accepted',time:new Date().toISOString()};await persistTransport();}
    diag.log('DEBUG',p.module,'HTTP request accepted; cache unverified',{status,ms,characters:p.body.length});
  }catch(error){
    const ms=Math.round(performance.now()-start),code=failureCode(error);
    if(p.revision===connectionRevision){
      lastConnectionPost={accepted:false,status,ms,module:p.module,code,time:new Date().toISOString()};
      if(!deliveryPause){deliveryPause={code,time:lastConnectionPost.time};diag.count('dropped',waiting.splice(0).length);}
      await persistTransport();
    }
    diag.count('failed');diag.log('ERROR',p.module,OUTCOMES[code],{status,ms});
  }
}
async function dispatch(m,s){
  await ready;
  if(m.kind==='rb4.state'&&s.frameId===0&&moduleForUrl(s.url)){diag.log('DEBUG',moduleForUrl(s.url),'Page bridge initialized',{tab:s.tab?.id});return publicState();}
  if(m.kind==='rb4.capture'){
    const mod=moduleForUrl(s.url);if(!mod||!pageSender(s,mod)||m.module!==mod)throw new Error('Invalid capture origin.');
    if(!(mod==='SCANNER'?config.scannerEnabled:config.iscopeEnabled))return {ok:true,skipped:true};
    diag.count('captured');
    if(typeof m.body!=='string'||m.body.length>MAX_CHARS||(mod==='ISCOPE'&&(m.status<200||m.status>=300||!Number.isInteger(m.status)||moduleForUrl(m.url)!=='ISCOPE'))){diag.count('dropped');diag.log('WARN',mod,'Invalid, unsupported or oversized capture');return {ok:false,dropped:true};}
    diag.log('TRACE',mod,'Packet captured',{characters:m.body.length});
    return submit({module:mod,body:m.body,url:m.url});
  }
  if(m.kind==='rb4.hookDrop'&&pageSender(s,moduleForUrl(s.url))&&moduleForUrl(s.url)){diag.count('dropped');diag.log('WARN',moduleForUrl(s.url),'Capture skipped: size or bridge capacity limit');return {ok:true};}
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
  if(m.kind==='rb4.get')return {config,queue:queueState,owner,...diag.snapshot(),active,waiting:waiting.length,startupIssue,transport:{pause:deliveryPause,lastPost:lastConnectionPost}};
  if(m.kind==='rb4.save')return locked(async()=>{
    const updated=normalizeConfig(m.config),tag=await tagFor(updated);await chrome.storage.local.set({rb4Config:updated});
    if(config.apiKey!==updated.apiKey||config.postUrl!==updated.postUrl||config.scannerEnabled!==updated.scannerEnabled||config.iscopeEnabled!==updated.iscopeEnabled){
      connectionRevision++;lastConnectionPost=null;deliveryPause=null;connectionTag=tag;
      diag.count('dropped',waiting.splice(0).length);
    }
    config=updated;pending=null;startupIssue=false;await persistTransport();
    if(!config.presetEnabled){pending=null;await setOwner(null);}
    diag.log('INFO','CORE','Settings saved',{preset:config.presetEnabled,scanner:config.scannerEnabled,iscope:config.iscopeEnabled,keyConfigured:!!config.apiKey});await broadcast();return {ok:true};
  });
  if(m.kind==='rb4.resume')return locked(async()=>{
    if(!normalizeApiKey(config.apiKey))throw new Error('Save a valid RB4 API GUID first.');
    // Never resend failed/queued packets: only future real captures may be sent.
    connectionRevision++;diag.count('dropped',waiting.splice(0).length);deliveryPause=null;
    await persistTransport();diag.log('INFO','CORE','Delivery resumed for future captures');return {ok:true};
  });
  if(m.kind==='rb4.debug')return locked(async()=>{config=normalizeConfig({...config,debug:!!m.enabled,logLevel:m.level});await chrome.storage.local.set({rb4Config:config});diag.log('INFO','CORE','Diagnostics configured');return {ok:true};});
  if(m.kind==='rb4.clear'){await diag.clear();return {ok:true};}
  if(m.kind==='rb4.resetQueue')return locked(async()=>{pending=null;await chrome.storage.local.remove('rb4Queue');queueState={};await broadcast();diag.log('INFO','PRESET','Queue reset');return {ok:true};});
  if(m.kind==='rb4.test'){
    // Read-only probe: never manufacture scout records or claim cache insertion.
    // Serialize against settings saves so the comparisons use a consistent snapshot.
    const report=await locked(async()=>{
      const {rb4Config}=await chrome.storage.local.get('rb4Config');
      const key=config.apiKey;
      let endpointMatches=false;
      try{endpointMatches=normalizeEndpoint(m.formUrl)===config.postUrl;}catch{/* Invalid unsaved input. */}
      return {
        keyConfigured:!!key,
        canonicalGuid:!!normalizeApiKey(key),
        storedMatches:typeof rb4Config?.apiKey==='string'&&rb4Config.apiKey===key,
        formMatches:typeof m.formKey==='string'&&(normalizeApiKey(m.formKey)??m.formKey.trim())===key,
        endpointMatches,
        revision:connectionRevision,
        endpoint:config.postUrl
      };
    });
    const start=performance.now();let status=0,reachable=false,routeAvailable=false;
    try{
      const r=await fetch(report.endpoint,{method:'GET',redirect:'error',signal:AbortSignal.timeout(5000),credentials:'omit'});
      status=r.status;reachable=true;routeAvailable=routeFromGet(r);
      void r.body?.cancel().catch(()=>{});
    }catch{ /* A network error does not establish server availability. */ }
    const ms=Math.round(performance.now()-start);
    const current=report.revision===connectionRevision;
    const result={keyConfigured:report.keyConfigured,canonicalGuid:report.canonicalGuid,
      storedMatches:report.storedMatches,formMatches:report.formMatches,current,
      endpointMatches:report.endpointMatches,
      reachable,routeAvailable,status,ms,lastPost:current?lastConnectionPost:null,pause:current?deliveryPause:null};
    diag.log(routeAvailable?'INFO':'WARN','CORE','Connection diagnostics completed',{
      status,ms,reachable,routeAvailable,keyConfigured:report.keyConfigured,
      canonicalGuid:report.canonicalGuid,storedMatches:report.storedMatches,formMatches:report.formMatches,current
    });
    return result;
  }
  throw new Error('Unknown command.');
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{dispatch(m||{},s).then(v=>reply({success:true,value:v})).catch(e=>{reply({success:false,error:uiSender(s)?String(e.message).slice(0,200):'Request failed'});});return true;});
chrome.tabs.onRemoved.addListener(id=>{ready.then(()=>locked(async()=>{if(owner===id){pending=null;await setOwner(null);}})).catch(()=>{});});
