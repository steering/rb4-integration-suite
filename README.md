<img src="assets/ragebot.png" width="72" height="72" alt="Ragebot visual asset">

# RB4 Integration Suite

**Third-party Chrome extension, created and maintained by Steering.**

Preset rotation, i5c0ut scanner forwarding, iScope monitoring and connection diagnostics in one interface. This is not an official Ragebot extension. **Rage System Limited does not handle support queries for the Suite.** Use [this project's Issues](https://github.com/steering/rb4-integration-suite/issues).

**Stable release: 1.3.2 · Code license: GPL-3.0-only**

[Português (Brasil)](README.pt-BR.md) · [Architecture](docs/ARCHITECTURE.md) · [Support](SUPPORT.md) · [Source and asset credits](THIRD_PARTY_NOTICES.md)

## What changed in 1.3.2

- Handle extension-context invalidation without uncaught messaging errors or continued preset activity.
- Reload the extension and capture tabs after updating. Older injected scripts cannot be patched by replacing files alone.

## What changed in 1.3.1

- Connect to a local or remote Hub reachable by Chrome, with host-specific optional access.
- Enter only the Hub address and port; ScoutPost is added automatically.
- API Key guidance reflects editable/regenerable GUIDs and ignored unknown keys.
- Corporate credits use Rage System Limited.

## Features introduced in 1.3.0

- Clicking the extension icon opens a maximized, resizable Suite window directly. Repeated clicks focus that window rather than opening duplicates.
- A responsive interface uses the Ragebot assets supplied by Rage System Limited.
- The local HTTP Hub port is configurable. Port 81 is a default/example, not a restriction.
- An integrated **How To** guide in English and Portuguese explains how to obtain the RB4 API Key/GUID, associate a cache, enable modules and verify delivery.
- About identifies Steering, the GPL-3.0 license and the third-party support boundary.

## Requirements

- Chrome 120 or newer, as declared in the manifest.
- Ragebot Pro and its HTTP Hub reachable from Chrome, on the same or another computer.
- A current RB4 integration API Key and a selected destination cache.
- The appropriate i5c0ut/iScope page open and receiving data.

Node is required only for development checks, not for using the extension. HTTP and HTTPS addresses are supported when the Hub is configured for that protocol. For a remote Hub, grant Chrome access to the host you select when saving the connection.

## First installation

1. Download and extract the release ZIP to a permanent folder.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Click the extension icon. The full Suite window opens directly.
5. Open **How To** for the guided setup; choose English or Português (Brasil).

Avoid running competing capture/preset extensions on the same site tabs. The Suite replaces those functions in the tested setup.

## Update an existing installation

Keep the existing Chrome extension identity and loaded folder:

1. Extract the new release somewhere else.
2. Open PowerShell in that extracted folder.
3. Run `./Install-Update.ps1 -WhatIf` to inspect the selected target, then `./Install-Update.ps1` to update.
4. Reload the same extension in `chrome://extensions`.
5. Reload the i5c0ut/iScope tabs and click the toolbar icon.

Auto-discovery checks `E:\IScoutPresetClicker-main`. For another installation path, provide the actual existing folder:

```powershell
./Install-Update.ps1 -SuitePath 'D:\Extensions\RB4-Integration-Suite'
```

The path is an example. The updater validates source checksums, creates and verifies a backup, writes the new files and restores changed files if installation fails. It does not edit the Chrome profile. The existing directory name may still contain an older version number; the installed manifest determines the version.

## Obtain the API Key/GUID in RB4

1. Open **Ragebot Pro → Settings → Integrations**.
2. Open your existing iScout/iScope account. If none exists, select **New Account**, the appropriate iScout/iScope type and an account name.
3. In **Caches**, choose the destination, such as **Default Cache**.
4. Copy the GUID shown in the integration's **API Key** field. You can edit it or use **Refresh** to regenerate it as often as needed, then use the same value in the Suite. The API Key is a lookup to the list of associated caches, not the cache name or ID.
5. Leave the account page and reopen it to check the persisted cache selection.

The circular-arrow **Refresh** button regenerates the GUID. Changing or regenerating it blocks the old key. Unknown API keys have no associated caches and RB4 simply ignores them. Keep the value in the Suite synchronized with the integration.

## Configure Connection

1. Paste the current RB4 key into **Connection → RB4 API key**.
2. Set **Hub address** to the address and port of the RB4 Hub. No route suffix is required. Examples:

```text
http://localhost
http://localhost:81
http://192.168.1.50:8080
```

3. Click **Save settings**, then **Run diagnostics**.

The first example uses HTTP port 80. A remote IP/DNS name is supported as long as Chrome can reach it. The Suite silently adds `/ScoutPost` before requests and accepts old URLs that already contain it. Chrome requests optional access only for the selected host and protocol; existing site-capture permissions are unchanged. This is the Hub port, not RB4's gRPC port.

## Which modules should be enabled?

| Goal | Enable | Notes |
| --- | --- | --- |
| Forward i5c0ut data | Monster Scanner | Save and reload the site tab |
| Automatically change i5c0ut presets | PresetClicker | Configure exact preset names, intervals and weekdays |
| Forward iScope responses | iScope Monitor | Enable only when using iScope |
| Investigate a problem | Detailed logging / DEBUG | TRACE adds per-capture events |

All modules are disabled on a new installation. Enable only the modules you need and save after changes. Show key is only a display option.

Both capture modules currently share one configured API Key. Validate the flows separately if your RB4 configuration needs different keys for them.

## Preset rotation

Create and save the presets on the website first. Add their exact names in PresetClicker, choose intervals in seconds and active weekdays, and set the reset boundary using the computer's local time. The default is 03:00, not an automatic conversion from the game server's timezone.

Enable rotation, save and reload the tab. The current site controls must be **Presets list**, the named menu item and **Apply**. One eligible tab owns rotation. Queue state is committed before a reload, with a 20-second reload guard. Reset rotation restarts the queue. A failed selection advances the queue without reloading; the click sequence does not prove that the site accepted a filter.

## Verify a real delivery

1. Load real data on i5c0ut/iScope and keep the tab open.
2. Check **Connection → Live delivery status**.
3. Click **Run diagnostics** again to refresh its separate snapshot.
4. Inspect the selected cache in RB4 and, if needed, its Scouter log.

GET 405 with `Allow: POST` is expected for a POST-only endpoint. The diagnostic GET sends no synthetic records. It compares key configuration without returning the key value.

The Scout Endpoint is **fire and forget**: RB4 queues requests internally and may finish processing later. HTTP acceptance does not confirm cache insertion. The Suite deliberately keeps those statuses separate. The lower diagnostic snapshot can be older than the live status until you click Run diagnostics again.

## Failure recovery and diagnostics

An explicit HTTP/network/application failure or unconfirmed reply pauses future delivery. Pending packets are discarded rather than replayed. Up to three already active requests can still finish. Correct the cause and use **Resume future captures** to permit only new captures.

Diagnostics includes counters, module filters, DEBUG/TRACE events and a sanitized JSON export. The logs/export exclude API keys and packet/Hub response bodies. The actual key is stored in trusted extension-local configuration for delivery; do not distribute Chrome profile data with a release.

If RB4 closes unexpectedly, see [SUPPORT.md](SUPPORT.md). Rage System Limited explained that `MessageHandler disposed.` is expected after a connection drop; it alone does not identify the cause. The RB4-specific crash-dump attachment must be obtained from his support ticket; this project does not import registry files automatically.

## Development and validation

Use Node 22+ for development:

```text
npm test
npm run check
node scripts/package.js
```

The extension has no third-party runtime JavaScript dependencies. Packaging creates a ZIP and SHA-256 file manifest in a reproducible order, without bundling Git history, dependencies or local diagnostic files.

The **Publish stable release** GitHub Actions workflow runs tests and package checks before creating the version tag and uploading the ZIP plus `SHA256SUMS.txt`. It runs on release-workflow/package-metadata changes on `main`, or through **Run workflow**. Existing releases are left unchanged. Its repository-scoped GitHub token is provided by Actions; no personal token is stored in this project.

The 1.3.0 automated suite has **44 passing tests** covering contracts, GUIDs, configurable ports, window reuse, hooks, queue limits and recovery. Interface checks in headless Chrome with a mocked extension API covered all eight pages, both guide languages and 1366/768/390-pixel layouts without horizontal overflow. These checks are separate from a live RB4 import test.

The user confirmed the scanner/cache flow with the earlier 1.2.2 transport after matching the current integration key. An observed window showed 12 started/completed packets without new errors. This is not a long-term stability guarantee or a live validation of every module. See [docs/VALIDATION.md](docs/VALIDATION.md).

## License, credits and support

Code is distributed under [GNU GPL version 3 only](LICENSE). Steering's original contributions and upstream credits are recorded in [COPYRIGHT](COPYRIGHT) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Ragebot assets were supplied by Rage System Limited with no usage restrictions and are credited separately; their use does not make this an official extension.

Extension issues belong in this repository. **Rage System Limited does not handle support queries for the Suite.** No formal software registration or official product endorsement is claimed.
