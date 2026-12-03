# RB4 Integration Suite 1.5.0

Performance improvements based on 1.4.2, with the existing integration and PresetClicker contracts preserved.

- Smaller status replies, two-second visible-UI polling, on-demand revisioned logs and reuse of unchanged metric/configuration views.
- Shared batching of noncritical session metadata; immediate, ordered persistence remains for configuration, pauses, resume and PresetClicker transitions.
- Suspend capture at the page bridge on a delivery pause, independently of Enabled settings and preset rotation. Cancel iScope clone readers and discard pre-pause Fetch/XHR work after resume.
- Cache availability RPCs in Connection and preserve compatibility with older running workers until reload.
- Preserve custom Hub addresses/keys, migration, payload formats, module isolation, popup/window/tab behavior and Steering/GPL-3.0-only/source credits.

86 automated tests plus browser UI, real unpacked Edge persistence/capture and installer validation. A synthetic 400-packet TRACE workload accepted every packet with no drops, reducing session writes from 401 to 1 and 100 status replies from about 7.5 MB to 81 KB. This is not a measured CPU/RAM or real RB4 throughput improvement. See PERFORMANCE.md and VALIDATION.md.

Update the same installed folder, reload the same extension and reload iScout/iScope tabs. Old page scripts cannot be replaced by copying files alone. Keep the same extension identity to preserve settings. If Open window/Open tab reports Unknown command or iScope settings appear missing after copying files, verify the loaded version in chrome://extensions and reload the extension itself before reopening the Suite. A new Suite tab alone does not restart an old worker.

Recent noncritical session diagnostics can be lost on unexpected termination before their batch flush; critical state retains immediate writes. No automatic replay is introduced.
