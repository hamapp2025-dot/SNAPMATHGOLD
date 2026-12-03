import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../firebaseConfig';
import { switchLocalDataOwner } from '../utils/accountLocalData';
import { learningStorageKey } from './engine';

export const JOURNEY_STAGE_KEY_PREFIX = '@snapmath_journey_stage';

export type JourneyStage =
  /** Answering the onboarding questions (resumes at the saved step). */
  | 'questions'
  | 'right-place'
  | 'placement'
  | 'placement-analyzing'
  | 'placement-result'
  | 'personalized-plan'
  | 'signup'
  | 'paywall'
  | 'notifications'
  | 'complete';

export function journeyStageKey(uid: string | null = auth.currentUser?.uid ?? null) {
  return `${JOURNEY_STAGE_KEY_PREFIX}:${uid ?? 'guest'}`;
}

export async function saveJourneyStage(stage: JourneyStage): Promise<void> {
  await AsyncStorage.setItem(journeyStageKey(), stage);
}

const GUEST_CARRY_KEYS = [
  '@snapmath_goal',
  '@snapmath_grade',
  '@snapmath_start_unit',
  '@snapmath_onboarding_done',
  '@snapmath_study_goal',
  '@snapmath_starting_level',
  '@snapmath_weak_area',
  '@snapmath_onboarding_answers',
  '@snapmath_onboarding_step',
  '@snapmath_reminder_hour',
  '@snapmath_reminder_minute',
];

export type GuestJourneySnapshot = { learning: string | null; profile: Array<[string, string]> };

/**
 * Students now answer the questions and see their plan before creating an
 * account. Capture the guest answers before signing in so they can be handed
 * to the new account once the account-data switch has run.
 */
export async function captureGuestJourney(): Promise<GuestJourneySnapshot> {
  const [learning, pairs] = await Promise.all([
    AsyncStorage.getItem(learningStorageKey(null)),
    AsyncStorage.multiGet(GUEST_CARRY_KEYS),
  ]);
  return {
    learning,
    profile: pairs.filter((pair): pair is [string, string] => typeof pair[1] === 'string' && pair[1] !== ''),
  };
}

/** Moves the captured guest placement/plan to `uid` without overwriting anything the account already has. */
export async function claimGuestJourney(uid: string, snapshot: GuestJourneySnapshot, stage: JourneyStage = 'paywall'): Promise<void> {
  await switchLocalDataOwner(uid);
  const userLearningKey = learningStorageKey(uid);
  const existing = await AsyncStorage.multiGet([userLearningKey, ...snapshot.profile.map(([key]) => key)]);
  const present = new Set(existing.filter(([, value]) => !!value).map(([key]) => key));
  const writes: Array<[string, string]> = snapshot.profile.filter(([key]) => !present.has(key));
  if (snapshot.learning && !present.has(userLearningKey)) writes.push([userLearningKey, snapshot.learning]);
  writes.push([journeyStageKey(uid), stage]);
  await AsyncStorage.multiSet(writes);
  await AsyncStorage.removeItem(journeyStageKey(null));
}
