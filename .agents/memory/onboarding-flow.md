---
name: Onboarding flow decisions
description: Order of onboarding screens, guest-to-account handoff, voice and social-proof rules for the BoldVoice-style flow.
---

Order follows BoldVoice exactly (owner's 32-step list, Dec 2026): welcome → questions part A → sign-up (step 10, skippable) → questions part B → summary → "plan contains" → two-part paywall (trial timeline, then Annual/Monthly) → teacher-led placement → plan → Home. The old order (sign-up after plan reveal) is superseded. Answers persist as one JSON record plus the current step so the flow resumes after auth or restart. Guests must still be able to skip sign-up.
**Why:** BoldVoice parity, and App Store 5.1.1 (no forced account before purchase).
**How to apply:** Guest answers and placement must be captured *before* the sign-in call and handed to the new uid afterwards; auth listeners switch the local data owner on sign-in and would otherwise hide the guest's data.

The paywall reviews row only shows real reviews from a config list, empty by default. Analysis-screen quotes are teacher study tips, and the "first step" growth chart is labelled as an illustration. The annual SAVE badge is computed from real prices (about 42%, not 50%).
**Why:** No real reviews exist yet; the owner must not ship invented testimonials.

Onboarding teacher clips play with sound (owner says they carry the teacher's voice). The Home "Today's plan" clip is a large coach card that speaks once per session with captions, then waits for replay (owner asked for BoldVoice-style coach). Chapter clips stay muted loops. Web starts muted until the visitor has interacted.

A guest goes to Home only when the guest journey stage is `complete`; name/onboarding flags alone are not enough (owner saw build 66 skip onboarding for "ضيف").
**Why:** older builds left guest name + onboarding_done set without the full journey.

Launch: native splash, JS loading view, launch overlay and the intro all show the same mark (assets/splash-logo.png, 132pt on #070B17) so the handoff is seamless; regenerate it with the icon script, and copy native splash files from a temp prebuild.

Appearance uses a new storage key; the old key is ignored on purpose so first run is dark/gold unless the student picks Light (owner request).

Sign in with Apple is hidden behind `extra.appleSignInEnabled` until the owner enables the Apple provider in Firebase; the applesignin entitlement was left out of the committed ios/ to avoid a provisioning-profile mismatch on non-interactive EAS builds — add both together. Email sign-in must switch the local data owner to the uid before reading onboarding flags.

On web, Arabic layout already runs right-to-left, so `isAr && row-reverse` double-flips rows, and `left:` positions are not mirrored. For charts and progress fills, position by computed coordinates or an explicit `rtl` anchor rather than relying on row direction.
