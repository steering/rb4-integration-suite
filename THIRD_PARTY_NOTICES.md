# Third-party notices and credits

## RB4 Integration Suite

Created and maintained by **Steering**. Copyright (C) 2026 Steering for the Suite's original contributions. The distributed Suite code is licensed under **GNU GPL version 3 only**, SPDX `GPL-3.0-only`. The complete license is in [LICENSE](LICENSE).

## PresetClicker source workflow

The preset-selection workflow, site selectors, reset-day behavior and reload guard were developed with reference to and adaptations of **IScoutPresetClicker**, including the DiegoVargas416 fork and its upstream project:

- https://github.com/DiegoVargas416/IscoutPresetClicker
- https://github.com/Roman-cer/IScoutPresetClicker

The local source distribution reviewed for the DiegoVargas416 project contains the GNU GPL version 3 license. Its license text is preserved in this distribution's LICENSE. Credits to the source projects are retained; Steering does not claim sole authorship of the original projects.

The Suite changes the scheduling implementation: coordination lives in the service worker, one eligible tab owns rotation, writes are serialized, and queue state is committed before reload. See `modules/preset.js`, `core/model.js`, the architecture reference and CHANGELOG.md.

## Ragebot integration references

Rage Systems Limited is credited for Ragebot Pro, the original scanner/iScope integration examples and their payload contracts. The Suite preserves those JSON field names, type/version values and UTF-8/Base64 behavior. Its transport, bounded queue, diagnostics and interface are independently maintained within this third-party project.

Ragebot client/server binaries are not included or relicensed here. Communication uses the separately running HTTP Hub. The code license does not transfer ownership of Ragebot names or visual assets.

## Ragebot visual assets

`assets/ragebot.png`, `assets/ragebot.svg` and `assets/ragebot.ico` were supplied by Rage Systems Limited through the maintainer. The accompanying statement was:

> I've attached some assets below. There are no usage restrictions.

These assets remain credited to Rage Systems Limited and are distributed under that stated usage permission, separately from the GPL code license. They are not claimed as original artwork by Steering. See [assets/README.md](assets/README.md).

## Support boundary

This is a **third-party extension**, not an official Ragebot extension. **Rage Systems Limited does not handle support queries for it.** Extension support is provided through https://github.com/steering/rb4-integration-suite/issues.

No formal software registration or official product endorsement is claimed. The assets' usage permission and the right to credit the Suite do not change the support boundary.


## RB3 scanner protocol reference (1.7.0)

The installed Ragebot Monster Scanner 1.5 sockets.js and background.js were inspected to verify RB3 CacheName payload fields and HTTP acceptance. Credit remains with Rage Systems Limited. No reference files or binaries are bundled; the independent Suite adapter is maintained by Steering under GPL-3.0-only. Fingerprints and limitations: docs/RELEASE-1.7.0.md.


## Language flag icons (1.7.1)

Language selection uses flag-icons by Panayiotis Lipiridis and contributors, MIT license. Source: https://github.com/lipis/flag-icons at commit 0b7f5e045459dcbe10dcfa81cd8d4a03d47f3499. The original license is included in assets/flags/LICENSE, with provenance and fingerprints in assets/flags/SOURCE.json. These assets are separately licensed; Suite code remains Steering / GPL-3.0-only.
