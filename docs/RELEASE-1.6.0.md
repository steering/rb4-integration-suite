# RB4 Integration Suite 1.6.0 — 2026-12-17

- Compact responsive preset cards, up to four columns on wide screens, with inline editing and movement controls. Saved order determines rotation order.
- Independent enable checkbox for each preset. Disabled presets retain their name, interval and selected days and are excluded from future rotation plans. Existing presets without this field migrate to enabled; empty-day schedules remain inactive.
- Existing connections, API keys, module flags and daily reset are retained. Capture and transport contracts are unchanged.

Save settings to apply edits. Reordering or changing eligible presets restarts the eligible sequence on the next plan; an already running page action may finish. The 20-second reload guard remains in place.

For upgrade, update the same installed folder, reload the same extension in chrome://extensions and reload iScout/iScope tabs. Keep the extension installed to preserve browser storage. Install-Update.ps1 backs up extension files; browser settings remain in the browser profile. Do not downgrade and save settings with 1.5.0 after setting individual enable flags, because older versions do not understand that field.

Published following Steering's acceptance and authorization. Steering authorship, GPL-3.0-only and original credits are preserved.
