---
name: Release asset packaging
description: Runtime assets, native build completion, TestFlight upload, and Apple processing require separate evidence.
---

Check EAS exclusions against the actual native export's runtime assets whenever
lesson-media mappings or release packaging changes.

**Why:** A captioned lesson video was wired into the player while an older EAS
exclusion still classified it as unused. Local native JavaScript export passed
because the file existed locally, but an archived source upload would omit it.

**How to apply:** Verify that every exported application asset is tracked and
not excluded from EAS uploads. Keep generated exports, screenshot galleries and
other QA outputs excluded; do not confuse successful JavaScript export with a
signed native build or completed TestFlight upload.

## TestFlight upload verification

Verify automatic TestFlight uploads separately from native build completion.
EAS records automatic iOS submissions as separate `EAS_SUBMIT` workflows.

**Why:** Build details alone did not expose the upload outcome, and an
authenticated Expo connection did not imply an authenticated browser session.
The submission workflow supplied the upload result without another owner login.

**How to apply:** Correlate the submission with the correct project and build,
then verify the upload job and Apple's upload acknowledgement. Do not create a
duplicate submission just because build details omit its status. An upload
that skips waiting for Apple processing is not evidence of “Ready to Test.”

## iOS app icon lives in the committed native project
Because `ios/` is committed, EAS does not regenerate the icon from app config; it ships the PNG in the native AppIcon asset catalog. A solid-white placeholder there produced a blank TestFlight icon (build 66) even though the JS logo looked fine.
**Why:** Blank icon reached the owner's phone.
**How to apply:** After any icon change, regenerate with the icon script and confirm the native AppIcon PNG is the brand mark, 1024x1024, RGB with no alpha. A clean temp prebuild should produce a byte-identical file.

## Cloud install must not depend on GitHub binary downloads
`ffmpeg-static` downloads a binary from GitHub in its install script. A transient download failure failed `npm ci` on EAS. It is now optional because only local media scripts use it.
**How to apply:** Make tools that download binaries at install time and are not needed by the app optional.

Cloud builds started through the Expo MCP cannot add new iOS capabilities. The App Store profile "SnapMath App Store 2026" lacks Sign in with Apple, and adding the applesignin entitlement fails at codesign. Setting EXPO_APPLE_TEAM_ID/TEAM_TYPE in eas.json lets the worker authenticate with the stored ASC key, but it still reuses the old profile.
**Why:** capability sync and profile regeneration only happen when eas-cli creates or repairs credentials with Apple auth (interactive).
**How to apply:** the owner must enable the capability on the App ID and regenerate the profile (an interactive `eas build`, or the Apple portal plus `eas credentials`) before the entitlement and `appleSignInEnabled` are turned on. To check what a profile allows, read embedded.mobileprovision inside the built .ipa.
