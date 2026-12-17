# RB4 Integration Suite Architecture

## Overview

The Suite is a Chrome Manifest V3 extension written in JavaScript. It consists of a configuration interface, page-level capture modules and a central service worker. It combines three functions: i5c0ut capture, iScope capture and preset rotation. The RB4 Hub runs outside the extension and imports the received data into the destination cache.

```mermaid
flowchart TD
    Scout["i5c0ut: WebSocket"] --> HookS["Scanner hook: MAIN world"]
    Scope["iScope: Fetch/XHR"] --> HookI["iScope hook: MAIN world"]
    HookS --> Bridge["Bridge: isolated world"]
    HookI --> Bridge
    Bridge --> Worker["Service worker: validation and queue"]
    UI["Suite interface"] --> Worker
    Worker --> Hub["HTTP(S) Hub: selected host and port"]
    Hub --> Cache["RB4 importer and cache"]
    Worker --> Preset["PresetClicker: selection and Apply"]
    Preset --> Scout
```

## 1. Browser execution contexts

The `scanner-main.js` and `iscope-main.js` hooks execute in the page's **MAIN world**, where they can observe the networking APIs used by the site. The scanner intercepts the reading of textual WebSocket messages, preserves the native return value and avoids capturing the same event twice. The iScope hook observes Fetch/XHR and reads a bounded response copy. It returns the original Fetch response without waiting for that copy to finish reading.

`bridge.js` executes in the extension's **isolated world**. It receives messages from the same window and origin, checks the module and limits, and forwards captures through `chrome.runtime.sendMessage`. The MAIN-world hooks receive only enable/disable signals. The API key is not passed to page scripts.

Scripts running on the page can fabricate page messages, so the bridge is not an authentication boundary. The worker also validates the sender, origin, module, payload type and size.

## 2. Central service worker

`service-worker.js` serves the compact toolbar popup and handles explicit open/focus requests for a normal resizable Suite window or tab through `core/window.js`. It manages configuration, arbitrates which tab may rotate presets, receives captures and sends POST requests to the Hub. Configuration changes and preset-queue mutations are serialized to reduce conflicts between tabs and interface windows.

A capture must originate from a top-level tab on an allowed domain, and its module must be enabled. Persistent configuration is stored in `chrome.storage.local`, with access restricted to trusted extension contexts. Page scripts receive module-enable flags rather than credentials.

The service worker runs on demand; it is not a permanently running background process. Configuration and preset scheduling are persisted. Pending HTTP work remains in memory and may be lost if the worker shuts down.

## 3. RB4 transport contract

| Flow | JSON object fields |
| --- | --- |
| Scanner | `Data`, `apiKey`, `Type: 1`, `Version: 2` |
| iScope | `Data`, `ApiKey`, `Type: 10`, `Version: 1`, `Url` |

Field names and capitalization follow the original modules that were compared during development. `Data` contains text encoded as UTF-8 and then Base64. For iScope, JSON normalization follows the source module's behavior. Both flows use POST with `Content-Type: application/json` to the configured reachable HTTP(S) endpoint, for example `http://localhost:81/ScoutPost` (other ports are preserved).

Base64 is encoding, not encryption. The API key is included in the JSON sent to the configured Hub because it is part of the protocol. The worker does not follow redirects or send session credentials/cookies to the Hub. The iScope `Url` field is required by its contract and may contain information from the captured response URL; that field is not copied into the Suite's diagnostic logs.

## 4. Queue, limits and failure handling

| Resource | Limit |
| --- | --- |
| Concurrent POST requests | 3 per module (6 total) |
| Total active and queued packets | 32 per module (64 total) |
| Capture size | 2,000,000 characters |
| Concurrent iScope Fetch-copy readers | 4 |
| iScope Fetch-copy read size | 4,000,000 bytes |
| POST timeout | 10 seconds |
| Hub reply size | 64 KiB |
| Diagnostic GET timeout | 5 seconds |

The worker validates the API key as a single non-zero GUID and normalizes common .NET GUID formats to the canonical representation. This validates syntax; it does not establish the server-side association between that key and a cache.

`core/transport.js` distinguishes missing routes, access denial, server errors, explicit rejection, unconfirmed responses, timeouts and network failures. A recognizable cache exception returned in an HTTP 200 response is also classified as a failure. Response text is not retained in diagnostics.

