import CoachStage from '../src/media/CoachStage';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import LaunchMark, { LAUNCH_BACKGROUND, LAUNCH_MARK_SIZE } from '../src/onboarding/LaunchMark';
import { founderMedia } from '../src/media/founderMedia';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { withAlpha } from '../src/theme/colorUtils';
import { haptic } from '../src/utils/haptics';
import { EASE_OUT } from '../src/onboarding/motion';

type NextRoute = '/auth' | '/onboarding' | '/(tabs)';

/**
 * Brand sting, then a cinematic handoff into the teacher:
 * the native splash mark (same image, size and position) pulses, a gold halo
 * opens, the wordmark rises, and then the mark pushes towards the viewer while
 * the teacher's welcome frame fades up behind it. The welcome screen opens on
 * that same frame, so the video seems to start out of the logo.
 */
const INTRO_HOLD_MS = 1650;
const INTRO_EXIT_MS = 620;
const WELCOME_POSTER = founderMedia.welcomePosterSource;

function normalizeNextRoute(value: string | string[] | undefined): NextRoute {
  const route = Array.isArray(value) ? value[0] : value;
  if (route === '/auth' || route === '/onboarding' || route === '/(tabs)') {
    return route;
  }
  return '/auth';
}

function normalizeReturnTo(value: string | string[] | undefined): string | null {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (!rawValue) return null;
  try {
    const decodedValue = decodeURIComponent(rawValue);
    if (!decodedValue || decodedValue === '/intro') return null;
    if (decodedValue === '/' || decodedValue === '/index') return '/(tabs)';
    return decodedValue;
  } catch {
    if (rawValue === '/' || rawValue === '/index') return '/(tabs)';
    return rawValue === '/intro' ? null : rawValue;
  }
}

export default function IntroScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[]; returnTo?: string | string[] }>();
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const nextRoute = useMemo(() => normalizeNextRoute(params.next), [params.next]);
  const returnTo = useMemo(() => normalizeReturnTo(params.returnTo), [params.returnTo]);
  const didNavigateRef = useRef(false);
  const goesToWelcome = !returnTo && nextRoute === '/auth';

  const pulse = useSharedValue(1);
  const halo = useSharedValue(0);
  const word = useSharedValue(0);
  const exit = useSharedValue(0);

  const navigate = useCallback(async () => {
    if (didNavigateRef.current) return;
    didNavigateRef.current = true;
    await AsyncStorage.setItem('@snapmath_seen_intro', '1').catch(() => {});
    if (returnTo) {
      router.replace(returnTo as any);
      return;
    }
    if (nextRoute === '/auth') {
      router.replace({ pathname: '/welcome', params: { next: nextRoute } });
      return;
    }
    router.replace(nextRoute);
  }, [nextRoute, returnTo, router]);

  const finish = useCallback(() => {
    if (exit.value > 0) return;
    exit.value = withTiming(1, { duration: INTRO_EXIT_MS, easing: Easing.inOut(Easing.cubic) }, done => {
      if (done) runOnJS(navigate)();
    });
  }, [exit, navigate]);

  useEffect(() => {
    // The mark is already on screen (it matches the native splash), so the
    // sting starts with a breath rather than an entrance.
    halo.value = withDelay(220, withTiming(1, { duration: 1000, easing: EASE_OUT }));
    word.value = withDelay(420, withTiming(1, { duration: 560, easing: EASE_OUT }));
    pulse.value = withDelay(220, withSequence(
      withTiming(0.94, { duration: 180, easing: Easing.out(Easing.quad) }),
      withSpring(1.05, { damping: 9, stiffness: 180 }),
      withSpring(1, { damping: 12, stiffness: 160 }),
    ));
    const landTimer = setTimeout(() => haptic.success(), 520);
    const holdTimer = setTimeout(finish, INTRO_HOLD_MS);
    return () => {
      clearTimeout(landTimer);
      clearTimeout(holdTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markStyle = useAnimatedStyle(() => ({
    opacity: interpolate(exit.value, [0, 0.55, 1], [1, 0.9, 0]),
    transform: [
      { translateY: interpolate(word.value, [0, 1], [0, -46]) },
      { scale: pulse.value * interpolate(exit.value, [0, 1], [1, 2.4]) },
    ] as const,
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(halo.value, [0, 0.25, 1], [0, 0.7, 0]),
    transform: [
      { translateY: interpolate(word.value, [0, 1], [0, -46]) },
      { scale: interpolate(halo.value, [0, 1], [0.9, 2.1]) },
    ] as const,
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(halo.value, [0, 1], [0, 1]) * (1 - exit.value),
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value * (1 - Math.min(1, exit.value * 2.2)),
    transform: [{ translateY: interpolate(word.value, [0, 1], [18, 0]) }],
  }));
  const posterStyle = useAnimatedStyle(() => ({
    opacity: interpolate(exit.value, [0.15, 1], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(exit.value, [0, 1], [1.08, 1]) }],
  }));
  const fadeOutStyle = useAnimatedStyle(() => ({ opacity: goesToWelcome ? 1 : 1 - exit.value }));

  return (
    <View testID="intro-screen" style={[s.container, { backgroundColor: LAUNCH_BACKGROUND }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isAr ? 'تخطي المقدمة' : 'Skip introduction'}
        style={StyleSheet.absoluteFill}
        onPress={finish}
      >
        <Animated.View style={[StyleSheet.absoluteFill, fadeOutStyle]}>
          <Animated.View pointerEvents="none" style={[s.glow, { backgroundColor: withAlpha(theme.gold, 0.1), shadowColor: theme.gold }, glowStyle]} />
          {goesToWelcome && WELCOME_POSTER ? (
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, posterStyle]}>
              <CoachStage poster={WELCOME_POSTER} />
            </Animated.View>
          ) : null}
          <View pointerEvents="none" style={s.center}>
            <Animated.View style={[s.halo, { borderColor: withAlpha(theme.gold, 0.75) }, haloStyle]} />
            <Animated.View style={markStyle}>
              <LaunchMark />
            </Animated.View>
          </View>
          <Animated.View pointerEvents="none" style={[s.words, wordStyle]}>
            <Text style={[s.word, { color: '#F1EDE2', fontFamily: isAr ? 'Cairo_800ExtraBold' : 'CormorantGaramond_700Bold' }]}>
              {isAr ? 'سناب ماث' : 'SnapMath'}
            </Text>
            <Text style={[s.tagline, { color: '#969CAE' }, isAr && s.rtl]}>{t('launchTagline')}</Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  glow: {
    position: 'absolute',
    alignSelf: 'center',
    top: '30%',
    width: 340,
    height: 340,
    borderRadius: 170,
    shadowOpacity: 0.55,
    shadowRadius: 90,
    shadowOffset: { width: 0, height: 0 },
  },
  // Centred exactly like the native launch screen.
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    width: LAUNCH_MARK_SIZE,
    height: LAUNCH_MARK_SIZE,
    borderRadius: LAUNCH_MARK_SIZE / 2,
    borderWidth: 2,
  },
  words: {
    position: 'absolute',
    left: 28,
    right: 28,
    top: '50%',
    marginTop: LAUNCH_MARK_SIZE / 2 - 14,
    alignItems: 'center',
    gap: 8,
  },
  word: { fontSize: 38, lineHeight: 48, textAlign: 'center' },
  tagline: { fontSize: 15, lineHeight: 23, textAlign: 'center', maxWidth: 300 },
  rtl: { writingDirection: 'rtl' },
});
