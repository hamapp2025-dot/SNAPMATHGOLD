---
name: Free Snap Solver scans
description: Owner rule for free users' scan allowance and where it is enforced.
---
Free users get 3 Snap Solver (photo) scans before the paywall; the app counts per account locally and the AI proxy allows FREE_VISION_SCANS (default 3) per signed-in uid in memory.
**Why:** owner request for build 86.
**How to apply:** the Render-hosted AI proxy only enforces this after it is redeployed; in-memory count resets on proxy restart. Arabic UI name for the feature is "حلّ بالصورة", AI coach is "المدرّب الذكي".
