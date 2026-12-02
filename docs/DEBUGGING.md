# Diagnostics guide

Open the extension and choose **Diagnostics**. Turn on **Enable detailed logging**; changes apply immediately. Choose `DEBUG` for routine troubleshooting or `TRACE` for per-packet capture details. When disabled, WARN and ERROR are still retained.

- Filter by CORE, PRESET, SCANNER or ISCOPE, or search messages and metadata.
- **Follow latest** keeps the view scrolled to new events.
- **Open window** opens a separate popup window so that Chrome toolbar popup focus behavior does not interrupt monitoring.
- **Export JSON** downloads a report containing metrics and the retained, sanitized log events. It excludes settings and API keys.
- **Clear logs** removes entries but does not reset metrics. Browser restart clears the session diagnostics.
- **Dashboard** displays captures, accepted HTTP requests, failures, sampled drops, preset switches, average accepted HTTP latency, and in-flight/queued requests.
- **PresetClicker** shows owner tab, next index and next execution time. Use **Reset rotation** to restart the queue. Save edits before switching extensions or closing the popup.

## Interpret events

`HTTP request accepted; cache unverified`: server responded with HTTP 2xx and JSON success true. It may still fail during its internal cache importer; verify the RB4 cache. In particular, the earlier `Unrecognized Guid format` occurred after HTTP success. Do not assume this extension can observe server-side stack traces.

Failed or unconfirmed POSTs pause future deliveries. Connection shows the fixed failure category (missing route, access denied, server error, cache error, rejected/unconfirmed reply, timeout or network error) without retaining the response body. Up to three already active requests may still complete. Fix the cause and select **Resume future captures**; failed and queued packets are never replayed. Pause and last-POST metadata survive service-worker restarts during the same browser session. `Queue capacity reached` means backpressure dropped a packet. `Preset applied; queue committed` confirms the click sequence and queue write, not the site's acceptance of the filter.

## Troubleshooting without DevTools

1. Check Connection and Run diagnostics. The GET probe only confirms POST availability when HTTP 405 includes Allow: POST. An HTTP 200 home/fallback page alone cannot confirm the POST route. GUID format and matching saved/runtime keys do not prove the RB4 key-to-cache association.
2. Verify the module is enabled and the correct tab has been reloaded.
3. Turn on TRACE, perform a controlled page action, then look for captured and accepted events.
4. If no capture is visible, check site compatibility, content-script installation and original extension conflicts. For deeper browser-level failures or RB4 server logs, external tools may still be necessary; the popup cannot expose all browser or server diagnostics.
5. Export JSON for review. Never include the actual key or raw network payloads in support messages.
