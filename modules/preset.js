/** Event-driven preset rotation. The service worker owns and persists queue state. */
(() => {
  let enabled=false, timer=null, busy=false, generation=0;
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function rpc(kind,fields={}){const r=await chrome.runtime.sendMessage({kind,...fields});if(!r?.success)throw new Error('Preset request failed');return r.value;}
  function schedule(ms){if(timer!==null)clearTimeout(timer);timer=null;if(enabled&&ms!==null)timer=setTimeout(run,Math.max(250,Math.min(ms,2147483647)));}
  function setState(state){const next=!!state?.presetEnabled;generation++;enabled=next;schedule(enabled?(document.readyState==='loading'?10000:1000):null);}
  function clickButton(name){const el=Array.from(document.querySelectorAll('button')).find(b=>b.innerText===name);if(!el)return false;el.dispatchEvent(new MouseEvent('click',{bubbles:true}));return true;}
  function clickPreset(name){const el=Array.from(document.querySelectorAll('[role="menuitem"]')).map(b=>b.querySelector('div')).find(d=>d?.textContent.trim()===name);if(!el)return false;el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));return true;}
  async function apply(name,valid){if(!valid()||!clickButton('Presets list'))return false;await delay(500);if(!valid()||!clickPreset(name))return false;await delay(500);if(!valid()||!clickButton('Apply'))return false;await delay(1000);return true;}
  async function run(){timer=null;if(!enabled)return;if(busy){schedule(1000);return;}busy=true;const version=generation;const valid=()=>enabled&&version===generation; let next=1000;
    try{const plan=await rpc('rb4.presetPlan');if(!valid())return;if(!plan.token){next=plan.wait;return;}
      const applied=await apply(plan.name,valid);
      // Commit before reload. A failed commit leaves the current page intact.
      if(!valid())return;
      const result=await rpc('rb4.presetDone',{token:plan.token,applied});next=result.wait;
      if(result.reload&&valid()){window.location.reload();return;}
    }catch{next=15000;}finally{busy=false;if(valid())schedule(next);else if(enabled&&timer===null)schedule(1000);}
  }
  chrome.runtime.onMessage.addListener(m=>{if(m.kind==='rb4.config')setState(m.state);});
  window.addEventListener('pageshow',e=>{if(e.persisted&&enabled)schedule(1000);});
  rpc('rb4.state').then(s=>{enabled=!!s?.presetEnabled;if(enabled)schedule(10000);}).catch(()=>{});
})();
