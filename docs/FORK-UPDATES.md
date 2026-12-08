# PhoneBox fork update policy

Repository: ItisPhoenix/phonebox (public MIT fork of ersinkoc/phonebox).
Official source releases remain the baseline; custom changes are maintained in main.

The Fork upstream sync and Windows release workflow checks the latest stable upstream release every six hours and can be triggered manually. It merges the exact upstream release tag with fork main (no force pushes), runs the Windows agent regression suite, builds Windows x64, verifies the original Android APK against upstream SHA256SUMS, and creates a separate numeric release tag in the fork. Publication requires the tested Git tree to match the merge tree and fork main not to have changed concurrently. Conflicts, failed tests or missing/invalid APK checksums block publication. If a draft release fails, inspect it manually; never overwrite a known-good release or downgrade clients.

Only the Windows x64 agent is customized. The fork-built agent is unsigned (not signed with upstream SignPath certificate), so Windows may present SmartScreen warnings. The Android APK is preserved byte-for-byte from upstream, signed by the upstream developer; no private signing material is required. Other operating systems are not supported by this fork release pipeline. Future custom Android features require a separate app identity/signing strategy.

Once the initial fork release and assets are verified, set the local update repository to ItisPhoenix/phonebox and keep automatic updates on. Until then keep the existing official feed enabled. A release of the same numeric version does not force an update; the existing local patch is already installed. Future upstream versions will trigger the normal updater using fork release assets. GitHub schedule timing is best-effort; conflicts and failing tests require maintenance. Keep local recovery backups and review upstream releases.

The original upstream workflow and notices remain present. Do not run the upstream signing/release workflow in the fork without the proper signing credentials. Do not commit local PhoneBox configuration, OpenCode auth files, binaries, tokens or build outputs.
