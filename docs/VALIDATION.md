# Validation — 1.7.1

103 automated tests, plus Chrome UI and real unpacked Edge checks. Steering authorized publication on 2026-12-17 after receiving the acceptance package. Installer preview/update and installed checksums passed in Windows PowerShell 5.1 and PowerShell 7. New checks cover separate Dashboard state semantics, complete twelve-language catalogue keys/placeholders, static UI coverage, button-only controls and independent language preference. Browser flows exercise consolidated monitor navigation, selected configuration visibility, per-connection status/cache, saving and error drafts, all languages and guides, Arabic RTL, narrow detached layouts and preserved user values. The actual extension tests also verify locale across browser restart without changing rb4Config and preserve the synthetic dual-Hub transport checks. See [scope and limits](RELEASE-1.7.1.md). The earlier build evidence follows as historical context.

# Validation — 1.7.0 local build

97 tests pass. The eight new RB3 tests compare exact payloads and UTF-8 encoding, distinguish RB3 HTTP acceptance from RB4 JSON confirmation, preserve RB4-only migration, exercise RB3-only with empty keys and both destinations, quiet unavailable RB3, per-destination backpressure, stale revisions and session pause/restart/resume. Chrome UI checks verify mode selection, cache/address persistence and existing RB4 keys. Real unpacked Edge tests send synthetic page captures to two local HTTP routes and verify exact packet forms, both-mode delivery, quiet missing RB3 and RB3-only without keys. Native site message handling and existing preset persistence remain covered. No real Hub cache was modified by these tests; user acceptance of live RB3 import is pending.

See [release notes](RELEASE-1.7.0.md) for source fingerprints and behavior limits. The 1.6.0 evidence follows as historical baseline.

# Validation — 1.6.0

89 automated tests pass, including legacy preset migration, individual enable flags, selected days and scheduling order. Browser UI checks cover six migrated cards, disable/edit/reorder/save/reopen, four columns at 1900px and narrow layouts. Actual unpacked Edge checks verify legacy preset migration and disabled state across browser restart, alongside independent connections and scoped capture pause/resume. Automated checks use synthetic fixtures. Steering authorized publication after local acceptance on 2026-12-17; this does not measure import into every live RB4 cache.

The published 1.5.0 evidence follows as historical baseline.

# Validation — 1.5.0

86 unit/integration tests pass, including the 75 baseline tests and new batching, revisioned status/log, bridge pause and stale Fetch/XHR tests. Current package checks cover 18 resources, 49 UI IDs and 37 JavaScript/CommonJS files. The 1.4.2 validation below remains historical baseline evidence.

Browser checks now exercise the lightweight protocol, old-worker fallback, unchanged metric nodes and logs requested only in Diagnostics. Real Edge checks include a synthetic page/local Hub verifying native event delivery, suspension of 50 paused messages, explicit future-only resume and saved state across browser restart. The benchmark sends no real game/cache records. See [PERFORMANCE.md](PERFORMANCE.md) for the measured operation counts, batching tradeoff and remaining live validation.

The user reported the 1.5.0 build working before publication on 2026-12-03. A native Chrome check found the extension still running 1.3.2 after files had been updated to 1.5.0. Reloading the same extension preserved its identity/settings and showed all three modules Enabled, both API keys ready, a normal 1000×760 Suite window and successful window/tab commands. The existing Suite view was reused as designed. No real keys were edited during that check. This confirms the reload requirement; it is not a measured live import into every RB4 cache.

Windows PowerShell 5.1 and PowerShell 7 also passed preview, backup and checksum validation for the 1.4.2→1.5.0 updater. Performance results remain synthetic; no test can guarantee all browser/Hub/site combinations.

## Baseline 1.4.2 validation

### Validation — 1.4.2

Validated on Windows on 2026-12-03. The user reported the latest Integration Suite build valid and authorized publication. That report is not treated as a measured live-import test for every module.

## Automated tests

