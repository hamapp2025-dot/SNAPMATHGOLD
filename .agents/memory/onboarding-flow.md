---
name: Onboarding flow decisions
description: Order of onboarding screens, guest-to-account handoff, voice and social-proof rules for the BoldVoice-style flow.
---

Account creation comes after the plan reveal and before the paywall (owner approved, Dec 2026). Guests must still be able to skip sign-up and reach the paywall.
**Why:** BoldVoice parity, and App Store 5.1.1 (no forced account before purchase).
**How to apply:** Guest answers and placement must be captured *before* the sign-in call and handed to the new uid afterwards; auth listeners switch the local data owner on sign-in and would otherwise hide the guest's data.

The paywall reviews row only shows real reviews from a config list, empty by default. Analysis-screen quotes are teacher study tips, and the 4-week chart is labelled as an estimate.
**Why:** No real reviews exist yet; the owner must not ship invented testimonials.

Onboarding teacher clips play with sound (owner says they carry the teacher's voice). Home and chapter clips stay muted loops. Web starts muted until the visitor has interacted.

On web, Arabic layout already runs right-to-left, so `isAr && row-reverse` double-flips rows, and `left:` positions are not mirrored. For charts and progress fills, position by computed coordinates or an explicit `rtl` anchor rather than relying on row direction.
