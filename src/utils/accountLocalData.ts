import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { emitStorageUpdate } from './storage';

const OWNER_KEY = '@snapmath_account_owner_uid';
const ACCOUNT_SNAPSHOT_PREFIX = '@snapmath_account_snapshot_';
const GUEST_OWNER = '__guest__';
const LEGACY_UID_KEY = '@snapmath_uid';

const ACCOUNT_DATA_KEYS = new Set([
  LEGACY_UID_KEY,
  '@snapmath_name',
  '@snapmath_grade',
  '@snapmath_onboarding_done',
  '@snapmath_avatar_color',
  '@snapmath_avatar_uri',
  '@snapmath_goal',
  '@snapmath_start_unit',
  '@snapmath_xp_total',
  '@snapmath_xp_today',
  '@snapmath_xp_today_date',
  '@snapmath_streak',
  '@snapmath_last_active_date',
  '@snapmath_active_days',
  '@snapmath_score_history',
  '@snapmath_bookmarks',
  '@snapmath_referral_count',
  '@snapmath_feedback',
  '@snapmath_openai_key',
]);
const ACCOUNT_DATA_PREFIXES = ['@mastery_'];

let switchQueue: Promise<void> = Promise.resolve();

function isAccountDataKey(key: string) {
  return ACCOUNT_DATA_KEYS.has(key) || ACCOUNT_DATA_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function snapshotKey(owner: string) {
  return `${ACCOUNT_SNAPSHOT_PREFIX}${encodeURIComponent(owner)}`;
}

async function readSnapshot(owner: string): Promise<Array<[string, string]>> {
  const raw = await AsyncStorage.getItem(snapshotKey(owner));
  if (!raw) return [];

  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved account data is invalid; leaving current data untouched.');
  }

  return Object.entries(parsed).filter(
    (entry): entry is [string, string] => isAccountDataKey(entry[0]) && typeof entry[1] === 'string',
  );
}

async function saveCurrentSnapshot(owner: string) {
  const keys = (await AsyncStorage.getAllKeys()).filter(isAccountDataKey);
  if (!keys.length) return;

  const pairs = await AsyncStorage.multiGet(keys);
  const values = Object.fromEntries(
    pairs.filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
  await AsyncStorage.setItem(snapshotKey(owner), JSON.stringify(values));
}

async function getActiveOwner(targetOwner: string, ownerHint?: string | null) {
  const savedOwner = await AsyncStorage.getItem(OWNER_KEY);
  if (savedOwner) return savedOwner;

  const legacyUid = (await AsyncStorage.getItem(LEGACY_UID_KEY)) || ownerHint || null;
  if (legacyUid) {
    await AsyncStorage.setItem(OWNER_KEY, legacyUid);
    return legacyUid;
  }

  // Older installations had no account marker. Preserve their local-first
  // progress for the first account that claims it instead of deleting it.
  if (targetOwner !== GUEST_OWNER) {
    await AsyncStorage.setItem(OWNER_KEY, targetOwner);
    await AsyncStorage.setItem(LEGACY_UID_KEY, targetOwner);
    return targetOwner;
  }

  return null;
}

async function switchOwner(targetOwner: string | null, ownerHint?: string | null) {
  const normalizedTarget = targetOwner || GUEST_OWNER;
  const currentOwner = await getActiveOwner(normalizedTarget, ownerHint);

  // Keep unclaimed legacy guest data available until a first account signs in.
  if (!currentOwner && normalizedTarget === GUEST_OWNER) return;
  if (currentOwner === normalizedTarget) {
    if (normalizedTarget !== GUEST_OWNER) {
      await AsyncStorage.setItem(LEGACY_UID_KEY, normalizedTarget);
    }
    return;
  }

  const targetSnapshot = await readSnapshot(normalizedTarget);
  if (currentOwner) await saveCurrentSnapshot(currentOwner);

  const scheduledId = await AsyncStorage.getItem('@snapmath_notif_id');
  if (scheduledId) {
    await Notifications.cancelScheduledNotificationAsync(scheduledId).catch(() => {});
    await AsyncStorage.removeItem('@snapmath_notif_id');
  }

  const accountKeys = (await AsyncStorage.getAllKeys()).filter(isAccountDataKey);
  if (accountKeys.length) await AsyncStorage.multiRemove(accountKeys);

  if (normalizedTarget !== GUEST_OWNER) {
    if (targetSnapshot.length) await AsyncStorage.multiSet(targetSnapshot);
    await AsyncStorage.setItem(LEGACY_UID_KEY, normalizedTarget);
    await AsyncStorage.setItem(OWNER_KEY, normalizedTarget);
  } else {
    if (targetSnapshot.length) await AsyncStorage.multiSet(targetSnapshot);
    await AsyncStorage.removeItem(LEGACY_UID_KEY);
    await AsyncStorage.setItem(OWNER_KEY, GUEST_OWNER);
  }

  emitStorageUpdate();
}

/** Switches local profile and progress data without deleting account snapshots. */
export function switchLocalDataOwner(uid: string | null, currentUidHint?: string | null) {
  const operation = switchQueue.then(() => switchOwner(uid, currentUidHint));
  switchQueue = operation.catch(() => {});
  return operation;
}

/** After an account is deleted: return to guest data and drop that account's saved snapshot. */
export function forgetLocalAccountData(uid: string) {
  const operation = switchQueue.then(async () => {
    await switchOwner(null, uid);
    await AsyncStorage.removeItem(snapshotKey(uid));
    emitStorageUpdate();
  });
  switchQueue = operation.catch(() => {});
  return operation;
}
