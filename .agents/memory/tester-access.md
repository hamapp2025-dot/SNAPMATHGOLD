---
name: Owner tester access
description: How owner/tester accounts get Premium and Tester tools, and why it is an allow-list rather than a RevenueCat grant.
---

Tester accounts are an allow-list by Firebase UID **or verified sign-in email** (owner-named: hamapp2025@gmail.com, Halfasatleh@gmail.com). They get Premium automatically on TestFlight and App Store builds, plus a Tester tools section in Settings. They can switch to "preview as free student" to test the paywall. The app list and the AI proxy list (TESTER_UIDS / TESTER_EMAILS env defaults) must stay in sync.
**Why:** The Replit RevenueCat connection only has read access (grant_entitlement returns 403). TestFlight builds cannot be told apart from App Store builds without native code, so access is gated by account. Emails count only when verified, otherwise anyone could register those addresses with email/password.
**How to apply:** To add a tester, add the UID or email to both lists. The AI proxy on Render must be redeployed for server-side changes. A RevenueCat dashboard "Grant entitlement" also works without code.
