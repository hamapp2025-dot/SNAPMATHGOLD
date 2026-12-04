import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { TurnlyText as Text, TurnlyTextInput as TextInput } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithEmailAndPassword,
  signInWithCredential,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import SnapMathLogo from '../components/SnapMathLogo';
import { useT } from '../src/config/LanguageContext';
import { useAppTheme } from '../src/theme/ThemeContext';
import type { AppTheme } from '../src/theme/themes';
import { withAlpha } from '../src/theme/colorUtils';
import { getThemeSemantics } from '../src/theme/themeSemantics';

import { switchLocalDataOwner } from '../src/utils/accountLocalData';
import { captureGuestJourney, claimGuestJourney, journeyStageKey, saveJourneyStage, type GuestJourneySnapshot } from '../src/learning/journeyFlow';

const BG = '#070A17';
const SURFACE = 'rgba(20,26,54,0.84)';
const SURFACE_SOFT = 'rgba(255,255,255,0.05)';
const BORDER = 'rgba(255,255,255,0.10)';
const MUTED = 'rgba(255,255,255,0.68)';
const TEXT = '#FFFFFF';
const GOLD = '#EFBC45';
const GOLD_LIGHT = '#E9D7A2';
const DANGER = '#F08484';
const INK = '#121626';
const WELCOME_KEY = '@snapmath_seen_welcome';
const GOOGLE_IOS_CLIENT_ID = (Constants.expoConfig?.extra?.googleIosClientId ?? '').trim();
const GOOGLE_WEB_CLIENT_ID = (Constants.expoConfig?.extra?.googleWebClientId ?? '').trim();
/**
 * Sign in with Apple needs the Apple provider enabled in Firebase Authentication.
 * Until the owner enables it, the button stays hidden instead of failing.
 */
const APPLE_SIGN_IN_ENABLED = Constants.expoConfig?.extra?.appleSignInEnabled === true;

WebBrowser.maybeCompleteAuthSession();

type AuthMode = 'login' | 'signup';
type NextRoute = '/auth' | '/onboarding' | '/placement' | '/subscription' | '/(tabs)';

function normalizeNextRoute(value: string | string[] | undefined): NextRoute {
  const route = Array.isArray(value) ? value[0] : value;
  if (route === '/auth' || route === '/onboarding' || route === '/placement' || route === '/subscription' || route === '/(tabs)') {
    return route;
  }
  return '/auth';
}

function normalizeAuthMode(value: string | string[] | undefined, fallback: AuthMode): AuthMode {
  const mode = Array.isArray(value) ? value[0] : value;
  return mode === 'signup' || mode === 'login' ? mode : fallback;
}

type AuthFieldProps = {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  isAr: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  showToggle?: boolean;
  revealed?: boolean;
  onToggleReveal?: () => void;
  autoFocus?: boolean;
};

