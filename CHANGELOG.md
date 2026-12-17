# Changelog

## 1.7.1 — 2026-12-17

- Consolidate Dashboard connection/module monitoring and direct configuration navigation. Replace dropdowns with buttons, show only selected destination settings, and provide scoped concise live status.
- Add twelve offline interface/guide languages with English default, saved independent preference, Arabic RTL and locally bundled MIT flag-icons. Preserve user-entered values and technical contracts. See docs/RELEASE-1.7.1.md.


## 1.7.0 — incorporated into 1.7.1 (not separately published)

- Add opt-in RB3/RB4/both iScout delivery, verified RB3 CacheName payload and HTTP acceptance, isolated queues/availability/status and safe RB4-only migration. iScope remains RB4-only. See docs/RELEASE-1.7.0.md.


## 1.6.0 — 2026-12-17

- Responsive preset cards with individual enable flags, inline editing and order controls. Preserve legacy presets and connections on migration. See docs/RELEASE-1.6.0.md.


## 1.5.0 — 2026-12-03

- Compact revisioned status/config/log requests; update visible UI every two seconds and reuse unchanged metric nodes. Cache Connection availability RPCs.
- Share two-second batches for successful transport/session diagnostics; preserve immediate ordered critical persistence.
- Suspend paused capture at the bridge without disabling presets or saved module flags; cancel clone readers and suppress stale Fetch/XHR work after resume.
- Preserve full-state/legacy-worker compatibility, settings, payloads and reload guards. Add regression tests and a synthetic before/after benchmark; see docs/PERFORMANCE.md.


## 1.4.2 — 2026-12-03

- Apply Darren feedback: Rage Systems Limited attribution, iScout Monitor/iScout labels, About-only third-party badge and default http://localhost (port 80). Preserve Steering authorship, GPL-3.0-only code and source/asset credits.
- Restore compact popup with normal resizable window/tab actions, reuse, save-before-open and Dashboard card shortcuts.
- Independent iScout/iScope API Keys, addresses, queues, pauses, counters, revisions and probes. Support shared keys as well. Migrate the old shared configuration and paused delivery safely without changing payload contracts or domain aliases.
- Quiet cached availability checks; known offline/paused captures do not inflate counters or logs. Record a real initial delivery failure once; never replay queued packets automatically.
- Fix stale automatic refresh overwriting saved form fields and Hub health blocking Dashboard status. Preserve drafts on failed saves and verify legacy ok-only Save acknowledgments by readback.
- Repair updater version support and Windows PowerShell 5.1 JSON-array/WhatIf hash behavior. Keep checksum validation, backup and rollback; document manual copy and extension reload.
- Scope npm test to source test files, excluding extracted release ZIPs and disposable installer fixtures.
- 75 automated tests plus mocked Chrome UI, real unpacked Edge persistence and PowerShell 5.1/7 installer checks. Preserve PresetClicker planning, ownership, page-capture hooks and reload guard.

## 1.3.2 - Invalidated content-script context

- Catch synchronous and asynchronous messaging failures in the bridge, including drop reporting.
- Disable orphaned capture hooks and remove their message listeners when the extension context is invalidated.
- Stop preset timers, further page clicks, commits and reloads after context loss.
- Add 11 lifecycle regression tests. Reload capture tabs after installing the update to replace scripts injected by older releases.


## 1.3.1 - Hub connectivity and provider guidance

- Allow reachable remote HTTP(S) Hubs, with optional per-host Chrome access.
- Display a simple Hub address and silently add ScoutPost for requests.
- Clarify editable/regenerable API keys, revocation and ignored unknown cache lookups.
- Use Rage Systems Limited for corporate credits and references throughout the project.
- Preserve fire-and-forget acceptance/cache-insertion separation.


## 1.3.0 - standalone window, configurable port and integrated guide

- Open a maximized resizable Suite window directly from the toolbar; focus/reuse it on repeated clicks.
- Apply the supplied Ragebot assets and responsive layout.
- Preserve the supplied SVG bytes in Git so source-download checksums remain valid.
- Preserve the user-selected local HTTP port for POSTs and GET diagnostics.
- Add the English/Portuguese How To for RB4-generated keys, cache linking and module setup.
- Credit Steering and clearly identify third-party development/support.
- Distribute code under GPL-3.0-only and preserve upstream/asset notices.
- Add 9 focused tests, for a total of 44 passing tests; check all UI pages at desktop/tablet/mobile widths.
- Prepare GitHub documentation, issue templates, CI and reproducible packaging.
- Publish the stable tag, ZIP and SHA256SUMS through a validated GitHub Actions release workflow.


## 1.2.3 - usage documentation and author attribution

- Added a full Portuguese installation/configuration/use guide and an English quick guide.
- Added a detailed architecture reference and the live scanner validation outcome.
- Credited Steering in About and package metadata.
- Preserved the working 1.2.2 transport and module implementation without new permissions.
- Included the forum draft, separate unexpected-closure report and branding approval questions.
- Kept Development build / Experimental pending Rage Systems Limited's preferred release label.
- Updated the verified installer to accept 1.2.3 while preserving the loaded extension path.


## 1.2.2 - validated transport and recovery

- Validate and normalize a non-zero RB4 API GUID before capture can be enabled.
- Preserve presets when a legacy saved key is invalid; disable capture for review.
- Classify bounded Hub replies, including explicit cache failures within HTTP 200.
- Pause delivery after a failed/unconfirmed POST; retain state across worker restarts.
- Resume only future real captures from the extension; never replay failed packets.
- Keep HTTP acceptance separate from cache insertion and key recognition.
- Support both iscout.club and i5c0ut.club with exact domain boundaries.
- Verify POST availability only from HTTP 405 with Allow: POST during GET probes.
- Preserve original payload fields, types, versions and the localhost:81 endpoint.
- Add mocked transport, queue, restart and page-hook regression coverage.


## 1.2.1 — connection diagnostics

- Replaced the GET-only connection result with a read-only diagnostic report.
- Compare the saved, runtime and unsaved form keys without revealing them.
- Report canonical GUID format and the most recent real POST for the current connection revision.
- Explicitly distinguish HTTP acceptance from RB4 key recognition and cache insertion.
- No synthetic packets, new permissions or changes to the scout payload contracts.
- Added mocked connection-diagnostics regression coverage.

## 1.2.0 — experimental

- Unified the three modules in one Manifest V3 extension and one privileged worker.
- Added RB4-inspired light-blue navigation, dashboard and shared connection settings.
- Added live popup diagnostics, detached monitor, log levels, module filter, search, sanitized JSON export and counters.
- Fixed queue position and next execution persistence before reload; added single-tab ownership and reset-boundary scheduling.
- Removed API key exposure to main-world hooks and restricted the destination to RB4 loopback port 81.
- Added bounded concurrency, payload limits, HTTP timeout, explicit response validation, and no automatic retries.
- Added English technical documentation and automated tests.
- Known limitations: live RB4/cache validation pending; no cross-origin iScope capture; no automatic migration of old extension settings; diagnostic/session data and pending HTTP work are not durable across browser restart.
