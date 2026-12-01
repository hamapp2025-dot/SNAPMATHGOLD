import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { AccessibilityInfo, ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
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
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';

import { NetworkStatus } from '../components/NetworkStatus';
import { AppThemeProvider, useAppTheme } from '../src/theme/ThemeContext';
import { LanguageProvider, useT } from '../src/config/LanguageContext';
import { useFirestoreSync } from '../src/hooks/useFirestoreSync';
import { SubscriptionProvider } from '../src/subscriptions/SubscriptionContext';
import { withAlpha } from '../src/theme/colorUtils';

import { auth, db } from '../firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { flushPendingLessonFeedback } from '../src/feedback/lessonFeedback';
import SnapMathLogo from '../components/SnapMathLogo';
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

function LaunchOverlay({ onDone }: { onDone: () => void }) {
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const backdropOpacity = useRef(new Animated.Value(1)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.88)).current;
  const translateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (enabled && mounted) onDone();
    }).catch(() => {});
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 7,
          tension: 58,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(420),
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.timing(contentOpacity, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.06,
          duration: 320,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -10,
          duration: 320,
          useNativeDriver: true,
        }),
      ]),
    ]);

    animation.start(({ finished }) => {
      if (finished) {
        onDone();
      }
    });

    return () => {
      mounted = false;
      animation.stop();
    };
  }, [backdropOpacity, contentOpacity, onDone, scale, translateY]);

  return (
    <Animated.View
      testID="app-launch-overlay"
      pointerEvents="none"
      style={[
        styles.launchOverlay,
        {
          backgroundColor: theme.bg,
          opacity: backdropOpacity,
        },
      ]}>
      <Animated.View
        style={[
          styles.launchLogoShell,
          {
            backgroundColor: withAlpha(theme.surface, theme.id === 'light' ? 0.94 : 0.86),
            borderColor: withAlpha(theme.accent, 0.18),
            opacity: contentOpacity,
            transform: [{ translateY }, { scale }],
          },
        ]}>
        <LinearGradient
          colors={[withAlpha(theme.primary, 0.18), withAlpha(theme.accent, 0.08), 'transparent']}
          style={StyleSheet.absoluteFillObject}
        />
        <SnapMathLogo size={92} showLabel={false} />
      </Animated.View>
      <Animated.Text
        style={[
          styles.launchTitle,
          {
            color: theme.text,
        fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_600SemiBold',
            opacity: contentOpacity,
            transform: [{ translateY }],
          },
        ]}>
        {t('appName')}
      </Animated.Text>
      <Animated.Text
        style={[
          styles.launchSubtitle,
          {
            color: withAlpha(theme.text, 0.72),
        fontFamily: 'IBMPlexSansArabic_400Regular',
            opacity: contentOpacity,
            transform: [{ translateY }],
          },
        ]}>
        {t('launchTagline')}
      </Animated.Text>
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

  useEffect(() => {
    if (!ready || !showLaunchOverlay) return;
    // Animation completion can be interrupted; it must never strand the app
    // behind a launch overlay, including when animation frames are suspended.
    const deadline = setTimeout(dismissLaunchOverlay, 2400);
    return () => clearTimeout(deadline);
  }, [ready, showLaunchOverlay, dismissLaunchOverlay]);

  if (!ready) {
    return (
      <View testID="app-font-loading" style={[styles.fontLoading, { backgroundColor: theme.bg }]}>
        <SnapMathLogo size={88} showLabel={false} />
        <ActivityIndicator color={theme.accent} />
      </View>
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
    gap: 20,
  },
  launchOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    zIndex: 20,
  },
  launchLogoShell: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  launchTitle: {
    fontSize: 22,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 0.4,
  },
  launchSubtitle: {
    fontSize: 13,
    fontFamily: 'IBMPlexSansArabic_400Regular',
    letterSpacing: 0.2,
  },
});
