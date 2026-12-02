# Validation - 1.3.2

59 automated tests passed in Node 24. Syntax, manifest, resource, UI-control and package checksum checks passed. Installer preflight was verified against a disposable supported installation.

Eleven new 1.3.2 lifecycle tests cover missing runtime IDs, synchronous exceptions and rejected promises during capture/drop reporting, listener cleanup, transient messaging failures, already-invalid initialization, and context loss before/during preset application. They verify that no later clicks, commits, reloads or retry timers survive invalidation. These scenarios use mocked browser APIs, not a live extension upgrade.

The retained 1.3.1 tests cover local/remote HTTP(S) addresses, configurable ports, base/legacy/mistyped route normalization to one ScoutPost, simplified displayed addresses, host-specific optional permission grants/denials and worker POST/GET requests to a remote HTTPS target. All network responses are mocked: these checks do not establish live remote Hub connectivity.

The 1.3.1 headless Chrome interface checks used a mocked extension API: all eight pages, English and Portuguese How To, remote-address saving, denied access preserving the saved configuration and responsive widths 1366, 768 and 390 without horizontal overflow or page errors. Browser permission dialogs are mocked rather than opened.

The existing tests cover standalone window creation/reuse/restoration, payload contracts, GUID normalization, UTF-8/Base64, page hooks, bounded queues, key-change recovery, preset scheduling, response limits and sanitized diagnostics.

The original live confirmation was for the earlier 1.2.2 scanner flow in RB4 4.0.0.3944 after matching the current integration key. One Scouter window contained 12 started/completed packets without new errors, followed by the user's explicit confirmation. iScope and preset rotation have automated coverage but no live confirmation in this session.

Rage System Limited confirmed that the Scout Endpoint is fire and forget: queued processing may occur after the HTTP response. Cache insertion cannot be inferred from HTTP acceptance. Unknown API keys have no associated caches and are ignored by RB4.

Unexpected RB4 closures remain a separate unresolved issue. Disposal messages alone are not a crash diagnosis. See SUPPORT.md for the vendor ticket and crash-dump boundary.

The installed E: extension is not modified while preparing a release. The updater preserves its loaded folder/identity, validates files and creates a backup.
