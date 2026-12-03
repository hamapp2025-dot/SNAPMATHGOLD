import { ASSESSMENTS, ITEM_BY_ID, UNITS, unitSequence, type Assessment, type CourseItem } from './course';
import type { KhanState } from './mastery';

export function isItemDone(state: KhanState, item: CourseItem): boolean {
  if (item.kind === 'video') return !!state.videos[item.id]?.completed;
  if (item.kind === 'article') return !!state.articles[item.id];
  return (state.levels[item.skillId] ?? 0) >= 3;
}

export function assessmentTaken(state: KhanState, assessment: Assessment): boolean {
  return state.sessions.some(session => session.refId === assessment.id);
}

export type UpNext = { type: 'item'; item: CourseItem } | { type: 'assessment'; assessment: Assessment };

export function unitUpNext(state: KhanState, unitId: string): UpNext | null {
  const item = unitSequence(unitId).find(candidate => !isItemDone(state, candidate));
  if (item) return { type: 'item', item };
  const assessment = ASSESSMENTS.filter(candidate => candidate.unitId === unitId).find(candidate => !assessmentTaken(state, candidate));
  return assessment ? { type: 'assessment', assessment } : null;
}

/** Course-level resume: the last thing opened if unfinished, otherwise the first unfinished item. */
export function courseUpNext(state: KhanState): UpNext | null {
  const last = state.lastItemId ? ITEM_BY_ID.get(state.lastItemId) : undefined;
  if (last && !isItemDone(state, last)) return { type: 'item', item: last };
  const startUnit = last ? UNITS.findIndex(unit => unit.id === last.unitId) : 0;
  for (const unit of [...UNITS.slice(Math.max(0, startUnit)), ...UNITS.slice(0, Math.max(0, startUnit))]) {
    const next = unitUpNext(state, unit.id);
    if (next) return next;
  }
  return null;
}

export function itemHref(item: CourseItem): string {
  if (item.kind === 'video') return `/learn/video?itemId=${encodeURIComponent(item.id)}`;
  if (item.kind === 'article') return `/learn/article?itemId=${encodeURIComponent(item.id)}`;
  return `/learn/practice?ref=${encodeURIComponent(item.id)}`;
}
export function upNextHref(next: UpNext): string {
  return next.type === 'item' ? itemHref(next.item) : `/learn/practice?ref=${encodeURIComponent(next.assessment.id)}`;
}

export function assessmentTitle(assessment: Assessment, isAr: boolean): string {
  if (assessment.kind === 'test') return isAr ? 'اختبار الوحدة' : 'Unit test';
  return isAr ? `اختبار قصير ${assessment.index}` : `Quiz ${assessment.index}`;
}
