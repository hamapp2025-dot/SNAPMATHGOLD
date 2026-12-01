import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';

// Lesson ratings go to the Firestore `lessonFeedback` collection so the team can
// read them in the Firebase console. They are not linked to the student's account
// (no uid or email is stored). Ratings that cannot be sent (offline, signed out,
// rules not yet deployed) wait in a local queue and are retried on the next submit
// and at app start.
const LOCAL_HISTORY_KEY = '@snapmath_feedback';
const PENDING_KEY = '@snapmath_feedback_pending';
const MAX_PENDING = 50;
export const LESSON_FEEDBACK_COLLECTION = 'lessonFeedback';
export const MAX_FEEDBACK_COMMENT = 1000;

export type LessonFeedbackEntry = {
  lessonId: string | null;
  unitId: string | null;
  lessonTitle: string;
  lessonTitleAr: string;
  rating: number;
  comment: string;
  locale: 'ar' | 'en';
  date: string;
};

async function readList(key: string): Promise<LessonFeedbackEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toRemoteDocument(entry: LessonFeedbackEntry) {
  return {
    lessonId: entry.lessonId,
    unitId: entry.unitId,
    lessonTitle: entry.lessonTitle.slice(0, 200),
    lessonTitleAr: entry.lessonTitleAr.slice(0, 200),
    rating: Math.max(0, Math.min(5, Math.round(entry.rating))),
    comment: entry.comment.trim().slice(0, MAX_FEEDBACK_COMMENT),
    locale: entry.locale,
    platform: Platform.OS,
    appVersion: Constants.expoConfig?.version ?? null,
    buildNumber: Constants.expoConfig?.ios?.buildNumber ?? null,
    submittedAt: entry.date,
    createdAt: serverTimestamp(),
  };
}

let flushing: Promise<number> | null = null;

/** Sends queued ratings. Returns how many are still waiting. */
export function flushPendingLessonFeedback(): Promise<number> {
  if (flushing) return flushing;
  flushing = (async () => {
    const pending = await readList(PENDING_KEY);
    if (!pending.length || !auth.currentUser) return pending.length;
    const remaining: LessonFeedbackEntry[] = [];
    for (const entry of pending) {
      try {
        await addDoc(collection(db, LESSON_FEEDBACK_COLLECTION), toRemoteDocument(entry));
      } catch {
        remaining.push(entry);
      }
    }
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(remaining)).catch(() => {});
    return remaining.length;
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Saves the rating on the device and queues it for the team. Returns true when it was delivered. */
export async function submitLessonFeedback(entry: LessonFeedbackEntry): Promise<boolean> {
  const history = await readList(LOCAL_HISTORY_KEY);
  await AsyncStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, 50))).catch(() => {});

  const pending = await readList(PENDING_KEY);
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify([...pending, entry].slice(-MAX_PENDING))).catch(() => {});

  try {
    return (await flushPendingLessonFeedback()) === 0;
  } catch {
    return false;
  }
}
