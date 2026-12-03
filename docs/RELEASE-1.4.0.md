> Historical development build, superseded by published version 1.4.2. See RELEASE-1.4.2.md.

# RB4 Integration Suite 1.4.0 — local candidate

Unreleased work prepared from 1.3.2 / 35ecf382393aabd215390aa3d2281c06d498d064. Created and maintained by Steering; code GPL-3.0-only, upstream and asset credits preserved. Rage Systems Limited does not handle support queries for this third-party extension.

- Correct corporate attribution to Rage Systems Limited and labels to iScout Monitor/iScout. Keep both supported domain spellings compatible.
- Remove the third-party badge from the header; retain the About notice and credits.
- New installations use http://localhost (HTTP port 80). Existing saved hosts, protocols and ports remain unchanged. Setup screens and guides show only the Hub address.
- Restore a compact toolbar popup with Open window and Open tab. A new window is normal/resizable, initially 1000×760. Existing Suite windows/tabs are reused. Pending edits are saved first; denied host access or invalid settings stop the opening action.
- Configure iScout and iScope independently in Connection. Each has its own API Key, Hub address, bounded queue, pause, resume, counters and diagnostic probe. Both can capture simultaneously. A failure or configuration change affects only its module.
- Upgrade copies the old shared connection to both modules, retaining explicit ports and existing paused delivery. Changing one module later does not change the other. Preset schedules, single-tab ownership, reload guard and original RB4 payload contracts remain intact.

Validation: 70 automated tests, package checks and a Chrome UI check with mocked extension APIs. See VALIDATION.md for scope and remaining live checks. Reload the same extension and iScout/iScope tabs after installing. Real Hub delivery/cache insertion and native extension UI behavior were not validated in this session.

No commit, push, tag or release was performed. The current repository workflow publishes automatically when package.json changes on main; review before any future push.

- Quiet connection validator: read-only GET checks at most once per module every 30 seconds, shared across open interfaces. Show a simple offline status. Captures and drop notifications received while offline or paused do not advance counters or append logs. One real delivery failure remains recorded; no packet replay or automatic clearing of a delivery pause.

- Dashboard cards now open their matching settings pages with mouse or keyboard. Hub addresses remain freely editable per module; clarify the port-80 default and offer an explicit selected-module default reset, applied only on Save settings.
