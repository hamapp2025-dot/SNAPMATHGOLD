# SnapMath Academy

This project is the existing Expo SDK 54 application. Keep its Expo/React Native
stack and the existing `services/ai-proxy` backend.

## Product and release constraints

- Arabic is the primary language for Jordanian Grade 12 Tawjihi students; English
  is also supported.
- Preserve application identity `com.hamzaacademy.app`; increment synchronized
  iOS build numbers for owner-approved releases after checking build history.
- Use one Premium entitlement with the monthly, six-month, and annual products.
- Lesson narration is not verified. Do not imply that silent clips are narrated;
  owner-recorded audio will be supplied later.
- Do not push, publish, create release builds, submit to stores, or make live
  purchases without separate owner approval.
- Do not migrate Firebase, replace the AI provider, or remove existing customer
  data or store products based on an assumption.
- The owner-supplied Turnly design specification is `docs/TURNLY_DESIGN_SYSTEM.md`;
  use it as the source of truth for SnapMath styling and motion.

## Web preview and dependencies

The `SnapMath web preview` workflow serves port 5000 using the standard Expo web
command. PDF rendering is isolated behind platform-specific components so the
native PDF package does not prevent the web bundle from compiling.

The root package declares Node 20.19 through 20.x, compatible with Expo SDK 54.
The lockfile pins the transitive `tar` override to a Node 18+ release rather than
the earlier Node 22-only release.

## Verification boundaries

RevenueCat configuration can be inspected through the attached integration.
Store-console trial eligibility, live localized prices, Google sign-in setup,
native Apple sign-in, purchases, restore, and camera use still require their
respective owner-configured services and supported native test surfaces.
See `OWNER_ACTIONS.md` for the exact owner sign-ins and remaining launch checks.
## Turnly UI

Use the owner-supplied specification in `docs/TURNLY_DESIGN_SYSTEM.md`.
The shared palette, typography, text/input and interactive components are the
design reference for active Expo screens. Midnight and Light are available.
The Home flow resumes a validated last-visited lesson and uses real progress.

Run `npm run check:design` for the design-token/font/resume regression checks
and `npx tsc --noEmit` for TypeScript checking. Neither creates a release build.
Do not claim native blur, haptics, keyboard accessories or store billing were
verified merely because their web equivalents render.
