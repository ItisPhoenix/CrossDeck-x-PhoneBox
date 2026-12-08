# CrossDeck X PhoneBox — integration plan

## Scope and evidence
Original CrossDeck main: https://github.com/ItisPhoenix/CrossDeck/tree/adf8b6e708afb5000051bd1abf9429a967262365 (MIT); not CrossDeck Connect, not the crossdeck-3.0 branch. PhoneBox base: upstream v0.10.20, with working OpenCode patches. Integration development only on crossdeck-integration; no Actions, all commits [skip ci]. Do not change the original CrossDeck repository.

Reviewed CrossDeck ProfileStore/Models.cs, ProfileStore.cs, Actions/ActionExecutor.cs, Server/WebSocketServer.cs and README; PhoneBox Config.cs, ControlDeck.Models.cs, ControlDeck.cs, Shortcuts.cs, RuleEngine.cs, Program.cs and widgets.json. PhoneBox already includes a comprehensive native control deck. The principal integration value is CrossDeck's profile-centric UX, migration and missing controls, not a second host.

## Feature parity and mapping

| Original CrossDeck | PhoneBox existing capability | Integration work |
| --- | --- | --- |
| Hotkeys | Shortcut builtin:keys; hotkeys widget | Normalize key aliases, preview and validate before import. |
| Launch app / open URL | Host-owned shortcuts, app-dock/project-launcher | Preserve target on PC only, validate paths/URLs, show unresolved targets. |
| Media controls | Media remote, native audio/media APIs | Map supported transport controls; test state and unavailable media. |
| Text snippet | builtin:text, snippets widget | Never send snippet text in public config. |
| Run command | Host-defined shortcuts/scripts | Import disabled pending explicit owner approval; do not accept shell text from phone. |
| Multi-action / macro playback | builtin:macro, MacroFlow, macro-pad, wait/shortcut steps | Convert ordered child actions with delays, supported depth/ranges, deterministic results. Do not silently truncate. |
| Long press | Shortcut.LongPress references another registered shortcut | Preserve valid action bindings, clear dangling references with preview warning. |
| Dials and audio mixer | volume, brightness (DDC/CI), app-volume, audio-mixer, device-volume | Reuse native controls. Handle per-app target resolution, keyboard-step dials, laptop fallback and dial-tap actions explicitly. |
| Dynamic profiles | Pages, page buttons, RuleEngine app-in-front and goto; DeckProfile is audio/action profile, not CrossDeck layout | Map each profile to a deck page group; keep stable profile IDs and explicit active profile. Reuse rules with manual override/debounce. |
| Nested folders / button groups | Pages, page buttons, shortcuts | Add grouped navigation, back stack, per-profile folder boundaries, grid and group UI; detect cycles. |
| Custom icons | ShortcutIconUploads and ShortcutIcons | Local-only migration, validate image size/type and strip paths. Preserve per-button labels and order. |
| Live state buttons | Shortcut toggles/pushed state; ControlDeck snapshots | Map real media, mute, volume, focus state; never infer success from a tap. |
| Running app switcher | App dock, app catalogue; no proven equivalent to original running-window grid with close/focus | Add Windows window enumeration/opaque ID adapter, explicit close control and per-widget opt-in. |
| Macro recorder | Macro playback already supported; recorder not proven | Add desktop-only recording via original Windows implementation; visible record/stop, no keystroke capture outside deliberate session. |
| Bidirectional editing | Settings page and config version; phone widget controls do not expose raw command editing | Keep local editing authority initially. Phone rearrange/switch only via validated IDs and revisions; security review before adding any editing API. |
| Pairing, reconnect | PhoneBox USB and paired Wi-Fi/TLS | Reuse existing security and transports; no second WebSocket host, PIN, certificate or LAN port. |

## Architecture decision

Rejected: running two independent hosts and forwarding arbitrary action calls. This would duplicate profile ownership, pairing, background processes, state, error handling and trust.

Chosen: PhoneBox as one host/config/transport authority; CrossDeck becomes a bounded feature layer over existing control primitives. Keep a namespaced imported profile representation referencing existing PhoneBox shortcut/control IDs. PhoneBox's config revisions are authoritative. Do not overload audio DeckProfile with layout/profile semantics. Initial migration can use existing upstream-signed app and existing widgets.

### Model
- SourceProfileSet, SourceProfile, SourceButton, SourceAction: read-only import DTOs matching original JSON.
- DeckLayoutProfile: stable profile id, label, optional foreground process match, root and folder pages, ordered button/dial references.
- DeckItemRef: registered action ID, optional held action ID, optional folder target; exactly one primary meaning.
- ImportPreview: proposed changes, unsupported items, collisions, missing targets/icons, source hash and destination config revision. No side effects until confirmed locally.
- Execution result: existing PhoneBox DeckResult; show unsupported, offline, refused and failed states instead of pretending to succeed.

### Ownership and flow
Original profile JSON -> local importer preview -> explicit approval -> ConfigStore revision-checked commit -> existing PhoneBox panel pages/shortcuts/controls -> paired phone sends registered IDs -> native action executor -> live state/result. Commands, text and file paths remain on host. No network requests for import. No new LAN route for V1.

## Staged implementation

### C1 — Non-destructive importer and parity demo
Build isolated parser/validator. Bound document size, depth, item counts, delays and paths; preserve stable IDs and original files. Detect duplicate IDs, missing folder targets, recursion and collisions. Generate preview for sample profile with hotkey, launch, media, snippet, action chain and dials; no auto-execution. Commit using config version and backup. Reuse actual PhoneBox widgets and render on connected phone. Test import idempotence, malformed data, failure/rollback, Unicode, data redaction.

### C2 — Deck workspace and navigation
One CrossDeck workspace with profile picker, fixed grid, folders/back, long press, button groups and dials. Use generated pages and registered control IDs first; preserve existing dashboard. Add manual profile selection and app-in-front switching through existing RuleEngine, with deterministic conflict priority, debounced foreground and manual override. Validate repeated navigation, reconnect, hidden pages and multiple layouts.

### C3 — Advanced control parity
Port only missing pieces: Windows running-window state and focus/close, macro recorder, remaining dial behaviors, live launch/focus indicators, icon migration. Gate close/record/commands explicitly; validate target identity at execution, rate limit where appropriate, handle cancellation and partial chains. Use existing mixer/brightness and media APIs. Tests for focus race, device disappearance, repeated taps, unauthorized IDs, invalid values and no leaked secrets. Physical Windows + Android acceptance.

### C4 — Product polish and release
Use one consistent layout/style across original PhoneBox and CrossDeck workspace. Charlie head can stay on the dashboard; real Charlie status integration is independent. Avoid duplicating app settings/notifications/foreground services. Verify Android WebView, landscape/portrait, reduced motion, battery/thermal and reconnect. Full local tests; no CI. Preserve upstream update baseline, merge carefully and validate conflicts before local fork release.

### Android signing decision
V1 importer/pages/controls use unchanged upstream-signed APK. If later custom native panel code is required, use an explicitly planned custom Android package and signing key, migration/export and update channel. Do not silently uninstall the existing official app or try to sign an incompatible APK as an upgrade. Web custom widgets can provide limited UI before this decision, but should not become a parallel insecure command system.

## Definition of done
Feature-by-feature acceptance with real device and actual result, one host and one authoritative configuration, no duplicate execution, existing PhoneBox pages/OpenCode/updates intact, local build/test evidence, rollback, and no GitHub Actions usage. Original source stays unchanged. This is a code-grounded implementation plan, not a claim that CrossDeck has already been ported.
