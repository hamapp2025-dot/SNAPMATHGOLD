# SnapMath evaluation workspace

This workspace uses the existing Expo SDK 54 application on `launch-hardening`.
The backend remains in `services/ai-proxy`; do not replace it with the backend-only
default branch.

## Current approved scope

The evaluation is complete. The owner approved the finish plan for background
implementation, using Turnly's actual design system and BoldVoice-style focused
learning. Turnly source must be supplied before an exact visual match can be
claimed. Keep build-61 bundle identity `com.hamzaacademy.app`, the owner's Apple
account/company, the existing AI provider unless a switch is trivial and
verified, and one Premium entitlement with monthly/semester/annual plans.

Narration will be recorded later by the owner; prepare slots and honestly flag
missing audio. Do not fabricate narration. No pushes, publishing, release
builds, store submissions or live purchases without separate owner approval.
No Apple/Google checkout or authenticated account changes were performed during
the evaluation.

## Web preview

The configured `SnapMath web preview` workflow serves port 5000:

```sh
CI=1 EXPO_NO_TELEMETRY=1 NODE_OPTIONS="--require ./generated-artifacts/snapmath-evaluation/preview-adapter.cjs" npx expo start --web --host lan --port 5000
```

This is a **diagnostic preview**, not an unchanged production app. The ignored
evaluation adapter substitutes an explicit unavailable message for the native
PDF viewer. Without it, the textbook route's top-level `react-native-pdf` import
prevents the entire web bundle from compiling. All other app source is unchanged.
Authentication and paid-access checks remain intact.

Local dependency installation required:
- Updated resolution within the existing Expo SDK 54 range.
- `react-native-web-webview`, missing from the original manifest.
- Explicit newer resolutions for `websocket-driver`, `shell-quote`, `protobufjs`,
  and `tar` because the original lockfile hit the package security firewall.

These are evaluation setup changes, not certified dependency upgrades. In
particular, the selected tar version declares Node >=22, while this environment
uses Node 20; review compatibility before accepting a release dependency update.

## Evidence

Evaluation files, screenshots, inventories, and the self-contained gallery are
under `generated-artifacts/snapmath-evaluation/`, excluded from Git and publishing.
Use the delivered Library files for the report/gallery. Historical screenshots
already committed by the repository are not fresh evaluation evidence.

`npx tsc --noEmit --pretty false` passed during the evaluation. This is not a
native device, billing, camera, or signed-in end-to-end certification.
