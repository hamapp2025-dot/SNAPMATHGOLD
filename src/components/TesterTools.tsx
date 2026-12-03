import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { TurnlyText as Text } from './TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from './TurnlyTouchable';
import { useAppTheme } from '../theme/ThemeContext';
import { useT } from '../config/LanguageContext';
import { useSubscription } from '../subscriptions/SubscriptionContext';
import { saveJourneyStage } from '../learning/journeyFlow';
import { clearCurrentLearningProgress } from '../learning/useLearning';
import { clearCurrentKhanProgress } from '../learning/khan/useKhan';
import { syncNow } from '../hooks/useFirestoreSync';
import { emitStorageUpdate } from '../utils/storage';

const ONBOARDING_KEYS = [
  '@snapmath_onboarding_done',
  '@snapmath_onboarding_step',
  '@snapmath_onboarding_answers',
  '@snapmath_seen_intro',
];
const PROGRESS_KEYS = [
  '@snapmath_xp_total',
  '@snapmath_xp_today',
  '@snapmath_xp_today_date',
  '@snapmath_xp_reward_events',
  '@snapmath_streak',
  '@snapmath_last_active_date',
  '@snapmath_active_days',
  '@snapmath_score_history',
  '@snapmath_bookmarks',
  '@snapmath_last_visited_lesson',
];

type ToolRow = { id: string; icon: keyof typeof Ionicons.glyphMap; label: string; hint: string; danger?: boolean; run: () => Promise<void> | void };

/** Owner/tester-only tools. Renders nothing for every other account. */
export default function TesterTools() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr, setLang } = useT() as ReturnType<typeof useT> & { setLang: (lang: 'ar' | 'en') => Promise<void> };
  const { testerModeAvailable, testerMode, setTesterMode } = useSubscription();
  const [busy, setBusy] = useState<string | null>(null);
  if (!testerModeAvailable) return null;

  const confirm = (title: string, message: string, action: () => Promise<void>) =>
    Alert.alert(title, message, [
      { text: isAr ? 'إلغاء' : 'Cancel', style: 'cancel' },
      { text: isAr ? 'متابعة' : 'Continue', style: 'destructive', onPress: () => { void action(); } },
    ]);

  const withBusy = (id: string, task: () => Promise<void>) => async () => {
    setBusy(id);
    try {
      await task();
    } catch {
      Alert.alert(isAr ? 'تعذّر التنفيذ' : 'Something went wrong', isAr ? 'جرّب مرة ثانية.' : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const resetOnboarding = withBusy('onboarding', async () => {
    await AsyncStorage.multiRemove(ONBOARDING_KEYS);
    await saveJourneyStage('questions');
    router.replace('/');
  });

  const clearProgress = withBusy('progress', async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith('@mastery_'));
    await AsyncStorage.multiRemove([...PROGRESS_KEYS, ...keys]);
    await Promise.all([clearCurrentLearningProgress(), clearCurrentKhanProgress()]);
    emitStorageUpdate();
    // Overwrite the cloud backup too, or the next sign-in would restore the old progress.
    await syncNow();
    Alert.alert(isAr ? 'تم المسح' : 'Progress cleared', isAr ? 'رجع تقدّم هذا الحساب للصفر.' : 'This account’s progress is back to zero.');
  });

  const rows: ToolRow[] = [
    {
      id: 'onboarding', icon: 'refresh-circle-outline',
      label: isAr ? 'إعادة التهيئة من البداية' : 'Reset onboarding',
      hint: isAr ? 'يرجّعك لأسئلة البداية' : 'Starts the questions again',
      run: () => confirm(isAr ? 'إعادة التهيئة؟' : 'Reset onboarding?', isAr ? 'رح تبدأ أسئلة البداية من جديد.' : 'You will go through the onboarding questions again.', resetOnboarding),
    },
    {
      id: 'paywall', icon: 'card-outline',
      label: isAr ? 'إعادة عرض صفحة الاشتراك' : 'Replay paywall',
      hint: isAr ? 'نفس صفحة الاشتراك بالتهيئة' : 'The onboarding paywall',
      run: () => router.push({ pathname: '/subscription', params: { source: 'tester-replay' } } as never),
    },
    {
      id: 'lang', icon: 'language-outline',
      label: isAr ? 'التبديل إلى English' : 'Switch to العربية',
      hint: isAr ? 'لغة التطبيق' : 'App language',
      run: withBusy('lang', async () => { await setLang(isAr ? 'en' : 'ar'); }),
    },
    {
      id: 'progress', icon: 'trash-outline', danger: true,
      label: isAr ? 'مسح التقدّم' : 'Clear progress',
      hint: isAr ? 'الإتقان والنقاط والسلسلة والمحفوظات' : 'Mastery, points, streak, bookmarks',
      run: () => confirm(isAr ? 'مسح كل التقدّم؟' : 'Clear all progress?', isAr ? 'رح ينمسح تقدّم هذا الحساب على الجهاز وبالنسخة الاحتياطية.' : 'This account’s progress is removed on this device and in the cloud backup.', clearProgress),
    },
  ];

  return (
    <View testID="tester-tools">
      <Text style={[s.title, { color: theme.muted }]}>{isAr ? 'أدوات المختبر' : 'Tester tools'}</Text>
      <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
        <View style={[s.row, { borderBottomColor: theme.border }]}>
          <Ionicons name="diamond-outline" size={20} color={theme.accent} />
          <View style={s.texts}>
            <Text style={[s.label, { color: theme.text }]}>{isAr ? 'بريميوم المختبر' : 'Tester Premium'}</Text>
            <Text style={[s.hint, { color: theme.muted }]}>
              {testerMode
                ? (isAr ? 'كل الدروس والتمارين والمدرّس الذكي مفتوحة' : 'All lessons, practice and AI tutor unlocked')
                : (isAr ? 'معاينة كطالب مجاني' : 'Previewing as a free student')}
            </Text>
          </View>
          <Switch testID="tester-premium-switch" value={testerMode} onValueChange={(on) => { void setTesterMode(on); }}
            trackColor={{ true: theme.accent, false: theme.border }} />
        </View>
        {rows.map((row, index) => (
          <TouchableOpacity key={row.id} testID={`tester-${row.id}`} disabled={!!busy} onPress={() => { void row.run(); }}
            style={[s.row, { borderBottomColor: theme.border }, index === rows.length - 1 && s.last]}>
            <Ionicons name={row.icon} size={20} color={row.danger ? theme.danger : theme.accent} />
            <View style={s.texts}>
              <Text style={[s.label, { color: row.danger ? theme.danger : theme.text }]}>{row.label}</Text>
              <Text style={[s.hint, { color: theme.muted }]}>{row.hint}</Text>
            </View>
            {busy === row.id ? <ActivityIndicator color={theme.accent} /> : <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={18} color={theme.muted} />}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 16, marginTop: 16, marginBottom: 8, fontFamily: 'Amiri_700Bold' },
  card: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  last: { borderBottomWidth: 0 },
  texts: { flex: 1, gap: 2 },
  label: { fontSize: 15, fontWeight: '700' },
  hint: { fontSize: 12 },
});
