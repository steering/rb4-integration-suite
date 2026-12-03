// SPDX-License-Identifier: GPL-3.0-only
// Limit discovery to source tests, excluding extracted ZIPs and installer fixtures.
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const tests=new URL('../tests/',import.meta.url);
const files=readdirSync(tests).filter(name=>name.endsWith('.test.js')).sort().map(name=>fileURLToPath(new URL(name,tests)));
if(!files.length)throw new Error('No source tests found.');
const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