An explicit failure pauses future deliveries from the affected capture module only and discards queued packets. Failed packets are not replayed. Up to three requests per module that were already active may still complete. **Resume future captures** permits only new captures. This avoids replaying data without a documented server-side idempotency guarantee.

The pause and latest POST metadata are stored in `chrome.storage.session`, associated with a SHA-256 digest of the connection settings so that state from a different key/configuration is not reused. This digest does not authenticate the server or replace the API key. Changing the key or capture-enable flags starts a new connection revision and invalidates previously queued packets.

## 5. PresetClicker

The page module requests a plan from the worker. One eligible tab owns preset rotation at a time. The worker calculates which presets are active for the current day, taking the configured local reset time into account, and returns a preset name and temporary token. The page module then interacts with **Presets list**, selects the named preset and clicks **Apply**.

After the attempt, the page module reports the result. The worker writes the next index, due time and latest reload timestamp before authorizing a page reload. A 20-second guard separates reloads. If the preset or Apply control cannot be found, the implementation advances the queue without reloading and records a warning. A pending operation expires after 15 seconds.

This records the click sequence and scheduling state; it does not prove that the site accepted the filter. Scheduling depends on browser-tab execution and is not a real-time guarantee.

## 6. Interface and observability

The standalone window uses `ui/index.html`, `ui/app.js` and `ui/theme.css`. The toolbar declares ui/index.html as default_popup. Open window/tab uses one serialized launcher and reuses existing Suite tabs/windows. New windows use normal state and 1000×760 bounds; minimized windows restore to normal state. `ui/help.js` renders the integrated English/Portuguese How To. While open and visible, the interface polls the worker every second to update metrics, status and events. The **Run diagnostics** report is refreshed only when the user runs that query again.

The diagnostic GET checks for an HTTP response. HTTP 405 with `Allow: POST` confirms that the endpoint declares POST availability. The report also compares the form, stored and runtime keys without including their values. It does not send synthetic records or validate cache contents.

`core/diagnostics.js` retains up to 500 events per browser session, uses fixed event messages and allows only numeric/boolean detail metadata. WARN and ERROR events remain available when debug is disabled. Bridge drop counts may be sampled. The JSON export includes counters, events and redacted transport state, without the API key or request/response bodies.

The actual API key remains in extension-local configuration because it is needed for delivery. The package contains no real user credentials and should be distributed independently of Chrome profile data.

## 7. Extension/server boundary

HTTP 2xx with `success:true` confirms request acceptance. If RB4 returns that response before completing an import and subsequently fails inside `SiteHandler.GetCache`, the extension cannot observe the later exception. Final confirmation requires the record to appear in the correct cache and the corresponding server log to show no failure during the same test.

RB4's gRPC server, reported in the console on port **7211**, belongs to RB4 client/server communication. This extension communicates with the **HTTP Hub at the configured local or remote address and port**; 80 is the default; explicitly saved ports remain unchanged. The console message `MessageHandler disposed.` alone does not establish that the extension caused RB4 to close.

## 8. File map

| File | Responsibility |
| --- | --- |
| `core/window.js` | Standalone window creation, focus and reuse |
| `ui/help.js` | Local English/Portuguese setup guide |
| `manifest.json` | Permissions, domains and entry points |
| `core/model.js` | Configuration, GUID handling, payloads and preset planning |
| `core/transport.js` | Bounded classification of Hub responses |
| `core/diagnostics.js` | Events, counters and session persistence |
| `service-worker.js` | Coordination, validation, HTTP queue and RPC |
| `modules/scanner-main.js` | i5c0ut WebSocket hook |
| `modules/iscope-main.js` | iScope Fetch/XHR hooks |
| `modules/bridge.js` | Page-to-worker communication |
| `modules/preset.js` | Site clicks and scheduling-plan requests |
| `ui/` | Configuration, dashboard and export |
| `tests/` | 59 automated tests using synthetic data |
| `Install-Update.ps1` | Verified update, backup and rollback |

## 9. Validation scope

The user confirmed that the i5c0ut flow worked after the current RB4 integration API key was saved in the Suite. One observed Scouter window contained 12 packets that started and ended without new errors following the earlier GetCache failures. This does not identify the precise null object in the server or establish long-term stability.

