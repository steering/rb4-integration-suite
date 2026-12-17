// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering. UI-only preference; never changes transport data.
import {CATALOGS,LANGUAGE_NAMES} from './translations.js';
import './guide-translations.js';
export {LANGUAGE_NAMES};
export let language='en';
const templates=Object.keys(CATALOGS.en).filter(key=>key.includes('{')).sort((a,b)=>b.length-a.length).map(key=>({key,re:new RegExp('^'+key.split(/(\{\d+\})/).map(part=>/^\{\d+\}$/.test(part)?'(.*?)':part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$')}));
export function translate(source,locale=language){
 if(typeof source!=='string'||locale==='en')return source;
 const catalogue=CATALOGS[locale]||CATALOGS.en;
 if(catalogue[source])return catalogue[source];
 const lower=source.toLowerCase(),caseKey=Object.keys(CATALOGS.en).find(key=>key.toLowerCase()===lower);
 if(caseKey)return source===source.toUpperCase()?catalogue[caseKey].toLocaleUpperCase(locale):catalogue[caseKey];
 for(const template of templates){const match=source.match(template.re);if(match)return catalogue[template.key].replace(/\{(\d+)\}/g,(_,i)=>template.key==='Enable {0}'?match[Number(i)+1]:translate(match[Number(i)+1],locale));}
 for(const separator of [' · ', ', ']){if(source.includes(separator))return source.split(separator).map(part=>translate(part,locale)).join(separator);}
 return source;
}
const originals=new WeakMap(),attributes=new WeakMap();let observer;
function excluded(element){return !element||element.closest('script,style,textarea,[data-language],#howToContent,#logs,[data-no-translate]');}
function translateNode(node){
 if(node.nodeType===3){if(excluded(node.parentElement)||!node.data.trim())return;const last=originals.get(node);const source=last&&node.data===last.output?last.source:node.data;const output=source.replace(/\S[\s\S]*\S|\S/,value=>translate(value));originals.set(node,{source,output});if(output!==node.data)node.data=output;return;}
 if(node.nodeType!==1||excluded(node))return;
 for(const attribute of ['aria-label','placeholder']){if(!node.hasAttribute(attribute))continue;const values=attributes.get(node)||{};const current=node.getAttribute(attribute),last=values[attribute],source=last&&last.output===current?last.source:current;const output=translate(source);values[attribute]={source,output};attributes.set(node,values);if(output!==current)node.setAttribute(attribute,output);}
 for(const child of [...node.childNodes])translateNode(child);
}
export function applyLanguage(locale){
 language=Object.hasOwn(LANGUAGE_NAMES,locale)?locale:'en';
 observer?.disconnect();document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';
 translateNode(document.body);
 document.querySelectorAll('[data-language]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.language===language)));
 // English has no mutation observer. Other languages process only changed nodes.
 if(language!=='en'){
  observer??=new MutationObserver(records=>{for(const record of records){if(record.type==='characterData')translateNode(record.target);else if(record.type==='attributes')translateNode(record.target);else for(const node of record.addedNodes)translateNode(node);}});
  observer.observe(document.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['aria-label','placeholder']});
 }
}
export async function readLanguage(){
 try{const value=globalThis.chrome?.storage?.local? (await chrome.storage.local.get('rb4UiLanguage')).rb4UiLanguage:localStorage.getItem('rb4UiLanguage');return Object.hasOwn(LANGUAGE_NAMES,value)?value:'en';}catch{return 'en';}
}
export async function saveLanguage(locale){
 if(!Object.hasOwn(LANGUAGE_NAMES,locale))throw new Error('Invalid language.');
 if(globalThis.chrome?.storage?.local)await chrome.storage.local.set({rb4UiLanguage:locale});else localStorage.setItem('rb4UiLanguage',locale);
 applyLanguage(locale);
}
