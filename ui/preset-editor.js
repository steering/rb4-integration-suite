// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
export function appendPreset(container,p,changed){
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const row=make('article',undefined,'preset-row');
 const top=make('div',undefined,'preset-card-head'),toggle=make('label',undefined,'check');
 const enabled=make('input');enabled.type='checkbox';enabled.className='preset-enabled';enabled.checked=p.enabled!==false;enabled.setAttribute('aria-label','Enable preset');
 const title=make('strong',p.name||'New preset');toggle.append(enabled,title);top.append(toggle);
 const summary=make('div',undefined,'preset-summary');
 const editor=make('div',undefined,'preset-editor');editor.hidden=true;
 const name=make('input');name.className='preset-name';name.value=p.name;name.maxLength=256;name.placeholder='Preset name';const nlabel=make('label','Preset name');nlabel.append(name);
 const interval=make('input');interval.type='number';interval.className='preset-interval';interval.min=1;interval.max=86400;interval.value=p.interval;const ilabel=make('label','Interval (seconds)');ilabel.append(interval);
 const days=make('div',undefined,'days');['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach((day,i)=>{const label=make('label'),input=make('input');input.type='checkbox';input.checked=!!p.days[i];label.append(input,document.createTextNode(day));days.append(label);});
 const actions=make('div',undefined,'preset-actions'),edit=make('button','Edit');edit.type='button';edit.setAttribute('aria-expanded','false');edit.addEventListener('click',()=>{editor.hidden=!editor.hidden;edit.textContent=editor.hidden?'Edit':'Close';edit.setAttribute('aria-expanded',String(!editor.hidden));});
 for(const [direction,label] of [[-1,'↑'],[1,'↓']]){const b=make('button',label);b.type='button';b.setAttribute('aria-label',direction<0?'Move preset up':'Move preset down');b.addEventListener('click',()=>{const sibling=direction<0?row.previousElementSibling:row.nextElementSibling;if(!sibling)return;if(direction<0)container.insertBefore(row,sibling);else container.insertBefore(sibling,row);changed();});actions.append(b);}
 actions.prepend(edit);
 const remove=make('button','Remove preset');remove.type='button';remove.addEventListener('click',()=>{row.remove();changed();});
 editor.append(nlabel,ilabel,days,remove);row.append(top,summary,actions,editor);
 function update(){title.toggleAttribute('data-no-translate',!!name.value);title.textContent=name.value||'New preset';enabled.setAttribute('aria-label','Enable '+(name.value||'preset'));row.classList.toggle('preset-disabled',!enabled.checked);const selected=[...days.querySelectorAll('input')].map((c,i)=>c.checked?['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]:null).filter(Boolean);summary.textContent=`${interval.value} s · ${selected.length===7?'Every day':selected.join(', ')||'No active days'} · ${enabled.checked?'Enabled':'Disabled'}`;}
 row.addEventListener('input',update);update();container.append(row);
}
