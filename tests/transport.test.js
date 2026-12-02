import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeApiKey,normalizeConfig,DEFAULTS,moduleForUrl,makePayload} from '../core/model.js';
import {confirmReply,routeFromGet,MAX_REPLY_BYTES,failureCode} from '../core/transport.js';
const key='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
test('GUID normalization handles .NET D, N, B and P forms',()=>{
  for(const value of [key,key.toUpperCase(),' {'+key+'} ','('+key+')',key.replaceAll('-','')])assert.equal(normalizeApiKey(value),key);
  for(const value of ['',null,'cache-name','00000000-0000-0000-0000-000000000000',key+','+key,'{'+key+')',key+'\nEXTRA'])assert.equal(normalizeApiKey(value),null);
  assert.throws(()=>normalizeConfig({...DEFAULTS,apiKey:'cache-name',scannerEnabled:true}));
  assert.throws(()=>makePayload('SCANNER','data','cache-name'));
});
test('non-canonical GUID is saved and sent canonically; payload contracts remain exact',()=>{
  const c=normalizeConfig({...DEFAULTS,apiKey:'{'+key.toUpperCase()+'}',scannerEnabled:true});assert.equal(c.apiKey,key);
  const a=makePayload('SCANNER','a\u00e7\u00e3o \ud83c\udf19',c.apiKey);
  assert.deepEqual(Object.keys(a),['Data','apiKey','Type','Version']);assert.equal(Buffer.from(a.Data,'base64').toString(),'a\u00e7\u00e3o \ud83c\udf19');
  const b=makePayload('ISCOPE','"a\\u00e7\\u00e3o"',c.apiKey,'https://iscope.online/api');
  assert.deepEqual(Object.keys(b),['Data','ApiKey','Type','Version','Url']);assert.equal(Buffer.from(b.Data,'base64').toString(),'a\u00e7\u00e3o');
});
test('both scanner domain names match without lookalike suffixes',()=>{
  for(const host of ['iscout.club','a.iscout.club','i5c0ut.club','www.i5c0ut.club'])assert.equal(moduleForUrl('https://'+host+'/'),'SCANNER');
  for(const host of ['i5c0ut.club.evil','noti5c0ut.club','iscout.club.evil'])assert.equal(moduleForUrl('https://'+host+'/'),null);
});
for(const [status,code] of [[400,'http_error'],[401,'access_denied'],[403,'access_denied'],[404,'route_missing'],[429,'http_error'],[500,'server_error'],[503,'server_error']]){
  test(`HTTP ${status} cannot be accepted even with success:true`,async()=>{
    await assert.rejects(confirmReply(new Response('{"success":true}',{status})),e=>e.code===code);
  });
}
test('only explicit application success is accepted; empty and HTML replies are unconfirmed',async()=>{
  assert.equal(await confirmReply(new Response('{"success":true}')),true);
  for(const body of ['','<html>Welcome to RageBot Hub</html>','{}','true','{"Success":true}'])await assert.rejects(confirmReply(new Response(body)),e=>e.code==='unconfirmed');
  await assert.rejects(confirmReply(new Response('{"success":false}')),e=>e.code==='rb4_rejected');
  await assert.rejects(confirmReply(new Response('{"success":true,"error":"redacted"}')),e=>e.code==='unconfirmed');
});
test('cache exceptions in HTTP 200 are failures without leaking server response text',async()=>{
  for(const body of ['{"success":false,"error":"Object reference not set to an instance of an object. PRIVATE_KEY"}','{"success":true,"error":"SiteHandler.GetCache"}','System.NullReferenceException PRIVATE_DATA']){
    await assert.rejects(confirmReply(new Response(body)),e=>e.code==='cache_error'&&!e.message.includes('PRIVATE'));
  }
});
test('reply bounds cover both declared length and a streaming response',async()=>{
  await assert.rejects(confirmReply(new Response('x',{headers:{'content-length':String(MAX_REPLY_BYTES+1)}})),e=>e.code==='reply_too_large');
  await assert.rejects(confirmReply(new Response('x'.repeat(MAX_REPLY_BYTES+1))),e=>e.code==='reply_too_large');
});
test('GET probe needs 405 plus Allow POST; generic HTTP 200 does not prove the POST route',()=>{
  assert.equal(routeFromGet(new Response(null,{status:405,headers:{Allow:'GET, POST'}})),true);
  for(const r of [new Response('Welcome'),new Response(null,{status:405}),new Response(null,{status:405,headers:{Allow:'GET'}})])assert.equal(routeFromGet(r),false);
  assert.equal(failureCode(new DOMException('private','TimeoutError')),'timeout');assert.equal(failureCode(new TypeError('private')),'network_error');
});
