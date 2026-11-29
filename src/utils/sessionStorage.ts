import { switchLocalDataOwner } from './accountLocalData';

export async function clearUserSessionStorage() {
  // Retained for existing callers; preserve progress by switching to guest
  // storage instead of deleting the signed-in user's local records.
  await switchLocalDataOwner(null);
}
