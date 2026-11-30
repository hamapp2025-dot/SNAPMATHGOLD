---
name: Release asset packaging
description: Native export success does not prove that an EAS source archive includes every runtime asset.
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
