import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import { useLaunchDone } from '../src/onboarding/launchGate';
import { withAlpha } from '../src/theme/colorUtils';
import { EASE_OUT } from '../src/onboarding/motion';
import { haptic } from '../src/utils/haptics';

const KEY = '@snapmath_seen_welcome';
type NextRoute = '/auth' | '/onboarding' | '/(tabs)';


/**
 * Seconds into the teacher's welcome clip at which each line appears, so the
 * text lands with the teacher rather than all at once. Timers are a fallback
 * when the clip cannot report its position (for example when it fails to load).
 */
const LINE_CUES = [0.1, 1.9, 4.0];
/** The buttons never wait for the clip: a student who wants to start can start. */
const CTA_DELAY_MS = 1200;

function normalizeNextRoute(value: string | string[] | undefined): NextRoute {
  const route = Array.isArray(value) ? value[0] : value;
  if (route === '/auth' || route === '/onboarding' || route === '/(tabs)') {
    return route;
  }
  return '/auth';
}

function Line({ shown, children, distance = 14 }: { shown: boolean; children: React.ReactNode; distance?: number }) {
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withTiming(shown ? 1 : 0, { duration: shown ? 620 : 0, easing: EASE_OUT });
  }, [shown, value]);
  const style = useAnimatedStyle(() => ({
    opacity: value.value,
    transform: [{ translateY: interpolate(value.value, [0, 1], [distance, 0]) }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export default function WelcomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[] }>();
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const nextRoute = normalizeNextRoute(params.next);
  const isFreshFlow = nextRoute === '/auth';
  const [revealed, setRevealed] = useState(0);
  const [showCta, setShowCta] = useState(false);
  const leavingRef = useRef(false);

  // The title and tagline land with the teacher's opening line, which starts
  // when the launch overlay dissolves.
  const launchDone = useLaunchDone();
  useEffect(() => {
    if (!launchDone) return undefined;
    const timers = LINE_CUES.map((cue, index) =>
      setTimeout(() => setRevealed(previous => Math.max(previous, index + 1)), (cue + 1.0) * 1000),
    );
    timers.push(setTimeout(() => setShowCta(true), CTA_DELAY_MS));
    return () => timers.forEach(clearTimeout);
  }, [launchDone]);

  const markWelcomeSeen = async () => {
    await AsyncStorage.setItem(KEY, '1').catch(() => {});
  };

  const start = async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    haptic.medium();
    await markWelcomeSeen();
    // Fresh students go straight into the questions; the account comes after their plan.
    router.replace(isFreshFlow ? '/onboarding' : nextRoute);
  };

  const signIn = async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    await markWelcomeSeen();
    router.replace({ pathname: '/auth', params: { next: nextRoute, mode: 'login' } });
  };

  const ctaText = isFreshFlow
    ? (isAr ? 'لنبدأ' : 'Get started')
    : nextRoute === '/onboarding'
      ? (isAr ? 'متابعة التعلّم' : 'Continue learning')
      : (isAr ? 'ادخل الآن' : 'Enter now');

  return (
    <View testID="welcome-screen" style={[s.container, { backgroundColor: theme.bg }]}>
      {/* Full-bleed coach video under the status bar, with the Sound pill and caption (BoldVoice). */}
      <TeacherVideoPanel clipId="welcome" isAr={isAr} voice underStatusBar bleed={0} />
      <SafeAreaView style={s.safe} edges={['bottom']}>
        <View style={s.copy}>
          <View>
          <Line shown={revealed >= 2} distance={18}>
            <Text style={[s.title, { color: theme.text, fontFamily: isAr ? 'Cairo_800ExtraBold' : 'CormorantGaramond_700Bold' }, isAr && s.rtl]}>
              {isAr ? 'أتقن رياضيات التوجيهي، خطوة بخطوة' : 'Master Tawjihi math, one step at a time'}
            </Text>
          </Line>
          <Line shown={revealed >= 3}>
            <Text style={[s.subtitle, { color: withAlpha(theme.text, 0.82) }, isAr && s.rtl]}>{t('launchTagline')}</Text>
          </Line>
          </View>
          <Line shown={showCta}>
            <View style={s.actions}>
              <TurnlyButton testID="welcome-start" label={ctaText} onPress={() => { void start(); }} style={s.cta}>
                <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{ctaText}</Text>
                <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.primaryButtonInk} />
              </TurnlyButton>
              {isFreshFlow ? (
                <Pressable testID="welcome-sign-in" accessibilityRole="button" onPress={() => { void signIn(); }} style={s.signIn}>
                  <Text style={[s.signInText, { color: withAlpha(theme.text, 0.78) }]}>
                    {isAr ? 'لديك حساب؟ ' : 'Already have an account? '}
                    <Text style={{ color: theme.accent, fontWeight: '700' }}>{isAr ? 'سجّل الدخول' : 'Sign in'}</Text>
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Line>
        </View>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  safe: { flex: 1, paddingHorizontal: 20 },
  rowRtl: {},
  rtl: { writingDirection: 'rtl' },
  brandPill: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingLeft: 8, paddingRight: 12, paddingVertical: 6 },
  brandText: { fontSize: 13, fontWeight: '700' },
  iconButton: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, justifyContent: 'space-between', gap: 14, paddingTop: 4, paddingBottom: 8 },
  caption: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 },
  captionText: { flex: 1, fontSize: 15, lineHeight: 22 },
  title: { fontSize: 32, lineHeight: 44, textAlign: 'center' },
  subtitle: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 6 },
  actions: { gap: 6, marginTop: 6 },
  cta: { width: '100%', minHeight: 56 },
  ctaText: { fontSize: 17, fontWeight: '700' },
  signIn: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  signInText: { fontSize: 14, textAlign: 'center' },
});
