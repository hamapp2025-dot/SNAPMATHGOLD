import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../firebaseConfig';

export const JOURNEY_STAGE_KEY_PREFIX = '@snapmath_journey_stage';

export type JourneyStage =
  | 'right-place'
  | 'placement'
  | 'placement-analyzing'
  | 'placement-result'
  | 'personalized-plan'
  | 'paywall'
  | 'notifications'
  | 'complete';

export function journeyStageKey(uid: string | null = auth.currentUser?.uid ?? null) {
  return `${JOURNEY_STAGE_KEY_PREFIX}:${uid ?? 'guest'}`;
}

export async function saveJourneyStage(stage: JourneyStage): Promise<void> {
  await AsyncStorage.setItem(journeyStageKey(), stage);
}
