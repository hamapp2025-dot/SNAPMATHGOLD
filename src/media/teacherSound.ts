import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Session-wide teacher-voice preference. Onboarding clips play with sound by
 * default; if the student mutes one clip, the following clips stay muted until
 * they turn sound back on.
 *
 * Browsers block autoplay with sound until the page has had a user gesture, so
 * on web we start muted unless the visitor has already interacted.
 */
let userMuted: boolean | null = null;
const listeners = new Set<() => void>();

function browserAllowsSound(): boolean {
  if (Platform.OS !== 'web') return true;
  const nav = (globalThis as { navigator?: { userActivation?: { hasBeenActive?: boolean } } }).navigator;
  return !!nav?.userActivation?.hasBeenActive;
}

export function teacherMuted(): boolean {
  if (userMuted !== null) return userMuted;
  return !browserAllowsSound();
}

export function setTeacherMuted(value: boolean) {
  userMuted = value;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useTeacherMuted(): [boolean, (value: boolean) => void] {
  const muted = useSyncExternalStore(subscribe, teacherMuted, teacherMuted);
  return [muted, setTeacherMuted];
}
