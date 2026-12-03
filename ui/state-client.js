// SPDX-License-Identifier: GPL-3.0-only
/** Fetch small status replies, requesting configuration/logs only when changed.
 * Keep the 1.4.x full-state protocol available for older running workers. */
export function createStateClient(rpc){
 let config,configRevision=null,logs=[],logsRevision=null,legacy=false;
 return {async read({includeLogs=false}={}){
  let result;
  if(!legacy){
   try{result=await rpc('rb4.status',{configRevision,includeLogs,logsRevision});}
   catch(error){if(!/unknown command/i.test(error.message))throw error;legacy=true;}
  }
  if(legacy)result=await rpc('rb4.get');
  if(result.config){config=result.config;configRevision=result.configRevision??null;}
  if(!config)throw new Error('Settings unavailable. Please reload the extension.');
  if(Array.isArray(result.logs)){logs=result.logs;logsRevision=result.logsRevision??null;}
  return {...result,config,logs,logsRevision};
 }};
}
