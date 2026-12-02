/** Main-world Fetch/XHR hooks. Capture textual same-site responses only. */
(() => {
  if(window.__rb4SuiteIscope)return;
  window.__rb4SuiteIscope=true;
  let enabled=false,activeReaders=0;
  const source='RB4_SUITE_CAPTURE_12';
  window.addEventListener('message',e=>{if(e.source===window&&e.origin===location.origin&&e.data?.source==='RB4_SUITE_CONTROL_12')enabled=!!e.data.enabled;});
  const textual=m=>/text|json|xml|javascript/i.test(m||'');
  function eligible(url,status){try{const u=new URL(url,location.href);return enabled&&status>=200&&status<300&&['http:','https:'].includes(u.protocol)&&(u.hostname==='iscope.online'||u.hostname.endsWith('.iscope.online'));}catch{return false;}}
  function publish(url,status,body){if(!eligible(url,status))return;if(body.length>2_000_000){window.postMessage({source,module:'ISCOPE',drop:true},location.origin);return;}window.postMessage({source,module:'ISCOPE',url,status,body},location.origin);}
  async function readClone(clone){
    // Bound the clone reader and do not delay the site's original fetch response.
    const reader=clone.body?.getReader();if(!reader)return '';
    const decoder=new TextDecoder();let text='',bytes=0;
    try{while(true){const {done,value}=await reader.read();if(done)return text+decoder.decode();bytes+=value.byteLength;if(bytes>4_000_000){void reader.cancel().catch(()=>{});return null;}text+=decoder.decode(value,{stream:true});if(text.length>2_000_000){void reader.cancel().catch(()=>{});return null;}}}finally{reader.releaseLock();}
  }
  const originalFetch=window.fetch;
  window.fetch=function(...args){return originalFetch.apply(this,args).then(response=>{
    if(eligible(response.url,response.status)&&textual(response.headers.get('content-type'))){
      if(activeReaders>=4){window.postMessage({source,module:'ISCOPE',drop:true},location.origin);return response;}
      try{const clone=response.clone();activeReaders++;void readClone(clone).then(body=>{if(body===null){window.postMessage({source,module:'ISCOPE',drop:true},location.origin);}else publish(response.url,response.status,body);}).catch(()=>{}).finally(()=>activeReaders--);}catch{/* Never break page requests. */}
    }return response;
  });};
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(...args){
    if(enabled)this.addEventListener('loadend',()=>{try{if(eligible(this.responseURL,this.status)&&textual(this.getResponseHeader('content-type'))&&(!this.responseType||this.responseType==='text'))publish(this.responseURL,this.status,this.responseText||'');}catch{/* Preserve native XHR behavior. */}},{once:true});
    return send.apply(this,args);
  };
  window.postMessage({source:'RB4_SUITE_READY_12'},location.origin);
})();
