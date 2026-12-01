# Legal pages: owner and legal review

The Terms and Privacy Policy (`src/legal/documents.ts`, mirrored to the website by
`scripts/sync-legal-website.cjs`) describe what the app actually does as of
December 2026. They are not legal advice. These points need the owner and, where
noted, a lawyer before App Store release.

## Blocking for release

1. **The domain does not exist.** `snapmathacademy.com` returns NXDOMAIN, so the
   website policies cannot be published there and `support@` / `hello@` mailboxes
   cannot receive email. Either register the domain (website + mailbox), or give a
   working address and set it in `app.json` → `extra.supportEmail` and
   `landing-page/lib/contact.ts`.
2. **App Store Connect privacy policy URL** must open a working page. Host the
   `landing-page` site (or another owner-controlled page) and enter its `/privacy`
   URL in App Store Connect. The in-app Terms/Privacy links already open the
   policies inside the app and do not depend on the domain.
3. **App Privacy "nutrition label"** in App Store Connect must match the policy:
   contact info (email, name), user content (photos, AI messages), purchases,
   identifiers (user ID), product interaction (learning progress). Not used for
   tracking.

## Needs owner/legal decision

- **Age and guardian consent.** The policy says students below their country's
  age of digital consent need a parent/guardian's agreement. Confirm the minimum
  age and whether the app needs an in-app age or guardian step (Jordan PDPL 2023,
  and stricter rules if marketed to EU/US students).
- **Account deletion.** Settings → Delete account now deletes the Firestore
  `users/{uid}` document and the Firebase Auth user in the app (re-login is
  requested if Firebase needs it); email deletion remains as a fallback. Confirm
  the production Firestore rules allow a signed-in user to delete their own
  `users/{uid}` document (the rules are not in this repository). Apple also
  expects Sign in with Apple tokens to be revoked on deletion; that requires a
  server call with an Apple key and is not implemented yet. Email requests have
  no stated time limit; pick one if you want to promise it.
- **OpenAI data handling.** The proxy does not store message text or photos; it
  logs the requester ID. Confirm your OpenAI account's data-retention settings.
- **Server location / international transfer.** Firebase, OpenAI, RevenueCat and
  Render process data outside Jordan. Decide whether to name regions.
- **Governing law and legal entity.** The policies do not name a company, address
  or governing law. Add the legal entity (TAYYAR?) if required.
- **"Usually replies within a day"** on the Support screen is a service promise;
  keep only if you can meet it.
