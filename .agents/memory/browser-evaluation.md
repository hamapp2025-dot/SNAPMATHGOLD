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