75 unit/integration tests pass with Node 24.22.3. Coverage includes:

- Exact iScout/iScope payload fields, UTF-8/Base64, domain aliases and origin validation.
- Legacy shared-config migration, explicit ports, existing pauses, independent connection keys/addresses, shared-key use, concurrent queue saturation and scoped failure/resume.
- Quiet offline/paused capture and drop handling, 30-second probe caching/deduplication, connection revisions, stale completions and worker restart.
- Current Save acknowledgments, legacy ok-only readback, rejection of lost independent fields and storage-error propagation without exposing keys.
- Preset ownership, daily reset, persisted next position, reload guard and extension-context invalidation before/during page interaction.

npm run check verifies 16 resources, 49 UI IDs and 31 JavaScript/CommonJS syntax checks, plus author/license/version metadata. Package checksums are regenerated with npm run package and verified with node scripts/check-package.js --checksums.

## Browser UI

scripts/browser-ui.cjs uses installed headless Chrome with a mocked extension API. It covers all eight pages, 760×580 popup and detached widths 1366/768/390, card navigation with mouse/Enter/Space, independent drafts, default reset and custom addresses, host denial, save-before-open, selected-module probes, Portuguese help and sanitized displayed text.

Regression checks reproduce and then prevent stale periodic replies clearing saved fields. They verify reopening saved fields, retaining drafts after denied/storage-failed saves, and Enabled cards/eight metrics despite a failed health RPC. No page errors or horizontal overflow were observed. Screenshots were reviewed.

scripts/extension-ui.cjs loads the actual unpacked extension in isolated Edge profiles. No page/worker APIs are mocked. It saves both connections with a shared synthetic key and custom localhost/127.0.0.1 ports, reads actual chrome.storage.local values, enables all three modules, closes/restarts the browser and verifies values/cards. It also tests a worker fixture with the older ok-only Save reply and no health RPC. Installed Chrome did not expose an extension worker through the load-extension flag here, so this actual-extension check used Edge.

## Windows updater

The reported Windows PowerShell 5.1 checksum-path concatenation was reproduced. Parsing now assigns the JSON array directly and validates each entry. Hashing uses read-only .NET streams so WhatIf cannot suppress Windows PowerShell 5.1 Get-FileHash path resolution.

Native powershell.exe 5.1 and PowerShell 7 both passed WhatIf with an unchanged disposable target, full 1.4.1→1.4.2 update, backup-marker verification and byte-exact checksums for every installed file. Version preflights also cover 1.3.2/1.4.0/1.4.1/1.4.2. No installed user extension or browser profile is modified by these checks.

## Repeating the checks

Use Node 22+: npm test, npm run check, npm run package and node scripts/check-package.js --checksums. Browser scripts require installed Playwright via PLAYWRIGHT_MODULE. Set CHROME_PATH for browser-ui.cjs or EXTENSION_BROWSER_PATH for extension-ui.cjs. Playwright is not an extension runtime dependency.

Fixtures, profiles, screenshots and logs stay under excluded test-results/. Git history and dependencies are also excluded from release ZIPs. Only synthetic keys are used in automated tests.

## Limits

No automated test sent real RB4 import records or verified authenticated iScout/iScope capture against the user's destination caches. Native Chrome popup/permission behavior and long-term RB4 stability are not established by simulated APIs or Edge persistence tests. HTTP acceptance and a responsive Hub do not confirm key recognition/cache insertion.

Known offline/paused captures do not inflate counters; an initial real failure is counted once. Already-active requests can finish after pause/change; stale completions cannot update a new connection revision. Pending work stays in memory and is never replayed automatically. Switch timing depends on browser execution. Unexpected RB4 closures remain a separate diagnostic issue; see SUPPORT.md.

The npm test runner explicitly enumerates tests/*.test.js, so extracted ZIPs and disposable installer copies cannot be mistaken for additional source tests. This is portable across the Node 22/24 CI matrix.
