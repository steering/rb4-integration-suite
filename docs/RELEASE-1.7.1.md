# RB4 Integration Suite 1.7.1

Includes the 1.7.0 opt-in RB3/RB4 iScout transport and the simplified interface, published together as 1.7.1 following Steering’s authorization.

- The Dashboard is a consolidated monitor: saved module enable flags and selected destinations, separate RB3/iScout, RB4/iScout and RB4/iScope status, and per-destination accepted/failed counts. Every module/destination item opens its settings. Session detail metrics are collapsed by default.
- All choices use buttons, including RB3/RB4/both, log levels, module filters and language. No select dropdown remains. Pending choices are marked as unsaved; delivery changes only after Save settings succeeds.
- Connections shows only the RB3 block in RB3 mode, only the RB4 block in RB4 mode, and both blocks in both mode. RB3 uses address/cache name; RB4 has separate iScout/iScope address/key fields. Hiding a block does not erase its values.
- Each connection has its own concise live status, accepted/failed counts, read-only Check connection action and scoped resume action. Configured/enabled does not imply connected, and HTTP acceptance never claims cache insertion.
- English is the default regardless of browser language. The Language page provides Arabic, Bulgarian, English, French, German, Italian, Japanese, Romanian, Spanish, Thai, Turkish and Portuguese (Brazil), with locally bundled flags. The interface and eight-step guide follow the saved language; Arabic uses RTL. Technical protocol/log identifiers, exported JSON field names, legal filenames and user-entered names, caches, keys and addresses remain unchanged. Translations are maintained in the source catalogues; native-language editorial review remains useful.
- The UI preference is stored separately as rb4UiLanguage. It does not modify the capture/transport configuration, preset names or browser/site language. Open Suite interfaces receive preference changes through the storage event when available.

## Resource use and stability

Visible UI status polling remains every two seconds with revisioned settings/logs. Logs are requested only in Diagnostics. Dashboard/connection health requests share the worker's per-destination 30-second probe cache and an in-flight UI guard; other pages do not start health requests. Hidden interfaces do not poll. Manual checking uses the same worker cache. Health results do not block saved-state rendering. The default English UI has no translation MutationObserver; other languages translate only changed UI nodes, without network services. No translation or flags are fetched at runtime. These are bounded-work design decisions, not measured CPU/RAM speedup claims.

The original page hooks and PresetClicker scheduling contracts remain unchanged from the accepted versions. RB3 supports iScout only; iScope remains RB4-only. Existing installations migrate to RB4-only, preserving keys, custom ports, presets, enable flags and reset time. See [1.7.0 protocol details](RELEASE-1.7.0.md).

## Validation and update

103 unit/integration tests cover transport/migration regressions, independent connection status, matching translation keys/placeholders, static UI coverage, default/persisted language and unchanged user settings. Chrome UI tests exercise button-only controls, consolidated navigation, destination visibility, scoped live status, cached probes, stale saves/failure drafts, all twelve languages/guides/RTL and responsive detached windows. Real unpacked Edge tests cover restart persistence, language preference independence, current/legacy worker replies and synthetic dual-Hub delivery. No authenticated RB3/RB4 cache import or production CPU/RAM benchmark is claimed.

Update the same installed folder, reload the same extension and site tabs, and keep the extension installed. Do not save configuration after downgrading to an older version that does not understand the new fields. Publication authorized by Steering on 2026-12-17. Steering authorship, GPL-3.0-only and all upstream/asset credits are preserved; flags have their bundled MIT license.
