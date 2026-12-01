import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, signOut } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import PlaceholderLogo from '../components/PlaceholderLogo';
import LanguageToggle from '../src/components/LanguageToggle';
import { auth, db } from '../firebaseConfig';
import { useAppTheme } from '../src/theme/ThemeContext';
import { getThemeSemantics } from '../src/theme/themeSemantics';
import { useT } from '../src/config/LanguageContext';
import { SUPPORT_EMAIL } from '../src/config/contact';
import { useNotifications } from '../src/hooks/useNotifications';
import { stabilizeMixedMathText } from '../src/utils/bidi';
import { forgetLocalAccountData, switchLocalDataOwner } from '../src/utils/accountLocalData';

const APP_VERSION = `${Constants.expoConfig?.version ?? '1.0.0'} (build ${Constants.expoConfig?.ios?.buildNumber ?? '23'})`;


function SectionTitle({ text, color, isAr }: { text: string; color: string; isAr: boolean }) {
  return (
    <Text style={[s.sectionTitle, { color }, isAr ? s.textRtlFlow : s.textLtrFlow, isAr && s.sectionTitleRtl]}>
      {stabilizeMixedMathText(text, isAr)}
    </Text>
  );
}

function MetaText({ text, color, isAr }: { text: string; color: string; isAr: boolean }) {
  return (
    <Text style={[s.rowMeta, { color }, isAr ? s.textRtlFlow : s.textLtrFlow, isAr && s.rowMetaRtl]}>
      {stabilizeMixedMathText(text, isAr)}
    </Text>
  );
}

