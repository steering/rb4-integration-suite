# RB4 Integration Suite 1.4.2

Compact popup, independent iScout/iScope connections and reliable settings persistence. Created and maintained by **Steering**. Code is **GPL-3.0-only**, with original component and asset credits preserved. This is third-party software; Rage Systems Limited does not handle extension support.

## Changes since 1.3.2

- Apply Darren's feedback: Rage Systems Limited attribution, iScout Monitor labels and a third-party badge in About only. Preserve supported iScout domain aliases and RB4 payload contracts.
- Default to **http://localhost** (port 80), while allowing custom addresses/ports per module. Existing saved addresses, ports and keys are preserved; an explicit default-address button affects only the selected connection after Save.
- Restore the compact toolbar popup with **Open window** (normal/resizable) and **Open tab**. Reuse existing Suite windows/tabs. Dashboard cards open the corresponding settings pages.
- Independent iScout/iScope API Keys, Hub addresses, bounded queues, pauses, counters and diagnostics. Shared keys remain supported. Safely migrate the old shared connection and any paused delivery to both modules.
- Quiet cached availability checks. Known offline/paused captures do not repeatedly increase counters or logs. Delivery failures pause only the affected module; old packets are not replayed.
- Fix delayed refreshes overwriting API Key/Hub edits and Hub health checks suppressing Dashboard status. Confirm older ok-only Save replies by reading settings back, and retain input on failed saves.
- Correct updater version support and Windows PowerShell 5.1 JSON/WhatIf hash compatibility. Preserve checksum verification, backup and rollback. Manual copy to the same installed folder is also supported.
- Preserve PresetClicker scheduling, single-tab ownership, persisted queue and 20-second reload guard. No functional page-capture-hook changes.

## Updating

Extract the new ZIP elsewhere and run **Install-Update.ps1** with the existing extension folder in SuitePath. Preview with WhatIf first. Alternatively, back up that folder and replace it with all contents of the extracted folder containing manifest.json.

Then **reload the same extension** in chrome://extensions (or edge://extensions), close old Suite windows/tabs, reopen the Suite and reload iScout/iScope tabs. Do not remove the extension: its existing identity preserves browser-stored settings. See the English/Portuguese README for commands and setup.

## Validation

75 automated tests; Chrome UI checks with mocked extension APIs; real unpacked-extension persistence/worker compatibility checks in isolated Edge profiles; Windows PowerShell 5.1 and PowerShell 7 preview, copy, backup and file-hash checks. The user reported the latest build valid before publication.

These checks do not establish live import into every RB4 cache or long-term stability. HTTP acceptance and Hub reachability are separate from cache insertion. See docs/VALIDATION.md for the exact scope. Check the destination cache and RB4 Scouter log after setup.
