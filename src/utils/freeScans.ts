import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../firebaseConfig';

/** Free students get this many Snap Solver scans before the paywall (owner, build 86). */
export const FREE_SCAN_LIMIT = 3;

function key() {
  return `@snapmath_free_scans_used:${auth.currentUser?.uid ?? 'guest'}`;
}

export async function getFreeScansUsed(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(key());
    return raw ? Math.max(0, Number.parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

export async function recordFreeScan(): Promise<number> {
  const next = (await getFreeScansUsed()) + 1;
  await AsyncStorage.setItem(key(), String(next)).catch(() => {});
  return next;
}
