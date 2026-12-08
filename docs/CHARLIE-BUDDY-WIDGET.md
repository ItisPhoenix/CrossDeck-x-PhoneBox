# Charlie Buddy head widget

## Implemented and physically verified — 2026-12-08

The existing Pet slot on Home Opencode (4×3 cells at x=8, y=3) now renders the original Charlie Buddy 3D head. The local exporter reads the existing GLB, selects original head-weighted triangles, preserves authored materials, facial meshes and morph targets (including sparse accessors), and excludes body/arms/legs/scarf. This is not an image, recreated model or sprite.

Evidence: source GLB SHA-256 1d3eb067e38b735060ec910fa07cb4b967e690f54c7c933085d403c9303ee31a; exported head SHA-256 94fa94a00c228f4f1049d185c739b42152d983136ed5f98bffe162d4733cfaf8; 23,924 head triangles, six head primitives, 89 facial nodes, 16 face presets, 825,172-byte GLB. Local Chrome screenshot passed. USB-connected Realme RMX3151 screenshot showed the 3D head with the working expression and "AI working" while the sessions widget reported one working session.

## Local reproduction
From the integration worktree:
```powershell
node scripts/build-charlie-head.cjs 'D:\Charlie-Buddy\app' 'D:\Phone Box\.local-build\charlie-head-local'
```
Requires the owner's local Charlie app, its installed Three.js 0.180.0 and esbuild. The exporter produces charlie-head.glb, charlie-head-widget.html and manifest.json outside the repository. The HTML embeds geometry and renderer locally; there is no CDN or separate server. Paste it into a PhoneBox Custom HTML widget, transparent background, in the chosen Pet slot. Back up the existing config first; the original pet is recoverable. Do not commit the generated assets, personal configuration, local screenshots or Charlie's private source. The Three.js dependency is MIT; retain notices when distributing a bundle.

## Runtime and limitations
- Uses PhoneBox's existing sandboxed Custom HTML widget and existing phonebox.on('work'/'state'/'quotas') feed. No Android modification, new listener, new permissions or command execution.
- Shows original idle/working/happy/alert/concerned expressions from session status, CPU load, quota and touch. Idle blinking uses authored morph targets. Head rotates subtly in 3D.
- WebGL2 required; visible-only animation (IntersectionObserver plus document visibility), 30 FPS cap, reduced motion, bounded pixel ratio, resource cleanup. Physical rendering verified, but extended thermal/battery and offscreen behavior need profiling.
- Widget is a local configuration change, not a new signed APK. Existing upstream-signed APK and automatic fork updates stay intact. Bundle is ~1.68 MB; future optimization should split cached local assets from configuration if upstream supports that without relaxing security.
- The present working indicator represents PhoneBox AI session state, not Charlie Chief's own internal state. No simulated Chief connection, voice or chat.

## Next stage: actual Charlie connection
Expose an authenticated, read-only local Charlie status adapter only after confirming its existing approved interface. Charlie Buddy remains the Windows interface to the Ubuntu Chief; PhoneBox is another presentation surface, not another agent. Map verified availability, listening, thinking, working and completion into authored face presets. Do not expose private chat, memory, credentials or unrestricted actions. Voice or command execution remains opt-in and routed through existing Charlie authorization. Preserve the original slime option, accessibility and offline fallback in any eventual native implementation.
