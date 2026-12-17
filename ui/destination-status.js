// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
export function destinationStatus(config,id,connection={}){
 const rb3=id==='SCANNER_RB3',scope=id==='ISCOPE';
 if(rb3?!['RB3','BOTH'].includes(config.deliveryMode):config.deliveryMode==='RB3')return 'Not selected';
 if(!(scope?config.iscopeEnabled:config.scannerEnabled))return 'Monitor disabled';
 if(rb3?!config.rb3CacheName:!(scope?config.iscopeApiKey:config.apiKey))return rb3?'Cache name missing':'API key missing';
 if(connection.pause)return 'Delivery paused';
 if(connection.health?.state==='offline')return 'No connection';
 if(connection.health?.state==='needs_attention')return 'Hub needs attention';
 if(connection.health?.unavailable)return 'Connection check unavailable';
 if(connection.active||connection.waiting)return 'Sending';
 if(connection.lastPost?.accepted)return 'HTTP accepted · cache unverified';
 if(connection.health?.state==='online')return 'Hub responding · waiting for data';
 return 'Not checked · waiting for data';
}
