// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeEndpoint,getHubAddress,getHubPermissionOrigin} from '../core/model.js';
import {requestHubAccess} from '../ui/hub-access.js';
import {GUIDES} from '../ui/help.js';

test('base, legacy and mistyped routes use exactly one ScoutPost on remote HTTP(S) Hubs',()=>{
 for(const base of ['http://192.168.1.50:8088','https://hub.example:8443','http://hub.example','https://[::1]:8443']){
  for(const suffix of ['', '/', '/ScoutPost','/ScoutPost/','/ScuotPost?old=1#fragment']){
   assert.equal(normalizeEndpoint(base+suffix),base+'/ScoutPost');
   assert.equal(getHubAddress(base+suffix),base);
  }
 }
});
test('optional permission targets only the selected scheme and host, across ports',()=>{
 assert.equal(getHubPermissionOrigin('https://hub.example:8443/ScoutPost'),'https://hub.example/*');
 assert.equal(getHubPermissionOrigin('http://192.168.1.50:8088'),'http://192.168.1.50/*');
});
test('permission request starts synchronously in the user gesture and rejects denial',async()=>{
 const calls=[];
 const api={permissions:{request:args=>{calls.push(args);return Promise.resolve(true);}}};
 const pending=requestHubAccess(api,'https://hub.example:8443');
 assert.deepEqual(calls,[{origins:['https://hub.example/*']}]);
 assert.equal(await pending,true);
 await assert.rejects(requestHubAccess({permissions:{request:async()=>false}},'http://hub.example'),/not granted.*not saved/);
 await assert.rejects(requestHubAccess(api,'file:///data'),/HTTP/);
 assert.equal(calls.length,1);
});
test('English guide explains cache lookup, key changes and third-party corporate attribution',()=>{
 const text=JSON.stringify(GUIDES.en);
 for(const term of ['Refresh','unknown','ignored','Rage Systems Limited','another reachable computer'])assert.ok(text.includes(term),term);
});
test('both connection hosts are requested together in one gesture, deduplicating shared hosts',async()=>{
 const calls=[];const api={permissions:{request:args=>{calls.push(args);return Promise.resolve(true);}}};
 const pending=requestHubAccess(api,['https://scout.example:8443','https://scope.example','https://scout.example:80']);
 assert.deepEqual(calls,[{origins:['https://scout.example/*','https://scope.example/*']}]);assert.equal(await pending,true);
});
