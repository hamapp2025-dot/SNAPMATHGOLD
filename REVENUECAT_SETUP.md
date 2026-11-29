# RevenueCat and Store Billing

The connected RevenueCat project is named **SnapMath Academy**. Its App Store
app uses bundle ID `com.hamzaacademy.app`. The project currently has one active
entitlement, `premium`, and a `default` offering with these three subscriptions:

| Term | Product ID | Connected offering package |
| --- | --- | --- |
| Monthly | `premium_monthly` | `$rc_monthly` |
| Six months | `premium_semester` | `$rc_six_month` |
| Annual | `premium_annual` | `$rc_annual` |

All three products are attached to the same `premium` entitlement. The app maps
products by their exact store IDs and displays the localized price returned by
RevenueCat. It does not grant access or save a pretend plan when billing is
unavailable.

## Store and native verification still required

- Sign in to App Store Connect and confirm all three subscription products,
  their localized metadata, and the seven-day introductory offer configuration.
  The RevenueCat project data inspected here did not confirm trial duration or
  individual customer eligibility.
- The connected project showed an App Store app and a Test Store, but no Google
  Play app. Android store purchases and Play introductory offers are therefore
  not verified or enabled by this setup.
- Test purchase, restore, renewal, cancellation, expiration, refund, logout,
  and account switching on a supported native test device. A web preview and
  RevenueCat Test Store do not certify a real App Store trial.
- The app's current AI service does not yet verify the `premium` entitlement
  server-side. Before enabling paid AI access in a release, configure a
  RevenueCat **secret API key** as a server-only environment variable on the
  hosted AI service and implement/verify the access check there. Never put that
  secret in app config or chat.
- Verify Firebase/Apple/Google sign-in and the Expo/EAS project owner in their
  owner consoles before a native release.

The existing public RevenueCat SDK key is client configuration, not a server
secret. Keep private RevenueCat credentials and service credentials in the
workspace or service's secret manager. No native build, live purchase, or
production service change was performed as part of this work.

## Client configuration

The app reads the iOS public SDK key, entitlement ID, and offering ID from Expo
config. For an owner-managed build environment, set:

- `REVENUECAT_IOS_API_KEY`
- `REVENUECAT_ENTITLEMENT_ID` (defaults to `premium`)
- `REVENUECAT_OFFERING_ID` (defaults to `default`)

The RevenueCat user ID is associated with the signed-in Firebase UID. On sign
out or account switch, the client clears the previous user's access state and
reassociates purchases before showing the new account's entitlement.
