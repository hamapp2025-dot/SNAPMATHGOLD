# Appearance and connected learning

This is development work only. No push, release build, upload or publishing is
authorized by the current request.

## What is implemented

- Per-device Light / Dark / System appearance, instant updates and live device
  scheme tracking. Legacy preferences migrate without requiring Premium.
- A saved ten-question placement assessment spanning all curriculum units.
- A personalized daily lesson → practice → review plan, retained for its day.
- Twenty-six bounded concepts from the existing twenty-four lesson assets.
  The first long original has three reviewed chapters. Already-short videos
  remain short; they are not looped or padded to claim a longer duration.
- Real video end boundaries, posters, partial-playback persistence and an
  optional portrait expansion for readable original formula artwork.
- Immediate questions after concepts, corrections/retries, scheduled retrieval
  of misses, skill estimates, coverage, streaks and weekly activity.
- Normal practice and answered exam questions feed the same learning evidence
  and review queue. Hint-assisted work and repeated same-day attempts do not
  inflate independent mastery evidence.
- A Premium own-work screen for typed steps or photo transcription, explicit
  transcription confirmation, first-error feedback and retry. It reuses the
  existing authenticated AI transport/provider. Invalid or uncertain structured
  responses fail explicitly rather than inventing feedback.

## Important boundaries

- **New learning evidence is local and account-scoped on each device.** Guest
  evidence is separate. Existing legacy cloud sync is unchanged; this new
  learning record is not yet a cross-device cloud record.
- Learning scores are estimates from independent answers, not exam accuracy.
  Unassessed skills remain unknown. Improvement is reported in percentage
  points, not a misleading relative percentage.
- Misses return on a local-calendar schedule. When nothing is due, the plan
  calls its extra questions quick recall, not scheduled review.
- Existing equations, formula renderers, artwork and math fonts were not
  replaced. Bounded concepts use the existing media; original full lessons
  remain available through the original player.
- Narration is unavailable. No generated or temporary narration is presented
  as the owner's voice. Some concepts remain shorter than one minute.
- A legitimate signed-in Premium test session is still needed to verify live
  AI feedback and photo transcription. Contract/schema tests are not evidence
  of mathematical accuracy from a live provider.
- Web captures do not verify native camera permissions, Apple/Google sign-in,
  store purchases, restore, native haptics or device video behavior.

## Reproducible checks

```sh
node node_modules/typescript/bin/tsc --noEmit
npm run test:learning
npm run check:design
git diff --check
```

The CI configuration includes the lesson and learning regression suite for the
next owner-authorized push. It has not been run on GitHub for these local edits.

## Screenshot and interaction evidence

The completed development pass had 26 passing regressions and four successful
connected journeys (EN/AR × Light/Dark), with 76 captures, no uncaught page
exceptions and no document-width overflow. Actual playback resumed after a
reload, bounded clips opened practice, completed plans survived reloads and
misses returned under the labelled next-day QA clock. Separate read/write
fault tests preserved the original assessment and recovered without duplicate
answers. Video bounds were checked in both compact and expanded modes after
correcting a real web intrinsic-size cropping issue.

- Appearance gallery: `generated-artifacts/snapmath-appearance/gallery.html`.
  The appearance-stage audit contains 128 route/language/theme combinations:
  116 rendered views and 12 legitimate Premium gates. Protected content was not
  bypassed. This archive precedes the connected-learning Home replacement.
- Current learning gallery: `generated-artifacts/snapmath-learning/gallery.html`.
  Its adjacent audit records each successful capture and assertion, including
  failures if a run did not finish.
- `scripts/capture-learning.cjs` uses isolated synthetic guest profiles, genuine
  UI answers and real-time video playback. Incorrect placement answers are
  deliberate test fixtures. Next-day review uses an explicitly labelled QA
  clock. No fake student history, purchases, entitlements or AI responses are
  inserted to claim a passing test.
- `scripts/verify-learning-storage.cjs` injects read/write failures only into a
  separate isolated QA profile to check that failures preserve existing data
  and successful retries do not duplicate answers.

Both browser scripts accept an optional Chromium executable path. They use the
running Replit development preview and do not build a release artifact.
