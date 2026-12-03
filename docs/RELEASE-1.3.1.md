# RB4 Integration Suite 1.3.1

Third-party extension created and maintained by Steering. Rage Systems Limited does not handle support queries for the Suite.

- Connect to an HTTP(S) Hub on the same computer or any reachable remote computer, using its configured port.
- Enter only the Hub address. The Suite silently adds the internal delivery route; existing full endpoint URLs remain compatible.
- Chrome requests optional access to the selected Hub host and protocol when saving.
- How To explains editable/regenerable API Key GUIDs, cache lookup, old-key blocking and ignored unknown keys.
- Corporate credits and references use Rage Systems Limited throughout the project.
- HTTP acceptance remains distinct from cache insertion because the Scout Endpoint queues processing internally.

Update: extract the ZIP, run Install-Update.ps1 for the existing Suite folder, reload the extension in chrome://extensions and reload capture tabs. Save Connection after selecting a remote host and grant its Chrome access when prompted.

Validation: 48 automated tests plus responsive interface checks in headless Chrome with a mocked extension API. Remote transport tests use mocked networking; no live remote RB4 or crash resolution is claimed. See docs/VALIDATION.md.

Code license: GPL-3.0-only, retaining upstream source credits. Supplied visual assets retain their separate usage permission.
