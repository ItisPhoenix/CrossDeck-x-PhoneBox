# CrossDeck integration — proposed architecture

Source: https://github.com/ItisPhoenix/CrossDeck/tree/adf8b6e708afb5000051bd1abf9429a967262365 (original CrossDeck, main, MIT). This is not CrossDeck Connect or the crossdeck-3.0 branch. Keep both original repositories and their history intact.

## Goal
One PhoneBox-based Windows agent and one Android dashboard with CrossDeck's Stream Deck-style capabilities. Preserve upstream PhoneBox monitoring, AI usage, USB/Wi-Fi pairing and updates. Preserve the original CrossDeck project's profile semantics, hotkeys, app launch, media, multi-action chains, macros, folders, dials, mixer and live state, rather than adding a second desktop server.

## Design decision
A) Run two independent hosts and a bridge. Quick prototype, but duplicates pairing, state, command authorization and tray processes.
B) Port CrossDeck behavior into a bounded Windows-only feature module using PhoneBox's existing transport, widget layout and configuration authority. Preferred. PhoneBox already has shortcuts, a big button, page buttons and macro-pad widgets. Extend these before inventing overlapping widgets.

For migration, import CrossDeck profiles through a local-only preview. Keep profile, folder and action IDs stable. Do not execute commands while importing. Import results distinguish supported actions, unsupported actions, missing icons and conflicting names. A user explicitly commits the preview; the original files remain read-only.

## Module boundaries
- CrossDeckImport: parse original ProfileSet, Profile, ButtonModel, ActionModel; validate bounded JSON and supported action types; generate import preview.
- DeckProfileStore: host-owned durable profile state, unique IDs and revision-checked edits; coordinate with PhoneBox configuration rather than independently rewriting its files.
- DeckActions: adapt existing PhoneBox shortcut/macro/audio functions. Port only missing CrossDeck Windows capabilities (e.g. brightness DDC/CI, macro recording, foreground auto-profile and window state); keep OS integration behind interfaces.
- Panel: reuse existing authenticated PhoneBox request gates. Phone sends only registered action IDs and validated dial values; no arbitrary commands from clients. State changes pushed to panel. Local settings editor owns command editing and import approval.
- No new LAN listener, no parallel pairing credentials, no weakening of USB/Wi-Fi request authentication. No secrets or personal profiles in the repository.

## Stages and acceptance
1. Inventory parity and importer: dry-run sample profiles; test unsupported actions, duplicate IDs, nested folders, Unicode, no side effects, conflict behavior. Preserve existing dashboard pages.
2. Reuse PhoneBox shortcut, macro-pad and page-button widgets for supported actions. Validate real hotkey, app launch, media and macro execution against registered IDs. One-click migration only after preview.
3. Add missing profile/folder navigation, dynamic icon/live state, app volume and brightness, macro recorder, foreground profile switching. Add reconnect, cancellation, bounds and unauthorized request tests. Match original CrossDeck behavior without reimplementing existing PhoneBox features.
4. Native Android UI only if required. The current fork update pipeline deliberately republishes the upstream-signed APK unchanged. A modified Android APK cannot update that signed app without the original signing key; use a separate package ID and our own durable signing key for a custom client, with an explicit migration plan. Never silently uninstall the official app.
5. Verify physical Windows + Android operation, security regression, signed APK upgrade behavior, update rollbacks and upstream merge conflicts before claiming full integration.

This document defines the next implementation stage; no CrossDeck runtime feature has been ported yet.