function Row({
  label,
  right,
  noBorder,
  danger,
  textColor,
  borderColor,
  dangerColor,
  isAr,
}: {
  label: string;
  right?: React.ReactNode;
  noBorder?: boolean;
  danger?: boolean;
  textColor: string;
  borderColor: string;
  dangerColor: string;
  isAr?: boolean;
}) {
  return (
    <View style={[s.row, isAr && s.rowRtl, { borderBottomColor: borderColor }, noBorder && s.noBorder]}>
      <Text
        style={[
          s.rowLabel,
          isAr && s.rowLabelRtl,
          isAr ? s.textRtlFlow : s.textLtrFlow,
          { color: textColor },
          danger && { color: dangerColor },
        ]}>
        {stabilizeMixedMathText(label, !!isAr)}
      </Text>
      {right}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { theme, appearance, setAppearance, appearanceSaveError } = useAppTheme();
  const { t, isAr } = useT();
  const ui = getThemeSemantics(theme);
  const {
    supported: notificationsSupported,
    enabled: reminderOn,
    hour,
    minute,
    toggle: toggleReminder,
    setTime,
  } = useNotifications();
  const isSignedIn = !!auth.currentUser;

  const emailDeletionRequest = async () => {
    const subject = encodeURIComponent(
      isAr ? 'طلب حذف حساب SnapMath Academy' : 'SnapMath Academy account deletion request',
    );
    const body = encodeURIComponent(
      isAr
        ? 'مرحباً، أود حذف الحساب المرتبط بهذا البريد الإلكتروني.'
        : 'Hello, I would like to delete the account associated with this email address.',
    );
    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    try {
      const canOpen = await Linking.canOpenURL(mailtoUrl);
      if (!canOpen) throw new Error('unsupported');
      await Linking.openURL(mailtoUrl);
    } catch {
      Alert.alert(
        isAr ? 'تعذر الفتح' : 'Unable to open',
        isAr ? `راسلنا على ${SUPPORT_EMAIL}` : `Email us at ${SUPPORT_EMAIL}`,
      );
    }
  };

  const deleteAccountNow = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const uid = user.uid;
    try {
      await deleteDoc(doc(db, 'users', uid));
      await deleteUser(user);
      await forgetLocalAccountData(uid);
      await AsyncStorage.setItem('@snapmath_seen_welcome', '1');
      Alert.alert(
        isAr ? 'تم حذف الحساب' : 'Account deleted',
        isAr
          ? 'حذفنا حسابك وبيانات التعلّم المتزامنة. إذا كان لديك اشتراك فألغه من إعدادات حساب Apple.'
          : 'Your account and synced learning data were deleted. If you have a subscription, cancel it in your Apple account settings.',
      );
      router.replace('/auth');
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'auth/requires-recent-login') {
        Alert.alert(
          isAr ? 'سجّل الدخول مرة أخرى' : 'Sign in again',
          isAr
            ? 'لحماية حسابك، سجّل الخروج ثم ادخل مرة أخرى، وبعدها احذف الحساب.'
            : 'To protect your account, log out and sign back in, then delete your account.',
        );
        return;
      }
      Alert.alert(
        isAr ? 'تعذر حذف الحساب' : 'Could not delete account',
        isAr
          ? 'حدث خطأ. يمكنك المحاولة لاحقاً أو مراسلة الدعم لحذف الحساب.'
          : 'Something went wrong. Try again later or email support to delete your account.',
        [
          { text: isAr ? 'إغلاق' : 'Close', style: 'cancel' },
          { text: isAr ? 'مراسلة الدعم' : 'Email Support', onPress: () => void emailDeletionRequest() },
        ],
      );
    }
  };

  const handleDeleteAccount = () => {
    if (!auth.currentUser) {
      void emailDeletionRequest();
      return;
    }
    Alert.alert(
      isAr ? 'حذف الحساب نهائياً؟' : 'Delete account permanently?',
      isAr
        ? 'سيتم حذف حسابك وتقدّمك المتزامن ولا يمكن التراجع. حذف الحساب لا يلغي اشتراك Apple؛ ألغه من إعدادات حساب Apple.'
        : 'Your account and synced progress will be deleted and this cannot be undone. Deleting your account does not cancel an Apple subscription; cancel it in your Apple account settings.',
      [
        { text: isAr ? 'إلغاء' : 'Cancel', style: 'cancel' },
        { text: isAr ? 'حذف الحساب' : 'Delete account', style: 'destructive', onPress: () => void deleteAccountNow() },
      ],
    );
  };

  const logout = () => {
    Alert.alert(isAr ? 'هل تريد تسجيل الخروج؟' : 'Are you sure you want to log out?', '', [
      { text: isAr ? 'إلغاء' : 'Cancel', style: 'cancel' },
      {
        text: isAr ? 'تسجيل الخروج' : 'Log out',
        style: 'destructive',
        onPress: async () => {
          try {
            await switchLocalDataOwner(null, auth.currentUser?.uid);
            await signOut(auth);
            await AsyncStorage.setItem('@snapmath_seen_welcome', '1');
            router.replace({ pathname: '/auth', params: { mode: 'login', next: '/auth' } });
          } catch {
            Alert.alert(
              t('settingsLogoutErrorTitle'),
              t('settingsLogoutErrorBody')
            );
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={[s.container, { backgroundColor: theme.bg }]} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={[s.header, isAr && s.headerRtl, { borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.text} />
        </TouchableOpacity>
        <Text variant="heading" style={[s.headerTitle, { color: theme.text }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
          {stabilizeMixedMathText(t('settings'), isAr)}
        </Text>
        <TouchableOpacity
          onPress={logout}
          activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={21} color={theme.text} />
        </TouchableOpacity>
      </View>

      <SectionTitle text={isAr ? 'المظهر واللغة' : 'APPEARANCE & LANGUAGE'} color={theme.muted} isAr={isAr} />
      <View accessibilityRole="radiogroup" accessibilityLabel={isAr ? 'المظهر' : 'Appearance'} style={[s.themeGrid, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        {([
          { id: 'light' as const, en: 'Light', ar: 'فاتح', noteEn: 'Navy & gold', noteAr: 'كحلي وذهبي', preview: ['#F2F4F8', '#FDFCFA', '#DE9F21'], icon: 'sunny-outline' as const },
          { id: 'dark' as const, en: 'Dark', ar: 'داكن', noteEn: 'Midnight', noteAr: 'ليلي', preview: ['#070B17', '#0D1424', '#EFBC45'], icon: 'moon-outline' as const },
          { id: 'system' as const, en: 'System', ar: 'النظام', noteEn: 'Follow device', noteAr: 'حسب الجهاز', preview: ['#F2F4F8', '#0D1424', '#DE9F21'], icon: 'phone-portrait-outline' as const },
        ]).map((opt) => {
          const active = opt.id === appearance;
          return (
            <TouchableOpacity
              key={opt.id}
              testID={`appearance-${opt.id}`}
              accessibilityRole="radio"
              accessibilityLabel={isAr ? `اختيار المظهر ${opt.ar}` : `Choose ${opt.en} appearance`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
              accessibilityHint={isAr ? 'يُحفظ هذا الاختيار على هذا الجهاز' : 'This choice is saved on this device'}
              activeOpacity={0.85}
              style={[
                s.themeCard,
                {
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: theme.bg,
                  opacity: 1,
                },
              ]}
              onPress={() => { void setAppearance(opt.id); }}>
              <View style={s.appearanceIconWrap}>
                <Ionicons name={opt.icon} size={18} color={active ? theme.accent : theme.muted} />
              </View>
              <View style={s.themeCardBody}>
                <View style={[s.themeMetaRow, isAr && s.rowRtl]}>
                  <Text style={[s.themeName, { color: theme.text }, isAr ? s.textRtlFlow : s.textLtrFlow, isAr && s.textRtl]}>
                    {stabilizeMixedMathText(isAr ? opt.ar : opt.en, isAr)}
                  </Text>
                </View>
                <Text style={[s.themeTierHint, { color: theme.muted }, isAr && s.textRtl]}>
                  {isAr ? opt.noteAr : opt.noteEn}
                </Text>
                <View style={s.themeSwatches}>
                  {opt.preview.map((color, index) => (
                    <View key={`${opt.id}-${index}`} style={[s.swatch, { backgroundColor: color, borderColor: theme.border }]} />
                  ))}
                </View>
              </View>
              {active && (
                <View style={[s.themeCheck, { backgroundColor: theme.accent }]}>
                  <Ionicons name="checkmark" size={12} color={theme.primaryInk} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
      {appearanceSaveError && (
        <Text accessibilityRole="alert" style={[s.appearanceError, { color: theme.muted }, isAr && s.textRtl]}>
          {isAr ? 'تعذر حفظ المظهر على هذا الجهاز. سيبقى التغيير مؤقتاً.' : 'Appearance could not be saved on this device. The change is temporary.'}
        </Text>
      )}

      {/* Language toggle — prominent row */}
      <View style={[s.langCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[s.langLabelWrap, isAr && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="language-outline" size={20} color={theme.accent} />
          <Text style={[s.langLabel, { color: theme.text }, isAr ? s.textRtlFlow : s.textLtrFlow, isAr && s.textRtl]}>
            {stabilizeMixedMathText(isAr ? 'لغة التطبيق' : 'App Language', isAr)}
          </Text>
        </View>
        <LanguageToggle />
      </View>

      <SectionTitle text={t('settingsProgressData')} color={theme.muted} isAr={isAr} />
      <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Row
          label={t('settingsSaveMode')}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          right={
            <MetaText text={isSignedIn ? t('settingsLocalCloud') : t('settingsLocalOnly')} color={theme.muted} isAr={isAr} />
          }
        />
        <Row
          label={t('settingsWhatGetsSaved')}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          right={
            <MetaText text={t('settingsSavedItems')} color={theme.muted} isAr={isAr} />
          }
        />
        <Row
          label={t('settingsLessonMastery')}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          right={
            <MetaText text={isSignedIn ? t('settingsBackedUp') : t('settingsOnDevice')} color={theme.muted} isAr={isAr} />
          }
        />
        <Row
          label={t('settingsTimedSessions')}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          right={
            <MetaText text={t('settingsInsideExamSim')} color={theme.muted} isAr={isAr} />
          }
        />
        <Row
          label={t('settingsSyncStatus')}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          noBorder
          right={
            <MetaText text={isSignedIn ? t('settingsAutoSync') : t('settingsSignInForCloud')} color={theme.muted} isAr={isAr} />
          }
        />
      </View>

      <SectionTitle text={isAr ? 'هدفك اليومي' : 'DAILY GOAL'} color={theme.muted} isAr={isAr} />
      <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Row
          label={isAr ? 'تذكير بهدفك اليومي' : 'Daily Goal Reminder'}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          right={
            <Switch
              value={reminderOn}
              onValueChange={async (v) => {
                const enabledNow = await toggleReminder(v, isAr);
                if (v && enabledNow) {
                  Alert.alert(
                    isAr ? '🔔 تم التفعيل!' : '🔔 Reminder Set!',
                    isAr
                      ? `ستصلك تذكيرات يومية عند الساعة ${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`
                      : `You'll get daily reminders at ${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`
                  );
                } else if (v && !notificationsSupported) {
                  Alert.alert(
                    isAr ? 'غير متاح هنا' : 'Not available here',
                    isAr
                      ? 'التذكيرات غير متاحة مؤقتاً على هذا الجهاز.'
                      : 'Reminders are temporarily unavailable on this device.',
                  );
                }
              }}
              trackColor={{ false: ui.switchTrackOff, true: theme.accent }}
              thumbColor={ui.switchThumb}
              ios_backgroundColor={ui.switchTrackOff}
            />
          }
        />
        <Row
          label={isAr ? 'وقت التذكير' : 'Reminder Time'}
          textColor={theme.text}
          borderColor={theme.border}
          dangerColor={theme.danger}
          isAr={isAr}
          right={
            <TouchableOpacity
              activeOpacity={0.8}
              style={[s.timeBtn, { borderColor: theme.accent }, isAr && s.rowRtl]}
              onPress={() => {
                const times = [[7, 0], [12, 0], [19, 0], [21, 0]];
                const cur = times.findIndex(([h]) => h === hour);
                const next = times[(cur + 1) % times.length];
                setTime(next[0], next[1], isAr);
              }}>
              <Ionicons name="alarm-outline" size={15} color={theme.accent} />
              <Text style={[s.timeBtnText, { color: theme.accent }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
                {stabilizeMixedMathText(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, isAr)}
              </Text>
            </TouchableOpacity>
          }
        />
        {reminderOn && (
          <TouchableOpacity
            style={[s.testNotifBtn, { borderColor: theme.border }, isAr && s.rowRtl]}
            activeOpacity={0.8}
            onPress={async () => {
              if (!notificationsSupported) {
                Alert.alert(
                  isAr ? 'غير متاح هنا' : 'Not available here',
                  isAr
                    ? 'الإشعارات غير متاحة مؤقتاً على هذا الجهاز.'
                    : 'Notifications are temporarily unavailable on this device.',
                );
                return;
              }
              const { status } = await Notifications.getPermissionsAsync();
              if (status !== 'granted') {
                Alert.alert(
                  isAr ? 'الإذن مطلوب' : 'Permission Required',
                  isAr ? 'يرجى السماح بالإشعارات في إعدادات الجهاز.' : 'Please allow notifications in device settings.'
                );
                return;
              }
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: isAr ? '📚 وقت الرياضيات!' : '📚 Math Time!',
                  body: isAr ? 'هذا اختبار للإشعار. سيصلك تذكيرك اليومي في الوقت المحدد.' : 'Test notification! Your daily reminder is working perfectly.',
                  sound: true,
                },
                trigger: { seconds: 3, type: 'timeInterval' } as any,
              });
              Alert.alert(
                isAr ? 'تم الإرسال!' : 'Sent!',
                isAr ? 'ستصل إشعار تجريبي خلال 3 ثوانٍ.' : 'A test notification will arrive in 3 seconds.'
              );
            }}
          >
            <Ionicons name="notifications-outline" size={16} color={theme.muted} />
            <Text style={[s.testNotifText, { color: theme.muted }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
              {stabilizeMixedMathText(isAr ? 'إرسال إشعار تجريبي' : 'Send test notification', isAr)}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <SectionTitle text={t('accountMgmt')} color={theme.muted} isAr={isAr} />
      <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <TouchableOpacity onPress={logout} activeOpacity={0.8}>
          <Row
            label={t('logOut')}
            textColor={theme.text}
            borderColor={theme.border}
            dangerColor={theme.danger}
            isAr={isAr}
            right={<Ionicons name="log-out-outline" size={20} color={theme.muted} />}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleDeleteAccount} activeOpacity={0.8}>
          <Row
            label={t('deleteAccount')}
            textColor={theme.text}
            borderColor={theme.border}
            dangerColor={theme.danger}
            isAr={isAr}
            danger
            noBorder
            right={<Ionicons name="trash-outline" size={20} color={theme.danger} />}
          />
        </TouchableOpacity>
      </View>

      <View style={s.footer}>
        <PlaceholderLogo size={50} showLabel={false} />
        <Text style={[s.version, { color: theme.muted }, s.textLtrFlow]}>
          {stabilizeMixedMathText(`SnapMath Academy · v${APP_VERSION}`, isAr)}
        </Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, borderBottomWidth: 1, paddingBottom: 12 },
  headerRtl: { flexDirection: 'row-reverse' },
  headerTitle: { fontSize: 17, fontFamily: 'Amiri_700Bold' },
  sectionTitle: { color: '#8A92B5', fontSize: 16, letterSpacing: 0.8, marginTop: 16, marginBottom: 8, fontFamily: 'Amiri_700Bold' },
  sectionTitleRtl: { letterSpacing: 0, textAlign: 'right' },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  themeGrid: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  themeCard: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 88,
    borderWidth: 1.5,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  appearanceIconWrap: { paddingTop: 11, paddingHorizontal: 10 },
  themeCardBody: { padding: 9, paddingTop: 5 },
  themeMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  themeSwatches: { flexDirection: 'row', gap: 5, marginTop: 7 },
  swatch: { width: 13, height: 13, borderRadius: 7, borderWidth: StyleSheet.hairlineWidth },
  themeName: { fontSize: 14, fontFamily: 'Amiri_700Bold' },
  themeTierPill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  themeTierText: { fontSize: 10, fontFamily: 'Amiri_700Bold' },
  themeTierHint: { fontSize: 10, fontFamily: 'Amiri_400Regular', marginTop: 2 },
  themeCheck: { position: 'absolute', top: 10, right: 10, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  themeLock: { position: 'absolute', top: 10, left: 10, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)' },

  // Language pill card
  langCard: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  langLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langLabel: { fontSize: 15, fontFamily: 'Amiri_700Bold' },
  row: { minHeight: 74, paddingHorizontal: 20, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowRtl: { flexDirection: 'row-reverse' },
  noBorder: { borderBottomWidth: 0 },
  rowLabel: { fontSize: 17, flex: 1, paddingRight: 12, fontFamily: 'Amiri_700Bold' },
  rowLabelRtl: { textAlign: 'right', paddingRight: 0, paddingLeft: 12 },
  rowValue: { fontSize: 17, fontFamily: 'Amiri_700Bold' },
  rowMeta: { fontSize: 13, fontFamily: 'Amiri_400Regular', textAlign: 'left', maxWidth: 148 },
  rowMetaRtl: { textAlign: 'right' },
  timeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
  timeBtnText: { fontSize: 14, fontFamily: 'Amiri_700Bold' },
  testNotifBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginBottom: 14, paddingVertical: 10, borderTopWidth: 1 },
  testNotifText: { fontSize: 13, fontFamily: 'Amiri_400Regular' },
  footer: { alignItems: 'center', marginTop: 26, marginBottom: 10 },
  version: { fontSize: 13, marginTop: 12, textAlign: 'center', fontFamily: 'Amiri_400Regular' },
  appearanceError: { fontSize: 12, marginTop: -1, marginBottom: 8, fontFamily: 'Amiri_400Regular' },
  textRtl: { textAlign: 'right' },
  textRtlFlow: { writingDirection: 'rtl' },
  textLtrFlow: { writingDirection: 'ltr' },
});
