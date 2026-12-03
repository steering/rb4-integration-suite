# Support

## Extension issues

RB4 Integration Suite is third-party software created and maintained by **Steering**. It is not an official Ragebot extension, and **Rage Systems Limited does not handle support queries for it**.

Open an issue at https://github.com/steering/rb4-integration-suite/issues and include:

- Suite, Chrome and RB4 versions.
- The affected module and steps to reproduce.
- Expected and actual behavior.
- Sanitized diagnostics if useful, with no API key, cookies or packet bodies.

## RB4 client/server closures

An unexpected RB4 closure is distinct from the Suite window closing. Record whether the RB4 client, server or both stopped, the time and what was running. Note whether it also happens with capture disabled and during normal bot operations; isolate one repeatable action when possible.

Rage Systems Limited's crash-dump guidance is in https://help.rage.systems/showthread.php?tid=2723. He stated that the ticket includes an RB4-specific `.reg` file because RB3 and RB4 use different executable names. Obtain the correct file directly from that ticket and follow its instructions; this project does not bundle or automatically import registry changes. The ticket's instructions and attachment were not accessible through the automated reader in this session.

Rage Systems Limited explained that `MessageHandler disposed.` is expected when a connection drops; reconnection creates a new message handler. The message alone does not identify a crash cause. The Suite uses the HTTP Hub port you configure; RB4's gRPC port is separate.

Crash dumps may contain sensitive process memory. Share them only through a destination agreed with Rage Systems Limited, such as the private Google Drive sharing flow he requested, rather than attaching them to a public GitHub issue.
