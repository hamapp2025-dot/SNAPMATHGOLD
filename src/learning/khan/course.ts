/**
 * Course → Units → Lessons → items (video, article, exercise), plus unit quizzes
 * and a unit test. Built only from real content: the bundled teacher videos,
 * the lesson worked examples and the practice question bank.
 */
import { ALL_UNITS, type Grade12Lesson, type Grade12Unit } from '../../data/grade12';
import { getLessonMediaBlueprint, type LessonVideoSource } from '../../media/lessonMedia';
import { LEARNING_QUESTIONS } from '../catalog';
import type { LearningQuestion } from '../types';
import { VIDEO_BYTES } from './videoSizes.generated';

export type ItemKind = 'video' | 'article' | 'exercise';
export type CourseItem = {
  id: string;
  kind: ItemKind;
  unitId: string;
  lessonId: string;
  /** Exercises practise exactly one skill; the skill id is the lesson id. */
  skillId: string;
  titleEn: string;
  titleAr: string;
  durationSec?: number;
  video?: {
    source: LessonVideoSource;
    poster?: LessonVideoSource;
    mediaId: string;
    startSec: number;
    endSec: number;
    /** Size of the bundled file this part plays from, in bytes. */
    bytes: number | null;
  };
};
export type CourseLesson = { id: string; unitId: string; titleEn: string; titleAr: string; items: CourseItem[] };
export type Assessment = { id: string; kind: 'quiz' | 'test'; unitId: string; index: number; skillIds: string[]; questionCount: number };
export type CourseUnit = {
  id: string;
  number: number;
  titleEn: string;
  titleAr: string;
  lessons: CourseLesson[];
  skillIds: string[];
  quizzes: Assessment[];
  test: Assessment;
};

export const COURSE = { id: 'tawjihi-math', titleEn: 'Tawjihi Math', titleAr: 'رياضيات التوجيهي' } as const;

const stripUnitPrefix = (title: string) => title.replace(/^Unit \d+ · /, '').replace(/^الوحدة \d+ · /, '');

function videoItem(lesson: Grade12Lesson, unit: Grade12Unit): CourseItem | null {
  const media = getLessonMediaBlueprint(lesson, unit);
  if (!media.heroVideoSource) return null;
  const startSec = lesson.snaps?.[0]?.startSec ?? 0;
  const endSec = lesson.snaps?.length ? lesson.snaps[lesson.snaps.length - 1].endSec : media.videoDurationSec ?? 0;
  if (!(endSec > startSec)) return null;
  const mediaId = lesson.mediaLessonId ?? lesson.id;
  return {
    id: `v:${lesson.id}`, kind: 'video', unitId: unit.id, lessonId: lesson.id, skillId: lesson.id,
    titleEn: lesson.titleEn, titleAr: lesson.titleAr, durationSec: endSec - startSec,
    video: { source: media.heroVideoSource, poster: media.posterSource, mediaId, startSec, endSec, bytes: VIDEO_BYTES[mediaId] ?? null },
  };
}

function buildUnit(unit: Grade12Unit, number: number): CourseUnit {
  const lessons: CourseLesson[] = unit.lessons.map(lesson => {
    const items: CourseItem[] = [];
    const video = videoItem(lesson, unit);
    if (video) items.push(video);
    if (lesson.examples.length || lesson.keyFormulas.length) {
      items.push({ id: `a:${lesson.id}`, kind: 'article', unitId: unit.id, lessonId: lesson.id, skillId: lesson.id,
        titleEn: `Worked examples: ${lesson.titleEn}`, titleAr: `أمثلة محلولة: ${lesson.titleAr}` });
    }
    if (questionsForSkills([lesson.id]).length) {
      items.push({ id: `e:${lesson.id}`, kind: 'exercise', unitId: unit.id, lessonId: lesson.id, skillId: lesson.id,
        titleEn: `Practice: ${lesson.titleEn}`, titleAr: `تدريب: ${lesson.titleAr}` });
    }
    return { id: lesson.id, unitId: unit.id, titleEn: lesson.titleEn, titleAr: lesson.titleAr, items };
  });
  const skillIds = lessons.filter(lesson => lesson.items.some(item => item.kind === 'exercise')).map(lesson => lesson.id);
  // Two quizzes when the unit is long enough to split, one otherwise.
  const halves = skillIds.length >= 4 ? [skillIds.slice(0, Math.ceil(skillIds.length / 2)), skillIds.slice(Math.ceil(skillIds.length / 2))] : [skillIds];
  const quizzes = halves.map((ids, index) => ({ id: `quiz:${unit.id}:${index + 1}`, kind: 'quiz' as const, unitId: unit.id, index: index + 1, skillIds: ids, questionCount: 5 }));
  return {
    id: unit.id, number, titleEn: stripUnitPrefix(unit.titleEn), titleAr: stripUnitPrefix(unit.titleAr),
    lessons, skillIds, quizzes,
    test: { id: `test:${unit.id}`, kind: 'test', unitId: unit.id, index: 1, skillIds, questionCount: Math.min(10, Math.max(6, skillIds.length * 2)) },
  };
}

