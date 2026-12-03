// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {saveAndConfirm} from '../ui/save-settings.js';
import {normalizeConfig} from '../core/model.js';
const requested=normalizeConfig({apiKey:'11111111-2222-3333-4444-555555555555',postUrl:'http://localhost:8181',iscopeApiKey:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',iscopePostUrl:'https://scope.example:8443'});
test('save confirms the current worker acknowledgment',async()=>{
 const calls=[];const saved=await saveAndConfirm(async(kind)=>{calls.push(kind);return {ok:true,config:requested};},requested);
 assert.deepEqual(saved,requested);assert.deepEqual(calls,['rb4.save']);
});
test('legacy ok-only save is confirmed by reading back both connections',async()=>{
 const calls=[];const saved=await saveAndConfirm(async(kind)=>{calls.push(kind);return kind==='rb4.save'?{ok:true}:{config:requested};},requested);
 assert.deepEqual(saved,requested);assert.deepEqual(calls,['rb4.save','rb4.get']);
});
test('a legacy worker dropping independent fields must not report successful save',async()=>{
 const legacy={...requested};delete legacy.iscopeApiKey;delete legacy.iscopePostUrl;
 await assert.rejects(saveAndConfirm(async kind=>kind==='rb4.save'?{ok:true}:{config:legacy},requested),e=>!e.message.includes(requested.apiKey)&&/input has been kept/.test(e.message));
});
test('storage failure is propagated without attempting a readback',async()=>{
 const calls=[];await assert.rejects(saveAndConfirm(async kind=>{calls.push(kind);throw new Error('Storage failed');},requested),/Storage failed/);assert.deepEqual(calls,['rb4.save']);
});
