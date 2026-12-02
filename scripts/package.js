// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {deflateRawSync} from 'node:zlib';import {root,listFiles,checkPackage} from './check-package.js';
checkPackage();
const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).version;
const files=listFiles().filter(f=>path.basename(f)!=='checksums.json');
const hashes=files.map(file=>({path:path.relative(root,file).replaceAll('\\','/'),sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}));
fs.writeFileSync(path.join(root,'checksums.json'),JSON.stringify(hashes,null,2)+'\n');
files.push(path.join(root,'checksums.json'));files.sort();
const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(bytes){let c=0xffffffff;for(const byte of bytes)c=table[(c^byte)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
const chunks=[],directory=[];let offset=0;
for(const file of files){
 const relative=path.relative(root,file).replaceAll('\\','/'),name=Buffer.from('RB4-Integration-Suite-v'+version+'/'+relative,'utf8'),raw=fs.readFileSync(file),compressed=deflateRawSync(raw,{level:9}),crc=crc32(raw);
 const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);local.writeUInt16LE(33,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26);
 chunks.push(local,name,compressed);
 const central=Buffer.alloc(46);central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(0x800,8);central.writeUInt16LE(8,10);central.writeUInt16LE(33,14);central.writeUInt32LE(crc,16);central.writeUInt32LE(compressed.length,20);central.writeUInt32LE(raw.length,24);central.writeUInt16LE(name.length,28);central.writeUInt32LE(offset,42);directory.push(central,name);offset+=local.length+name.length+compressed.length;
}
const central=Buffer.concat(directory),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16);
fs.mkdirSync(path.join(root,'dist'),{recursive:true});const target=path.join(root,'dist','RB4-Integration-Suite-v'+version+'.zip');fs.writeFileSync(target,Buffer.concat([...chunks,central,end]));
console.log(JSON.stringify({file:target,files:files.length,bytes:fs.statSync(target).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex')}));
