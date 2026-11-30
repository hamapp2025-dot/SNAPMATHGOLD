---
name: SnapMath product requirements
description: Owner-stated product targets, distinct from what the imported branch currently implements.
---

SnapMath Academy is an Arabic math app for Jordanian Tawjihi Grade 12 students.
The owner specifies Expo/React Native, RevenueCat, and Manim lessons in a
3Blue1Brown style. Arabic is the main language; English is also required.
Keep the current AI provider unless switching is trivial and verified; the
earlier request for Claude does not require a provider migration. Supabase was
named in the product brief, but do not migrate existing auth/storage by default.

Required Premium plans:
- Monthly: $9.99 per month, product ID `premium_monthly`.
- Semester: $39.99 per six months, product ID `premium_semester`.
- Annual: $69.99 per year, product ID `premium_annual`.
- Seven-day trial.

The owner reports the store setup uses one subscription group named
`SnapMath Premium`, with a one-week introductory trial on each product,
availability in 175 countries and English/Arabic names. Six months is the
owner-confirmed Semester renewal period, not merely a suggested duration.

Keep bundle/application identity `com.hamzaacademy.app`, used by build 61.
SnapMath belongs to the owner's same Apple Developer account and company.
The owner requires Expo/EAS ownership under `hamzeh-dev`, the same account as
Turnly and Caaaards, not the previous `zamza` account. The owner identifies the
Apple company/team as TAYYAR; verify its actual team identifier rather than
treating the display name as a signing identifier.
Remove confirmed foreign/obsolete active team/company/account references
safely; do not assume an unfamiliar identifier is foreign and delete a working
service. List owner-only sign-ins when verification or replacement needs access.

Only one Premium unlock is intended. Remove legacy Bronze/Silver/Gold products
and copy without blindly revoking valid existing subscriptions.

When purchases are unavailable, retain the agreed plan prices as display-only
reference pricing and use a neutral temporary-unavailability message. Never
substitute setup instructions, preview entitlements or a saved plan preference
for a real purchase. Live store prices and verified trial terms take precedence.

Narration will be supplied later using the owner's ElevenLabs voice. Keep audio
slots ready and flag lessons without narration; do not fake narration or imply
that a silent lesson is narrated.

The owner wants BoldVoice's full teaching method adapted to SnapMath:
- An 8–12-question onboarding diagnostic across units and a personalized starting level.
- A leading Today's plan card for 10–15 minutes: one short lesson, practice and review.
- Meaningful 1–3-minute concept clips with chapter markers, immediately followed by 2–3 questions.
- Typed or photographed student working checked step by step, with the first wrong step, explanation and hint/retry rather than just a final answer.
- Scheduled review of missed questions and weak skills.
- Skill mastery bars, an overall score, streaks, a weekly summary and an improvement moment.
- A clean flow with one dominant action per screen, minimal clutter and smooth transitions.

Keep Turnly's look, support EN/AR, preserve math rendering and provide bilingual
screenshots as each part becomes usable. Appearance work comes first.

The owner tested the first teaching pass and said they did not see the
BoldVoice flow. The target is a connected, visible student journey, not merely
separate placement, plan and practice features:
- Goal and level questions → placement → a dedicated personalized-plan reveal.
- Home shows today's lesson prominently, an upcoming lesson path grouped by
  unit, daily streak and daily-goal ring.
- Each lesson connects short teaching media, guided step-by-step practice,
  per-question scores and an instant-feedback/try-again loop.
- Each lesson ends with results showing score, what improved, earned XP and
  the streak update.
- A Progress tab includes topic percentages, history chart and weekly report.
- Daily-goal reminders are part of the journey.

**Why:** The owner explicitly corrected the earlier interpretation after
testing; independent feature availability did not meet the requested flow.

**How to apply:** Verify the actual first-launch and returning-learner routes,
including ordinary lesson entry points, and provide EN/AR evidence for each
screen. Do not call the journey complete based on isolated feature screenshots.

Do not push, publish, or create release builds without the owner's confirmation.

**Why:** The owner explicitly supplied and then revised these product
requirements when approving the finish plan. They describe the target, not
proof that the checked-out branch already meets it.

**How to apply:** Evaluate current implementation against these targets and
report discrepancies honestly. Reconcile existing store records and provider
ownership before changing identity or migrating authentication/storage.
