# CrossDeck X PhoneBox updates — zero GitHub Actions policy

Repository: ItisPhoenix/CrossDeck-X-PhoneBox, MIT fork of ersinkoc/phonebox. Actions are disabled at repository level. All owner commits use [skip ci]. No hosted build/artifact jobs or scheduled CI. The initial 0.10.20 release was built before this policy and is retained.

## Local workflow

Use PowerShell 7 with authenticated gh, Git and .NET 10 SDK. From the fork checkout:
- `pwsh -File scripts/fork-local-release.ps1` — check upstream stable release; read-only.
- `pwsh -File scripts/fork-local-release.ps1 -Publish` — only when upstream is newer: create isolated local clone, merge release tag, run full agent tests, build Windows x64 locally, verify the unchanged upstream-signed APK against upstream checksums, generate checksums, push without force, publish draft then release. Stop on conflicts, version mismatch, failed tests or concurrent changes. Keep local evidence; do not publish partial or untested output.

The script does not start a scheduled task. Upstream releases must be checked/run locally until the owner chooses unattended local scheduling. Installed clients can automatically receive published fork releases through Settings > Updates > Repository. A release is not a GitHub Actions artifact; release binaries still occupy release storage and bandwidth. Do not automatically delete older releases. The installed Android app keeps its upstream signing identity; a custom APK needs its own package/signing/migration plan. The Windows agent is unsigned and may trigger SmartScreen. No secrets, personal configs, Charlie assets or local build files in Git.

The original upstream workflows are retained for history but cannot run while Actions are disabled. The fork-specific scheduled CI workflow has been removed. Do not re-enable Actions or use upstream signing workflows without owner approval.
