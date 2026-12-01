---
name: Browser evaluation
description: Avoid false runtime failures from language initialization inside PDF and third-party subframes.
---

Browser-test language initialization must target only the top frame, not every
newly attached iframe. Retain error stacks when recording browser exceptions.

**Why:** The browser's built-in PDF viewer exposed null local storage. A
context-wide initialization script tried to save SnapMath's language inside
that viewer, creating an anonymous `setItem` exception that looked like an app
textbook failure. A clean browser without the injection did not reproduce it.

**How to apply:** Guard test initialization with a top-frame and storage check.
Distinguish harness faults from application faults before changing app behavior;
never suppress genuine app errors to make screenshots pass.

Screenshot readiness must include complete removal of both the app's font
loader and launch overlay, not just font readiness, a fixed delay or successful
clicks. Keep an explicit startup-readiness observation for every captured image.

**Why:** The owner found the startup logo and large gold glow over delivered
paywall and unit screenshots even though the interaction checks passed. The
overlay allowed clicks through it, and fixed delays did not account for cold
fonts or an interrupted launch animation.

**How to apply:** Wait for real startup completion, assert overlays are unmounted,
and record readiness with each capture. Do not hide DOM elements or disable the
app's splash to obtain clean screenshots. Verify stalled animation completion
cannot strand the actual app behind startup UI.

Startup readiness does not prove that the intended destination screen loaded.

**Why:** A fresh guest's root URL legitimately opened the intro flow after
startup finished. A capture labelled as Home therefore showed intro content,
not a stuck launch overlay.

**How to apply:** Assert a destination-specific heading or control before
labelling a screenshot. Use the intended public route; do not bypass sign-in,
entitlements or startup UI to obtain the desired image.

React Native video test IDs may not reach Expo Video's web DOM.

**Why:** The actual HTML video played and resumed correctly, while a test waiting
for the native-style test ID failed. That was a harness selector problem, not
evidence of failed playback.

**How to apply:** Inspect the rendered DOM and verify the real media element's
advancing playhead. Keep native and web selector assumptions separate.

The web preview workflow runs Expo with `CI=1`, which disables Metro file
watching: code edits are not served until the workflow is restarted.

**Why:** A full screenshot pass after fixes silently captured the old bundle;
every "fixed" screen looked unchanged until the workflow was restarted.

**How to apply:** Restart the preview workflow after every batch of code edits
and before any capture or browser verification.
