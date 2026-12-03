import {shouldLog} from './model.js';
/** Session-only bounded diagnostics. Callers supply fixed messages and numeric metadata only. */
export class Diagnostics {
  constructor(getConfig,{onChange}={}) { this.getConfig=getConfig; this.onChange=onChange; this.logs=[]; this.metrics={captured:0,accepted:0,failed:0,dropped:0,switches:0,httpMs:0}; this.timer=null; this.epoch=crypto.randomUUID();this.revision=0; }
  async restore() { const {rb4Diagnostics:d}=await chrome.storage.session.get('rb4Diagnostics'); if(d){this.logs=(d.logs||[]).slice(-500); this.metrics={...this.metrics,...d.metrics};} }
  log(level,module,event,details={}) {
    if(!shouldLog(this.getConfig(),level)) return;
    // Only explicitly supplied finite numeric or boolean metadata is retained.
    const safe=Object.fromEntries(Object.entries(details).filter(([,v])=>typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v))));
    this.logs.push({time:new Date().toISOString(),level,module,event,details:safe});
    if(this.logs.length>500)this.logs.shift();
    this.revision++;
    this.schedule();
  }
  count(key,n=1){this.metrics[key]=(this.metrics[key]||0)+n;this.schedule();}
  get logsRevision(){return this.epoch+':'+this.revision;}
  snapshot({includeLogs=true}={}){return {...(includeLogs?{logs:this.logs.slice()}:{}),logsRevision:this.logsRevision,metrics:{...this.metrics}};}
  schedule(){if(this.onChange){this.onChange();return;}if(this.timer!==null)return;this.timer=setTimeout(()=>{this.timer=null;this.persist().catch(()=>{});},2000);}
  persist(){return chrome.storage.session.set({rb4Diagnostics:this.snapshot()});}
  async clear(){this.logs=[];this.revision++;if(this.timer!==null)clearTimeout(this.timer);this.timer=null;if(this.onChange){this.onChange();return;}await this.persist();}
}
