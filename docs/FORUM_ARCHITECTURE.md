# RB4 Integration Suite 1.4.2 overview

Third-party extension created and maintained by Steering. Code is GPL-3.0-only, with upstream and asset credits preserved. Rage Systems Limited does not handle support queries for the Suite.

The compact toolbar popup combines PresetClicker, iScout Monitor, iScope Monitor and diagnostics, with explicit window/tab options. Dashboard cards open the corresponding settings. The default Hub address is http://localhost (port 80); each capture module can use its own custom address and API Key, or share the same values when appropriate in RB4.

Capture hooks retain their original transport contracts. The worker validates sender origins, encodes payloads, and manages independent bounded queues, failures, pauses and counters. Availability checks are read-only and cached; known offline/paused captures do not inflate counters/logs. A delivery pause requires explicit resume after correcting the cause; old packets are not replayed. HTTP acceptance is not cache insertion confirmation.

Preset rotation remains owned by one eligible tab. The next queue state is saved before reload, with a 20-second guard. Configure exact preset names, active days and local reset time.

Settings persistence is protected against delayed UI refreshes. Legacy Save replies are verified by readback. The updater supports Windows PowerShell 5.1/7 with preview, verified backup and file hashes; manual replacement of the same loaded folder is supported. Reload the same extension and site tabs after updating.

See README.md/README.pt-BR.md for setup, ARCHITECTURE.md for protocol details and VALIDATION.md for test scope. The 75 automated tests and browser/installer checks do not substitute for verifying the intended RB4 destination cache.
