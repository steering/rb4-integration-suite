# Performance validation — 1.5.0

Baseline: published 1.4.2 commit 59b2a65d1ee1443774b1e2238598ad1ec7397ec6. The 1.5.0 changes reduce recurring extension work while preserving payload contracts and critical persistence barriers.

## Changes

- Visible UI polls a small status reply every two seconds instead of a full configuration/log snapshot every second. Configuration is returned only when its revision changes; restart generates a new token. Logs are requested only while Diagnostics is open and only when its revision changes. Export and older-worker fallback retain the full-state command.
- Metric nodes are reused and updated only when values change. Log filtering/rendering is skipped for an unchanged revision/filter. Unchanged cached configuration is not repeatedly serialized or rebuilt.
- Availability RPCs run only for Connection and are cached in the UI for 30 seconds, including unsupported-check errors. The worker still shares its per-connection HTTP probes across open interfaces.
- Successful transport metadata and diagnostic counters/logs share a two-second session-storage batch. Settings and preset queue/owner writes remain immediate. Pause, resume, save and log-clear operations flush pending session updates in order. Global/module counters still update in memory immediately.
- A delivery pause broadcasts a separate capture flag to bridge/page hooks while the saved module flag stays Enabled. Only the affected module is suspended. Resume/configuration transitions restore the appropriate capture flag. Preset control remains independent.
- Pausing iScope cancels only its outstanding response-clone readers, never the site's original response. Capture generations prevent old Fetch/XHR work being published after resume.

## Synthetic comparison

Run node scripts/benchmark-performance.js from a Git source checkout containing the baseline. Both versions receive 400 synthetic captures, balanced between iScout/iScope in bounded batches. HTTP replies are synthetic successes, TRACE is enabled, and up to 500 log events are retained. Storage counts include a wait for each version's pending diagnostic batch. Then 100 status replies are measured with Diagnostics closed.

| Measure | 1.4.2 | 1.5.0 |
| --- | ---: | ---: |
| Captures accepted | 400 | 400 |
| Captures dropped | 0 | 0 |
| Session storage writes during burst/flush | 401 | 1 |
| Bytes in 100 status replies | about 7.5 MB | about 81 KB |

These are operation/payload reductions in this particular TRACE-heavy synthetic workload, not a browser CPU/RAM, real network throughput or live RB4 import measurement. Default logging has fewer events, so its relative transfer benefit may be smaller. Synthetic processing timing is recorded by the script but is not a promised speedup. Test reports remain under excluded test-results/.

## Functional checks and tradeoffs

86 unit/integration tests cover existing contracts, scheduling/ownership/reload guards, migration, independent queues and key/address behavior, plus batch ordering/retry, compact replies/log revisions, older-worker fallback, scoped capture flags and stale Fetch/XHR cancellation. Chrome UI checks cover saved fields, old replies, Dashboard, unchanged metric-node reuse, on-demand logs and legacy status fallback.

A real unpacked Edge extension is checked in isolated profiles. A routed synthetic iScout page and a local HTTP test Hub verify the actual page-hook/bridge/worker path: the first rejection pauses delivery, 50 further native page events produce no extra POSTs or captured count, and explicit resume sends only the next new event. The site's native event reading remains functional. Current and legacy-protocol workers retain both saved connections and enabled flags across a browser restart. iScope clone/XHR cancellation is additionally checked with controlled streams.

Noncritical session metadata may normally lag by about two seconds. Unexpected worker termination can lose updates not yet flushed; it cannot replay packets. Critical configuration, pause and preset transitions remain ordered/immediate subject to successful storage APIs. Already-active network requests can still finish. Older content scripts must be replaced by reloading the site tabs; until then, worker-side checks still prevent paused delivery. No live authenticated RB4 game/cache import was measured in these tests.
