// SPDX-License-Identifier: GPL-3.0-only
/** Read-only availability checks. Share concurrent probes and bound their rate.
 * An HTTP response establishes reachability, never API-key/cache validity. */
export function createConnectionValidator({request=(...args)=>fetch(...args),now=()=>Date.now()}={}){
 const cache=new Map();
 return async function check(module,endpoint,revision){
  const previous=cache.get(module);
  if(previous?.endpoint===endpoint&&previous.revision===revision){
   if(previous.pending)return previous.pending;
   if(now()-previous.result.checkedAt<30000)return previous.result;
  }
  const entry={endpoint,revision};cache.set(module,entry);
  entry.pending=(async()=>{
   let status=0,state='offline';
   try{
    const response=await Promise.resolve().then(()=>request(endpoint,{method:'GET',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)}));
    status=response.status;state=response.ok||status===405?'online':'needs_attention';
    void response.body?.cancel().catch(()=>{});
   }catch{/* Normal offline state: do not produce log events or delivery counters. */}
   entry.result={state,status,checkedAt:now()};entry.pending=null;return entry.result;
  })();
  return entry.pending;
 };
}
