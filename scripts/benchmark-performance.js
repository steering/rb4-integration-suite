// SPDX-License-Identifier: GPL-3.0-only
// Synthetic, local-only comparison. Requires a source Git checkout containing 1.4.2.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {execFileSync} from 'node:child_process';import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),base='59b2a65d1ee1443774b1e2238598ad1ec7397ec6';
const dir=path.join(root,'test-results','performance-'+Date.now());fs.mkdirSync(path.join(dir,'core'),{recursive:true});
for(const file of ['service-worker.js','core/model.js','core/diagnostics.js','core/transport.js','core/window.js','core/connection-health.js'])fs.writeFileSync(path.join(dir,file),execFileSync('git',['show',base+':'+file],{cwd:root}));
fs.writeFileSync(path.join(dir,'package.json'),'{"type":"module"}');
function area(){const data={};let writes=0;return {data,get writes(){return writes;},reset(){writes=0;},async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in data).map(k=>[k,structuredClone(data[k])]));},async set(value){writes++;Object.assign(data,structuredClone(value));},async remove(k){delete data[k];},async setAccessLevel(){}};}
async function run(file,optimized){
 const local=area(),session=area();let receive,posts=0;
 globalThis.chrome={storage:{local,session},action:{onClicked:{addListener(){}}},runtime:{getURL:p=>'chrome-extension://bench/'+p,onMessage:{addListener:fn=>receive=fn}},tabs:{async query(){return [];},async sendMessage(){},onRemoved:{addListener(){}}}};
 globalThis.fetch=async()=>{posts++;return new Response('{"success":true}');};await import(pathToFileURL(file).href);
 const send=(kind,fields={},sender={url:'chrome-extension://bench/ui/index.html'})=>new Promise(resolve=>receive({kind,...fields},sender,resolve));
 const config=(await send('rb4.get')).value.config;
 await send('rb4.save',{config:{...config,apiKey:'11111111-2222-3333-4444-555555555555',iscopeApiKey:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',scannerEnabled:true,iscopeEnabled:true,debug:true,logLevel:'TRACE'}});
 await send('rb4.clear');session.reset();
 const idle=async()=>{for(let i=0;i<100;i++){const s=(await send('rb4.get')).value;if(!s.active)return s;await new Promise(r=>setTimeout(r,1));}throw Error('Did not drain');};
 const start=performance.now();
 for(let batch=0;batch<20;batch++){
  for(let i=0;i<20;i++){const module=i%2?'ISCOPE':'SCANNER',url=module==='SCANNER'?'https://iscout.club/':'https://iscope.online/';await send('rb4.capture',{module,body:'SYNTHETIC_'+i+'x'.repeat(256),url:url+'api',status:200},{frameId:0,tab:{id:module==='SCANNER'?1:2},url});}
  await idle();
 }
 const processingMs=performance.now()-start,state=await idle();assert.equal(posts,400);assert.equal(state.metrics.accepted,400);assert.equal(state.metrics.dropped,0);
 await new Promise(r=>setTimeout(r,2200));const sessionWrites=session.writes;
 let bytes=0,revision=null;
 for(let i=0;i<100;i++){const reply=(await send(optimized?'rb4.status':'rb4.get',{configRevision:revision,includeLogs:false})).value;revision=reply.configRevision;bytes+=Buffer.byteLength(JSON.stringify(reply));}
 const report={packets:posts,accepted:state.metrics.accepted,dropped:state.metrics.dropped,sessionWrites,statusReplyBytesFor100Polls:bytes,syntheticProcessingMs:Math.round(processingMs)};
 await send('rb4.clear');await new Promise(r=>setTimeout(r,20));return report;
}
const before=await run(path.join(dir,'service-worker.js'),false),after=await run(path.join(root,'service-worker.js'),true);
assert.ok(after.sessionWrites<before.sessionWrites);assert.ok(after.statusReplyBytesFor100Polls<before.statusReplyBytesFor100Polls);
const report={baseline:'1.4.2',candidate:'1.5.0',before,after,limits:'Synthetic successful HTTP replies, TRACE enabled with up to 500 retained events, 400 packets with bounded batches and 100 status requests outside Diagnostics. Not a browser CPU/RAM or live RB4 benchmark. Final successful metadata may lag storage by up to two seconds; critical state is flushed immediately.'};
fs.writeFileSync(path.join(root,'test-results','performance-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