function AuthField({
  icon,
  value,
  onChangeText,
  placeholder,
  isAr,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  showToggle = false,
  revealed = false,
  onToggleReveal,
  autoFocus = false,
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  const { theme } = useAppTheme();
  const ui = getThemeSemantics(theme);
  const idleBorder = theme.border;
  const idleSurface = ui.panelRaised;
  const activeBorder = ui.accentBorder;
  const activeSurface = ui.accentSoft;
  const mutedColor = theme.muted;
  const textColor = theme.text;
  const highlightColor = theme.accent;

  return (
    <View
      style={[
        s.inputShell,
        {
          borderColor: focused ? activeBorder : idleBorder,
          backgroundColor: focused ? activeSurface : idleSurface,
        },
      ]}>
      <TextInput
        accessibilityLabel={placeholder}
        testID={`auth-field-${icon}`}
        style={[s.input, { color: textColor }, isAr && s.textRight]}
        textContentType={secureTextEntry ? 'password' : keyboardType === 'email-address' ? 'emailAddress' : 'name'}
        placeholder={placeholder}
        placeholderTextColor={mutedColor}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        secureTextEntry={secureTextEntry && !revealed}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
      />
      {showToggle ? (
        <TouchableOpacity
          onPress={onToggleReveal}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons
            name={revealed ? 'eye-off-outline' : 'eye-outline'}
            size={18}
            color={mutedColor}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

type GoogleProviderButtonProps = {
  theme: AppTheme;
  isAr: boolean;
  disabled: boolean;
  loading: boolean;
  isConfigured: boolean;
  onLoadingChange: (value: boolean) => void;
  onGoogleToken: (idToken: string) => Promise<void>;
  mapProviderError: (err: any) => string;
  setError: (value: string | null) => void;
  onUnavailablePress: () => void;
};

type SocialCircleButtonProps = {
  theme: AppTheme;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  dimmed?: boolean;
};

function GoogleMark({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

function SocialCircleButton({
  icon,
  label,
  onPress,
  loading = false,
  disabled = false,
  dimmed = false,
}: SocialCircleButtonProps) {
  // BoldVoice-style round provider buttons. Google and Apple share one size so
  // neither is more prominent (Apple's rule for icon-only Sign in with Apple).
  const isApple = icon === 'logo-apple';
  const isGoogle = icon === 'logo-google';
  const fg = isApple ? '#FFFFFF' : '#1F1F1F';

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={isApple ? 'auth-apple' : isGoogle ? 'auth-google' : undefined}
      activeOpacity={0.86}
      disabled={disabled}
      onPress={onPress}
      style={[
        s.socialCircle,
        {
          backgroundColor: isApple ? '#000000' : '#FFFFFF',
          borderColor: isApple ? 'rgba(255,255,255,0.28)' : '#FFFFFF',
          opacity: dimmed ? 0.72 : disabled && !loading ? 0.78 : 1,
        },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : isGoogle ? (
        <GoogleMark />
      ) : (
        <Ionicons name={icon} size={28} color={fg} />
      )}
    </TouchableOpacity>
  );
}

type ConfiguredGoogleProviderButtonProps = Omit<GoogleProviderButtonProps, 'isConfigured' | 'onUnavailablePress'>;

function ConfiguredGoogleProviderButton({
  theme,
  isAr,
  disabled,
  loading,
  onLoadingChange,
  onGoogleToken,
  mapProviderError,
  setError,
}: ConfiguredGoogleProviderButtonProps) {
  const [request, response, promptGoogleAsync] = Google.useIdTokenAuthRequest({
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID,
    selectAccount: true,
  });
  const handledTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!response) return;

    if (response.type !== 'success') {
      onLoadingChange(false);
      return;
    }

    const idToken = response.params?.id_token;
    if (!idToken) {
      onLoadingChange(false);
      setError(isAr ? 'تعذر الحصول على رمز Google.' : 'Could not get a Google sign-in token.');
      return;
    }
    if (handledTokenRef.current === idToken) {
      return;
    }
    handledTokenRef.current = idToken;

    void (async () => {
      try {
        await onGoogleToken(idToken);
      } catch (err) {
        setError(mapProviderError(err));
      } finally {
        onLoadingChange(false);
      }
    })();
  }, [response, isAr, mapProviderError, onGoogleToken, onLoadingChange, setError]);

  const handlePress = async () => {
    if (!request) {
      setError(isAr ? 'تعذر بدء تسجيل الدخول عبر Google.' : 'Could not start Google sign-in.');
      return;
    }

    onLoadingChange(true);
    setError(null);

    try {
      await promptGoogleAsync();
    } catch (err) {
      onLoadingChange(false);
      setError(mapProviderError(err));
    }
  };

  return (
    <SocialCircleButton
      theme={theme}
      icon="logo-google"
      label={isAr ? 'المتابعة باستخدام Google' : 'Continue with Google'}
      onPress={handlePress}
      disabled={disabled}
      loading={loading}
    />
  );
}

function GoogleProviderButton({
  isConfigured,
  onUnavailablePress,
  ...props
}: GoogleProviderButtonProps) {
  if (!isConfigured) {
    return (
      <SocialCircleButton
        theme={props.theme}
        icon="logo-google"
        label={props.isAr ? 'Google قريباً' : 'Google coming soon'}
        onPress={onUnavailablePress}
        disabled={props.disabled}
        dimmed
      />
    );
  }

  return <ConfiguredGoogleProviderButton {...props} />;
}

type AppleProviderButtonProps = {
  theme: AppTheme;
  isAr: boolean;
  disabled: boolean;
  loading: boolean;
  onLoadingChange: (value: boolean) => void;
  onAppleCredential: (identityToken: string, rawNonce: string, fullName?: string | null) => Promise<void>;
  mapProviderError: (err: any) => string;
  setError: (value: string | null) => void;
};

function AppleProviderButton({
  theme,
  isAr,
  disabled,
  loading,
  onLoadingChange,
  onAppleCredential,
  mapProviderError,
  setError,
}: AppleProviderButtonProps) {
  const handlePress = async () => {
    setError(null);
    onLoadingChange(true);
    try {
      // Firebase verifies the Apple token against this nonce.
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
      const result = await AppleAuthentication.signInAsync({
        nonce: hashedNonce,
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!result.identityToken) {
        setError(isAr ? 'تعذر الحصول على رمز Apple.' : 'Could not get an Apple sign-in token.');
        return;
      }

      const appleName = [result.fullName?.givenName, result.fullName?.familyName]
        .filter(Boolean)
        .join(' ')
        .trim();

      await onAppleCredential(result.identityToken, rawNonce, appleName || null);
    } catch (error: any) {
      if (error?.code === 'ERR_REQUEST_CANCELED') {
        return;
      }
      setError(mapProviderError(error));
    } finally {
      onLoadingChange(false);
    }
  };

  return (
    <SocialCircleButton
      theme={theme}
      icon="logo-apple"
      label={isAr ? 'المتابعة باستخدام Apple' : 'Continue with Apple'}
      onPress={handlePress}
      loading={loading}
      disabled={disabled}
    />
  );
}

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[]; mode?: string | string[] }>();
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const ui = useMemo(() => getThemeSemantics(theme), [theme]);
  const nextRoute = normalizeNextRoute(params.next);
  const initialMode = useMemo(
    () => normalizeAuthMode(params.mode, nextRoute === '/auth' ? 'signup' : 'login'),
    [params.mode, nextRoute]
  );
  const [mode, setMode] = useState<AuthMode>(initialMode);
  /** Signing up after the plan reveal: the guest's answers and plan move to the new account, then the paywall opens. */
  const fromPlan = nextRoute === '/subscription';
  /** Signing up mid-onboarding (step 10): answers so far move to the account, then the questions resume. */
  const fromOnboarding = nextRoute === '/onboarding';
  const carriesGuest = fromPlan || fromOnboarding;
  const guestSnapshotRef = useRef<GuestJourneySnapshot | null>(null);
  const snapshotGuestJourney = async () => {
    if (!carriesGuest || auth.currentUser) return;
    guestSnapshotRef.current = await captureGuestJourney().catch(() => null);
  };
  const finishPlanSignup = async (uid: string) => {
    const snapshot = guestSnapshotRef.current;
    if (fromOnboarding) {
      if (snapshot) await claimGuestJourney(uid, snapshot, 'questions').catch(() => {});
      else await saveJourneyStage('questions').catch(() => {});
      router.replace('/onboarding');
      return;
    }
    if (snapshot) await claimGuestJourney(uid, snapshot).catch(() => {});
    else await saveJourneyStage('paywall').catch(() => {});
    router.replace({ pathname: '/subscription', params: { source: 'onboarding' } });
  };
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [providerLoading, setProviderLoading] = useState<'google' | 'apple' | null>(null);
  const [appleSignInAvailable, setAppleSignInAvailable] = useState(false);
  const hasGoogleConfig = !!(GOOGLE_IOS_CLIENT_ID || GOOGLE_WEB_CLIENT_ID);
  const canUseGoogleProvider = hasGoogleConfig;
  const showGoogleProvider = canUseGoogleProvider;
  const showAppleProvider = Platform.OS === 'ios' && APPLE_SIGN_IN_ENABLED && appleSignInAvailable;
  const showFacebookProvider = false;
  const showProviderSection = showGoogleProvider || showAppleProvider || showFacebookProvider;

  useEffect(() => {
    let cancelled = false;

    async function checkAppleAvailability() {
      if (Platform.OS !== 'ios') return;
      try {
        const available = await AppleAuthentication.isAvailableAsync();
        if (!cancelled) setAppleSignInAvailable(available);
      } catch {
        if (!cancelled) setAppleSignInAvailable(false);
      }
    }

    void checkAppleAvailability();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const copy = useMemo(() => {
    if (mode === 'login') {
      return {
        title: isAr ? 'مرحباً بعودتك' : 'Welcome back',
        subtitle: isAr
          ? 'سجّل الدخول لمتابعة الخطة اليومية، التقدم، والمدرّب الذكي عبر أجهزتك.'
          : 'Sign in to keep your daily plan, progress, and AI coach synced across devices.',
        cardTitle: isAr ? 'ادخل وكمّل من حيث توقفت' : 'Pick up right where you left off',
        cardSub: isAr ? 'البريد الإلكتروني هو أسرع طريق للدخول الآن.' : 'Email sign-in is the fastest way in right now.',
      };
    }

    if (nextRoute === '/subscription') {
      return {
        title: isAr ? 'احفظ خطتك' : 'Save your plan',
        subtitle: isAr
          ? 'أنشئ حساباً لنحفظ نتيجة تقييمك وخطتك وتقدمك على كل أجهزتك.'
          : 'Create an account so your placement, plan and progress stay with you on every device.',
        cardTitle: isAr ? 'خطوة واحدة قبل البدء' : 'One step before you start',
        cardSub: isAr ? 'الاسم، البريد، وكلمة المرور فقط.' : 'Just your name, email, and password.',
      };
    }

    return {
      title: isAr ? 'أنشئ حسابك' : 'Create your account',
      subtitle: isAr
        ? 'أنشئ حساباً للاحتفاظ بالإنجازات، التوصيات، والتقدم الدراسي.'
        : 'Create an account to save your streak, recommendations, and study progress.',
      cardTitle: isAr ? 'أنشئ حساباً خلال دقيقة' : 'Create your account in under a minute',
      cardSub: isAr ? 'نبدأ بالاسم، البريد، وكلمة المرور فقط.' : 'We only need your name, email, and password.',
    };
  }, [isAr, mode, nextRoute]);

  const persistProviderUser = async (uid: string, displayName: string) => {
    // Same as email sign-in: restore this account's saved data before reading it.
    if (!carriesGuest) await switchLocalDataOwner(uid).catch(() => {});
    const [existingName, onboardingDone] = await Promise.all([
      AsyncStorage.getItem('@snapmath_name'),
      AsyncStorage.getItem('@snapmath_onboarding_done'),
    ]);

    const pairs: [string, string][] = [
      [WELCOME_KEY, '1'],
      ['@snapmath_uid', uid],
    ];

    if (!existingName && displayName) {
      pairs.push(['@snapmath_name', displayName]);
    }

    await AsyncStorage.multiSet(pairs);
    if (carriesGuest) {
      await finishPlanSignup(uid);
      return;
    }
    router.replace(nextRoute === '/auth' ? (onboardingDone === '1' ? '/(tabs)' : '/onboarding') : nextRoute);
  };

  const mapProviderError = (err: any) => {
    const code = err?.code ?? '';
    if (
      code === 'auth/account-exists-with-different-credential' ||
      code === 'auth/credential-already-in-use'
    ) {
      return isAr
        ? 'هذا البريد مرتبط بطريقة تسجيل دخول مختلفة. جرّب البريد وكلمة المرور أولاً.'
        : 'This email is already linked to a different sign-in method. Try email and password first.';
    }
    if (code === 'auth/operation-not-allowed') {
      return isAr
        ? 'تسجيل الدخول بهذه الطريقة غير متاح مؤقتاً. جرّب البريد الإلكتروني أو أعد المحاولة لاحقاً.'
        : 'This sign-in method is temporarily unavailable. Use email or try again later.';
    }
    if (code === 'auth/invalid-credential') {
      return isAr ? 'تعذر التحقق من بيانات تسجيل الدخول.' : 'Could not verify the sign-in credential.';
    }
    if (code === 'auth/network-request-failed') {
      return t('authNetworkError');
    }
    if (__DEV__) console.warn('[auth] provider sign-in failed', code, err?.message);
    return isAr
      ? 'تعذر تسجيل الدخول بهذه الطريقة. استخدم البريد الإلكتروني وكلمة المرور.'
      : 'That sign-in option did not work. Use your email and password instead.';
  };

  const handleProviderCredential = async (credential: any, providedName?: string) => {
    setError(null);
    await snapshotGuestJourney();
    const result = await signInWithCredential(auth, credential);
    const resolvedName =
      result.user.displayName?.trim() ||
      providedName?.trim() ||
      result.user.email?.split('@')[0] ||
      (isAr ? 'طالب' : 'Student');

    if (!result.user.displayName && resolvedName) {
      await updateProfile(result.user, { displayName: resolvedName });
    }

    await persistProviderUser(result.user.uid, resolvedName);
  };

  const handleGoogleToken = async (idToken: string) => {
    await handleProviderCredential(GoogleAuthProvider.credential(idToken));
  };

  const handleAppleCredential = async (identityToken: string, rawNonce: string, fullName?: string | null) => {
    const provider = new OAuthProvider('apple.com');
    await handleProviderCredential(provider.credential({ idToken: identityToken, rawNonce }), fullName ?? undefined);
  };

  const showProviderAlert = (provider: 'google' | 'facebook') => {
    if (provider === 'google') {
      Alert.alert(
        isAr ? 'تسجيل الدخول غير متاح مؤقتاً' : 'Sign-in temporarily unavailable',
        isAr
          ? 'يمكنك المتابعة بالبريد الإلكتروني أو المحاولة لاحقاً.'
          : 'Continue with email or try again later.',
      );
      return;
    }

    Alert.alert(
      isAr ? 'Facebook قريباً' : 'Facebook coming soon',
      isAr
        ? 'سيتوفر تسجيل الدخول عبر Facebook قريباً. يمكنك المتابعة بالبريد الإلكتروني الآن.'
        : 'Facebook sign-in is coming soon. You can continue with email for now.',
    );
  };

  const socialAuthDisabled = loading || providerLoading !== null;

  const enterApp = async () => {
    setError(null);

    if (!email.trim()) {
      setError(t('authMissingEmail'));
      return;
    }
    if (!password.trim() || password.length < 6) {
      setError(t('authShortPassword'));
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError(t('authMissingName'));
      return;
    }

    setLoading(true);
    try {
      await snapshotGuestJourney();
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        if (carriesGuest) {
          await AsyncStorage.multiSet([
            ['@snapmath_name', name.trim()],
            [WELCOME_KEY, '1'],
            ['@snapmath_uid', cred.user.uid],
          ]);
          await finishPlanSignup(cred.user.uid);
          return;
        }
        if (nextRoute !== '/placement') await AsyncStorage.removeItem('@snapmath_onboarding_done');
        await AsyncStorage.multiSet([
          ['@snapmath_name', name.trim()],
          ['@snapmath_grade', 'g12'],
          [WELCOME_KEY, '1'],
          ['@snapmath_uid', cred.user.uid],
        ]);
        router.replace(nextRoute === '/placement' ? '/placement' : '/onboarding');
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        // Restore this account's saved progress before deciding where to go. After a
        // log out the guest's data is active, and reading it here would send a
        // returning student back through onboarding.
        if (!carriesGuest) await switchLocalDataOwner(cred.user.uid).catch(() => {});
        const displayName = cred.user.displayName ?? cred.user.email?.split('@')[0] ?? 'Student';
        const existingName = await AsyncStorage.getItem('@snapmath_name');
        if (!existingName) {
          await AsyncStorage.setItem('@snapmath_name', displayName);
        }
        const onboardingDone = await AsyncStorage.getItem('@snapmath_onboarding_done');
        await AsyncStorage.multiSet([
          [WELCOME_KEY, '1'],
          ['@snapmath_uid', cred.user.uid],
        ]);
        if (carriesGuest) {
          await finishPlanSignup(cred.user.uid);
          return;
        }
        router.replace(nextRoute === '/auth' ? (onboardingDone === '1' ? '/(tabs)' : '/onboarding') : nextRoute);
      }
    } catch (err: any) {
      const code: string = err?.code ?? '';
      let msg = t('authGenericError');
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        msg = t('authIncorrectCredentials');
      } else if (code === 'auth/email-already-in-use') {
        msg = t('authEmailInUse');
      } else if (code === 'auth/invalid-email') {
        msg = t('authInvalidEmail');
      } else if (code === 'auth/network-request-failed') {
        msg = t('authNetworkError');
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    if (!email.trim()) {
      Alert.alert(
        isAr ? 'أدخل بريدك الإلكتروني أولاً' : 'Enter your email first',
        isAr
          ? 'أدخل بريدك الإلكتروني ثم اضغط إعادة تعيين كلمة المرور.'
          : 'Enter your email, then tap reset password.',
      );
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert(
        isAr ? 'تم إرسال الرابط' : 'Reset link sent',
        isAr
          ? 'أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'
          : 'We sent a password reset link to your email.',
      );
    } catch {
      Alert.alert(
        isAr ? 'تعذر الإرسال' : 'Could not send reset email',
        isAr
          ? 'تحقق من البريد الإلكتروني ثم حاول مرة أخرى.'
          : 'Please check the email and try again.',
      );
    }
  };

  const enterAsGuest = async () => {
    if (fromOnboarding) {
      // Sign-up is optional (App Store 5.1.1): the guest keeps answering.
      await saveJourneyStage('questions').catch(() => {});
      router.replace('/onboarding');
      return;
    }
    if (fromPlan) {
      // Guests can still see Premium options and continue without an account.
      await saveJourneyStage('paywall').catch(() => {});
      router.replace({ pathname: '/subscription', params: { source: 'onboarding' } });
      return;
    }
    try {
      if (nextRoute === '/placement') {
        router.replace('/placement');
        return;
      }

      if (auth.currentUser) {
        await switchLocalDataOwner(null, auth.currentUser.uid);
        await signOut(auth);
      }

      const [savedName, guestStage] = await Promise.all([
        AsyncStorage.getItem('@snapmath_name'),
        AsyncStorage.getItem(journeyStageKey(null)),
      ]);

      // Guests reach Home only after the whole journey; otherwise they get the
      // teacher welcome and the questions, analysis and plan reveal.
      if (guestStage === 'complete') {
        router.replace('/(tabs)');
        return;
      }

      const writes: [string, string][] = [['@snapmath_grade', 'g12']];
      if (!savedName) writes.push(['@snapmath_name', isAr ? 'ضيف' : 'Guest']);
      await AsyncStorage.multiSet(writes);
      router.replace({ pathname: '/welcome', params: { next: '/auth' } });
    } catch {
      router.replace({ pathname: '/welcome', params: { next: '/auth' } });
    }
  };

  const isLogin = mode === 'login';
  const title = isLogin
    ? (isAr ? 'تسجيل الدخول' : 'Log In')
    : fromOnboarding
      ? (isAr ? 'أنشئ حسابك' : 'Create your account')
    : fromPlan
      ? (isAr ? 'احفظ خطتك' : 'Save your plan')
      : (isAr ? 'إنشاء حساب' : 'Sign Up');
  const submitLabel = isLogin ? (isAr ? 'تسجيل الدخول' : 'Log In') : (isAr ? 'إنشاء حساب' : 'Sign Up');
  // Log In and Sign Up are separate screens (same route, new mode), not tabs.
  const switchMode = (target: AuthMode) => {
    setError(null);
    router.replace({ pathname: '/auth', params: nextRoute === '/auth' ? { mode: target } : { next: nextRoute, mode: target } });
  };
  const goBack = () => (fromOnboarding
    ? void AsyncStorage.setItem('@snapmath_onboarding_step', 'socialProof').finally(() => router.replace('/onboarding'))
    : fromPlan
    ? router.replace('/personalized-plan')
    : router.replace({ pathname: '/welcome', params: { next: nextRoute } }));

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={s.keyboard}>
          {/* Top bar follows the writing direction: back sits at the start (right in Arabic). */}
          <View style={s.topBar}>
            <TouchableOpacity
              testID="auth-back"
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'رجوع' : 'Back'}
              onPress={goBack}
              hitSlop={12}
              style={s.topIcon}>
              <Ionicons name={isAr ? 'arrow-forward' : 'arrow-back'} size={24} color={theme.text} />
            </TouchableOpacity>
            <TouchableOpacity
              testID="auth-help"
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'المساعدة' : 'Help'}
              onPress={() => router.push('/support')}
              hitSlop={12}
              style={s.topIcon}>
              <Ionicons name="help-circle-outline" size={26} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={s.keyboard}
            contentContainerStyle={s.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            <View style={s.brandRow}>
              <SnapMathLogo size={40} showLabel={false} />
              <Text style={[s.brandName, { color: theme.text }]}>{t('appName')}</Text>
            </View>

            <Text testID="auth-title" style={[s.heroTitle, { color: theme.text }]}>{title}</Text>
            {fromPlan && !isLogin ? (
              <Text style={[s.heroSub, { color: theme.muted }]}>{copy.subtitle}</Text>
            ) : null}

            {showProviderSection ? (
              <>
                <View style={s.socialRow}>
                  {showGoogleProvider ? (
                    <GoogleProviderButton
                      theme={theme}
                      isAr={isAr}
                      disabled={socialAuthDisabled}
                      loading={providerLoading === 'google'}
                      isConfigured={canUseGoogleProvider}
                      onLoadingChange={(loadingNow) => setProviderLoading(loadingNow ? 'google' : null)}
                      onGoogleToken={handleGoogleToken}
                      mapProviderError={mapProviderError}
                      setError={setError}
                      onUnavailablePress={() => showProviderAlert('google')}
                    />
                  ) : null}
                  {showAppleProvider ? (
                    <AppleProviderButton
                      theme={theme}
                      isAr={isAr}
                      disabled={socialAuthDisabled}
                      loading={providerLoading === 'apple'}
                      onLoadingChange={(loadingNow) => setProviderLoading(loadingNow ? 'apple' : null)}
                      onAppleCredential={handleAppleCredential}
                      mapProviderError={mapProviderError}
                      setError={setError}
                    />
                  ) : null}
                </View>

                <View style={s.providerDivider}>
                  <View style={[s.providerDividerLine, { backgroundColor: theme.border }]} />
                  <Text style={[s.providerDividerText, { color: theme.muted }]}>{isAr ? 'أو' : 'OR'}</Text>
                  <View style={[s.providerDividerLine, { backgroundColor: theme.border }]} />
                </View>
              </>
            ) : null}

            <View style={s.fields}>
              {!isLogin ? (
                <AuthField
                  icon="person-outline"
                  value={name}
                  onChangeText={setName}
                  placeholder={isAr ? 'الاسم' : 'Name'}
                  isAr={isAr}
                  autoCapitalize="words"
                />
              ) : null}
              <AuthField
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                placeholder={isAr ? 'البريد الإلكتروني' : 'Email'}
                isAr={isAr}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <AuthField
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                placeholder={isAr ? 'كلمة المرور' : 'Password'}
                isAr={isAr}
                secureTextEntry
                showToggle
                revealed={showPass}
                onToggleReveal={() => setShowPass((value) => !value)}
              />
            </View>

            {isLogin ? (
              <TouchableOpacity testID="auth-forgot" style={s.forgotRow} onPress={handleForgotPassword} activeOpacity={0.8}>
                <Text style={[s.forgotText, { color: theme.muted }]}>
                  {isAr ? 'نسيت كلمة المرور؟ ' : 'Forgot password? '}
                  <Text style={{ color: theme.accent, fontWeight: '700' }}>{isAr ? 'إعادة تعيين' : 'Reset'}</Text>
                </Text>
              </TouchableOpacity>
            ) : null}

            {error ? (
              <View style={[s.errorBanner, { borderColor: withAlpha(theme.danger, 0.22), backgroundColor: ui.dangerSoft }]}>
                <Ionicons name="alert-circle-outline" size={16} color={theme.danger} />
                <Text testID="auth-error" style={[s.errorText, { color: theme.danger }, isAr && s.textRight]}>{error}</Text>
              </View>
            ) : null}

            <View style={s.links}>
              <TouchableOpacity testID="auth-switch-mode" onPress={() => switchMode(isLogin ? 'signup' : 'login')} activeOpacity={0.8}>
                <Text style={[s.linkText, { color: theme.muted }]}>
                  {isLogin ? (isAr ? 'ليس لديك حساب؟ ' : "Don't have an account? ") : (isAr ? 'لديك حساب؟ ' : 'Already have an account? ')}
                  <Text style={{ color: theme.accent, fontWeight: '700' }}>
                    {isLogin ? (isAr ? 'إنشاء حساب' : 'Sign Up') : (isAr ? 'تسجيل الدخول' : 'Log In')}
                  </Text>
                </Text>
              </TouchableOpacity>
              <TouchableOpacity testID="auth-guest" onPress={enterAsGuest} activeOpacity={0.8}>
                <Text style={[s.guestText, { color: theme.muted }]}>
                  {carriesGuest ? (isAr ? 'المتابعة بدون حساب' : 'Continue without an account') : t('authExploreGuest')}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View style={s.footer}>
            <TurnlyButton
              testID="auth-submit"
              label={submitLabel}
              style={s.cta}
              onPress={enterApp}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color={theme.primaryButtonInk} size="small" />
              ) : (
                <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{submitLabel}</Text>
              )}
            </TurnlyButton>
            <View style={s.legalRow}>
              <TouchableOpacity testID="auth-privacy" onPress={() => router.push({ pathname: '/legal', params: { document: 'privacy' } })} hitSlop={8}>
                <Text style={[s.legalText, { color: theme.muted }]}>{isAr ? 'الخصوصية' : 'Privacy'}</Text>
              </TouchableOpacity>
              <Text style={[s.legalText, { color: theme.muted }]}>·</Text>
              <TouchableOpacity testID="auth-terms" onPress={() => router.push({ pathname: '/legal', params: { document: 'terms' } })} hitSlop={8}>
                <Text style={[s.legalText, { color: theme.muted }]}>{isAr ? 'الشروط' : 'Terms'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  safe: { flex: 1, paddingHorizontal: 20 },
  keyboard: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52 },
  topIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 1, paddingTop: 12, paddingBottom: 24 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 28 },
  brandName: { fontSize: 18, fontWeight: '700' },
  heroTitle: { fontSize: 30, fontWeight: '800', textAlign: 'center', lineHeight: 40 },
  heroSub: { fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 8, paddingHorizontal: 8 },
  socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 32 },
  socialCircle: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  providerDivider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28, marginBottom: 4 },
  providerDividerLine: { flex: 1, height: 1 },
  providerDividerText: { fontSize: 13, fontWeight: '700' },
  fields: { gap: 12, marginTop: 24 },
  inputShell: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, paddingHorizontal: 22, borderRadius: 28, borderWidth: 1, borderColor: BORDER, backgroundColor: SURFACE_SOFT },
  input: { flex: 1, minWidth: 0, borderWidth: 0, height: '100%', color: TEXT, fontSize: 16, backgroundColor: 'transparent', paddingHorizontal: 0, borderRadius: 0 },
  textRight: { textAlign: 'right' },
  forgotRow: { alignItems: 'center', marginTop: 16 },
  forgotText: { fontSize: 14, textAlign: 'center' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 14 },
  errorText: { flex: 1, fontSize: 13, lineHeight: 19 },
  links: { alignItems: 'center', gap: 14, marginTop: 24 },
  linkText: { fontSize: 14, textAlign: 'center' },
  guestText: { fontSize: 13, textAlign: 'center', textDecorationLine: 'underline' },
  footer: { paddingTop: 10, paddingBottom: 6, gap: 12 },
  cta: { height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontSize: 17, fontWeight: '800' },
  legalRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  legalText: { fontSize: 12 },
});
