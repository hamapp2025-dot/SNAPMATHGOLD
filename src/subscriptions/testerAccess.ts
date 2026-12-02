import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Owner tester accounts (Firebase UIDs). Only these accounts can switch on
 * Tester mode; for everyone else the hidden toggle does nothing. A UID is not a
 * secret: using it requires signing in to that Firebase account. The AI proxy
 * keeps its own copy of this list (TESTER_UIDS) for paid AI requests.
 */
const DEFAULT_TESTER_UIDS = ['kbuhWrzCsiVC9Si1QCx7RQN7dEv2'];

const extraUids = (Constants.expoConfig?.extra as { testerUids?: unknown } | undefined)?.testerUids;
export const TESTER_UIDS: readonly string[] = Array.isArray(extraUids)
  ? extraUids.filter((uid): uid is string => typeof uid === 'string' && uid.length > 0)
  : DEFAULT_TESTER_UIDS;

export function isTesterAccount(uid: string | null | undefined): boolean {
  return !!uid && TESTER_UIDS.includes(uid);
}

const storageKey = (uid: string) => `@snapmath_tester_mode:${uid}`;

export async function readTesterMode(uid: string | null | undefined): Promise<boolean> {
  if (!isTesterAccount(uid)) return false;
  return (await AsyncStorage.getItem(storageKey(uid!)).catch(() => null)) === '1';
}

export async function writeTesterMode(uid: string, on: boolean): Promise<void> {
  if (!isTesterAccount(uid)) return;
  if (on) await AsyncStorage.setItem(storageKey(uid), '1');
  else await AsyncStorage.removeItem(storageKey(uid));
}
