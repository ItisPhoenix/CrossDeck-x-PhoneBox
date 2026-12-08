# Charlie Buddy widget — planned

Replace or extend PhoneBox's existing Pet widget with an optional Charlie Buddy character, retaining the original slime. Actual Charlie Buddy source has a local 3D GLB character (about 3.2 MB), face presets, calibrated controls and accessories. Do not publish the character assets or private project code in this public fork without a separate owner decision about distribution.

## V1: local character skin
Keep the existing pet mood engine, visibility/pause rules, reduced-motion handling, touch response, quota/session/system signals and optional sound. Add a Charlie Buddy presentation option. Use a locally installed, versioned, bounded-size asset bundle and a lightweight animated representation suitable for older Android WebViews; avoid a full 3D engine by default. A genuine 3D rendering mode can be optional after profiling. Fall back to the original pet if assets are absent or invalid.

## V2: real Charlie connection
Charlie Buddy remains the existing Windows interface to the Ubuntu Chief. PhoneBox is an additional presentation surface, not a new intelligence or memory system. A local authenticated adapter should provide only explicit read-only state: availability, idle/listening/thinking/working, notifications and completion. Show unavailable on disconnect rather than fabricate activity. Do not expose prompts, credentials, memory, private chat or unrestricted execution to PhoneBox. Voice/chat/actions are later opt-in features, with existing Charlie authorization and no duplicate execution. No new unauthenticated network listeners.

## Acceptance
- Idle, work, success/failure, sleep, touch, offline and reconnect are distinguishable.
- No asset, credentials or personal config included in the public fork.
- Original pet and dashboard remain functional; reduced motion and off-screen pause verified.
- Real phone performance, CPU/RAM/temperature and compatibility checked before release.
- Android asset delivery must use a verified supported path or an explicitly signed separate app; never replace upstream APK with an incompatible signature.

Status: design prepared; Charlie rendering and live adapter not implemented yet.
