import AsyncStorage from '@react-native-async-storage/async-storage';
import { findLessonById } from '../data/grade12';

const LAST_LESSON_KEY = '@snapmath_last_visited_lesson';

export type LessonResumePoint = { unitId: string; lessonId: string };

export async function rememberLessonVisit(point: LessonResumePoint) {
  const found = findLessonById(point.lessonId);
  if (!found || found.unit.id !== point.unitId) return;
  try {
    await AsyncStorage.setItem(LAST_LESSON_KEY, JSON.stringify(point));
  } catch {
    // Resume continues to use the current lesson when local storage is unavailable.
  }
}

export async function readLastLessonVisit(): Promise<LessonResumePoint | null> {
  try {
    const raw = await AsyncStorage.getItem(LAST_LESSON_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<LessonResumePoint>;
    if (typeof value.unitId !== 'string' || typeof value.lessonId !== 'string') return null;
    const found = findLessonById(value.lessonId);
    return found?.unit.id === value.unitId ? { unitId: value.unitId, lessonId: value.lessonId } : null;
  } catch {
    return null;
  }
}