export function questionsForSkills(skillIds: string[]): LearningQuestion[] {
  const wanted = new Set(skillIds);
  return LEARNING_QUESTIONS.filter(question => wanted.has(question.skillId));
}

export const UNITS: CourseUnit[] = ALL_UNITS.map((unit, index) => buildUnit(unit, index + 1));
export const UNIT_BY_ID = new Map(UNITS.map(unit => [unit.id, unit]));
export const ALL_ITEMS: CourseItem[] = UNITS.flatMap(unit => unit.lessons.flatMap(lesson => lesson.items));
export const ITEM_BY_ID = new Map(ALL_ITEMS.map(item => [item.id, item]));
export const ASSESSMENTS: Assessment[] = UNITS.flatMap(unit => [...unit.quizzes, unit.test]);
export const ASSESSMENT_BY_ID = new Map(ASSESSMENTS.map(assessment => [assessment.id, assessment]));
export const COURSE_SKILL_IDS = UNITS.flatMap(unit => unit.skillIds);
export const SKILL_TITLE = new Map(UNITS.flatMap(unit => unit.lessons.map(lesson => [lesson.id, { en: lesson.titleEn, ar: lesson.titleAr }] as const)));

export function lessonSource(lessonId: string): { lesson: Grade12Lesson; unit: Grade12Unit } | null {
  for (const unit of ALL_UNITS) {
    const lesson = unit.lessons.find(candidate => candidate.id === lessonId);
    if (lesson) return { lesson, unit };
  }
  return null;
}

/** Items of the unit in reading order; used for "Up next". */
export function unitSequence(unitId: string): CourseItem[] {
  return UNIT_BY_ID.get(unitId)?.lessons.flatMap(lesson => lesson.items) ?? [];
}

/** Deterministic pick so a quiz is stable within a day but varies across days. */
export function pickQuestions(skillIds: string[], count: number, seed: string): LearningQuestion[] {
  const pool = questionsForSkills(skillIds);
  const score = (id: string) => {
    let hash = 2166136261;
    const text = `${seed}|${id}`;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return hash >>> 0;
  };
  const bySkill = new Map<string, LearningQuestion[]>();
  for (const question of [...pool].sort((a, b) => score(a.id) - score(b.id))) {
    const list = bySkill.get(question.skillId) ?? [];
    list.push(question);
    bySkill.set(question.skillId, list);
  }
  // Round-robin across skills so every skill in a quiz is checked.
  const picked: LearningQuestion[] = [];
  while (picked.length < Math.min(count, pool.length)) {
    for (const id of skillIds) {
      const next = bySkill.get(id)?.shift();
      if (next && picked.length < count) picked.push(next);
    }
  }
  return picked;
}

/** A typed answer is offered when the correct option is a plain number. */
const NUMBER = /^[−-]?\d+(?:\.\d+)?(?:\/\d+)?$/;
export function isTypedQuestion(question: LearningQuestion): boolean {
  return NUMBER.test(question.options[question.correct]?.trim() ?? '');
}
export function normalizeTyped(value: string): string {
  return value.trim()
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[−–—]/g, '-')
    .replace(/٫/g, '.')
    .replace(/\s+/g, '');
}
/** Maps a typed answer onto an option index; an unmatched answer maps to a wrong option. */
export function typedToOption(question: LearningQuestion, typed: string): number {
  const value = normalizeTyped(typed);
  const asNumber = (text: string) => {
    const clean = normalizeTyped(text);
    if (clean.includes('/')) { const [a, b] = clean.split('/').map(Number); return b ? a / b : NaN; }
    return Number(clean);
  };
  const exact = question.options.findIndex(option => normalizeTyped(option) === value);
  if (exact >= 0) return exact;
  const numeric = asNumber(value);
  if (!Number.isNaN(numeric)) {
    const match = question.options.findIndex(option => Math.abs(asNumber(option) - numeric) < 1e-9);
    if (match >= 0) return match;
  }
  return question.options.findIndex((_, index) => index !== question.correct);
}
