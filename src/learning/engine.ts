import type { ConceptClip, DailyPlan, LearningAttempt, LearningQuestion, LearningSkill, LearningState, SkillMastery } from './types';

export const initialLearningState = (): LearningState => ({
  version: 1, placement: null, attempts: [], reviews: {}, plans: {}, completedClipIds: [],
});
export function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function addDays(day: string, amount: number) {
  const [year, month, date] = day.split('-').map(Number);
  return localDay(new Date(year, month - 1, date + amount, 12));
}
export function learningStorageKey(uid: string | null) {
  // Explicit owner namespaces avoid asynchronous account-snapshot switching races.
  // This is deliberately NOT a @mastery_ key (legacy cloud sync expects numbers).
  return `@snapmath_learning_v1:${uid ? `user:${encodeURIComponent(uid)}` : 'guest'}`;
}
export function parseLearningState(raw: string | null): LearningState {
  if (raw === null) return initialLearningState();
  const state = JSON.parse(raw);
  if (!state || state.version !== 1 || !Array.isArray(state.attempts) || !Array.isArray(state.completedClipIds)
    || !state.reviews || typeof state.reviews !== 'object' || Array.isArray(state.reviews)
    || !state.plans || typeof state.plans !== 'object' || Array.isArray(state.plans)
    || !state.attempts.every((attempt: LearningAttempt) => attempt && typeof attempt.id === 'string'
      && typeof attempt.questionId === 'string' && typeof attempt.skillId === 'string'
      && Number.isInteger(attempt.selected) && typeof attempt.correct === 'boolean'
      && typeof attempt.day === 'string' && Number.isFinite(Date.parse(attempt.at))
      && ['placement', 'practice', 'review', 'retry'].includes(attempt.kind))
    || !state.completedClipIds.every((id: unknown) => typeof id === 'string')) {
    throw new Error('Unsupported or damaged learning progress; original storage retained');
  }
  if (state.placement !== null && (!state.placement || !Array.isArray(state.placement.questionIds)
    || !state.placement.questionIds.every((id: unknown) => typeof id === 'string')
    || !state.placement.answers || typeof state.placement.answers !== 'object'
    || !Object.values(state.placement.answers).every(Number.isInteger))) throw new Error('Invalid placement data');
  for (const [day, plan] of Object.entries(state.plans) as [string, DailyPlan][]) {
    if (!plan || plan.day !== day || typeof plan.clipId !== 'string' || !Array.isArray(plan.practiceIds)
      || !Array.isArray(plan.reviewIds) || typeof plan.lessonDone !== 'boolean'
      || (plan.clipPositionSec !== undefined && (!Number.isFinite(plan.clipPositionSec) || plan.clipPositionSec < 0))
      || ![...plan.practiceIds, ...plan.reviewIds].every(id => typeof id === 'string')) throw new Error('Invalid daily plan');
  }
  for (const card of Object.values(state.reviews) as LearningState['reviews'][string][]) {
    if (!card || typeof card.questionId !== 'string' || typeof card.skillId !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(card.dueDay) || !Number.isFinite(card.intervalDays)
      || !Number.isInteger(card.streak)) throw new Error('Invalid review schedule');
  }
  return state;
}
function evidenceAttempts(state: LearningState): LearningAttempt[] {
  const seen = new Set<string>();
  return state.attempts.filter(attempt => {
    const key = `${attempt.questionId}:${attempt.day}`;
    if (attempt.kind === 'retry' || attempt.helped || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function skillMastery(state: LearningState, skills: LearningSkill[]): SkillMastery[] {
  const attempts = evidenceAttempts(state);
  return skills.map(skill => {
    const evidence = attempts.filter(attempt => attempt.skillId === skill.id);
    const correct = evidence.filter(attempt => attempt.correct).length;
    return { ...skill, correct, attempts: evidence.length,
      // Conservative evidence estimate; one correct answer is not 100% mastery.
      score: evidence.length ? Math.round(100 * (correct + 1) / (evidence.length + 2)) : null };
  });
}
export function learningSummary(state: LearningState, skills: LearningSkill[], day: string) {
  const mastery = skillMastery(state, skills);
  const known = mastery.filter(skill => skill.score !== null);
  const score = known.length ? Math.round(known.reduce((sum, skill) => sum + skill.score!, 0) / known.length) : null;
  const days = new Set(state.attempts.filter(attempt => attempt.kind !== 'retry').map(attempt => attempt.day));
  let cursor = days.has(day) ? day : addDays(day, -1);
  let streak = 0;
  while (days.has(cursor)) { streak++; cursor = addDays(cursor, -1); }
  const weekStart = addDays(day, -6);
  const week = evidenceAttempts(state).filter(attempt => attempt.day >= weekStart && attempt.day <= day);
  const improvement = score !== null && state.placement?.baselineScore != null ? score - state.placement.baselineScore : null;
  return { mastery, score, assessedSkills: known.length, totalSkills: skills.length, streak, improvement,
    weeklyQuestions: week.length, weeklyCorrect: week.filter(attempt => attempt.correct).length,
    weeklyActiveDays: [...days].filter(date => date >= weekStart && date <= day).length };
}
export function startPlacement(state: LearningState, ids: string[], now: Date): LearningState {
  if (state.placement) return state;
  if (ids.length < 8 || ids.length > 12 || new Set(ids).size !== ids.length) throw new Error('Invalid diagnostic');
  return { ...state, placement: { questionIds: ids, answers: {}, startedAt: now.toISOString(), completedAt: null,
    baselineScore: null, accuracy: null, level: null } };
}
export function recordAnswer(state: LearningState, question: LearningQuestion, input: {
  id: string; selected: number; kind: LearningAttempt['kind']; now: Date; planDay?: string; helped?: boolean;
}): LearningState {
  if (state.attempts.some(attempt => attempt.id === input.id)) return state;
  if (!input.id || !Number.isInteger(input.selected) || input.selected < 0 || input.selected >= question.options.length) throw new Error('Invalid response');
  const day = localDay(input.now);
  const correct = input.selected === question.correct;
  const attempt: LearningAttempt = { id: input.id, questionId: question.id, skillId: question.skillId, selected: input.selected,
    correct, at: input.now.toISOString(), day, kind: input.kind, planDay: input.planDay, helped: !!input.helped };
  const existing = state.reviews[question.id];
  let card = existing;
  if (input.kind !== 'retry' && !correct) {
    card = { questionId: question.id, skillId: question.skillId, dueDay: addDays(day, 1), intervalDays: 1, streak: 0, lastDay: day };
  } else if (input.kind !== 'retry' && !input.helped && correct) {
    if (existing && input.kind === 'review' && existing.dueDay <= day && existing.lastDay !== day) {
      const streak = existing.streak + 1;
      const intervalDays = [1, 3, 7, 14, 30][Math.min(streak, 4)];
      card = { ...existing, streak, intervalDays, dueDay: addDays(day, intervalDays), lastDay: day };
    } else if (!existing && input.kind !== 'placement') {
      card = { questionId: question.id, skillId: question.skillId, dueDay: addDays(day, 3), intervalDays: 3, streak: 1, lastDay: day };
    }
  }
  return { ...state, attempts: [...state.attempts, attempt], reviews: card ? { ...state.reviews, [question.id]: card } : state.reviews };
}
export function answerPlacement(state: LearningState, question: LearningQuestion, selected: number, skills: LearningSkill[], now: Date) {
  const placement = state.placement;
  if (!placement || placement.completedAt || !placement.questionIds.includes(question.id)) return state;
  if (Object.hasOwn(placement.answers, question.id)) return state;
  let next = recordAnswer(state, question, { id: `placement:${placement.startedAt}:${question.id}`, selected, kind: 'placement', now });
  const answers = { ...placement.answers, [question.id]: selected };
  next = { ...next, placement: { ...placement, answers } };
  if (placement.questionIds.every(id => Object.hasOwn(answers, id))) {
    const attempts = next.attempts.filter(attempt => attempt.kind === 'placement' && placement.questionIds.includes(attempt.questionId));
    const accuracy = Math.round(attempts.filter(attempt => attempt.correct).length / placement.questionIds.length * 100);
    next.placement = { ...next.placement!, completedAt: now.toISOString(), accuracy,
      baselineScore: learningSummary(next, skills, localDay(now)).score,
      level: accuracy < 40 ? 'foundation' : accuracy < 75 ? 'building' : 'advancing' };
  }
  return next;
}
export function buildDailyPlan(state: LearningState, questions: LearningQuestion[], skills: LearningSkill[], clips: ConceptClip[], day: string): DailyPlan | null {
  if (!state.placement?.completedAt) return null;
  if (state.plans[day]) return state.plans[day];
  const available = new Set(questions.map(question => question.id));
  const due = Object.values(state.reviews).filter(card => card.dueDay <= day && available.has(card.questionId))
    .sort((a, b) => a.dueDay.localeCompare(b.dueDay) || a.questionId.localeCompare(b.questionId));
  const mastery = skillMastery(state, skills);
  const weak = mastery.filter(skill => skill.score !== null && skill.score < 55).sort((a, b) => a.score! - b.score!);
  const unfinished = clips.filter(clip => !state.completedClipIds.includes(clip.id));
  const clip = unfinished.find(item => item.lessonId === weak[0]?.id)
    ?? unfinished[0] ?? clips.find(item => item.lessonId === due[0]?.skillId) ?? clips[0];
  if (!clip) return null;
  const practiceIds = clip.questionIds.filter(id => available.has(id)).slice(0, 3);
  const recall = questions.filter(question => state.attempts.some(attempt => attempt.questionId === question.id)
    && !practiceIds.includes(question.id)).slice(0, 2).map(question => question.id);
  const reviewIds = due.length ? due.slice(0, 3).map(card => card.questionId) : recall;
  return { day, clipId: clip.id, practiceIds, reviewIds, reviewKind: due.length ? 'scheduled' : 'recall', lessonDone: false };
}
export function planProgress(state: LearningState, plan: DailyPlan) {
  plan = state.plans[plan.day] ?? plan;
  const answered = (ids: string[], kind: 'practice' | 'review') => ids.every(id => state.attempts.some(attempt =>
    attempt.questionId === id && attempt.planDay === plan.day && attempt.kind === kind));
  const practiceDone = plan.lessonDone && answered(plan.practiceIds, 'practice');
  const reviewDone = practiceDone && answered(plan.reviewIds, 'review');
  return { lessonDone: plan.lessonDone, practiceDone, reviewDone,
    complete: reviewDone, completedSteps: Number(plan.lessonDone) + Number(practiceDone) + Number(reviewDone) };
}

export function finishPlanClip(state: LearningState, clipId: string, day: string): LearningState {
  const target = state.plans[day];
  if (!target || target.clipId !== clipId) throw new Error('Session changed');
  if (target.lessonDone) return state;
  return { ...state, completedClipIds: [...new Set([...state.completedClipIds, clipId])],
    plans: { ...state.plans, [day]: { ...target, lessonDone: true } } };
}

export function savePlanClipPosition(state: LearningState, clip: ConceptClip, day: string, position: number): LearningState {
  const plan = state.plans[day];
  if (!plan || plan.clipId !== clip.id || plan.lessonDone || !Number.isFinite(position)
    || position < clip.startSec || position >= clip.endSec - 0.5
    || Math.abs((plan.clipPositionSec ?? clip.startSec) - position) < 1) return state;
  return { ...state, plans: { ...state.plans, [day]: { ...plan, clipPositionSec: position } } };
}

export function answerPlanQuestion(state: LearningState, question: LearningQuestion, kind: 'practice' | 'review', selected: number, day: string, now: Date) {
  const target = state.plans[day];
  if (!target) throw new Error('Session unavailable');
  const progress = planProgress(state, target);
  const allowed = kind === 'practice' ? target.practiceIds : target.reviewIds;
  if (!allowed.includes(question.id) || !progress.lessonDone || (kind === 'review' && !progress.practiceDone)) throw new Error('Finish the previous step');
  return recordAnswer(state, question, { id: `daily:${day}:${kind}:${question.id}`, selected, kind, planDay: day, now });
}
