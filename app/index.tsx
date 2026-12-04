import { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, type Href } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../firebaseConfig';
import LaunchMark, { LAUNCH_BACKGROUND } from '../src/onboarding/LaunchMark';
import { switchLocalDataOwner } from '../src/utils/accountLocalData';
import { journeyStageKey } from '../src/learning/journeyFlow';
import { markEntryRouteResolved } from '../src/onboarding/launchGate';

type NextRoute = '/auth' | '/onboarding' | '/(tabs)';

const PENDING_JOURNEY_ROUTES: Record<string, Href> = {
  questions: '/onboarding',
  // "You're in the right place" is said once, inside the welcome; old saved stages resume at the level check.
  'right-place': '/placement',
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
  options: { welcomeSeen: boolean },
): Href {
  // The intro sting is not routed to from here: the cold-start launch overlay
  // already plays the brand animation.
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
          stageKey,
        ]);

        if (cancelled) return;

        const map = Object.fromEntries(values.map(([key, value]) => [key, value ?? '']));
        const onboardingDone = map['@snapmath_onboarding_done'] === '1';
        const welcomeSeen = map['@snapmath_seen_welcome'] === '1';
        const pendingJourneyRoute = PENDING_JOURNEY_ROUTES[map[stageKey]];

        if (pendingJourneyRoute) {
          setEntryHref(pendingJourneyRoute);
          return;
        }

        if (!user && !guestJourneyComplete(map[stageKey])) {
          // Fresh installs and guests who never finished the full journey always
          // get the whole experience: launch → teacher welcome → questions →
          // analysis → plan. Older builds let a guest name skip straight to Home.
          // The cold-start launch overlay is the brand sting, so the separate
          // intro sting is skipped and the overlay hands off to the teacher.
          setEntryHref({ pathname: '/welcome', params: { next: '/auth' } });
          return;
        }

        let nextRoute: NextRoute;

        if (user) {
          nextRoute = onboardingDone ? '/(tabs)' : '/onboarding';
        } else {
          nextRoute = '/(tabs)';
        }

        setEntryHref(buildEntryHref(nextRoute, { welcomeSeen }));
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

  useEffect(() => {
    if (entryHref) markEntryRouteResolved();
  }, [entryHref]);

  if (!entryHref) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: LAUNCH_BACKGROUND }}>
        <LaunchMark />
      </View>
    );
  }

  return <Redirect href={entryHref} />;
}
