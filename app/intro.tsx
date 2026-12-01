import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import SnapMathLogo from '../components/SnapMathLogo';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { withAlpha } from '../src/theme/colorUtils';
import { haptic } from '../src/utils/haptics';
import { EASE_OUT } from '../src/onboarding/motion';

type NextRoute = '/auth' | '/onboarding' | '/(tabs)';

/** Total on-screen time before the intro hands off, matching a short brand sting. */
const INTRO_HOLD_MS = 1750;
const INTRO_EXIT_MS = 320;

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

  const logo = useSharedValue(0);
  const halo = useSharedValue(0);
  const word = useSharedValue(0);
  const tagline = useSharedValue(0);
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
    if (didNavigateRef.current) return;
    exit.value = withTiming(1, { duration: INTRO_EXIT_MS, easing: Easing.in(Easing.quad) }, done => {
      if (done) runOnJS(navigate)();
    });
  }, [exit, navigate]);

  useEffect(() => {
    logo.value = withSpring(1, { damping: 12, stiffness: 150, mass: 0.8 });
    halo.value = withDelay(180, withTiming(1, { duration: 900, easing: EASE_OUT }));
    word.value = withDelay(320, withTiming(1, { duration: 520, easing: EASE_OUT }));
    tagline.value = withDelay(560, withTiming(1, { duration: 520, easing: EASE_OUT }));
    // The "landing" beat: a tiny logo settle plus a success haptic as the brand locks in.
    const landTimer = setTimeout(() => {
      haptic.success();
      logo.value = withSequence(withTiming(1.06, { duration: 120 }), withSpring(1, { damping: 10, stiffness: 220 }));
    }, 980);
    const holdTimer = setTimeout(finish, INTRO_HOLD_MS);
    return () => {
      clearTimeout(landTimer);
      clearTimeout(holdTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, logo.value * 1.5),
    transform: [{ scale: interpolate(logo.value, [0, 1], [0.62, 1]) }],
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(halo.value, [0, 0.3, 1], [0, 0.6, 0]),
    transform: [{ scale: interpolate(halo.value, [0, 1], [0.7, 1.9]) }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(halo.value, [0, 1], [0, 1]),
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateY: interpolate(word.value, [0, 1], [12, 0]) }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: tagline.value,
    transform: [{ translateY: interpolate(tagline.value, [0, 1], [10, 0]) }],
  }));
  const exitStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ scale: interpolate(exit.value, [0, 1], [1, 1.04]) }],
  }));

  return (
    <View testID="intro-screen" style={[s.container, { backgroundColor: theme.bg }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isAr ? 'تخطي المقدمة' : 'Skip introduction'}
        style={StyleSheet.absoluteFill}
        onPress={finish}
      >
        <Animated.View style={[StyleSheet.absoluteFill, exitStyle]}>
          <LinearGradient
            colors={[theme.bg, withAlpha(theme.surface, 0.9), theme.bg]}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            pointerEvents="none"
            style={[s.glow, { backgroundColor: withAlpha(theme.accent, 0.12), shadowColor: theme.logoShadow }, glowStyle]}
          />
          <View style={s.center}>
            <View style={s.logoWrap}>
              <Animated.View style={[s.halo, { borderColor: withAlpha(theme.accent, 0.7) }, haloStyle]} />
              <Animated.View style={[s.logoShell, { backgroundColor: withAlpha(theme.surface, 0.9), borderColor: withAlpha(theme.accent, 0.3), shadowColor: theme.logoShadow }, logoStyle]}>
                <SnapMathLogo size={86} showLabel={false} />
              </Animated.View>
            </View>
            <Animated.View style={wordStyle}>
              <Text style={[s.word, { color: theme.text, fontFamily: isAr ? 'Cairo_800ExtraBold' : 'CormorantGaramond_700Bold' }]}>
                {isAr ? 'سناب ماث' : 'SnapMath'}
              </Text>
            </Animated.View>
            <Animated.View style={taglineStyle}>
              <Text style={[s.tagline, { color: theme.muted }, isAr && s.rtl]}>{t('launchTagline')}</Text>
            </Animated.View>
          </View>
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
    top: '22%',
    width: 340,
    height: 340,
    borderRadius: 170,
    shadowOpacity: 0.5,
    shadowRadius: 80,
    shadowOffset: { width: 0, height: 0 },
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 14 },
  logoWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  halo: { position: 'absolute', width: 128, height: 128, borderRadius: 64, borderWidth: 2 },
  logoShell: {
    width: 122,
    height: 122,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 10 },
  },
  word: { fontSize: 38, lineHeight: 48, textAlign: 'center' },
  tagline: { fontSize: 15, lineHeight: 23, textAlign: 'center', maxWidth: 300 },
  rtl: { writingDirection: 'rtl' },
});
