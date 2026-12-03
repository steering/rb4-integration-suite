// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {createWindowLauncher} from '../core/window.js';
function fixture(initial=[]){
  const calls={queries:0,created:[],focused:[],tabs:[]};
  const api={runtime:{getURL:p=>'chrome-extension://ours/'+p},windows:{async getAll(){calls.queries++;return initial;},async create(options){calls.created.push(options);return {id:7,...options};},async update(id,options){calls.focused.push({id,...options});}},tabs:{async create(options){calls.created.push(options);return{id:8};},async update(id,options){calls.tabs.push({id,...options});}}};
  return {calls,open:createWindowLauncher(api)};
}
test('toolbar action opens a normal standalone window with resizable bounds',async()=>{
  const f=fixture();await f.open();assert.equal(f.calls.created.length,1);const o=f.calls.created[0];assert.equal(o.type,'popup');assert.equal(o.state,'normal');assert.equal(o.url,'chrome-extension://ours/ui/index.html?window=1');assert.equal(o.width,1000);assert.equal(o.height,760);
});
test('another click focuses the existing Suite window and keeps its resized state',async()=>{
  const f=fixture([{id:9,state:'normal',tabs:[{id:10,url:'chrome-extension://ours/ui/index.html?window=1#connection'}]}]);await f.open();assert.equal(f.calls.created.length,0);assert.deepEqual(f.calls.focused,[{id:9,focused:true}]);assert.deepEqual(f.calls.tabs,[{id:10,active:true}]);
});
test('a minimized Suite is restored and unrelated extension windows are ignored',async()=>{
  const f=fixture([{id:1,state:'normal',tabs:[{id:2,url:'chrome-extension://other/ui/index.html'}]},{id:3,state:'minimized',tabs:[{id:4,url:'chrome-extension://ours/ui/index.html'}]}]);await f.open();assert.deepEqual(f.calls.focused,[{id:3,focused:true,state:'normal'}]);
});
test('rapid repeated clicks share a single window-creation operation',async()=>{
  const f=fixture();await Promise.all([f.open(),f.open(),f.open()]);assert.equal(f.calls.created.length,1);assert.equal(f.calls.queries,1);
});

test('explicit new tab uses the shared UI and rapid opens still create once',async()=>{
 const f=fixture();await Promise.all([f.open('tab'),f.open('tab')]);assert.equal(f.calls.created.length,1);assert.equal(f.calls.created[0].url,'chrome-extension://ours/ui/index.html?tab=1');
});
