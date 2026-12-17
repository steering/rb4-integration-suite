// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
import {CATALOGS,LANGUAGE_NAMES} from './translations.js';
import {COMPACT_GUIDE} from './guide-translations.js';
export const GUIDES=Object.fromEntries(Object.keys(LANGUAGE_NAMES).map(language=>[language,COMPACT_GUIDE.map(([title,text,go])=>({title:CATALOGS[language][title]||title,items:[CATALOGS[language][text]||text],go,button:CATALOGS[language]['Connection settings']}))]));
for(const [language,guide] of Object.entries(GUIDES)){
 const key='New Account creates an integration. Select Caches and copy its API Key GUID. Refresh changes the key; save the new value in both applications. Old or unknown keys are ignored.';
 guide[2].items.push(CATALOGS[language][key]);
 guide[6].tip=CATALOGS[language]['Check connection']+' · HTTP GET 405 / Allow: POST';
}
export function renderHowTo(container,language,navigate){
  const doc=container.ownerDocument;
  const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const guide=GUIDES[language]||GUIDES.en;
  container.lang=Object.hasOwn(GUIDES,language)?language:'en';
  container.replaceChildren(...guide.map((step,index)=>{
    const card=make('article',undefined,'panel help-step');
    card.append(make('span',String(index+1),'step-number'),make('h2',step.title));
    const items=make('ol');for(const text of step.items)items.append(make('li',text));card.append(items);
    if(step.tip)card.append(make('p',step.tip,'tip'));
    if(step.go){const button=make('button',step.button);button.type='button';button.addEventListener('click',()=>navigate(step.go));card.append(button);}
    return card;
  }));
}
