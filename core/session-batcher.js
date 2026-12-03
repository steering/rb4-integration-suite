// SPDX-License-Identifier: GPL-3.0-only
/** Coalesce noncritical session updates. flush() is an ordered durability barrier
 * for pauses/configuration transitions; dirty updates arriving during a write survive. */
export function createSessionBatcher(snapshot,{write=value=>chrome.storage.session.set(value),delay=2000,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 const dirty=new Set();let timer=null,serial=Promise.resolve();
 function schedule(key){dirty.add(key);if(timer===null)timer=setTimer(()=>{timer=null;void flush().catch(()=>{});},delay);}
 function flush(){
  if(timer!==null){clearTimer(timer);timer=null;}
  if(!dirty.size)return serial;
  const keys=[...dirty];dirty.clear();const value=snapshot(keys);
  const result=serial.catch(()=>{}).then(()=>write(value));
  serial=result.catch(error=>{for(const key of keys)dirty.add(key);throw error;});
  // Keep rejected barriers observable to callers without unhandled rejections.
  void serial.catch(()=>{});return serial;
 }
 return {schedule,flush};
}
