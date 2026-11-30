export type LearningQuestion = {
  id: string;
  skillId: string;
  lessonId: string;
  unitId: string;
  qEn: string;
  qAr: string;
  options: string[];
  correct: number;
  explanationEn?: string;
  explanationAr?: string;
};
export type LearningSkill = { id: string; unitId: string; titleEn: string; titleAr: string };
export type ConceptClip = {
  id: string;
  lessonId: string;
  unitId: string;
  titleEn: string;
  titleAr: string;
  startSec: number;
  endSec: number;
  videoSource: number;
  posterSource: number;
  questionIds: string[];
  narrationAvailable: false;
};
export type LearningAttempt = {
  id: string;
  questionId: string;
  skillId: string;
  selected: number;
  correct: boolean;
  at: string;
  day: string;
  kind: 'placement' | 'practice' | 'review' | 'retry';
  planDay?: string;
  helped: boolean;
};
export type ReviewCard = { questionId: string; skillId: string; dueDay: string; intervalDays: number; streak: number; lastDay: string };
export type DailyPlan = {
  day: string;
  clipId: string;
  practiceIds: string[];
  reviewIds: string[];
  reviewKind: 'scheduled' | 'recall';
  lessonDone: boolean;
  clipPositionSec?: number;
};
export type Placement = {
  questionIds: string[];
  answers: Record<string, number>;
  startedAt: string;
  completedAt: string | null;
  baselineScore: number | null;
  accuracy: number | null;
  level: 'foundation' | 'building' | 'advancing' | null;
};
export type LearningState = {
  version: 1;
  placement: Placement | null;
  attempts: LearningAttempt[];
  reviews: Record<string, ReviewCard>;
  plans: Record<string, DailyPlan>;
  completedClipIds: string[];
};
export type SkillMastery = LearningSkill & { score: number | null; correct: number; attempts: number };
