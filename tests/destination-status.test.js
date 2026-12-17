import test from 'node:test';import assert from 'node:assert/strict';
import {destinationStatus} from '../ui/destination-status.js';
const config={deliveryMode:'BOTH',scannerEnabled:true,iscopeEnabled:true,rb3CacheName:'Default Cache',apiKey:'key',iscopeApiKey:'key'};
test('Dashboard separates saved selection, monitor enable and credential readiness from connectivity',()=>{
 assert.equal(destinationStatus({...config,deliveryMode:'RB4'},'SCANNER_RB3'),'Not selected');
 assert.equal(destinationStatus({...config,deliveryMode:'RB3'},'ISCOPE'),'Not selected');
 assert.equal(destinationStatus({...config,scannerEnabled:false},'SCANNER_RB3'),'Monitor disabled');
 assert.equal(destinationStatus({...config,apiKey:''},'SCANNER'),'API key missing');
 assert.equal(destinationStatus(config,'SCANNER_RB3'),'Not checked · waiting for data');
});
test('Dashboard represents each connection independently and never calls HTTP acceptance cache insertion',()=>{
 assert.equal(destinationStatus(config,'SCANNER_RB3',{health:{state:'offline'}}),'No connection');
 assert.equal(destinationStatus(config,'SCANNER',{health:{state:'online'}}),'Hub responding · waiting for data');
 assert.equal(destinationStatus(config,'ISCOPE',{pause:{code:'server_error'},health:{state:'online'}}),'Delivery paused');
 assert.equal(destinationStatus(config,'SCANNER',{lastPost:{accepted:true}}),'HTTP accepted · cache unverified');
 assert.equal(destinationStatus(config,'SCANNER',{health:{unavailable:true}}),'Connection check unavailable');
});
