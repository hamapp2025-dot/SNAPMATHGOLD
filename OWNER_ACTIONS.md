# Owner actions before launch

These checks need owner access; no production, store, or native changes were made.

Turnly's design specification is now available in `docs/TURNLY_DESIGN_SYSTEM.md`;
no additional source handoff is needed.

1. **Expo/EAS:** sign in to the Expo account that owns this app and confirm the
   current project owner and EAS project. The linked Expo connection could not
   read this project, so its existing identifiers were left unchanged. Preserve
   `com.hamzaacademy.app` and iOS build 61.
2. **Firebase and Google Cloud:** verify owner access to Firebase project
   `hamza-academy-9d832`, confirm Email/Password and Apple providers, and set the
   Google iOS/web OAuth client IDs (set in build 76; Google provider enabled).
   Remaining: set the app name/logo on the Google OAuth consent screen (it shows
   "project-287980652608"), and add the web origin if Google sign-in is needed
   on the web build. Exact values needed (then rebuild; the Google button appears once set):
   - Firebase Console → Authentication → Sign-in method → enable **Google**.
     Copy its **Web client ID** (`…apps.googleusercontent.com`) into
     `app.json` → `expo.extra.googleWebClientId`.
   - Google Cloud Console (same project) → Credentials → create an **iOS** OAuth
     client for bundle `com.hamzaacademy.app` (or take `CLIENT_ID` from
     Firebase's iOS `GoogleService-Info.plist`). Put it in
     `expo.extra.googleIosClientId`.
   - Add the iOS client's **reversed client ID**
     (`com.googleusercontent.apps.<id>`) to `ios/SnapMathAcademy/Info.plist` →
     `CFBundleURLTypes` → `CFBundleURLSchemes`, so Google can return to the app.
3. **App Store Connect and Apple Developer:** verify the three auto-renewing
   subscriptions (`premium_monthly`, `premium_semester`, `premium_annual`),
   localized prices, the seven-day introductory offer, and Apple sign-in
   configuration. RevenueCat project data confirms the IDs and the shared
   `premium` entitlement, but not trial duration or customer eligibility.
4. **RevenueCat and Google Play Console:** confirm the default offering on
   device. The connected project currently shows the App Store and Test Store,
   but no Google Play app or Android billing key. Configure Play products before
   enabling Android purchases.
5. **Render dashboard:** the existing AI proxy at
   `snapmath-ai-proxy.onrender.com` still needs a server-side RevenueCat
   entitlement check. The check is now in the code (off until configured): add
   `REVENUECAT_SECRET_API_KEY` as a Render secret and redeploy the proxy; do not
   place it in app config. Then confirm `/health` shows `premiumRequired: true`.
6. **Native test devices:** verify email, Google, and Apple sign-in; MathScan
   camera use; purchases and restore; expiration/refund; logout/account
   switching; and paid AI access. Do not treat browser preview or Test Store as
   proof of native or real-store behavior. Owner ElevenLabs recordings are also
   needed before any lesson can be described as narrated.
7. **Domain, support email and policy URL:** `snapmathacademy.com` is not
   registered, so its website and mailboxes do not work. Register it or choose a
   working support address (`app.json` → `extra.supportEmail`), host the
   `landing-page` site, and set its `/privacy` URL in App Store Connect. See
   `docs/LEGAL_REVIEW.md` for the remaining legal decisions.
8. **Lesson ratings:** publish the Firestore rule in
   `docs/FIRESTORE_RULES_LESSON_FEEDBACK.md`. Ratings then appear in the Firebase
   console under `lessonFeedback`; until then they wait on students' devices.
