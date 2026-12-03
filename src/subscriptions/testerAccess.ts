import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Owner/tester accounts get full Premium without a purchase, on TestFlight and
 * App Store builds alike. An account qualifies by Firebase UID or by a
 * *verified* sign-in email (Google/Apple sign-in emails are verified; an
 * email/password account must confirm its email first, so nobody can claim
 * these addresses by registering them). The AI proxy keeps the same lists
 * (TESTER_UIDS / TESTER_EMAILS) and checks them from the verified ID token.
 */
const DEFAULT_TESTER_UIDS = ['kbuhWrzCsiVC9Si1QCx7RQN7dEv2'];
const DEFAULT_TESTER_EMAILS = ['hamapp2025@gmail.com', 'halfasatleh@gmail.com'];

const extra = (Constants.expoConfig?.extra ?? {}) as { testerUids?: unknown; testerEmails?: unknown };
const stringList = (value: unknown) =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0) : null;

export const TESTER_UIDS: readonly string[] = stringList(extra.testerUids) ?? DEFAULT_TESTER_UIDS;
export const TESTER_EMAILS: readonly string[] = (stringList(extra.testerEmails) ?? DEFAULT_TESTER_EMAILS).map((email) => email.trim().toLowerCase());

export type TesterIdentity = { uid?: string | null; email?: string | null; emailVerified?: boolean | null } | null | undefined;

export function isTesterAccount(user: TesterIdentity): boolean {
  if (!user?.uid) return false;
  if (TESTER_UIDS.includes(user.uid)) return true;
  const email = user.email?.trim().toLowerCase();
  return !!email && !!user.emailVerified && TESTER_EMAILS.includes(email);
}

// Premium is on by default for testers. They can switch to "preview as a free
// student" to test the free experience; that choice is stored per account.
const freePreviewKey = (uid: string) => `@snapmath_tester_free_preview:${uid}`;

export async function readTesterFreePreview(user: TesterIdentity): Promise<boolean> {
  if (!user?.uid || !isTesterAccount(user)) return false;
  return (await AsyncStorage.getItem(freePreviewKey(user.uid)).catch(() => null)) === '1';
}

export async function writeTesterFreePreview(user: TesterIdentity, on: boolean): Promise<void> {
  if (!user?.uid || !isTesterAccount(user)) return;
  if (on) await AsyncStorage.setItem(freePreviewKey(user.uid), '1');
  else await AsyncStorage.removeItem(freePreviewKey(user.uid));
}
