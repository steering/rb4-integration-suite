/** Isolated-world bridge; never expose credentials or arbitrary destination URLs. */
(() => {
  const module=['iscout.club','i5c0ut.club'].some(h=>location.hostname===h||location.hostname.endsWith('.'+h))?'SCANNER':'ISCOPE';
  let enabled=false,inFlight=0,lastDrop=0;
  function sync(){window.postMessage({source:'RB4_SUITE_CONTROL_12',enabled},location.origin);}
  function setState(s){enabled=!!s?.[module==='SCANNER'?'scannerEnabled':'iscopeEnabled'];sync();}
  function drop(){if(Date.now()-lastDrop<1000)return;lastDrop=Date.now();chrome.runtime.sendMessage({kind:'rb4.hookDrop'}).catch(()=>{});}
  window.addEventListener('message',e=>{
    if(e.source!==window||e.origin!==location.origin)return;
    const m=e.data;if(m?.source==='RB4_SUITE_READY_12'){sync();return;}
    if(!enabled||m?.source!=='RB4_SUITE_CAPTURE_12'||m.module!==module)return;
    if(m.drop||typeof m.body!=='string'||m.body.length>2_000_000||inFlight>=16){drop();return;}
    inFlight++;
    chrome.runtime.sendMessage({kind:'rb4.capture',module,body:m.body,url:m.url,status:m.status}).catch(()=>{}).finally(()=>inFlight--);
  });
  chrome.runtime.onMessage.addListener(m=>{if(m.kind==='rb4.config')setState(m.state);});
  chrome.runtime.sendMessage({kind:'rb4.state'}).then(r=>setState(r?.value)).catch(()=>{});
})();
