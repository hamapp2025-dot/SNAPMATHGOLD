---
name: Native video teardown
description: Why expo-video calls must be guarded, and why the error screen's network detection is narrow.
---
expo-video releases the native player in its own unmount cleanup, and that runs before the component's later cleanups. On iOS, calling pause/play on a released player throws "Calling the 'pause' function has failed". This broke onboarding step changes in TestFlight build 68.
**Why:** the root ErrorBoundary used to treat any message containing "failed" as offline, so the student saw "Cannot reach server".
**How to apply:** route every imperative player call through the safe-call helper. Wrap teacher videos in a local boundary that falls back to the still image. Keep the network-error keyword list specific. Web does not reproduce this, so verify it on a device.
