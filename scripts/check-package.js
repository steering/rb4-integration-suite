// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import crypto from 'node:crypto';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const excluded=new Set(['.git','node_modules','dist','test-results','playwright-report']);
export function listFiles(dir=root){return fs.readdirSync(dir,{withFileTypes:true}).filter(e=>!excluded.has(e.name)).flatMap(e=>{const file=path.join(dir,e.name);if(e.isSymbolicLink())throw new Error('Symlinks are not included: '+file);return e.isDirectory()?listFiles(file):[file];}).sort();}
export function checkPackage({checksums=false}={}){
 const read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const manifest=JSON.parse(read('manifest.json')),pkg=JSON.parse(read('package.json'));
 if(manifest.version!==pkg.version)throw new Error('Manifest/package versions differ');
 if(manifest.author!=='Steering'||pkg.author!=='Steering'||pkg.license!=='GPL-3.0-only')throw new Error('Author/license metadata mismatch');
 if(manifest.action.default_popup!=='ui/index.html')throw new Error('Toolbar popup must use the shared Suite interface');
 const resources=[manifest.background.service_worker,...Object.values(manifest.icons),...manifest.content_scripts.flatMap(s=>s.js),'ui/index.html','ui/app.js','ui/i18n.js','ui/translations.js','ui/guide-translations.js','ui/destination-status.js','ui/preset-editor.js','ui/save-settings.js','ui/state-client.js','core/session-batcher.js','ui/help.js','ui/theme.css','ui/destinations.css','ui/presets.css','core/window.js',...['sa','bg','gb','fr','de','it','jp','ro','es','th','tr','br'].map(code=>'assets/flags/'+code+'.svg'),'assets/flags/LICENSE'];
 for(const relative of resources)if(!fs.statSync(path.join(root,relative)).isFile())throw new Error('Missing resource: '+relative);
 const html=read('ui/index.html'),app=read('ui/app.js'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 if(new Set(ids).size!==ids.length)throw new Error('Duplicate interface IDs');
 for(const m of app.matchAll(/\$\('([^']+)'\)/g))if(!ids.includes(m[1]))throw new Error('Missing UI control: '+m[1]);
 for(const id of ['dashboard','preset','scanner','iscope','connection','diagnostics','howto','about'])if(!ids.includes(id))throw new Error('Missing navigation page: '+id);
 if(!html.includes('Rage Systems Limited does not handle support queries')||!html.includes('Steering'))throw new Error('Missing third-party support/author notice');
 if(!read('LICENSE').includes('Version 3, 29 June 2007'))throw new Error('Missing complete GPL v3 text');
 for(const file of ['README.md','README.pt-BR.md','THIRD_PARTY_NOTICES.md','SUPPORT.md','CONTRIBUTING.md'])if(!read(file).trim())throw new Error('Missing project document: '+file);
 let syntax=0;for(const file of listFiles().filter(f=>/\.(?:c?js)$/.test(f))){const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(r.status!==0)throw new Error('Syntax error in '+path.relative(root,file)+'\n'+r.stderr);syntax++;}
 if(checksums){const hashes=JSON.parse(read('checksums.json'));for(const e of hashes){const file=path.resolve(root,e.path);if(!file.startsWith(root+path.sep))throw new Error('Invalid checksum path');const actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');if(actual!==e.sha256)throw new Error('Checksum mismatch: '+e.path);}}
 return {version:manifest.version,resources:resources.length,uiControls:ids.length,syntaxFiles:syntax,checksumsVerified:checksums};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{console.log(JSON.stringify(checkPackage({checksums:process.argv.includes('--checksums')})));}catch(e){console.error(e.message);process.exitCode=1;}}
