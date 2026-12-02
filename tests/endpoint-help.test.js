// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeEndpoint,normalizeConfig,DEFAULTS} from '../core/model.js';import {GUIDES,renderHowTo} from '../ui/help.js';
test('custom local ports remain configurable, including HTTP default and high ports',()=>{
  for(const port of [1,80,81,7211,8080,65535]){
    const expected='http://localhost'+(port===80?'':':'+port)+'/ScoutPost';assert.equal(normalizeEndpoint('http://localhost:'+port+'/ScoutPost'),expected);
    assert.equal(normalizeConfig({...DEFAULTS,postUrl:expected}).postUrl,expected);
  }
  assert.equal(normalizeEndpoint('http://127.0.0.1:8081/'),'http://127.0.0.1:8081/ScoutPost');
});
test('invalid ports, redirects to remote hosts and URL credentials cannot become delivery targets',()=>{
  for(const url of ['http://localhost:0/','http://localhost:65536/','http://localhost:-1/','http://localhost:abc/','http://example.com:81/','http://localhost.example.com/','http://user:password@localhost:81/','https://localhost:81/','file:///ScoutPost'])assert.throws(()=>normalizeEndpoint(url));
});
test('both guides explain the real RB4-generated GUID, cache association, configurable port and support boundary',()=>{
  for(const language of ['en','pt-BR']){const text=JSON.stringify(GUIDES[language]);for(const term of ['Settings','Integrations','New Account','API Key','Caches','Default Cache','Save settings','Run diagnostics','ScoutPost','Steering'])assert.ok(text.includes(term),language+': '+term);assert.equal(GUIDES[language].length,8);}
});
test('guide rendering uses text nodes, provides navigation and supports both languages',()=>{
  class Element{constructor(tag){this.tag=tag;this.children=[];this.events={};}append(...items){this.children.push(...items);}replaceChildren(...items){this.children=items;}addEventListener(event,fn){this.events[event]=fn;}}
  const doc={createElement:tag=>new Element(tag)},container=new Element('div');container.ownerDocument=doc;const destinations=[];
  renderHowTo(container,'pt-BR',p=>destinations.push(p));assert.equal(container.lang,'pt-BR');assert.equal(container.children.length,8);const button=container.children[2].children.find(c=>c.tag==='button');button.events.click();assert.deepEqual(destinations,['connection']);
  renderHowTo(container,'en',()=>{});assert.equal(container.lang,'en');assert.equal(container.children[1].children.find(c=>c.tag==='h2').textContent,'Create the RB4 integration and obtain its API Key');
});
