# RB4 Integration Suite 1.3.0

Third-party extension created and maintained by **Steering**, distributed under **GPL-3.0-only** with upstream and asset credits preserved. Rage Systems Limited does not handle support queries for the Suite.

## Included changes

- Toolbar click opens a maximized standalone window directly; repeated clicks reuse it. Users can restore/resize the native window.
- Responsive interface and Ragebot assets supplied by Rage Systems Limited.
- Configurable local HTTP port for both POST delivery and GET diagnostics.
- English/Portuguese How To inside the extension, including RB4-generated GUID/API Key and cache association.
- Third-party About/support notice, GPL license and credits.
- Public-project README files, support/contribution instructions, issue form and CI checks.

## Validation

- 44 passing automated tests, including the previous transport tests and new port/window/guide tests.
- JavaScript syntax, manifest resource and UI control checks.
- Chrome interface checks with a mocked extension API: all eight pages, both guide languages, editable port and 1366/768/390-pixel layouts without horizontal overflow or page runtime errors.
- Installer preflight against the established path and compatible older manifest names/versions.
- Reproducible ZIP packaging with per-file SHA-256 hashes.

The prior live scanner/cache flow was confirmed by the user with 1.2.2. The isolated UI tests and 1.3.0 unit suite do not constitute a live RB4 validation of every module or a prolonged stability test. iScope/preset live behavior and the separately reported RB4 client/server closures remain subject to actual environment validation.

## Update

Extract the ZIP separately, run Install-Update.ps1 against the existing loaded folder, reload the same extension in chrome://extensions and reload the site tabs. Existing directory names may still contain the older version number. API keys and preset configuration remain in the existing extension's storage.

The current Hub port is preserved when its URL is valid. Port 81 remains a default/example only; configure the actual port in Connection.

## HTTP acceptance

Rage Systems Limited confirmed the Scout Endpoint is fire and forget: work is queued inside RB4 and may execute after the HTTP response. The Suite cannot infer cache insertion from HTTP success. Check the target cache and Scouter log for the final result.
