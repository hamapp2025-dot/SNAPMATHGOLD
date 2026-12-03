/**
 * Mastery, energy points, streaks, badges and avatars. Pure functions over the
 * stored learning record so they can be unit-tested without the app.
 */
import { addDays, localDay } from '../engine';

export type SkillLevel = 0 | 1 | 2 | 3 | 4; // not started, attempted, familiar, proficient, mastered
export const LEVEL_POINTS: Record<SkillLevel, number> = { 0: 0, 1: 0, 2: 50, 3: 80, 4: 100 };
export const MAX_SKILL_POINTS = 100;
export const LEVEL_LABEL: Record<SkillLevel, { en: string; ar: string }> = {
  0: { en: 'Not started', ar: 'لم يبدأ' },
  1: { en: 'Attempted', ar: 'محاولة' },
  2: { en: 'Familiar', ar: 'مألوف' },
  3: { en: 'Proficient', ar: 'متمكّن' },
  4: { en: 'Mastered', ar: 'متقَن' },
};

export type SessionKind = 'exercise' | 'quiz' | 'test';
export type AnswerResult = { questionId: string; skillId: string; correct: boolean; firstTry: boolean; usedHelp: boolean };
export type LevelChange = { skillId: string; from: SkillLevel; to: SkillLevel };
export type SessionRecord = {
  id: string;
  kind: SessionKind;
  refId: string;
  unitId: string;
  at: string;
  day: string;
  correct: number;
  total: number;
  energy: number;
  seconds: number;
  changes: LevelChange[];
};
export type VideoProgress = { positionSec: number; watchedSec: number; completed: boolean; updatedAt: string };
export type DownloadSettings = { autoDownload: boolean; wifiOnly: boolean; hd: boolean };
export type ActivityDay = { seconds: number; energy: number; videos: number; questions: number };

export type KhanState = {
  version: 1;
  levels: Record<string, SkillLevel>;
  sessions: SessionRecord[];
  videos: Record<string, VideoProgress>;
  articles: Record<string, string>;
  activity: Record<string, ActivityDay>;
  bookmarks: { itemId: string; at: string }[];
  downloads: Record<string, { at: string; bytes: number | null }>;
  settings: DownloadSettings;
  avatarId: string;
  lastItemId: string | null;
};

export const initialKhanState = (): KhanState => ({
  version: 1, levels: {}, sessions: [], videos: {}, articles: {}, activity: {}, bookmarks: [], downloads: {},
  settings: { autoDownload: false, wifiOnly: true, hd: true }, avatarId: 'spark', lastItemId: null,
});

export function parseKhanState(raw: string | null): KhanState {
  if (!raw) return initialKhanState();
  const data = JSON.parse(raw);
  if (!data || data.version !== 1) throw new Error('Unknown learning record');
  return { ...initialKhanState(), ...data, settings: { ...initialKhanState().settings, ...(data.settings ?? {}) } };
}

const clampLevel = (value: number): SkillLevel => Math.max(0, Math.min(4, value)) as SkillLevel;

/**
 * Level rules:
 * - Exercise (one skill): 100% → at least Proficient, 70%+ → at least Familiar,
 *   below 70% → Attempted if new, otherwise down one level (never below Attempted).
 *   An exercise can't award Mastered.
 * - Quiz / unit test, per skill: all correct → up one level (Proficient → Mastered;
 *   a new skill starts at Familiar); any wrong → down one level (new → Attempted).
 */
export function nextLevels(levels: Record<string, SkillLevel>, kind: SessionKind, results: AnswerResult[]): LevelChange[] {
  const bySkill = new Map<string, AnswerResult[]>();
  for (const result of results) bySkill.set(result.skillId, [...(bySkill.get(result.skillId) ?? []), result]);
  const changes: LevelChange[] = [];
  for (const [skillId, answers] of bySkill) {
    const from = levels[skillId] ?? 0;
    const right = answers.filter(answer => answer.correct && answer.firstTry && !answer.usedHelp).length;
    let to: SkillLevel = from;
    if (kind === 'exercise') {
      const ratio = right / answers.length;
      if (ratio >= 1) to = clampLevel(Math.max(from, 3));
      else if (ratio >= 0.7) to = clampLevel(Math.max(from, 2));
      else to = from === 0 ? 1 : clampLevel(Math.max(1, from - 1));
    } else if (right === answers.length) {
      to = from === 0 ? 2 : clampLevel(from + 1);
    } else {
      to = from === 0 ? 1 : clampLevel(Math.max(1, from - 1));
    }
    changes.push({ skillId, from, to });
  }
  return changes;
}

