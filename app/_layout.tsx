import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import 'react-native-reanimated';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { Cairo_700Bold, Cairo_800ExtraBold } from '@expo-google-fonts/cairo';
import {
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_700Bold,
} from '@expo-google-fonts/cormorant-garamond';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';

import { NetworkStatus } from '../components/NetworkStatus';
import { AppThemeProvider, useAppTheme } from '../src/theme/ThemeContext';
import { LanguageProvider, useT } from '../src/config/LanguageContext';
import { useFirestoreSync } from '../src/hooks/useFirestoreSync';
import { SubscriptionProvider } from '../src/subscriptions/SubscriptionContext';

import { auth, db } from '../firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { flushPendingLessonFeedback } from '../src/feedback/lessonFeedback';
import LaunchMark, { LAUNCH_BACKGROUND } from '../src/onboarding/LaunchMark';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import ErrorBoundary from './ErrorBoundary';

export const unstable_settings = {
  anchor: '(tabs)',
};

const CONNECTION_TIMEOUT_MS = 4500;

void SplashScreen.preventAutoHideAsync().catch(() => {});

function LocalizedErrorBoundary({ children }: { children: ReactNode }) {
  const { isAr } = useT();

  return <ErrorBoundary isAr={isAr}>{children}</ErrorBoundary>;
}

function RootLayoutInner() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const [connecting, setConnecting] = useState(true);
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Sync user progress to/from Firestore when auth state changes
  useFirestoreSync();

  // Send lesson ratings that could not be delivered earlier (offline or signed out).
  useEffect(() => onAuthStateChanged(auth, user => {
    if (user) void flushPendingLessonFeedback().catch(() => {});
  }), []);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const pathname = response.notification.request.content.data?.pathname;
      if (pathname === '/daily-plan') router.push({ pathname: '/daily-plan' });
    });
    return () => subscription.remove();
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function checkConnection() {
      try {
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log('[Hamza Academy] Checking Firebase connection...');
        }
        const q = query(collection(db, 'units'), limit(1));
        await Promise.race([
          getDocs(q),
          new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Connection check timed out.')), CONNECTION_TIMEOUT_MS);
          }),
        ]);
        if (cancelled) return;
        setServerReachable(true);
        setConnectionError(null);
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log('[Hamza Academy] Firebase connected successfully.');
        }
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Unknown error';
        setServerReachable(false);
        setConnectionError(message);
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.warn('[Hamza Academy] Firebase connection failed:', message);
        }
      } finally {
        if (!cancelled) setConnecting(false);
      }
    }

    checkConnection();
    return () => {
      cancelled = true;
    };
  }, []);

  const baseNavigationTheme = theme.id === 'light' ? DefaultTheme : DarkTheme;
  const navTheme = {
    ...baseNavigationTheme,
    colors: {
      ...baseNavigationTheme.colors,
      background: theme.bg,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      primary: theme.accent,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <View testID="language-direction-root" style={[styles.root, { backgroundColor: theme.bg, direction: isAr ? 'rtl' : 'ltr' }]}>
          {!connecting && (
            <NetworkStatus
              isReachable={serverReachable}
              errorMessage={connectionError ?? undefined}
            />
          )}
          <View style={[styles.stackWrap, { direction: isAr ? 'rtl' : 'ltr' }]}>
            <Stack
              screenOptions={{
                animation: isAr ? 'slide_from_left' : 'slide_from_right',
                animationDuration: 280,
                contentStyle: { backgroundColor: theme.bg },
              }}>
              <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="intro" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="right-place" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="placement" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="placement-analyzing" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="placement-result" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="personalized-plan" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="notifications-prompt" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="daily-plan" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="journey-results" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="check-work" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="auth" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="sound-library" options={{ headerShown: false }} />
              <Stack.Screen name="bookmarks" options={{ headerShown: false }} />
              <Stack.Screen name="bookmark-review" options={{ headerShown: false }} />
              <Stack.Screen name="sound-detail" options={{ headerShown: false }} />
              <Stack.Screen name="subscription" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
              <Stack.Screen name="referral" options={{ headerShown: false }} />
              <Stack.Screen name="support" options={{ headerShown: false }} />
              <Stack.Screen name="settings" options={{ headerShown: false }} />
              <Stack.Screen name="chapter" options={{ headerShown: false }} />
              <Stack.Screen name="lesson-player" options={{ headerShown: false }} />
              <Stack.Screen name="lesson-summary" options={{ headerShown: false }} />
              <Stack.Screen name="lesson-feedback" options={{ headerShown: false }} />
              <Stack.Screen name="practice-session" options={{ headerShown: false }} />
              <Stack.Screen name="progress" options={{ headerShown: false }} />
              <Stack.Screen name="exam" options={{ headerShown: false }} />
              <Stack.Screen name="textbook" options={{ headerShown: false }} />
              <Stack.Screen name="mathscan" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
              <Stack.Screen name="your-journey" options={{ headerShown: false }} />
              <Stack.Screen name="formula-library" options={{ headerShown: false }} />
              <Stack.Screen name="legal" options={{ headerShown: false }} />
            </Stack>
          </View>
      </View>
      <StatusBar style={theme.id === 'light' ? 'dark' : 'light'} />
    </ThemeProvider>
  );
}

