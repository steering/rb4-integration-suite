import {shouldLog} from './model.js';
/** Session-only bounded diagnostics. Callers supply fixed messages and numeric metadata only. */
export class Diagnostics {
  constructor(getConfig) { this.getConfig=getConfig; this.logs=[]; this.metrics={captured:0,accepted:0,failed:0,dropped:0,switches:0,httpMs:0}; this.timer=null; }
  async restore() { const {rb4Diagnostics:d}=await chrome.storage.session.get('rb4Diagnostics'); if(d){this.logs=(d.logs||[]).slice(-500); this.metrics={...this.metrics,...d.metrics};} }
  log(level,module,event,details={}) {
    if(!shouldLog(this.getConfig(),level)) return;
    // Only explicitly supplied finite numeric or boolean metadata is retained.
    const safe=Object.fromEntries(Object.entries(details).filter(([,v])=>typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v))));
    this.logs.push({time:new Date().toISOString(),level,module,event,details:safe});
    if(this.logs.length>500)this.logs.shift();
    this.schedule();
  }
  count(key,n=1){this.metrics[key]=(this.metrics[key]||0)+n;this.schedule();}
  snapshot(){return {logs:this.logs.slice(),metrics:{...this.metrics}};}
  schedule(){if(this.timer!==null)return;this.timer=setTimeout(()=>{this.timer=null;this.persist().catch(()=>{});},500);}
  persist(){return chrome.storage.session.set({rb4Diagnostics:this.snapshot()});}
  async clear(){this.logs=[];if(this.timer!==null)clearTimeout(this.timer);this.timer=null;await this.persist();}
}