export const ENERGY = { correctFirstTry: 10, correctAfterHelp: 5, levelUp: 25, videoPerMinute: 5, article: 15 } as const;

export function sessionEnergy(results: AnswerResult[], changes: LevelChange[]): number {
  const answers = results.reduce((sum, result) => sum + (result.correct ? (result.firstTry && !result.usedHelp ? ENERGY.correctFirstTry : ENERGY.correctAfterHelp) : 0), 0);
  return answers + changes.filter(change => change.to > change.from).length * ENERGY.levelUp;
}

function bump(state: KhanState, day: string, patch: Partial<ActivityDay>): Record<string, ActivityDay> {
  const current = state.activity[day] ?? { seconds: 0, energy: 0, videos: 0, questions: 0 };
  return { ...state.activity, [day]: {
    seconds: current.seconds + (patch.seconds ?? 0), energy: current.energy + (patch.energy ?? 0),
    videos: current.videos + (patch.videos ?? 0), questions: current.questions + (patch.questions ?? 0),
  } };
}

export function finishSession(state: KhanState, input: {
  id: string; kind: SessionKind; refId: string; unitId: string; results: AnswerResult[]; seconds: number; now: Date;
}): { state: KhanState; session: SessionRecord } {
  const existing = state.sessions.find(session => session.id === input.id);
  if (existing) return { state, session: existing };
  const changes = nextLevels(state.levels, input.kind, input.results);
  const energy = sessionEnergy(input.results, changes);
  const day = localDay(input.now);
  const session: SessionRecord = {
    id: input.id, kind: input.kind, refId: input.refId, unitId: input.unitId, at: input.now.toISOString(), day,
    correct: input.results.filter(result => result.correct && result.firstTry && !result.usedHelp).length,
    total: input.results.length, energy, seconds: Math.max(0, Math.round(input.seconds)), changes,
  };
  const levels = { ...state.levels };
  for (const change of changes) levels[change.skillId] = change.to;
  return {
    session,
    state: { ...state, levels, sessions: [...state.sessions, session].slice(-500),
      activity: bump(state, day, { seconds: session.seconds, energy, questions: session.total }) },
  };
}

/** Records watched time; energy is earned per full minute of new watching. */
export function recordVideo(state: KhanState, itemId: string, input: { positionSec: number; watchedDeltaSec: number; durationSec: number; now: Date }): KhanState {
  const day = localDay(input.now);
  const previous = state.videos[itemId] ?? { positionSec: 0, watchedSec: 0, completed: false, updatedAt: input.now.toISOString() };
  const delta = Math.max(0, Math.min(input.watchedDeltaSec, 30));
  const watchedSec = previous.watchedSec + delta;
  const minutesBefore = Math.floor(previous.watchedSec / 60);
  const minutesAfter = Math.floor(watchedSec / 60);
  const completed = previous.completed || input.positionSec >= input.durationSec - 2 || watchedSec >= input.durationSec * 0.9;
  const energy = (minutesAfter - minutesBefore) * ENERGY.videoPerMinute;
  return {
    ...state,
    lastItemId: itemId,
    videos: { ...state.videos, [itemId]: { positionSec: input.positionSec, watchedSec, completed, updatedAt: input.now.toISOString() } },
    activity: bump(state, day, { seconds: delta, energy, videos: !previous.completed && completed ? 1 : 0 }),
  };
}

export function recordArticle(state: KhanState, itemId: string, seconds: number, now: Date): KhanState {
  if (state.articles[itemId]) return { ...state, lastItemId: itemId };
  const day = localDay(now);
  return { ...state, lastItemId: itemId, articles: { ...state.articles, [itemId]: now.toISOString() },
    activity: bump(state, day, { seconds: Math.max(0, Math.min(seconds, 1800)), energy: ENERGY.article }) };
}

export function masteryPoints(levels: Record<string, SkillLevel>, skillIds: string[]) {
  const earned = skillIds.reduce((sum, id) => sum + LEVEL_POINTS[levels[id] ?? 0], 0);
  const total = skillIds.length * MAX_SKILL_POINTS;
  return { earned, total, percent: total ? Math.round((earned / total) * 100) : 0 };
}

export function totalEnergy(state: KhanState): number {
  return Object.values(state.activity).reduce((sum, day) => sum + day.energy, 0);
}

/** Week key = the Saturday that starts the week (Jordanian school week). */
export function weekStart(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12);
  const back = (date.getDay() + 1) % 7; // Saturday → 0
  return addDays(day, -back);
}