/**
 * Animated launch (~1.5s). The native launch screen is plain navy (#070B17)
 * with no logo, and this overlay's first frame is the same plain navy, so the
 * handoff is invisible. Once the native splash is gone the gold mark scales in
 * with a soft gold glow and a ring pulse, holds, then lifts away into the
 * first screen.
 */
function LaunchOverlay({ start, onDone }: { start: boolean; onDone: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const mark = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!start) return undefined;
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.spring(mark, { toValue: 1, damping: 11, stiffness: 150, mass: 0.8, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 1, duration: 560, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(220),
          Animated.timing(ring, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]),
      ]),
      Animated.delay(80),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(mark, { toValue: 1.35, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
  }, [glow, mark, onDone, opacity, ring, start]);

  return (
    <Animated.View
      testID="app-launch-overlay"
      pointerEvents="none"
      style={[styles.launchOverlay, { backgroundColor: LAUNCH_BACKGROUND, opacity }]}>
      <Animated.View
        style={[styles.launchGlow, {
          opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }),
          transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
        }]}>
        <Svg width={LAUNCH_GLOW} height={LAUNCH_GLOW}>
          <Defs>
            <RadialGradient id="launchGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#F4C542" stopOpacity="0.55" />
              <Stop offset="0.45" stopColor="#E9A92B" stopOpacity="0.22" />
              <Stop offset="1" stopColor="#E9A92B" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={LAUNCH_GLOW / 2} cy={LAUNCH_GLOW / 2} r={LAUNCH_GLOW / 2} fill="url(#launchGlow)" />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[styles.launchRing, {
          opacity: ring.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.8, 0] }),
          transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 2.2] }) }],
        }]}
      />
      <Animated.View
        style={{
          opacity: mark.interpolate({ inputRange: [0, 0.5, 1, 1.35], outputRange: [0, 1, 1, 1], extrapolate: 'clamp' }),
          transform: [{ scale: mark.interpolate({ inputRange: [0, 1, 1.35], outputRange: [0.4, 1, 1.12] }) }],
        }}>
        <LaunchMark />
      </Animated.View>
    </Animated.View>
  );
}

const LAUNCH_GLOW = 340;

function AppBootstrap({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { theme, appearanceReady } = useAppTheme();
  const ready = fontsLoaded && appearanceReady;
  const [showLaunchOverlay, setShowLaunchOverlay] = useState(true);
  const [splashHidden, setSplashHidden] = useState(false);
  const dismissLaunchOverlay = useCallback(() => setShowLaunchOverlay(false), []);

  useEffect(() => {
    if (!ready) return;
    // The animation starts only after the native splash is gone, so the
    // student actually sees it (it used to finish behind the splash).
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => setTimeout(() => setSplashHidden(true), 60));
  }, [ready]);

  // The native window behind every screen matches the theme, so transitions and
  // keyboard/modal animations never flash white.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {});
  }, [theme.bg]);

  useEffect(() => {
    if (!ready || !showLaunchOverlay) return;
    // Animation completion can be interrupted; it must never strand the app
    // behind a launch overlay, including when animation frames are suspended.
    const deadline = setTimeout(dismissLaunchOverlay, 3500);
    return () => clearTimeout(deadline);
  }, [ready, showLaunchOverlay, dismissLaunchOverlay]);

  if (!ready) {
    return (
      // Plain navy, matching the native splash; the mark animates in once ready.
      <View testID="app-font-loading" style={[styles.fontLoading, { backgroundColor: LAUNCH_BACKGROUND }]} />
    );
  }

  return (
    <View testID={showLaunchOverlay ? 'app-starting' : 'app-ready'} style={styles.bootstrapRoot}>
      <RootLayoutInner />
      {showLaunchOverlay ? <LaunchOverlay start={splashHidden} onDone={dismissLaunchOverlay} /> : null}
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    Cairo_700Bold,
    Cairo_800ExtraBold,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_700Bold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });

  return (
    <ErrorBoundary>
      <LanguageProvider>
        <LocalizedErrorBoundary>
          <SubscriptionProvider>
            <AppThemeProvider>
              <AppBootstrap fontsLoaded={fontsLoaded} />
            </AppThemeProvider>
          </SubscriptionProvider>
        </LocalizedErrorBoundary>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bootstrapRoot: {
    flex: 1,
  },
  stackWrap: {
    flex: 1,
  },
  fontLoading: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  launchGlow: {
    position: 'absolute',
    width: LAUNCH_GLOW,
    height: LAUNCH_GLOW,
  },
  launchRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: '#F4C542',
  },
  launchOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
});
