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
