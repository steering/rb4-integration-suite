/** Main-world hook. Only string WebSocket messages; credentials stay in the worker. */
(() => {
  if (window.__rb4SuiteScanner) return;
  window.__rb4SuiteScanner=true;
  let enabled=false;
  const source='RB4_SUITE_CAPTURE_12', control='RB4_SUITE_CONTROL_12';
  window.addEventListener('message',e=>{if(e.source===window&&e.origin===location.origin&&e.data?.source===control)enabled=!!e.data.enabled;});
  const desc=Object.getOwnPropertyDescriptor(MessageEvent.prototype,'data');
  if(!desc?.get||!desc.configurable)return;
  const get=desc.get;
  const seen=new WeakSet();
  Object.defineProperty(MessageEvent.prototype,'data',{...desc,get(){
    const body=get.call(this);
    // Preserve native getter semantics and avoid duplicate reads of one event.
    if(enabled&&this.currentTarget instanceof WebSocket&&typeof body==='string'&&!seen.has(this)){
      seen.add(this);
      try{
        if(body.length<=2_000_000)window.postMessage({source,module:'SCANNER',body},location.origin);
        else window.postMessage({source,module:'SCANNER',drop:true},location.origin);
      }catch{/* Bridge failure must not break the site's native message handler. */}
    }
    return body;
  }});
  window.postMessage({source:'RB4_SUITE_READY_12'},location.origin);
})();
