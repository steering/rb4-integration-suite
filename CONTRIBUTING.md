# Contributing

This is a third-party project maintained by Steering. Please use this repository's Issues and pull requests for extension changes; Rage does not provide support for the Suite.

## Development

1. Use Node.js 22 or newer for development checks. The extension itself does not require Node.
2. Run `npm test` for the automated suite.
3. Run `npm run check` for package/manifest/UI checks.
4. Run `node scripts/package.js` to regenerate checksums and create the ZIP in `dist/`.
5. Load or reload the unpacked extension in a test Chrome profile and check the changed user flow.

The shipped extension has no third-party runtime JavaScript dependencies. Keep API keys out of page-world scripts, logs, tests and public issues. Use synthetic keys in tests. Preserve source credits and the GPL-3.0 license.

Describe the trigger, before/after behavior and validation in your pull request. Keep issues specific: the affected module, Chrome and RB4 versions, whether the HTTP Hub is responding and the observed result in the destination cache. Review diagnostics before attaching them. Do not post API keys, cookies or raw crash dumps in a public issue.

Contributions intended for inclusion must be compatible with this project's GPL-3.0-only distribution. Contributors retain copyright in their own contributions.