/** Consecutive weeks with any learning, counting this week if it already has activity. */
export function weeklyStreak(state: KhanState, today: string): number {
  const weeks = new Set(Object.entries(state.activity).filter(([, day]) => day.seconds > 0 || day.questions > 0).map(([day]) => weekStart(day)));
  let cursor = weekStart(today);
  if (!weeks.has(cursor)) cursor = addDays(cursor, -7);
  let streak = 0;
  while (weeks.has(cursor)) { streak++; cursor = addDays(cursor, -7); }
  return streak;
}

export function activityBetween(state: KhanState, fromDay: string, toDay: string) {
  const days = Object.entries(state.activity).filter(([day]) => day >= fromDay && day <= toDay);
  return {
    seconds: days.reduce((sum, [, day]) => sum + day.seconds, 0),
    energy: days.reduce((sum, [, day]) => sum + day.energy, 0),
    sessions: state.sessions.filter(session => session.day >= fromDay && session.day <= toDay),
    videos: Object.entries(state.videos).filter(([, video]) => {
      const day = localDay(new Date(video.updatedAt));
      return day >= fromDay && day <= toDay;
    }),
  };
}

/** Learner level from energy: each level needs 250 more points than the last. */
export function learnerLevel(energy: number) {
  let level = 1;
  let floor = 0;
  let step = 500;
  while (energy >= floor + step) { floor += step; level++; step += 250; }
  return { level, floor, next: floor + step, progress: (energy - floor) / step };
}

export type BadgeTier = 1 | 2 | 3 | 4 | 5;
export const TIERS: Record<BadgeTier, { en: string; ar: string; icon: string; color: string }> = {
  1: { en: 'Spark', ar: 'شرارة', icon: 'flash', color: '#F07A5E' },
  2: { en: 'Moon', ar: 'قمر', icon: 'moon', color: '#9FB4FF' },
  3: { en: 'Planet', ar: 'كوكب', icon: 'planet', color: '#40BF8D' },
  4: { en: 'Sun', ar: 'شمس', icon: 'sunny', color: '#EFBC45' },
  5: { en: 'Galaxy', ar: 'مجرّة', icon: 'sparkles', color: '#C59BFF' },
};
type BadgeFacts = {
  energy: number; videosDone: number; articles: number; correct: number; sessions: number; quizzes: number; tests: number;
  familiar: number; proficient: number; mastered: number; weekStreak: number; bestUnitPercent: number; coursePercent: number; minutes: number;
};
export type Badge = { id: string; tier: BadgeTier; en: string; ar: string; detailEn: string; detailAr: string; earned: (f: BadgeFacts) => boolean };
export const BADGES: Badge[] = [
  { id: 'first-video', tier: 1, en: 'First watch', ar: 'أول مشاهدة', detailEn: 'Finish a video', detailAr: 'أنهِ فيديو', earned: f => f.videosDone >= 1 },
  { id: 'first-correct', tier: 1, en: 'First answer', ar: 'أول إجابة', detailEn: 'Answer a question correctly', detailAr: 'جاوب سؤال صح', earned: f => f.correct >= 1 },
  { id: 'reader', tier: 1, en: 'Reader', ar: 'قارئ', detailEn: 'Study a worked-example article', detailAr: 'ادرس مقالة أمثلة محلولة', earned: f => f.articles >= 1 },
  { id: 'ten-minutes', tier: 1, en: 'Ten minutes', ar: 'عشر دقايق', detailEn: 'Learn for 10 minutes', detailAr: 'تعلّم 10 دقائق', earned: f => f.minutes >= 10 },
  { id: 'familiar-5', tier: 2, en: 'Getting familiar', ar: 'صار مألوف', detailEn: '5 skills at Familiar or better', detailAr: '5 مهارات بمستوى مألوف أو أعلى', earned: f => f.familiar >= 5 },
  { id: 'quiz-taker', tier: 2, en: 'Quiz taker', ar: 'خاض اختبار', detailEn: 'Finish a unit quiz', detailAr: 'أنهِ اختبار وحدة قصير', earned: f => f.quizzes >= 1 },
  { id: 'energy-1000', tier: 2, en: 'Charged', ar: 'مشحون', detailEn: 'Earn 1,000 energy points', detailAr: 'اجمع 1,000 نقطة طاقة', earned: f => f.energy >= 1000 },
  { id: 'week-2', tier: 2, en: 'Two weeks', ar: 'أسبوعين', detailEn: '2-week learning streak', detailAr: 'سلسلة تعلّم أسبوعين', earned: f => f.weekStreak >= 2 },
  { id: 'proficient-5', tier: 3, en: 'Proficient', ar: 'متمكّن', detailEn: '5 skills at Proficient or better', detailAr: '5 مهارات بمستوى متمكّن أو أعلى', earned: f => f.proficient >= 5 },
  { id: 'unit-half', tier: 3, en: 'Halfway there', ar: 'نصّ الطريق', detailEn: 'Reach 50% mastery in a unit', detailAr: 'وصّل 50% إتقان بوحدة', earned: f => f.bestUnitPercent >= 50 },
  { id: 'test-taker', tier: 3, en: 'Unit tester', ar: 'اختبار الوحدة', detailEn: 'Finish a unit test', detailAr: 'أنهِ اختبار وحدة', earned: f => f.tests >= 1 },
  { id: 'mastered-5', tier: 4, en: 'Master of five', ar: 'متقن لخمسة', detailEn: 'Master 5 skills', detailAr: 'أتقن 5 مهارات', earned: f => f.mastered >= 5 },
  { id: 'week-6', tier: 4, en: 'Six weeks strong', ar: 'ستة أسابيع', detailEn: '6-week learning streak', detailAr: 'سلسلة تعلّم 6 أسابيع', earned: f => f.weekStreak >= 6 },
  { id: 'unit-mastered', tier: 4, en: 'Unit complete', ar: 'وحدة كاملة', detailEn: 'Reach 100% in a unit', detailAr: 'وصّل 100% بوحدة', earned: f => f.bestUnitPercent >= 100 },
  { id: 'course-half', tier: 5, en: 'Half the course', ar: 'نصّ المنهاج', detailEn: 'Reach 50% course mastery', detailAr: 'وصّل 50% إتقان بالمنهاج', earned: f => f.coursePercent >= 50 },
  { id: 'course-master', tier: 5, en: 'Tawjihi ready', ar: 'جاهز للتوجيهي', detailEn: 'Master the whole course', detailAr: 'أتقن المنهاج كامل', earned: f => f.coursePercent >= 100 },
];

