// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering.
import {getHubPermissionOrigin} from '../core/model.js';
/** Call directly from Save's click gesture, before asynchronous RPC work. */
export async function requestHubAccess(api,address){
  const origins=[...new Set((Array.isArray(address)?address:[address]).map(getHubPermissionOrigin))];
  const granted=await api.permissions.request({origins});
  if(!granted)throw new Error('Access to the selected Hub was not granted. Settings were not saved.');
  return true;
}
