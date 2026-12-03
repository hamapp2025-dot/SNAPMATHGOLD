import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Answers collected by the BoldVoice-style onboarding questionnaire.
 *
 * Every answer is kept in one JSON record so the flow can resume after an app
 * restart or the sign-up step. The answers the rest of the app already reads
 * (name, grade, daily goal, study goal, starting level, weak area) are also
 * written to their existing keys.
 */
export type OnboardingAnswers = {
  name?: string;
  goal?: string;
  motivation?: string;
  studyLanguage?: string;
  appLanguage?: string;
  level?: string;
  grade?: string;
  frequency?: string;
  confidence?: string;
  impact?: string;
  tutoring?: string[];
  target?: string;
  timeline?: string;
  dailyGoal?: string;
  reminder?: string;
  reminderEnabled?: boolean;
  skills?: string[];
  topics?: string[];
  source?: string;
};

export const ANSWERS_KEY = '@snapmath_onboarding_answers';
export const FLOW_STEP_KEY = '@snapmath_onboarding_step';
export const ONBOARDING_KEY = '@snapmath_onboarding_done';

export async function loadAnswers(): Promise<OnboardingAnswers> {
  try {
    const raw = await AsyncStorage.getItem(ANSWERS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed as OnboardingAnswers : {};
  } catch {
    return {};
  }
}

/** Topic id (unit) → the legacy weak-area id the plan screens understand. */
const UNIT_TO_WEAK_AREA: Record<string, string> = {
  u1: 'polynomials',
  u2: 'trigonometry',
  u3: 'calculus',
  u5: 'calculus',
  u7: 'statistics',
};

/** Self-assessed level → the legacy starting-level ids. */
const LEVEL_TO_LEGACY: Record<string, string> = {
  struggling: 'new',
  new: 'new',
  developing: 'developing',
  confident: 'confident',
};

export async function saveAnswers(answers: OnboardingAnswers): Promise<void> {
  const writes: Array<[string, string]> = [[ANSWERS_KEY, JSON.stringify(answers)]];
  if (answers.name?.trim()) writes.push(['@snapmath_name', answers.name.trim()]);
  if (answers.goal) writes.push(['@snapmath_study_goal', answers.goal]);
  if (answers.level) writes.push(['@snapmath_starting_level', LEVEL_TO_LEGACY[answers.level] ?? 'developing']);
  if (answers.grade) writes.push(['@snapmath_grade', answers.grade.startsWith('g12') ? 'g12' : answers.grade]);
  if (answers.dailyGoal) writes.push(['@snapmath_goal', answers.dailyGoal]);
  if (answers.topics) {
    const first = answers.topics.map(id => UNIT_TO_WEAK_AREA[id]).find(Boolean);
    writes.push(['@snapmath_weak_area', first ?? 'not-sure']);
    writes.push(['@snapmath_start_unit', answers.topics[0] ?? 'u1']);
  }
  await AsyncStorage.multiSet(writes);
}

export async function loadFlowStep(): Promise<string | null> {
  return AsyncStorage.getItem(FLOW_STEP_KEY).catch(() => null);
}

export async function saveFlowStep(stepId: string): Promise<void> {
  await AsyncStorage.setItem(FLOW_STEP_KEY, stepId).catch(() => {});
}
