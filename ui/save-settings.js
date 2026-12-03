// SPDX-License-Identifier: GPL-3.0-only
import {normalizeConfig} from '../core/model.js';
/** Older workers acknowledge Save with only {ok:true}. Read settings back rather
 * than treating a missing response field as a storage failure or assuming success. */
export async function saveAndConfirm(rpc,requested){
 const expected=normalizeConfig(requested);
 const result=await rpc('rb4.save',{config:requested});
 const actual=result?.config??(await rpc('rb4.get'))?.config;
 let matches=false;
 try{matches=JSON.stringify(normalizeConfig(actual))===JSON.stringify(expected);}catch{/* Never expose settings in errors. */}
 if(!actual||!matches)throw new Error('Saved settings differ from your changes. Your input has been kept. Reload the extension before trying again.');
 return normalizeConfig(actual);
}
