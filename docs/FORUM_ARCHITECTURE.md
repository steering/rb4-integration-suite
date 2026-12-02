# Architecture overview for the forum

I combined scanner forwarding, iScope monitoring and preset rotation into one Manifest V3 extension, with shared configuration and diagnostics. It is a third-party project maintained by Steering; support stays with the project, not Rage System Limited.

**Capture:** the scanner observes textual WebSocket messages from the open i5c0ut page. iScope observes successful textual Fetch/XHR responses and reads a response copy without holding up the site's original Fetch response.

**Bridge and worker:** a bridge forwards captures from the page to the service worker. The worker validates the sender, origin, module and packet size, reads the configured API key and sends JSON to the configured RB4 Hub. The page hooks receive enable/disable flags, not the key.

**RB4 contract:** scanner keeps Type 1 / Version 2, while iScope keeps Type 10 / Version 1 and Url. Text is UTF-8/Base64 encoded and the original JSON field names are preserved. Both POST to /ScoutPost on the HTTP port selected by the user; 81 is no longer a fixed requirement.

**Preset rotation:** the worker owns the schedule and allows one eligible tab to apply the site clicks. It saves the next queue position and due time before allowing a reload.

**Delivery:** the bounded queue permits three simultaneous POSTs with a 10-second timeout. Explicit failures pause future sends; resuming allows new captures without replaying failed packets. HTTP acceptance is kept separate from insertion because the Scout Endpoint queues work internally.

**Interface:** clicking the toolbar icon opens the full, resizable window directly. Further clicks focus the existing window. The integrated How To explains how to obtain the RB4 integration API Key, select a cache, configure the port and enable the required modules.

The Suite uses HTTP(S) to the configured reachable Hub address and port. It does not use RB4's gRPC client/server connection. Logs and exports are sanitized; source code is distributed under GPL-3.0 with original credits retained.


## 1.3.1 clarification

The Hub may run on another computer if Chrome can reach its address and port. Users enter the base address; the Suite adds ScoutPost. Remote access is requested per host/protocol when saving. The API Key GUID can be edited or regenerated, and looks up associated caches; RB4 ignores unknown keys. Corporate attribution is Rage System Limited.
