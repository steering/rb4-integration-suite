// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {spawnSync} from 'node:child_process';import {root,checkPackage} from './check-package.js';
if(process.env.GITHUB_ACTIONS!=='true'||!process.env.GH_TOKEN||!process.env.GH_REPO||!process.env.GITHUB_SHA){throw new Error('Run the Publish stable release workflow in GitHub Actions.');}
checkPackage({checksums:true});
const {version}=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
const tag='v'+version,repo=process.env.GH_REPO;
const gh=args=>spawnSync('gh',args,{cwd:root,encoding:'utf8'});
const existing=gh(['release','view',tag,'--repo',repo,'--json','url','--jq','.url']);
if(existing.status===0){console.log('Existing release left unchanged: '+existing.stdout.trim());}
else{
 const name='RB4-Integration-Suite-v'+version+'.zip',file=path.join(root,'dist',name),notes=path.join(root,'docs','RELEASE-'+version+'.md');
 if(!fs.statSync(file).isFile()||!fs.statSync(notes).isFile())throw new Error('Package or release notes missing');
 const sha=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),sum=path.join(root,'dist','SHA256SUMS.txt');
 fs.writeFileSync(sum,sha+'  '+name+'\n');
 const result=gh(['release','create',tag,file,sum,'--repo',repo,'--target',process.env.GITHUB_SHA,'--title','RB4 Integration Suite '+version,'--notes-file',notes,'--latest']);
 if(result.status!==0)throw new Error(result.stderr||'Release creation failed');
 console.log(result.stdout.trim());console.log('Release ZIP SHA-256: '+sha);
}
