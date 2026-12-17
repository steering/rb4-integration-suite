# RB4 Integration Suite 1.7.0 — transport changes included in 1.7.1

Choose **RB4 only**, **RB3 only** or **RB3 and RB4** in Connections, then Save settings. Upgrades default to RB4 only and preserve the existing RB4 keys, custom addresses, module flags, preset cards, order, enable flags and reset time. No existing connection is silently enabled for dual delivery.

- iScout can deliver the same new capture independently to RB3 and RB4. RB3 defaults to `http://localhost/PostScoutData`, `Default Cache`, without an API Key. Its host/port and cache name are editable. RB4 retains its existing independent iScout/iScope keys and addresses. If both Hubs require different hosts or ports, configure each destination accordingly.
- iScope remains an RB4 integration. RB3-only mode retains its settings and saved enabled flag but suspends its capture. No RB3 iScope contract is inferred from the legacy iScout source.
- Each destination has its own bounded queue (three active, 32 total), revision, health, pause, counters and session metadata. One failed/full/slow destination cannot suspend the other. Already-running requests may finish, but stale completions cannot update a new connection revision.
- RB3 captures and both-mode destinations use a deduplicated, read-only availability check, cached for 30 seconds. Known unavailable destinations skip packets quietly, without delivery counters, and later new captures can recheck after cache expiry. No timer manufactures or replays captures. An actual POST failure pauses only that destination; use Resume future captures after addressing the failure. Manual Run diagnostics remains available.
- Session totals count destination delivery attempts. When one capture is delivered to both, it contributes two captured/accepted attempts. Per-destination counts distinguish them. HTTP acceptance is not cache insertion confirmation.

## Verified legacy contract

The installed **Ragebot Monster Scanner 1.5** source under `C:\ProgramData\Rage Systems\Ragebot\Chrome` was read without modifying that installation. `sockets.js` constructs `{Data: base64(UTF8(text)), CacheName, Type:1, Version:2}`. `background.js` sends JSON using POST, Content-Type application/json, and accepts HTTP 2xx without requiring a JSON success field. RB4 continues to require its own JSON success confirmation. Legacy HTTP acceptance does not establish that the cache exists or imported the packet.

Source fingerprints (SHA-256):

- sockets.js: `3187951042e1e610ef83e01ace9c1cdcc3a3888344e33e114e8492bd4e47fc34`
- background.js: `614fea338ae8f32980b844687d4e236821414dde88779dc13cc393923a27879e`

No original files or Ragebot binaries are redistributed. Rage Systems Limited retains credit for the reference protocols. Suite implementation: Steering, GPL-3.0-only.

## Validation and update

97 automated tests cover old regressions plus the RB3 contract, migration, RB3-only without a key, both destinations, quiet absence, independent backpressure/revisions, pause/restart/resume and sanitized diagnostics. Chrome UI checks cover destination selection, cache/address save/reopen and preserved independent RB4 keys. Real unpacked Edge checks exercise both routes through the page hook and bridge using local synthetic Hubs, plus restart persistence. These are not live authenticated RB3/RB4 cache-import measurements.

Update the same installed folder, reload the same extension and reload site tabs. Do not remove/reinstall. Previous versions do not understand the new delivery mode; avoid downgrading and saving settings. Uninstall or disable competing capture extensions on the same tabs to prevent duplicate delivery. These transport changes are included in the 1.7.1 release; no separate 1.7.0 release is published.
