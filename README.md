<img src="assets/ragebot.png" width="72" height="72" alt="Ragebot visual asset">

# RB4 Integration Suite

**Version 1.7.1 · Created and maintained by Steering · GPL-3.0-only code**

Preset rotation, iScout forwarding, iScope monitoring and connection diagnostics in one Chrome extension. This is third-party software. **Rage Systems Limited does not handle support queries for the Suite.** Use [project Issues](https://github.com/steering/rb4-integration-suite/issues).

[Português (Brasil)](README.pt-BR.md) · [Release notes](docs/RELEASE-1.7.1.md) · [Architecture](docs/ARCHITECTURE.md) · [Validation](docs/VALIDATION.md) · [Credits](THIRD_PARTY_NOTICES.md)

## Monitor, destinations and languages in 1.7.1

Consolidated Dashboard, direct settings navigation, button-only controls, independent RB3/RB4 delivery and twelve offline interface/guide languages with English default. Existing settings migrate safely to RB4 only. RB3 supports iScout; iScope remains RB4-only. See [setup and limitations](docs/RELEASE-1.7.1.md).

## Preset cards in 1.6.0

Compact responsive cards with individual enable flags, inline editing and order controls. Existing presets migrate as enabled, preserving names, intervals, days and order. Save settings to apply changes. Disabled presets retain their settings. See [release notes](docs/RELEASE-1.6.0.md).

## Performance improvements in 1.5.0

Smaller two-second status updates, on-demand logs, grouped noncritical session writes and capture suspension on pause. Critical settings/pauses/Switch writes remain immediate. Reload the extension and site tabs after updating. See [measurements and limits](docs/PERFORMANCE.md) and [1.5.0 notes](docs/RELEASE-1.5.0.md).

## Integration features retained from 1.4.2

- Compact toolbar popup, with **Open window** (normal/resizable) and **Open tab**. Existing Suite windows/tabs are reused; pending edits are saved before opening.
- Click Dashboard cards to open PresetClicker, iScout Monitor, iScope Monitor or Connection. Keyboard activation is supported.
- Default Hub address **http://localhost** (HTTP port 80). Edit the address/port separately for each module; saved custom addresses are preserved. **Use default address** changes only the selected module and requires Save settings.
- Independent iScout/iScope keys, addresses, queues, pauses, counters and probes. Upgrade copies the old shared connection to both, including any explicitly saved port and paused delivery.
- Quiet availability checks, at most once per module every 30 seconds for the same settings. Known offline/paused captures do not increase counters or repeat logs. A real initial delivery failure is recorded once.
- Save/readback confirmation, stale-refresh protection, and Dashboard status independent of Hub health. The updater supports Windows PowerShell 5.1 and PowerShell 7.
- Correct Rage Systems Limited attribution and iScout labels. Third-party notice remains in About; Steering authorship and upstream/asset credits are preserved.

## Requirements

Chrome 120+ (or a compatible Chromium browser), Ragebot Pro with an HTTP(S) Hub reachable from the browser, and a current integration API Key linked to the destination cache. Keep the appropriate iScout/iScope site tabs open and receiving data. Node is only needed for development.

## Install

Download the [1.7.1 ZIP](https://github.com/steering/rb4-integration-suite/releases/tag/v1.7.1), extract to a permanent folder, and open `chrome://extensions`. Enable Developer mode, select **Load unpacked**, and choose the folder containing `manifest.json`. Open the toolbar popup and its English/Portuguese **How To** guide.

Avoid competing capture/preset extensions on the same site tabs.

## Update an existing installation

Keep the same extension identity and installed folder. Extract the new ZIP elsewhere and open PowerShell in the extracted folder containing `Install-Update.ps1`.

Preview, then apply (replace the sample path with your currently loaded extension folder):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\Install-Update.ps1" -SuitePath "E:\IScoutPresetClicker-main\RB4-Integration-Suite" -WhatIf
powershell -NoProfile -ExecutionPolicy Bypass -File ".\Install-Update.ps1" -SuitePath "E:\IScoutPresetClicker-main\RB4-Integration-Suite"
```

The updater validates checksums, creates/verifies a backup, copies the complete package and restores changed files if installation fails. Without SuitePath, it requires exactly one compatible installation under E:\IScoutPresetClicker-main.

Alternatively, copy **all contents** of the extracted folder containing manifest.json into the same installed folder and replace existing files. Back up the installed folder first when updating manually.

After either method, **reload the same extension** in chrome://extensions (edge://extensions for Edge), close old Suite windows/tabs, reopen the Suite, and reload iScout/iScope tabs. Do not remove/reinstall the extension: retaining its identity preserves browser-stored settings. A new tab alone does not restart an old service worker.

## API Key and Connection

1. In RB4, open **Settings → Integrations**. Open the iScout/iScope integration or select **New Account** and the appropriate type.
2. Select the destination in **Caches** (for example Default Cache). Copy the integration's API Key GUID and save the RB4 account settings.
3. In Suite **Connection**, select iScout Monitor or iScope Monitor, enter its key and Hub address, and click **Save settings**. Grant browser access to the selected Hub host if requested.
4. Repeat for the other module if used. **Both modules may use the same key and address**, provided they match the intended RB4 integration/cache. Different keys/addresses are also supported.
5. Enable the desired modules, save, and reload their site tabs.

The default is http://localhost; http://localhost:81 and http://192.168.1.50:8080 are examples of explicit custom ports/hosts. Use localhost only if the Hub runs on the browser's computer. HTTP/HTTPS must match the Hub's configuration. The HTTP Hub port differs from RB4's gRPC port.

RB4's **Refresh** button regenerates the GUID. Changing/regenerating it invalidates the old value; update the Suite accordingly. Unknown keys have no associated caches and can be ignored by RB4. Reopen the RB4 integration to confirm the cache selection persisted. **Show key** only controls visibility, not delivery.

## PresetClicker

Save presets on iScout first. Add their exact names, intervals in seconds, and **active weekdays** in PresetClicker. A preset with no selected weekday will not run. Set the reset boundary in computer local time (default 03:00), enable rotation, save and reload the site tab.

One eligible tab owns rotation. Queue state is committed before reload; a 20-second guard separates reloads. A failed selection advances the queue without reloading. **Reset rotation** restarts the queue. Scheduling depends on browser tab execution; click success does not prove the site accepted a filter.

## Connection health and diagnostics

**Enabled** on Dashboard means the saved module setting is on; it does not mean the Hub is reachable. Hub availability is shown separately in Connection. Checks use read-only GET requests and send no synthetic records. HTTP 405 with Allow: POST indicates a POST-only handler, not API-key recognition or cache insertion.

If known offline or paused, incoming captures do not inflate counters or repeat log entries. An explicit delivery failure pauses only the affected module and discards its pending queue. Up to three already-active requests per module can finish (six total). After correcting the cause, choose that module and **Resume future captures**. Failed/queued packets are not replayed, and a successful availability check does not automatically clear a delivery pause.

Each module has its own live status, latest POST, counters and probe. Global Dashboard counters remain session totals. **Run diagnostics** produces a snapshot; click again to refresh it. Inspect the destination cache and RB4 Scouter log to verify import: HTTP acceptance is separate from asynchronous cache insertion.

Diagnostics supports module filters, DEBUG/TRACE and **Export JSON**. Logs/exports omit API keys and packet/Hub response bodies. Actual keys stay in trusted extension-local storage for delivery. Do not distribute browser profiles, keys, cookies or unreviewed crash dumps.

## Development and validation

Use Node 22+:

```text
npm test
npm run check
npm run package
node scripts/check-package.js --checksums
```

**103 automated tests** cover contracts, migration, independent concurrent connections, quiet offline handling, save compatibility and PresetClicker lifecycle. Browser UI checks cover navigation, edits, stale replies and failure states. Real unpacked-extension checks in isolated Edge profiles verify storage and enabled states after a full browser restart. Installer preview/update/backup/hash checks pass in Windows PowerShell 5.1 and PowerShell 7. The user reported the latest build valid before publication; this is not proof of live import for every module. See [validation scope](docs/VALIDATION.md).

Optional browser scripts: configure PLAYWRIGHT_MODULE plus CHROME_PATH for `node scripts/browser-ui.cjs` (mocked browser APIs), or EXTENSION_BROWSER_PATH for `node scripts/extension-ui.cjs` (real unpacked extension). These are development dependencies only. Test profiles/results and Git history are excluded from packages.

The release workflow tests/packages changes to package.json on main, then creates the version tag and uploads the ZIP/SHA256SUMS. Existing releases are not overwritten.

## License, credits and support

Code is [GNU GPL version 3 only](LICENSE). Steering authorship and original component credits are recorded in [COPYRIGHT](COPYRIGHT) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Ragebot assets supplied by Rage Systems Limited retain their separate permission. Their use does not imply official endorsement.

Report extension problems through project Issues. For RB4 client/server closures, follow [SUPPORT.md](SUPPORT.md); a disposal message alone is not a crash diagnosis.
