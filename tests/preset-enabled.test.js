import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeConfig,dailyQueue,queuePlan,completePlan} from '../core/model.js';
const days=Array(7).fill(true);
test('legacy preset migration preserves settings and connections and enables existing entries',()=>{
 const old={presetEnabled:true,apiKey:'',postUrl:'http://localhost:81',resetTime:'04:00',presets:[{name:'Barbs',interval:20,days}]};
 const c=normalizeConfig(old);assert.deepEqual(c.presets,[{...old.presets[0],enabled:true}]);assert.equal(c.postUrl,'http://localhost:81/ScoutPost');assert.equal(c.resetTime,'04:00');assert.deepEqual(normalizeConfig(c),c);
});
test('disabled presets retain days and settings, skip scheduling and can be restored',()=>{
 const c=normalizeConfig({presetEnabled:true,presets:[{name:'A',interval:20,days,enabled:false},{name:'B',interval:30,days}]});
 const now=new Date(2026,11,17,12).getTime();const plan=queuePlan(c,{},now);assert.equal(plan.current.name,'B');assert.equal(plan.length,1);assert.equal(completePlan(plan,{},true,now).reload,true);
 assert.equal(normalizeConfig(c).presets[0].enabled,false);c.presets[0].enabled=true;assert.deepEqual(dailyQueue(c,new Date(now)).queue.map(p=>p.name),['A','B']);
 c.presets.forEach(p=>p.enabled=false);assert.ok(queuePlan(c,{},now).wait>0);
});
test('enabled presets still honor selected days and saved order',()=>{
 const c=normalizeConfig({presets:[{name:'B',interval:20,days},{name:'A',interval:20,days:Array(7).fill(false)}]});assert.deepEqual(dailyQueue(c).queue.map(p=>p.name),['B']);
});
