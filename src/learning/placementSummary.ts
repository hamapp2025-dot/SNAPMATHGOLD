import { ALL_UNITS } from '../data/grade12';
import { QUESTION_BY_ID } from './catalog';
import type { Placement } from './types';

export type PlacementTopicSummary = {
  id: string;
  titleEn: string;
  titleAr: string;
  correct: number;
  answered: number;
  total: number;
  percentage: number | null;
};

export function summarizePlacement(placement: Placement) {
  const topics: PlacementTopicSummary[] = ALL_UNITS.map(unit => {
    const ids = placement.questionIds.filter(id => QUESTION_BY_ID.get(id)?.unitId === unit.id);
    const answered = ids.filter(id => Number.isInteger(placement.answers[id]));
    const correct = answered.filter(id => QUESTION_BY_ID.get(id)?.correct === placement.answers[id]).length;
    return {
      id: unit.id,
      titleEn: unit.titleEn,
      titleAr: unit.titleAr,
      correct,
      answered: answered.length,
      total: ids.length,
      percentage: answered.length ? Math.round((correct / answered.length) * 100) : null,
    };
  }).filter(topic => topic.total > 0);

  const answered = topics.reduce((sum, topic) => sum + topic.answered, 0);
  const correct = topics.reduce((sum, topic) => sum + topic.correct, 0);

  return {
    answered,
    correct,
    total: placement.questionIds.length,
    accuracy: answered ? Math.round((correct / answered) * 100) : 0,
    topics,
  };
}
