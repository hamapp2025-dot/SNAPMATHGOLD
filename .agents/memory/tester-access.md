---
name: Owner tester access
description: How the owner's tester account gets Premium, and why it is an allow-list rather than a RevenueCat grant.
---

The owner tester account is a Firebase email/password user on a Gmail plus-alias of the owner's GitHub email. It was created with a random password that was never shown, and the owner sets his own password from the reset email. Its UID is allow-listed in the app's tester access list and in the AI proxy's TESTER_UIDS default. Keep those two lists in sync.
**Why:** The Replit RevenueCat connection only has read access to customers (grant_entitlement returns 403). The owner wanted a hidden Tester mode that never works for normal App Store users. TestFlight builds cannot be told apart from App Store builds without native code, so access is gated by account, not by build type.
**How to apply:** To add a tester, add their UID to both lists. A RevenueCat dashboard "Grant entitlement" also works without any code. Tester mode is off by default, so the free experience and the paywall can still be tested.
