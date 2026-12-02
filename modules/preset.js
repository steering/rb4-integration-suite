/** Event-driven preset rotation. The service worker owns and persists queue state. */
(() => {
  let enabled=false, timer=null, busy=false, generation=0,stopped=false;
  function stop(){if(stopped)return;stopped=true;enabled=false;generation++;if(timer!==null)clearTimeout(timer);timer=null;window.removeEventListener('pageshow',onPageShow);try{chrome.runtime.onMessage.removeListener(onConfig);}catch{/* Context already gone. */}}
  function alive(){if(stopped)return false;try{if(chrome.runtime.id)return true;}catch{/* Context already gone. */}stop();return false;}
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function rpc(kind,fields={}){if(!alive())throw new Error('Preset context stopped');try{const r=await chrome.runtime.sendMessage({kind,...fields});if(!r?.success)throw new Error('Preset request failed');return r.value;}catch(error){if(/extension context invalidated/i.test(String(error?.message))||!alive())stop();throw error;}}
  function schedule(ms){if(timer!==null)clearTimeout(timer);timer=null;if(enabled&&ms!==null)timer=setTimeout(run,Math.max(250,Math.min(ms,2147483647)));}
  function setState(state){if(!alive())return;const next=!!state?.presetEnabled;generation++;enabled=next;schedule(enabled?(document.readyState==='loading'?10000:1000):null);}
  function clickButton(name){const el=Array.from(document.querySelectorAll('button')).find(b=>b.innerText===name);if(!el)return false;el.dispatchEvent(new MouseEvent('click',{bubbles:true}));return true;}
  function clickPreset(name){const el=Array.from(document.querySelectorAll('[role="menuitem"]')).map(b=>b.querySelector('div')).find(d=>d?.textContent.trim()===name);if(!el)return false;el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));return true;}
  async function apply(name,valid){if(!valid()||!clickButton('Presets list'))return false;await delay(500);if(!valid()||!clickPreset(name))return false;await delay(500);if(!valid()||!clickButton('Apply'))return false;await delay(1000);return true;}
  async function run(){timer=null;if(!alive()||!enabled)return;if(busy){schedule(1000);return;}busy=true;const version=generation;const valid=()=>alive()&&enabled&&version===generation; let next=1000;
    try{const plan=await rpc('rb4.presetPlan');if(!valid())return;if(!plan.token){next=plan.wait;return;}
      const applied=await apply(plan.name,valid);
      // Commit before reload. A failed commit leaves the current page intact.
      if(!valid())return;
      const result=await rpc('rb4.presetDone',{token:plan.token,applied});next=result.wait;
      if(result.reload&&valid()){window.location.reload();return;}
    }catch{next=15000;}finally{busy=false;if(valid())schedule(next);else if(enabled&&timer===null)schedule(1000);}
  }
  function onConfig(m){if(m.kind==='rb4.config')setState(m.state);}
  function onPageShow(e){if(alive()&&e.persisted&&enabled)schedule(1000);}
  try{if(!alive())return;chrome.runtime.onMessage.addListener(onConfig);}catch{stop();return;}
  window.addEventListener('pageshow',onPageShow);
  rpc('rb4.state').then(s=>{if(!alive())return;enabled=!!s?.presetEnabled;if(enabled)schedule(10000);}).catch(()=>{});
})();
