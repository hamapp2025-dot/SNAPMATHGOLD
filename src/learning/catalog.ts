import { ALL_UNITS } from '../data/grade12';
import { LESSON_MEDIA_ASSET_OVERRIDES } from '../media/lessonMediaOverrides.generated';
import type { ConceptClip, LearningQuestion, LearningSkill } from './types';

function stableHash(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}

export const LEARNING_SKILLS: LearningSkill[] = ALL_UNITS.flatMap(unit => unit.lessons.map(lesson => ({
  id: lesson.id, unitId: unit.id, titleEn: lesson.titleEn, titleAr: lesson.titleAr,
})));
// Content-based IDs survive reordering; changed mathematical questions get new IDs.
const QUESTION_POOL: LearningQuestion[] = ALL_UNITS.flatMap(unit => unit.lessons.flatMap(lesson =>
  lesson.practiceQ.map(question => ({
    ...question,
    id: `${lesson.id}:${stableHash(JSON.stringify([question.qEn, question.options, question.correct]))}`,
    skillId: lesson.id, lessonId: lesson.id, unitId: unit.id,
  })),
));
export const LEARNING_QUESTIONS = [...new Map(QUESTION_POOL.map(question => [question.id, question])).values()];
export const QUESTION_BY_ID = new Map(LEARNING_QUESTIONS.map(question => [question.id, question]));
export function findLearningQuestion(question: Pick<LearningQuestion, 'lessonId' | 'qEn' | 'options' | 'correct'>) {
  return QUESTION_BY_ID.get(`${question.lessonId}:${stableHash(JSON.stringify([question.qEn, question.options, question.correct]))}`);
}

// These existing silent Manim originals are shorter than their legacy subtitle
// encodes. Keep the full lesson player's assets unchanged. No media is generated.
const ORIGINALS: Record<string, { source: number; duration: number }> = {
  'u1-l1': { source: require('../../assets/media/lessons/u1-l1-hero.mp4'), duration: 300.032 },
  'u1-l2': { source: require('../../assets/media/lessons/u1-l2-hero.mp4'), duration: 48 },
  'u2-l1': { source: require('../../assets/media/lessons/u2-l1-hero.mp4'), duration: 48 },
};
const FIRST_CHAPTERS = [
  { startSec: 0, endSec: 100, titleEn: 'The remainder rule', titleAr: 'قاعدة الباقي', match: /remainder|P\([^)]+\)/i },
  { startSec: 100, endSec: 210, titleEn: 'Factors: a worked example', titleAr: 'العامل: مثال محلول', match: /factor|root/i },
  { startSec: 210, endSec: 300.032, titleEn: 'Exam traps and a quick recap', titleAr: 'أخطاء شائعة وخلاصة سريعة', match: /factor|remainder/i },
];
export const CONCEPT_CLIPS: ConceptClip[] = ALL_UNITS.flatMap(unit => unit.lessons.flatMap(lesson => {
  const media = LESSON_MEDIA_ASSET_OVERRIDES[(lesson.mediaLessonId ?? lesson.id) as keyof typeof LESSON_MEDIA_ASSET_OVERRIDES];
  // Later parts of a split lesson clip their range out of the parent's subtitled video.
  const original = lesson.mediaLessonId && lesson.part && lesson.part.index > 1 ? undefined : ORIGINALS[lesson.id];
  const chapters = lesson.id === 'u1-l1' ? FIRST_CHAPTERS
    : !original && lesson.snaps?.length ? lesson.snaps.map((snap, index) => ({
      ...snap, titleEn: `${lesson.titleEn} · ${index + 1}`, titleAr: `${lesson.titleAr} · ${index + 1}`, match: /./,
    }))
    : [{ startSec: 0, endSec: original?.duration ?? media.videoDurationSec, titleEn: lesson.titleEn, titleAr: lesson.titleAr, match: /./ }];
  const pool = LEARNING_QUESTIONS.filter(question => question.lessonId === lesson.id);
  return chapters.map((chapter, index) => {
    const aligned = pool.filter(question => chapter.match.test(question.qEn));
    const questionIds = [...aligned, ...pool].filter((question, i, all) => all.findIndex(other => other.id === question.id) === i)
      .slice(0, 3).map(question => question.id);
    return {
      id: `${lesson.id}-concept-${index + 1}`, lessonId: lesson.id, unitId: unit.id,
      ...chapter, videoSource: original?.source ?? media.heroVideoSource,
      posterSource: media.posterSource, questionIds, narrationAvailable: false as const,
    };
  });
}));
export const CLIP_BY_ID = new Map(CONCEPT_CLIPS.map(clip => [clip.id, clip]));

export function placementQuestionIds(): string[] {
  const units = ALL_UNITS.map(unit => {
    // Sample distinct lessons before taking a second question on one skill.
    const lessons = unit.lessons.map(lesson => LEARNING_QUESTIONS.filter(question => question.lessonId === lesson.id));
    return lessons.flatMap((lesson, index) => lesson[0] ? [lesson[0]] : []).concat(
      lessons.flatMap(lesson => lesson.slice(1)),
    );
  });
  const selected: string[] = [];
  for (let round = 0; selected.length < 10; round++) {
    let found = false;
    for (const unit of units) {
      if (unit[round] && selected.length < 10) { selected.push(unit[round].id); found = true; }
    }
    if (!found) break;
  }
  return selected;
}
