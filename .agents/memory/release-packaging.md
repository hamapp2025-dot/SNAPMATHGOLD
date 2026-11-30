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