export type Avatar = { id: string; icon: string; color: string; unlockAt: number; en: string; ar: string };
export const AVATARS: Avatar[] = [
  { id: 'spark', icon: 'flash', color: '#EFBC45', unlockAt: 0, en: 'Spark', ar: 'شرارة' },
  { id: 'pi', icon: 'infinite', color: '#40BF8D', unlockAt: 250, en: 'Infinity', ar: 'لانهاية' },
  { id: 'compass', icon: 'compass', color: '#9FB4FF', unlockAt: 750, en: 'Compass', ar: 'بوصلة' },
  { id: 'rocket', icon: 'rocket', color: '#F07A5E', unlockAt: 1500, en: 'Rocket', ar: 'صاروخ' },
  { id: 'atom', icon: 'nuclear', color: '#C59BFF', unlockAt: 3000, en: 'Atom', ar: 'ذرّة' },
  { id: 'telescope', icon: 'telescope', color: '#5CC8F0', unlockAt: 6000, en: 'Telescope', ar: 'تلسكوب' },
  { id: 'crown', icon: 'trophy', color: '#F8DB92', unlockAt: 10000, en: 'Trophy', ar: 'كأس' },
  { id: 'galaxy', icon: 'planet', color: '#E35D4B', unlockAt: 20000, en: 'Galaxy', ar: 'مجرّة' },
];

export function badgeFacts(state: KhanState, unitSkillIds: string[][], courseSkillIds: string[], today: string): BadgeFacts {
  const levels = Object.values(state.levels);
  return {
    energy: totalEnergy(state),
    videosDone: Object.values(state.videos).filter(video => video.completed).length,
    articles: Object.keys(state.articles).length,
    correct: state.sessions.reduce((sum, session) => sum + session.correct, 0),
    sessions: state.sessions.length,
    quizzes: state.sessions.filter(session => session.kind === 'quiz').length,
    tests: state.sessions.filter(session => session.kind === 'test').length,
    familiar: levels.filter(level => level >= 2).length,
    proficient: levels.filter(level => level >= 3).length,
    mastered: levels.filter(level => level >= 4).length,
    weekStreak: weeklyStreak(state, today),
    bestUnitPercent: Math.max(0, ...unitSkillIds.map(ids => masteryPoints(state.levels, ids).percent)),
    coursePercent: masteryPoints(state.levels, courseSkillIds).percent,
    minutes: Math.floor(Object.values(state.activity).reduce((sum, day) => sum + day.seconds, 0) / 60),
  };
}
