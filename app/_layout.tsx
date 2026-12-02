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
 * Animated launch (~1.5s). The native splash is plain navy (#070B17), so the
 * gold mark visibly animates in here: it scales and fades in while a gold ring
 * pulses outward, holds briefly, then the overlay lifts into the first screen.
 */
function LaunchOverlay({ onDone }: { onDone: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const mark = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.spring(mark, { toValue: 1, damping: 12, stiffness: 140, mass: 0.8, useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(180),
          Animated.timing(ring, { toValue: 1, duration: 720, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]),
      ]),
      Animated.delay(120),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(mark, { toValue: 1.25, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
  }, [mark, onDone, opacity, ring]);

  return (
    <Animated.View
      testID="app-launch-overlay"
      pointerEvents="none"
      style={[styles.launchOverlay, { backgroundColor: LAUNCH_BACKGROUND, opacity }]}>
      <Animated.View
        style={[styles.launchRing, {
          opacity: ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.7, 0] }),
          transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.1] }) }],
        }]}
      />
      <Animated.View
        style={{
          opacity: mark.interpolate({ inputRange: [0, 0.6, 1, 1.25], outputRange: [0, 1, 1, 1], extrapolate: 'clamp' }),
          transform: [{ scale: mark.interpolate({ inputRange: [0, 1, 1.25], outputRange: [0.55, 1, 1.12] }) }],
        }}>
        <LaunchMark />
      </Animated.View>
    </Animated.View>
  );
}

function AppBootstrap({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { theme, appearanceReady } = useAppTheme();
  const ready = fontsLoaded && appearanceReady;
  const [showLaunchOverlay, setShowLaunchOverlay] = useState(true);
  const dismissLaunchOverlay = useCallback(() => setShowLaunchOverlay(false), []);

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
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
    const deadline = setTimeout(dismissLaunchOverlay, 3000);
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
      {showLaunchOverlay ? <LaunchOverlay onDone={dismissLaunchOverlay} /> : null}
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
  launchRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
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