The other flows have automated coverage but were not confirmed live in this session. Unexpected RB4 closures are a separate unresolved report. Authorship of the consolidated Suite is credited to **Steering**. The code is distributed under GPL-3.0, source/asset credits are preserved, and the About page states that Rage does not handle support for this third-party extension.


## 1.3.1 clarification

The Hub may run on another computer if Chrome can reach its address and port. Users enter the base address; the Suite adds ScoutPost. Remote access is requested per host/protocol when saving. The API Key GUID can be edited or regenerated, and looks up associated caches; RB4 ignores unknown keys. Corporate attribution is Rage Systems Limited.

## 1.4.0 connection migration

The legacy apiKey/postUrl fields now belong to iScout; iscopeApiKey/iscopePostUrl belong to iScope. normalizeConfig copies missing iScope fields from the legacy connection exactly once, including non-default ports. Explicit empty keys remain empty. Startup persists a valid migration; invalid keys disable only the affected capture module, preserving preset settings. A legacy transport pause migrates to both connections, and the old last POST is assigned only to its originating module.

Each module owns a revision, bounded queue, active count, pause, last POST, counters and settings digest. Queued packets are discarded only when their own connection changes. In-flight requests cannot be recalled; stale completions do not update the new connection status/counters. Session restoration checks each connection digest separately. Global diagnostic counters remain session totals; the connection panel/export also exposes independent counters. A diagnostic GET selects one module and compares only that key/address/revision. Preset planning, owner arbitration and page capture hooks are unchanged.

## 1.4.2 settings, availability and update behavior

The UI guards form revisions so a periodic reply from before an edit/save cannot overwrite it. A save is confirmed from the worker configuration reply or, for older ok-only replies, a normalized readback comparison. Failed saves retain drafts. Dashboard settings render independently of Hub-health RPCs.

core/connection-health.js shares/caches GET probes per module, endpoint and revision for 30 seconds. Health is reachability/HTTP suitability only; it never validates the key/cache. Known unavailable/paused captures are skipped before counters/logs. The initial real delivery failure is recorded once; resume is explicit and does not replay packets.

Install-Update.ps1 supports native Windows PowerShell 5.1 and PowerShell 7. JSON arrays are assigned directly rather than wrapping non-enumerated pipeline output. Read-only .NET hashing works under WhatIf. Source/target paths, package metadata, hashes, backup and rollback are verified. Manual overwrite requires retaining the loaded extension identity and reloading its worker/site tabs.

## Performance build 1.5.0

The revisioned rb4.status protocol omits unchanged configuration/logs; rb4.get remains compatible for exports/old clients. Logs are requested only in Diagnostics. Noncritical diagnostics and successful transport metadata share a two-second session batch; critical save/pause/resume/clear barriers flush in order. Preset queue/owner storage remains immediate. Separate capture-enable flags stop page forwarding on a delivery pause while configured enable flags and preset control remain unchanged. iScope clone readers are cancelled, and generation checks reject stale Fetch/XHR work after resume. See PERFORMANCE.md for behavior, measurements and durability limits.


## Opt-in RB3 transport (1.7.0)

The SCANNER capture fans out to independent SCANNER (RB4) and SCANNER_RB3 delivery queues according to deliveryMode. ISCOPE is active only for RB4/BOTH. Legacy configurations default to RB4. RB3 uses rb3PostUrl/rb3CacheName and a separate payload/confirmation adapter; reference details are in RELEASE-1.7.0.md. The page hooks and preset planner are unchanged. Availability probes, session tags, pauses and queue revisions are separate per destination; cache name participates in the RB3 revision. Diagnostic snapshots contain only fixed event messages, counters and status, not keys or cache names.


## UI monitoring and language (1.7.1)

Dashboard and connection panels share destination-status.js and cached read-only health. Configured, enabled, reachable and HTTP-accepted states remain distinct. Destination buttons stage edits until Save succeeds. UI locale is stored independently as rb4UiLanguage; i18n.js translates presentation nodes only, never form values or payloads. English is canonical and has no translation observer; other languages observe only changed nodes. Manuals and flag assets are bundled offline. All user choices use buttons.
