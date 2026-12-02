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
import { LinearGradient } from 'expo-linear-gradient';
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
        isAr && s.rowReverse,
      ]}>
      <Ionicons
        name={icon}
        size={18}
        color={focused ? highlightColor : mutedColor}
        style={isAr ? s.iconRtl : s.iconLtr}
      />
      <TextInput
        style={[s.input, { color: textColor }, isAr && s.textRight]}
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

function SocialCircleButton({
  theme,
  icon,
  label,
  onPress,
  loading = false,
  disabled = false,
  dimmed = false,
}: SocialCircleButtonProps) {
  const ui = getThemeSemantics(theme);
  // BoldVoice-style full-width provider buttons: Apple is solid white (Apple's
  // own button style on dark), Google a raised neutral surface.
  const isApple = icon === 'logo-apple';
  const bg = isApple ? '#FFFFFF' : ui.panelRaised;
  const fg = isApple ? '#000000' : theme.text;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={isApple ? 'auth-apple' : icon === 'logo-google' ? 'auth-google' : undefined}
      activeOpacity={0.86}
      disabled={disabled}
      onPress={onPress}
      style={[
        s.socialPill,
        {
          backgroundColor: bg,
          borderColor: isApple ? '#FFFFFF' : theme.border,
          opacity: dimmed ? 0.72 : disabled && !loading ? 0.78 : 1,
        },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          <Ionicons name={icon} size={20} color={isApple ? '#000000' : icon === 'logo-google' ? '#EA4335' : fg} />
          <Text style={[s.socialPillText, { color: fg }]}>{label}</Text>
        </>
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
  const isLightTheme = theme.id === 'light';
  const ui = useMemo(() => getThemeSemantics(theme), [theme]);
  const nextRoute = normalizeNextRoute(params.next);
  const initialMode = useMemo(
    () => normalizeAuthMode(params.mode, nextRoute === '/auth' ? 'signup' : 'login'),
    [params.mode, nextRoute]
  );
  const [mode, setMode] = useState<AuthMode>(initialMode);
  /** Signing up after the plan reveal: the guest's answers and plan move to the new account, then the paywall opens. */
  const fromPlan = nextRoute === '/subscription';
  const guestSnapshotRef = useRef<GuestJourneySnapshot | null>(null);
  const snapshotGuestJourney = async () => {
    if (!fromPlan || auth.currentUser) return;
    guestSnapshotRef.current = await captureGuestJourney().catch(() => null);
  };
  const finishPlanSignup = async (uid: string) => {
    const snapshot = guestSnapshotRef.current;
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
          ? 'سجّل الدخول لمتابعة الخطة اليومية، التقدم، والمدرب الذكي عبر أجهزتك.'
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
    if (!fromPlan) await switchLocalDataOwner(uid).catch(() => {});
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
    if (fromPlan) {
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
  const socialDividerText = isAr ? 'أو باستخدام البريد الإلكتروني' : 'Or use your email';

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
        if (fromPlan) {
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
        if (!fromPlan) await switchLocalDataOwner(cred.user.uid).catch(() => {});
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
        if (fromPlan) {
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

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      <View style={[s.topOrb, { backgroundColor: withAlpha(theme.accent, isLightTheme ? 0.14 : 0.1), shadowColor: theme.accent }]} />
      <View style={[s.bottomOrb, { backgroundColor: withAlpha(theme.primary, isLightTheme ? 0.14 : 0.08), shadowColor: theme.primary }]} />
      <LinearGradient
        colors={
          isLightTheme
            ? [withAlpha(theme.primary, 0.08), withAlpha(theme.accent, 0.05), 'transparent']
            : ['rgba(7,10,23,0.18)', 'rgba(7,10,23,0.42)', 'rgba(7,10,23,0.9)']
        }
        style={StyleSheet.absoluteFillObject}
      />

      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={s.keyboard}>
          <ScrollView
            contentContainerStyle={s.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            <TouchableOpacity
              onPress={() => (fromPlan
                ? router.replace('/personalized-plan')
                : router.replace({ pathname: '/welcome', params: { next: nextRoute } }))}
              activeOpacity={0.85}
              style={[s.backPill, { borderColor: ui.accentBorder, backgroundColor: ui.panelRaised }, isAr && s.backPillRtl]}>
              <Ionicons
                name={isAr ? 'arrow-forward' : 'arrow-back'}
                size={18}
                color={theme.text}
              />
            </TouchableOpacity>

            <View style={s.heroBlock}>
              <View style={s.brandRow}>
                <SnapMathLogo size={56} showLabel={false} />
                <View style={s.brandTextWrap}>
                  <Text style={[s.brandName, { color: theme.text }]}>{t('appName')}</Text>
                  <Text style={[s.brandMeta, { color: theme.accent }]}>ACADEMY</Text>
                </View>
              </View>

              <Text style={[s.heroTitle, { color: theme.text }]}>{copy.title}</Text>
              <Text style={[s.heroSub, { color: theme.muted }]}>{copy.subtitle}</Text>
            </View>

            {showProviderSection ? (
              <>
                <View style={s.socialRow}>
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

                  {showFacebookProvider ? (
                    <SocialCircleButton
                      theme={theme}
                      icon="logo-facebook"
                      label={isAr ? 'Facebook قريباً' : 'Facebook coming soon'}
                      onPress={() => showProviderAlert('facebook')}
                      disabled={socialAuthDisabled}
                      dimmed
                    />
                  ) : null}
                </View>

                <View style={[s.providerDivider, isAr && s.rowReverse]}>
                  <View style={[s.providerDividerLine, { backgroundColor: theme.border }]} />
                  <Text style={[s.providerDividerText, { color: theme.muted }]}>{socialDividerText}</Text>
                  <View style={[s.providerDividerLine, { backgroundColor: theme.border }]} />
                </View>
              </>
            ) : null}
            <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.logoShadow, shadowOpacity: isLightTheme ? 0.08 : 0.24 }]}>
              <View style={[s.tabRow, { backgroundColor: theme.surfaceSoft }]}>
                {(['login', 'signup'] as const).map((value) => {
                  const active = mode === value;
                  return (
                    <TouchableOpacity
                      key={value}
                      onPress={() => {
                        setMode(value);
                        setError(null);
                      }}
                      activeOpacity={0.86}
                      style={[s.tabBtn, active && s.tabBtnActive, active && { backgroundColor: theme.accent }]}>
                      <Text style={[s.tabText, { color: active ? theme.primaryInk : theme.muted }]}>
                        {value === 'login' ? t('authSignInTab') : t('authSignUpTab')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[s.cardTitle, { color: theme.text }]}>{copy.cardTitle}</Text>
              <Text style={[s.cardSub, { color: theme.muted }]}>{copy.cardSub}</Text>


              {mode === 'signup' ? (
                <View style={s.fieldWrap}>
                  <Text style={[s.fieldLabel, { color: theme.muted }, isAr && s.textRight]}>{t('authFullName')}</Text>
                  <AuthField
                    icon="person-outline"
                    value={name}
                    onChangeText={setName}
                    placeholder={t('authYourNamePlaceholder')}
                    isAr={isAr}
                    autoCapitalize="words"
                    autoFocus
                  />
                </View>
              ) : null}

              <View style={s.fieldWrap}>
                <Text style={[s.fieldLabel, { color: theme.muted }, isAr && s.textRight]}>{t('email')}</Text>
                <AuthField
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('authEmailPlaceholder')}
                  isAr={isAr}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoFocus={mode === 'login'}
                />
              </View>

              <View style={s.fieldWrap}>
                <Text style={[s.fieldLabel, { color: theme.muted }, isAr && s.textRight]}>{t('password')}</Text>
                <AuthField
                  icon="lock-closed-outline"
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('authPasswordPlaceholder')}
                  isAr={isAr}
                  secureTextEntry
                  showToggle
                  revealed={showPass}
                  onToggleReveal={() => setShowPass((value) => !value)}
                />
              </View>

              {mode === 'login' ? (
                <TouchableOpacity
                  style={[s.forgotRow, isAr && s.forgotRowRtl]}
                  onPress={handleForgotPassword}
                  activeOpacity={0.8}>
                  <Text style={[s.forgotText, { color: theme.accent }]}>{t('forgotPass')}</Text>
                </TouchableOpacity>
              ) : null}

              {error ? (
                <View style={[s.errorBanner, isAr && s.rowReverse, { borderColor: withAlpha(theme.danger, 0.22), backgroundColor: ui.dangerSoft }]}>
                  <Ionicons name="alert-circle-outline" size={16} color={theme.danger} />
                  <Text testID="auth-error" style={[s.errorText, { color: theme.danger }, isAr && s.textRight]}>{error}</Text>
                </View>
              ) : null}

              <TurnlyButton
                testID="auth-submit"
                label={mode === 'login' ? t('authSignInTab') : t('authCreateAccount')}
                style={[s.ctaWrap, s.cta]}
                onPress={enterApp}
                disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color={theme.primaryButtonInk} size="small" />
                  ) : (
                    <>
                      <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>
                        {mode === 'login' ? t('authSignInTab') : t('authCreateAccount')}
                      </Text>
                      <Ionicons
                        name={isAr ? 'arrow-back' : 'arrow-forward'}
                        size={18}
                        color={theme.primaryButtonInk}
                      />
                    </>
                  )}
              </TurnlyButton>

            </View>

            <TouchableOpacity
              testID="auth-guest"
              onPress={enterAsGuest}
              activeOpacity={0.8}
              style={s.guestWrap}>
              <View style={[s.guestInner, { borderColor: ui.accentBorder, backgroundColor: ui.panelRaised }, isAr && s.rowReverse]}>
                <Ionicons name="compass-outline" size={17} color={theme.accent} />
                <Text style={[s.guestText, { color: theme.accent }]}>
                  {fromPlan ? (isAr ? 'المتابعة بدون حساب' : 'Continue without an account') : t('authExploreGuest')}
                </Text>
              </View>
            </TouchableOpacity>

            <Text style={[s.guestHint, { color: theme.muted }]}>
              {fromPlan
                ? (isAr ? 'أنشئ حساباً لحفظ خطتك ونتيجة تقييمك على كل أجهزتك.' : 'Create an account to keep your plan and placement result on every device.')
                : isAr
                  ? 'ابدأ كضيف الآن، ويمكنك إنشاء حساب لاحقاً بدون تعقيد.'
                  : 'Start as a guest now, then create an account later when you are ready.'}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    overflow: 'hidden',
  },
  safe: {
    flex: 1,
    paddingHorizontal: 18,
  },
  keyboard: {
    flex: 1,
  },
  topOrb: {
    position: 'absolute',
    top: -56,
    left: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(201,168,76,0.10)',
    shadowColor: GOLD,
    shadowOpacity: 0.18,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 0 },
  },
  bottomOrb: {
    position: 'absolute',
    right: -70,
    bottom: 120,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(80,100,210,0.08)',
    shadowColor: '#6387FF',
    shadowOpacity: 0.12,
    shadowRadius: 56,
    shadowOffset: { width: 0, height: 0 },
  },
  scroll: {
    flexGrow: 1,
    paddingTop: 8,
    paddingBottom: 20,
  },
  backPill: {
    alignSelf: 'flex-start',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: 'rgba(12,16,38,0.76)',
  },
  backPillRtl: {
  },
  heroBlock: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 18,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 12,
  },
  brandTextWrap: {
    alignItems: 'center',
  },
  brandName: {
    color: TEXT,
    fontSize: 20,
    fontFamily: 'Amiri_700Bold',
  },
  brandMeta: {
    color: GOLD_LIGHT,
    fontSize: 10,
    letterSpacing: 4,
    marginTop: 1,
    fontFamily: 'Amiri_700Bold',
  },
  heroTitle: {
    color: TEXT,
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
    maxWidth: 320,
    fontFamily: 'Amiri_700Bold',
  },
  heroSub: {
    color: MUTED,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
    marginTop: 8,
    fontFamily: 'Amiri_400Regular',
  },
  card: {
    borderRadius: 28,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE,
    shadowColor: '#000000',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 18 },
  },
  tabRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 16,
  },
  tabBtnActive: {
    backgroundColor: GOLD,
  },
  tabText: {
    fontSize: 15,
    fontFamily: 'Amiri_700Bold',
  },
  tabTextActive: {
    color: INK,
  },
  tabTextInactive: {
    color: MUTED,
  },
  cardTitle: {
    color: TEXT,
    fontSize: 22,
    textAlign: 'center',
    fontFamily: 'Amiri_700Bold',
  },
  cardSub: {
    color: MUTED,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 18,
    fontFamily: 'Amiri_400Regular',
  },
  fieldWrap: {
    marginBottom: 12,
  },
  fieldLabel: {
    color: MUTED,
    fontSize: 13,
    marginBottom: 8,
    fontFamily: 'Amiri_700Bold',
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE_SOFT,
  },
  inputShellActive: {
    borderColor: 'rgba(233,215,162,0.58)',
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 0,
    height: '100%',
    color: TEXT,
    fontSize: 16,
    fontFamily: 'Amiri_400Regular',
  },
  iconLtr: {},
  iconRtl: {},
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -2,
    marginBottom: 14,
  },
  forgotRowRtl: {
  },
  forgotText: {
    color: GOLD_LIGHT,
    fontSize: 14,
    fontFamily: 'Amiri_700Bold',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(240,132,132,0.22)',
    backgroundColor: 'rgba(240,132,132,0.12)',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Amiri_400Regular',
  },
  ctaWrap: {
    marginTop: 4,
    borderRadius: 28,
    overflow: 'hidden',
  },
  cta: {
    height: 58,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    color: INK,
    fontSize: 17,
    fontFamily: 'Amiri_700Bold',
  },
  providerDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    marginBottom: 14,
  },
  providerDividerLine: {
    flex: 1,
    height: 1,
  },
  providerDividerText: {
    fontSize: 12,
    fontFamily: 'Amiri_400Regular',
  },
  socialRow: {
    gap: 12,
    marginBottom: 4,
  },
  socialPill: {
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    alignSelf: 'stretch',
  },
  socialPillText: {
    fontSize: 16,
    fontWeight: '700',
  },
  guestWrap: {
    marginTop: 16,
    alignItems: 'center',
  },
  guestInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minWidth: 220,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(233,215,162,0.18)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  guestText: {
    color: GOLD_LIGHT,
    fontSize: 14,
    fontFamily: 'Amiri_700Bold',
  },
  guestHint: {
    color: MUTED,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
    paddingHorizontal: 20,
    fontFamily: 'Amiri_400Regular',
  },
  rowReverse: {
  },
  textRight: {
    textAlign: 'right',
  },
});
