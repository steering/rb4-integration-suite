# RB4 Integration Suite 1.3.2

Fixes uncaught "Extension context invalidated" errors from content scripts left in open tabs after the extension is reloaded or updated.

The bridge catches synchronous exceptions as well as rejected messaging promises. Once the runtime is invalid, it disables page capture and detaches listeners. PresetClicker stops its timers and prevents further clicks, commits or page reloads after context loss. Transient messaging failures with a valid context do not permanently disable capture.

Update from the extracted ZIP using Install-Update.ps1, then reload the extension AND the i5c0ut/iScope tabs. Old scripts already injected into a tab cannot be replaced by copying files alone. Clear previously recorded errors in chrome://extensions after reloading tabs; historical errors are not deleted by this patch.

Validation: 59 automated tests passed, including 11 context-lifecycle regression tests, plus package checks and installer preflight. Context-loss scenarios use browser API mocks, not a live Chrome extension upgrade. No RB4 client/server crash fix is claimed.

Third-party extension by Steering. Rage Systems Limited does not handle support queries for it. GPL-3.0-only code; supplied visual assets retain their separate permission.
