/** Shared pure functions. No browser APIs, so the core can be unit tested. */
export const ENDPOINT = 'http://localhost/ScoutPost';
export const RB3_ENDPOINT = 'http://localhost/PostScoutData';
export function normalizeRb3Endpoint(value){const u=new URL(normalizeEndpoint(value||RB3_ENDPOINT));u.pathname='/PostScoutData';return u.href;}
export const LEVELS = ['ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE'];
export const MAX_CHARS = 2_000_000;
const SCANNER_HOSTS = ['iscout.club', 'i5c0ut.club'];
/** Accept the common .NET Guid forms, then transmit a single canonical GUID. */
export function normalizeApiKey(value) {
  let key=String(value??'').trim();
  if ((key.startsWith('{')&&key.endsWith('}'))||(key.startsWith('(')&&key.endsWith(')'))) key=key.slice(1,-1);
  if (/^[0-9a-f]{32}$/i.test(key)) key=key.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key)||/^0{8}(?:-0{4}){3}-0{12}$/.test(key)) return null;
  return key.toLowerCase();
}
export const DEFAULTS = Object.freeze({
  presetEnabled: false, scannerEnabled: false, iscopeEnabled: false,
  apiKey: '', postUrl: ENDPOINT, debug: false, logLevel: 'DEBUG',
  resetTime: '03:00', presets: []
});

