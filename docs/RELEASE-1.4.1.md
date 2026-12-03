> Historical development build, superseded by published version 1.4.2. See RELEASE-1.4.2.md.

# RB4 Integration Suite 1.4.1 — local test candidate

Fixes API Key and Hub address disappearing after Save settings. A delayed automatic refresh could overwrite the just-saved form with older settings. The interface now rejects those stale replies and displays the settings acknowledged by the worker after storage succeeds. Failed saves retain the entered values; repeat saves and premature editing during initial load are prevented.

Both modules may use the same API Key, provided it matches the intended RB4 integration/cache configuration. Independent keys and addresses remain supported. The default is still http://localhost (port 80); explicit custom hosts/ports are preserved.

Validation: 71 unit/integration tests; Chrome UI checks with mocked extension APIs reproduce the old failure and verify the fix, saved fields after reopening, and draft retention on failed saves. Live RB4 delivery is not verified in this session.

Created and maintained by Steering. GPL-3.0-only code and upstream/asset credits preserved. No push or release publication. Update the same installed extension folder, reload the extension and iScout/iScope tabs.

Also fixes Dashboard cards and session metrics staying at their initial values when the independent Hub-health check fails or waits. Saved module/key status renders immediately, separately from connection health, and updates directly from the save acknowledgment. Enabled means configured on; it does not imply a live Hub connection.
