import { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, type Href } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../firebaseConfig';
import LaunchMark, { LAUNCH_BACKGROUND } from '../src/onboarding/LaunchMark';
import { switchLocalDataOwner } from '../src/utils/accountLocalData';
import { journeyStageKey } from '../src/learning/journeyFlow';

type NextRoute = '/auth' | '/onboarding' | '/(tabs)';

const PENDING_JOURNEY_ROUTES: Record<string, Href> = {
  'right-place': '/right-place',
  placement: '/placement',
  'placement-analyzing': '/placement-analyzing',
  'placement-result': '/placement-result',
  'personalized-plan': '/personalized-plan',
  signup: { pathname: '/auth', params: { mode: 'signup', next: '/subscription' } },
  paywall: { pathname: '/subscription', params: { source: 'onboarding' } },
  notifications: '/notifications-prompt',
};

/** A guest only goes straight to Home after finishing the whole onboarding journey. */
function guestJourneyComplete(stage: string | null | undefined): boolean {
  return stage === 'complete';
}

function buildEntryHref(
  nextRoute: NextRoute,
  options: { welcomeSeen: boolean; introSeen: boolean },
): Href {
  if (!options.introSeen) {
    return { pathname: '/intro', params: { next: nextRoute } };
  }

  if (nextRoute === '/auth') {
    if (!options.welcomeSeen) {
      return { pathname: '/welcome', params: { next: nextRoute } };
    }
    return { pathname: '/auth', params: { next: nextRoute } };
  }

  return nextRoute;
}

export default function Index() {
  const [entryHref, setEntryHref] = useState<Href | null>(null);

  useEffect(() => {
    let cancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        const stageKey = journeyStageKey(user?.uid ?? null);
        await switchLocalDataOwner(user?.uid ?? null);
        const values = await AsyncStorage.multiGet([
          '@snapmath_onboarding_done',
          '@snapmath_name',
          '@snapmath_seen_welcome',
          '@snapmath_seen_intro',
          stageKey,
        ]);

        if (cancelled) return;

        const map = Object.fromEntries(values.map(([key, value]) => [key, value ?? '']));
        const onboardingDone = map['@snapmath_onboarding_done'] === '1';
        const welcomeSeen = map['@snapmath_seen_welcome'] === '1';
        const introSeen = map['@snapmath_seen_intro'] === '1';
        const pendingJourneyRoute = PENDING_JOURNEY_ROUTES[map[stageKey]];

        if (pendingJourneyRoute) {
          setEntryHref(pendingJourneyRoute);
          return;
        }

        if (!user && !guestJourneyComplete(map[stageKey])) {
          // Fresh installs and guests who never finished the full journey always
          // get the whole experience: intro → teacher welcome → questions →
          // analysis → plan. Older builds let a guest name skip straight to Home.
          setEntryHref({ pathname: '/intro', params: { next: '/auth' } });
          return;
        }

        let nextRoute: NextRoute;

        if (user) {
          nextRoute = onboardingDone ? '/(tabs)' : '/onboarding';
        } else {
          nextRoute = '/(tabs)';
        }

        setEntryHref(buildEntryHref(nextRoute, { welcomeSeen, introSeen }));
      } catch {
        if (!cancelled) {
          setEntryHref('/auth');
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  if (!entryHref) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: LAUNCH_BACKGROUND }}>
        <LaunchMark />
      </View>
    );
  }

  return <Redirect href={entryHref} />;
}