/** Accept a reachable HTTP(S) Hub; append its route without asking the user. */
export function normalizeEndpoint(value) {
  let u;
  try{u=new URL(String(value || ENDPOINT).trim());}catch{throw new Error('Enter a Hub address such as http://localhost or http://server:8080.');}
  if (!['http:','https:'].includes(u.protocol) || !u.hostname || u.username || u.password || u.port==='0') {
    throw new Error('Use an HTTP or HTTPS Hub address without URL credentials, on a port from 1 to 65535.');
  }
  // Normalize old route values while preserving the configured host and port.
  u.pathname='/ScoutPost';u.search='';u.hash='';
  return u.href;
}
/** Keep the UI address simple, including when an older config stored ScoutPost. */
export function getHubAddress(value){return new URL(normalizeEndpoint(value)).origin;}
/** Chrome host permissions cover the selected host and scheme, across ports. */
export function getHubPermissionOrigin(value){const u=new URL(normalizeEndpoint(value));return u.protocol+'//'+u.hostname+'/*';}
export function normalizeConfig(value = {}) {
  const v = {...DEFAULTS, ...value};
  const deliveryMode=value.deliveryMode??'RB4';
  if(!['RB3','RB4','BOTH'].includes(deliveryMode))throw new Error('Choose RB3, RB4 or both.');
  const rb3CacheName=String(value.rb3CacheName??'Default Cache').trim();
  if(!rb3CacheName||rb3CacheName.length>256)throw new Error('RB3: enter a cache name up to 256 characters.');
  const rb3PostUrl=normalizeRb3Endpoint(value.rb3PostUrl);
  const inputKey = String(v.apiKey || '').trim();
  const apiKey = normalizeApiKey(inputKey)??inputKey;
  if (apiKey.length > 1024) throw new Error('API key is too long.');
  // Missing independent fields identify the legacy shared connection. Copy once;
  // explicit empty fields remain empty and never inherit a later iScout edit.
  const scopeInput=String(value.iscopeApiKey ?? apiKey).trim();
  const iscopeApiKey=normalizeApiKey(scopeInput)??scopeInput;
  if(iscopeApiKey.length>1024)throw new Error('API key is too long.');
  for(const [enabled,key,label] of [[v.scannerEnabled,apiKey,'iScout'],[v.iscopeEnabled,iscopeApiKey,'iScope']]){
    if(deliveryMode!=='RB3'&&enabled&&!normalizeApiKey(key))throw new Error(label+': use a valid, non-zero RB4 API GUID linked to the destination cache.');
  }
  const iscopePostUrl=normalizeEndpoint(value.iscopePostUrl ?? v.postUrl);
  const presets = Array.isArray(v.presets) ? v.presets.map(p => {
    const name = String(p.name || '').trim();
    const interval = Number(p.interval);
    if (!name || name.length > 256 || !Number.isInteger(interval) || interval < 1 || interval > 86400 || !Array.isArray(p.days) || p.days.length !== 7) throw new Error('Each preset needs a name, 1–86400 seconds, and seven day flags.');
    return {name, interval, days: p.days.map(Boolean), enabled:p.enabled!==false};
  }) : [];
  if (presets.length > 100) throw new Error('Maximum 100 presets.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.resetTime)) throw new Error('Invalid reset time.');
  return {deliveryMode,rb3CacheName,rb3PostUrl,presetEnabled: !!v.presetEnabled, scannerEnabled: !!v.scannerEnabled, iscopeEnabled: !!v.iscopeEnabled, apiKey, postUrl: normalizeEndpoint(v.postUrl), iscopeApiKey, iscopePostUrl, debug: !!v.debug, logLevel: LEVELS.includes(v.logLevel) ? v.logLevel : 'DEBUG', resetTime:v.resetTime, presets};
}
export function connectionFor(config,module){
  if(module==='SCANNER_RB3')return {apiKey:'',cacheName:config.rb3CacheName??'Default Cache',postUrl:config.rb3PostUrl??RB3_ENDPOINT,enabled:!!config.scannerEnabled&&['RB3','BOTH'].includes(config.deliveryMode)};
  const active=config.deliveryMode!=='RB3';
  return module==='ISCOPE'?{apiKey:config.iscopeApiKey,postUrl:config.iscopePostUrl,enabled:active&&config.iscopeEnabled}:{apiKey:config.apiKey,postUrl:config.postUrl,enabled:active&&config.scannerEnabled};
}
/** RB3 scanner contract verified against Ragebot Monster Scanner 1.5 sockets.js. */
export function makeRb3Payload(text,cacheName){
 if(typeof text!=='string'||text.length>MAX_CHARS)throw new Error('Invalid or oversized packet.');
 if(typeof cacheName!=='string'||!cacheName.trim()||cacheName.length>256)throw new Error('Invalid RB3 cache name.');
 return {Data:encodeUtf8(text),CacheName:cacheName.trim(),Type:1,Version:2};
}
export function moduleForUrl(value) {
  try { const u = new URL(value); const h = u.hostname;
    if (u.protocol === 'https:' && SCANNER_HOSTS.some(domain=>h===domain||h.endsWith('.'+domain))) return 'SCANNER';
    if (['https:', 'http:'].includes(u.protocol) && (h === 'iscope.online' || h.endsWith('.iscope.online'))) return 'ISCOPE';
  } catch { /* Invalid or restricted tab URL. */ }
  return null;
}
/** Return active presets and the next local reset boundary (DST aware). */
export function dailyQueue(config, now = new Date()) {
  const [h,m] = config.resetTime.split(':').map(Number);
  const reset = new Date(now); reset.setHours(h,m,0,0);
  const day = new Date(now);
  if (now < reset) day.setDate(day.getDate()-1);
  else reset.setDate(reset.getDate()+1);
  const dayIndex = (day.getDay()+6)%7;
  const queue = config.presets.filter(p => p.enabled!==false && p.days[dayIndex]);
  const dateKey = [day.getFullYear(),day.getMonth()+1,day.getDate()].join('-');
  return {queue, signature: JSON.stringify([dateKey,queue]), resetAt: reset.getTime()};
}
export function queuePlan(config, state = {}, now = Date.now()) {
  const {queue,signature,resetAt} = dailyQueue(config,new Date(now));
  if (!config.presetEnabled || !queue.length) return {wait: Math.max(250,resetAt-now)};
  const same = state.signature === signature;
  const index = same && Number.isInteger(state.index) && state.index>=0 && state.index<queue.length ? state.index : 0;
  const due = same && Number.isFinite(state.nextAt) ? state.nextAt : now;
  if (due>now) return {wait: Math.max(250,Math.min(due,resetAt)-now)};
  return {index, current:queue[index], length:queue.length, signature, resetAt};
}
/** Persist next index and due time together before a navigation destroys the page. */
export function completePlan(plan, state, applied, now = Date.now()) {
  const reload = !!applied && now-(state.lastReload || 0)>=20000;
  return {reload, state:{signature:plan.signature,index:(plan.index+1)%plan.length,nextAt:now+plan.current.interval*1000,lastReload:reload?now:(state.lastReload||0)}};
}
export function encodeUtf8(text) {
  const bytes = new TextEncoder().encode(text); let out='';
  for(let i=0;i<bytes.length;i+=8192) out+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(out);
}
/** Preserve the original RB4 payload contracts. Never log the return value. */
export function makePayload(module, text, key, url) {
  if (typeof text !== 'string' || text.length > MAX_CHARS) throw new Error('Invalid or oversized packet.');
  key=normalizeApiKey(key);
  if(!key) throw new Error('Invalid RB4 API GUID.');
  if (module==='SCANNER') return {Data:encodeUtf8(text),apiKey:key,Type:1,Version:2};
  if (module!=='ISCOPE' || moduleForUrl(url)!=='ISCOPE') throw new Error('Unsupported response origin.');
  let normalized=text; try { const parsed=JSON.parse(text); normalized=typeof parsed==='string'?parsed:JSON.stringify(parsed??''); } catch { /* Preserve non-JSON responses. */ }
  return {Data:encodeUtf8(normalized),ApiKey:key,Type:10,Version:1,Url:url};
}
export function shouldLog(config, level) {
  return LEVELS.indexOf(level)<=LEVELS.indexOf(config.debug ? config.logLevel : 'WARN');
}
