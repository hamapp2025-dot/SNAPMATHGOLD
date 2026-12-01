/**
 * expo-video releases the native player in its own unmount cleanup, which runs
 * before a component's later cleanups. Calling pause()/play() on a released
 * player throws on iOS ("Calling the 'pause' function has failed"), and an error
 * thrown from an effect cleanup takes the whole screen down. Every imperative
 * player call goes through here so a released or failed player is ignored.
 */
export function safePlayer(action: () => void): void {
  try {
    action();
  } catch (error) {
    if (__DEV__) console.warn('[video] ignored player call on a released player', error);
  }
}
