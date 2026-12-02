# Validation — 1.3.0

44 automated tests passed in Node 24. Syntax/manifest/UI checks and installer preflight passed. Interface integration checks used headless Chrome with a mocked extension API: all eight pages, English and Portuguese How To, port editing and widths 1366, 768 and 390, with no horizontal overflow or page runtime errors. These UI checks do not run against a real RB4 server.

New tests cover standalone window creation/reuse/restoration, rapid repeated clicks, foreign extension windows, arbitrary valid local ports, invalid/remote targets, use of the saved port in real worker POSTs and GET diagnostics, and guide content/rendering. The prior tests cover payload contracts, GUID normalization, UTF-8/Base64, hooks, queues, scheduling, response limits and recovery.

The original live confirmation was for the earlier 1.2.2 scanner flow in RB4 4.0.0.3944 after matching the current integration key. One Scouter window contained 12 started/completed packets without new errors, followed by the user's explicit confirmation. That does not establish the precise null object in GetCache or long-term stability. iScope and preset rotation have automated coverage but no live confirmation in this session.

Darren confirmed that the Scout Endpoint is fire and forget: queued processing may occur after the HTTP response. Cache insertion cannot be inferred from HTTP acceptance.

The reported unexpected RB4 closures remain a separate unresolved issue. Disposal messages alone are not a crash diagnosis. See SUPPORT.md for the vendor ticket and crash-dump boundary.

The installed E: extension is not modified by preparing this release. The updater preserves its loaded folder/identity, validates files and creates a backup.
