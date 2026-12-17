// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {CATALOGS,LANGUAGE_NAMES} from '../ui/translations.js';
import {translate,readLanguage,saveLanguage,language} from '../ui/i18n.js';
import {GUIDES} from '../ui/help.js';
test('all twelve offline catalogues have matching keys and interpolation parameters',()=>{
 assert.equal(Object.keys(LANGUAGE_NAMES).length,12);const keys=Object.keys(CATALOGS.en).sort();
 for(const code of Object.keys(LANGUAGE_NAMES)){
  assert.deepEqual(Object.keys(CATALOGS[code]).sort(),keys,code);
  for(const key of keys){assert.ok(CATALOGS[code][key].trim(),code+key);assert.deepEqual((CATALOGS[code][key].match(/\{\d+\}/g)||[]).sort(),(key.match(/\{\d+\}/g)||[]).sort(),code+key);}
  assert.equal(GUIDES[code].length,8);assert.ok(GUIDES[code].every(step=>step.title&&step.items.every(Boolean)&&step.button));
 }
});
test('English is canonical, Portuguese and RTL strings interpolate without translating user names',()=>{
 assert.equal(translate('Accepted: 3 · Failed: 0','pt-BR'),'Aceitos: 3 · Falhas: 0');
 assert.equal(translate('Enable Save settings','pt-BR'),'Habilitar Save settings');
 assert.equal(translate('Hub responding · waiting for data','en'),'Hub responding · waiting for data');
 assert.notEqual(translate('No connection','ar'),'No connection');assert.equal(translate('User preset X','ja'),'User preset X');
});
test('static UI text is covered and the product uses no select dropdowns',()=>{
 const html=fs.readFileSync(new URL('../ui/index.html',import.meta.url),'utf8');assert.ok(!/<select\b/i.test(html));
 const proper=/^(RB4 Integration Suite.*|v\d.*|Steering.*|PresetClicker|iScout Monitor|iScope Monitor|RB[34]|RB3 \+ RB4|RB[34] · i(?:Scout|Scope)|iScout →.*|iScope →.*|ERROR|WARN|INFO|DEBUG|TRACE|CORE|PRESET|SCANNER|ISCOPE)$/;
 const names=new Set(Object.values(LANGUAGE_NAMES));
 for(const [,raw] of html.matchAll(/>([^<>]+)</g)){const text=raw.trim();if(!/[A-Za-z]/.test(text)||proper.test(text)||names.has(text))continue;assert.notEqual(translate(text,'pt-BR'),text,'Untranslated static text: '+text);}
});
test('language preference is independent from integration settings and defaults to English',async()=>{
 const integration={apiKey:'SYNTHETIC_UNCHANGED',presets:[{name:'Save settings'}]};const data={rb4Config:integration};
 globalThis.chrome={storage:{local:{async get(key){return {[key]:data[key]};},async set(value){Object.assign(data,value);}}}};
 globalThis.document={documentElement:{},body:{nodeType:1,closest:()=>null,hasAttribute:()=>false,childNodes:[]},querySelectorAll:()=>[]};
 globalThis.MutationObserver=class{observe(){}disconnect(){}};
 assert.equal(await readLanguage(),'en');await saveLanguage('ar');assert.equal(document.documentElement.dir,'rtl');assert.equal(language,'ar');assert.equal(data.rb4UiLanguage,'ar');assert.equal(data.rb4Config,integration);
 await saveLanguage('en');assert.equal(document.documentElement.dir,'ltr');assert.equal(language,'en');data.rb4UiLanguage='unsupported';assert.equal(await readLanguage(),'en');
});
