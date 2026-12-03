/** Isolated-world bridge; never expose credentials or arbitrary destination URLs. */
(() => {
  const module=['iscout.club','i5c0ut.club'].some(h=>location.hostname===h||location.hostname.endsWith('.'+h))?'SCANNER':'ISCOPE';
  let enabled=false,inFlight=0,lastDrop=0,stopped=false;
  function stop(){if(stopped)return;stopped=true;enabled=false;sync();window.removeEventListener('message',onPageMessage);try{chrome.runtime.onMessage.removeListener(onConfig);}catch{/* Context already gone. */}}
  function alive(){if(stopped)return false;try{if(chrome.runtime.id)return true;}catch{/* Context already gone. */}stop();return false;}
  async function send(message){if(!alive())return;try{return await chrome.runtime.sendMessage(message);}catch(error){if(/extension context invalidated/i.test(String(error?.message))||!alive())stop();}}
  function sync(){try{window.postMessage({source:'RB4_SUITE_CONTROL_12',enabled},location.origin);}catch{/* Page may already be unloading. */}}
  function setState(s){if(!alive())return;const flag=module==='SCANNER'?'scannerCaptureEnabled':'iscopeCaptureEnabled',legacy=module==='SCANNER'?'scannerEnabled':'iscopeEnabled';enabled=!!(s?.[flag]??s?.[legacy]);sync();}
  function drop(){if(Date.now()-lastDrop<1000)return;lastDrop=Date.now();void send({kind:'rb4.hookDrop'});}
  function onPageMessage(e){
    if(e.source!==window||e.origin!==location.origin)return;
    if(!alive())return;
    const m=e.data;if(m?.source==='RB4_SUITE_READY_12'){sync();return;}
    if(!enabled||m?.source!=='RB4_SUITE_CAPTURE_12'||m.module!==module)return;
    if(m.drop||typeof m.body!=='string'||m.body.length>2_000_000||inFlight>=16){drop();return;}
    inFlight++;
    send({kind:'rb4.capture',module,body:m.body,url:m.url,status:m.status}).finally(()=>inFlight--);
  }
  function onConfig(m){if(m.kind==='rb4.config')setState(m.state);}
  window.addEventListener('message',onPageMessage);
  try{if(!alive())return;chrome.runtime.onMessage.addListener(onConfig);}catch{stop();return;}
  send({kind:'rb4.state'}).then(r=>{if(r)setState(r.value);});
})();
