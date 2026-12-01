import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import type { AppTheme } from '../src/theme/themes';
import { withAlpha } from '../src/theme/colorUtils';
import { getThemeSemantics } from '../src/theme/themeSemantics';
import { journeyStageKey } from '../src/learning/journeyFlow';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';

const WHITE = '#FFFFFF';
const TOTAL_STEPS = 5;
export const ONBOARDING_KEY = '@snapmath_onboarding_done';

const GOALS = [
  { id: '10', labelEn: '10 min / day', labelAr: '١٠ دقائق / يوم', icon: 'flash-outline' },
  { id: '20', labelEn: '20 min / day', labelAr: '٢٠ دقيقة / يوم', icon: 'flame-outline' },
  { id: '30', labelEn: '30 min / day', labelAr: '٣٠ دقيقة / يوم', icon: 'trending-up-outline' },
  { id: '60', labelEn: '1 hour / day', labelAr: 'ساعة / يوم', icon: 'trophy-outline' },
];

const STUDY_GOALS = [
  { id: 'exam-score', labelEn: 'Improve my exam score', labelAr: 'أرفع علامتي في الامتحان', icon: 'trending-up-outline' },
  { id: 'understand', labelEn: 'Understand the big ideas', labelAr: 'أفهم الأفكار الأساسية', icon: 'bulb-outline' },
  { id: 'consistency', labelEn: 'Build a steady study habit', labelAr: 'أبني عادة دراسة منتظمة', icon: 'calendar-outline' },
];

// ─── Shared step header ───────────────────────────────────────────────────────
function StepHeader({ step, theme }: { step: number; theme: AppTheme }) {
  const progress = useRef(new Animated.Value((step - 1) / TOTAL_STEPS)).current;
  const [trackWidth, setTrackWidth] = useState(280);

  useEffect(() => {
    Animated.spring(progress, {
      toValue: step / TOTAL_STEPS,
      useNativeDriver: false,
      speed: 14,
      bounciness: 4,
    }).start();
  }, [step]);

  return (
    <View
      style={sh.wrap}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width - 48)}>
      {/* Track */}
      <View style={[sh.track, { width: trackWidth, backgroundColor: theme.surfaceSoft }]}>
        <Animated.View
          style={[
            sh.fill,
            {
              backgroundColor: theme.accent,
              width: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, trackWidth],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
      </View>
      {/* Step label */}
      <Text style={[sh.label, { color: theme.muted }]}>
        {step}/{TOTAL_STEPS}
      </Text>
    </View>
  );
}
const sh = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 24,
  },
  track: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  label: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    fontFamily: 'Amiri_400Regular',
    minWidth: 28,
    textAlign: 'right',
  },
});

// ─── Step 1: Grade selector ───────────────────────────────────────────────────
function Step1({
  selected,
  onSelect,
  isAr,
  theme,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
  isAr: boolean;
  theme: AppTheme;
}) {
  return (
    <View style={s.stepWrap}>
      <View style={[s.iconCircle, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.25) }]}>
        <Ionicons name="flag-outline" size={38} color={theme.accent} />
      </View>
      <Text style={[s.stepTitle, { color: theme.text }]}>
        {isAr ? 'ما هدفك في الرياضيات؟' : 'What is your math goal?'}
      </Text>
      <Text style={[s.stepSub, { color: theme.muted }]}>
        {isAr ? 'سنرتب خطتك حول ما تريد تحقيقه.' : 'We’ll shape your learning path around what matters to you.'}
      </Text>

      <View style={s.cardList}>
        {STUDY_GOALS.map((goal) => {
          const active = selected === goal.id;
          return (
            <TouchableOpacity
              key={goal.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.goalCard,
                isAr && s.goalCardRtl,
                {
                  backgroundColor: active ? withAlpha(theme.accent, 0.18) : theme.surface,
                  borderColor: active ? theme.accent : theme.border,
                },
              ]}
              onPress={() => onSelect(goal.id)}
              activeOpacity={0.85}>
              <View style={[s.goalIcon, { backgroundColor: active ? theme.accent : theme.surfaceSoft }]}>
                <Ionicons name={goal.icon as any} size={20} color={active ? theme.primaryInk : theme.muted} />
              </View>
              <Text style={[s.goalLabel, { flex: 1, color: active ? theme.accent : theme.text }, isAr && s.textRtl]}>
                {isAr ? goal.labelAr : goal.labelEn}
              </Text>
              {active ? <Ionicons name="checkmark-circle" size={20} color={theme.accent} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Step 2: Name + avatar color ─────────────────────────────────────────────
function Step2({
  goal,
  isAr,
  theme,
}: {
  goal: string | null;
  isAr: boolean;
  theme: AppTheme;
}) {
  const selectedGoal = STUDY_GOALS.find(item => item.id === goal);
  return (
    <View style={[s.stepWrap, s.interstitial]}>
      <View style={[s.iconCircle, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.25) }]}>
        <Ionicons name="sparkles-outline" size={38} color={theme.accent} />
      </View>
      <Text style={[s.stepTitle, { color: theme.text }]}>
        {isAr ? 'خطوات قصيرة، مصممة لهدفك' : 'Small steps, shaped around your goal'}
      </Text>
      <Text style={[s.stepSub, { color: theme.muted }]}>
        {isAr
          ? `سنبدأ بهدفك: ${selectedGoal?.labelAr ?? 'تعلّم الرياضيات'}، ثم نختار نقطة بداية مناسبة ونبني عليها.`
          : `We’ll start with ${selectedGoal?.labelEn.toLowerCase() ?? 'your math goals'}, find the right starting point, and build from there.`}
      </Text>
      <View style={[s.interstitialCard, { backgroundColor: theme.surface, borderColor: theme.border }, isAr && s.goalCardRtl]}>
        <Ionicons name="checkmark-circle-outline" size={22} color={theme.accent} />
        <Text style={[s.interstitialCardText, { color: theme.text }, isAr && s.textRtl]}>
          {isAr ? 'درس قصير، تدريب موجّه، ومراجعة لما يحتاج إلى تثبيت.' : 'A short lesson, guided practice, and review where you need it.'}
        </Text>
      </View>
    </View>
  );
}

// ─── Step 3: Daily goal ───────────────────────────────────────────────────────
function Step3({
  selected,
  onSelect,
  isAr,
  theme,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
  isAr: boolean;
  theme: AppTheme;
}) {
  return (
    <View style={s.stepWrap}>
      <View style={[s.iconCircle, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.25) }]}>
        <Ionicons name="school-outline" size={40} color={theme.accent} />
      </View>
      <Text style={[s.stepTitle, { color: theme.text }]}>
        {isAr ? 'كيف تصف مستواك الآن؟' : 'Where are you starting from?'}
      </Text>
      <Text style={[s.stepSub, { color: theme.muted }]}>
        {isAr ? 'هذا يساعدنا على اختيار بداية مناسبة؛ التقييم القصير سيضبط خطتك أكثر.' : 'This gives us a starting point; the short assessment will fine-tune your plan.'}
      </Text>

      <View style={s.cardList}>
        {LEARNING_LEVELS.map((level) => {
          const active = selected === level.id;
          return (
            <TouchableOpacity
              key={level.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.goalCard,
                { backgroundColor: active ? withAlpha(theme.accent, 0.18) : theme.surface, borderColor: active ? theme.accent : theme.border },
                isAr && s.goalCardRtl,
              ]}
              onPress={() => onSelect(level.id)}
              activeOpacity={0.85}>
              <View style={[s.goalIcon, { backgroundColor: active ? theme.accent : theme.surfaceSoft }]}>
                <Ionicons name={level.icon as any} size={20} color={active ? theme.primaryInk : theme.muted} />
              </View>
              <Text style={[s.goalLabel, isAr && s.textRtl, { color: active ? theme.accent : theme.text }]}>
                {isAr ? level.labelAr : level.labelEn}
              </Text>
              {active ? <Ionicons name="checkmark-circle" size={20} color={theme.accent} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const WEAK_AREAS = [
  { id: 'polynomials', labelEn: 'Polynomials and factors', labelAr: 'كثيرات الحدود والتحليل', icon: 'git-branch-outline' },
  { id: 'calculus', labelEn: 'Differentiation and integration', labelAr: 'التفاضل والتكامل', icon: 'trending-up-outline' },
  { id: 'trigonometry', labelEn: 'Trigonometry', labelAr: 'حساب المثلثات', icon: 'triangle-outline' },
  { id: 'statistics', labelEn: 'Probability and statistics', labelAr: 'الاحتمالات والإحصاء', icon: 'bar-chart-outline' },
  { id: 'not-sure', labelEn: 'I’m not sure yet', labelAr: 'لست متأكداً بعد', icon: 'help-circle-outline' },
] as const;

// ─── Step 4: Weak areas ───────────────────────────────────────────────────────
function Step4({
  selected,
  onSelect,
  isAr,
  theme,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
  isAr: boolean;
  theme: AppTheme;
}) {
  return (
    <View style={s.stepWrap}>
      <View style={[s.iconCircle, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.25) }]}>
        <Ionicons name="chatbubble-ellipses-outline" size={38} color={theme.accent} />
      </View>
      <Text style={[s.stepTitle, { color: theme.text }]}>
        {isAr ? 'أي المواضيع تحتاج فيها إلى دعم؟' : 'Where would you like more support?'}
      </Text>
      <Text style={[s.stepSub, { color: theme.muted }]}>
        {isAr ? 'اختر الأقرب إليك الآن؛ تقييم المستوى سيحدد خطتك بدقة.' : 'Choose what feels closest. Your placement check will refine the plan.'}
      </Text>
      <View style={s.cardList}>
        {WEAK_AREAS.map((area) => {
          const active = selected === area.id;
          return (
            <TouchableOpacity
              key={area.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.goalCard,
                isAr && s.goalCardRtl,
                {
                  backgroundColor: active ? withAlpha(theme.accent, 0.18) : theme.surface,
                  borderColor: active ? theme.accent : theme.border,
                },
              ]}
              onPress={() => onSelect(area.id)}
              activeOpacity={0.85}>
              <View style={[s.goalIcon, { backgroundColor: active ? theme.accent : theme.surfaceSoft }]}>
                <Ionicons name={area.icon as any} size={19} color={active ? theme.primaryInk : theme.muted} />
              </View>
              <Text style={[s.goalLabel, { flex: 1, color: active ? theme.accent : theme.text }, isAr && s.textRtl]}>
                {isAr ? area.labelAr : area.labelEn}
              </Text>
              {active ? <Ionicons name="checkmark-circle" size={20} color={theme.accent} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const LEARNING_LEVELS = [
  { id: 'new', labelEn: 'I’m new to these topics', labelAr: 'هذه المواضيع جديدة عليّ', icon: 'leaf-outline' },
  { id: 'developing', labelEn: 'I know some of the basics', labelAr: 'أعرف بعض الأساسيات', icon: 'trending-up-outline' },
  { id: 'confident', labelEn: 'I’m ready for a challenge', labelAr: 'أنا مستعد للتحدي', icon: 'flash-outline' },
] as const;

function Step5({ selected, onSelect, isAr, theme }: {
  selected: string; onSelect: (value: string) => void; isAr: boolean; theme: AppTheme;
}) {
  return (
    <View style={s.stepWrap}>
      <View style={[s.iconCircle, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.25) }]}>
        <Ionicons name="time-outline" size={40} color={theme.accent} />
      </View>
      <Text style={[s.stepTitle, { color: theme.text }]}>
        {isAr ? 'كم من الوقت يمكنك تخصيصه يومياً؟' : 'How much time can you set aside each day?'}
      </Text>
      <Text style={[s.stepSub, { color: theme.muted }]}>
        {isAr ? 'اختر هدفاً واقعياً؛ يمكنك تغييره لاحقاً.' : 'Choose a realistic daily goal. You can change it later.'}
      </Text>
      <View style={s.cardList}>
        {GOALS.map(goal => {
          const active = selected === goal.id;
          return (
            <TouchableOpacity
              key={goal.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.goalCard,
                { backgroundColor: active ? withAlpha(theme.accent, 0.18) : theme.surface, borderColor: active ? theme.accent : theme.border },
                isAr && s.goalCardRtl,
              ]}
              onPress={() => onSelect(goal.id)}
              activeOpacity={0.85}
            >
              <View style={[s.goalIcon, { backgroundColor: active ? theme.accent : theme.surfaceSoft }]}>
                <Ionicons name={goal.icon as any} size={20} color={active ? theme.primaryInk : theme.muted} />
              </View>
              <Text style={[s.goalLabel, { flex: 1, color: active ? theme.accent : theme.text }, isAr && s.textRtl]}>
                {isAr ? goal.labelAr : goal.labelEn}
              </Text>
              {active ? <Ionicons name="checkmark-circle" size={20} color={theme.accent} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Main onboarding screen ───────────────────────────────────────────────────
export default function OnboardingScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const ui = getThemeSemantics(theme);

  const [step, setStep] = useState(1);
  const [grade, setGrade] = useState<string | null>('g12');
  const [studyGoal, setStudyGoal] = useState<string | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [startUnit, setStartUnit] = useState<string | null>('u1');
  const [startingLevel, setStartingLevel] = useState<string | null>(null);
  const [weakArea, setWeakArea] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;

    void (async () => {
      const entries = await AsyncStorage.multiGet([
        '@snapmath_grade',
        '@snapmath_goal',
        '@snapmath_study_goal',
        '@snapmath_start_unit',
        '@snapmath_starting_level',
        '@snapmath_weak_area',
      ]);

      if (!active) return;

      const saved = Object.fromEntries(entries);
      if (saved['@snapmath_grade']) setGrade(saved['@snapmath_grade']);
      if (saved['@snapmath_goal']) setGoal(saved['@snapmath_goal']);
      if (saved['@snapmath_study_goal']) setStudyGoal(saved['@snapmath_study_goal']);
      if (saved['@snapmath_start_unit']) setStartUnit(saved['@snapmath_start_unit']);
      if (saved['@snapmath_starting_level']) setStartingLevel(saved['@snapmath_starting_level']);
      if (saved['@snapmath_weak_area']) setWeakArea(saved['@snapmath_weak_area']);
    })();

    return () => {
      active = false;
    };
  }, []);

  const canContinue = () => {
    if (step === 1) return !!studyGoal;
    if (step === 2) return true;
    if (step === 3) return !!startingLevel;
    if (step === 4) return !!weakArea;
    if (step === 5) return !!goal;
    return false;
  };

  const goNext = async () => {
    if (!canContinue() || saving) return;
    if (step < TOTAL_STEPS) {
      // Slide animation
      Animated.sequence([
        Animated.timing(slideAnim, { toValue: -30, duration: 120, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
      setStep((s) => s + 1);
    } else {
      await completeOnboarding();
    }
  };

  const completeOnboarding = async () => {
    setSaving(true);
    setSaveFailed(false);
    try {
      await AsyncStorage.multiSet([
        [ONBOARDING_KEY, '1'],
        ['@snapmath_seen_welcome', '1'],
        ['@snapmath_grade', grade ?? 'g12'],
        ['@snapmath_goal', goal ?? '20'],
        ['@snapmath_start_unit', startUnit ?? 'u1'],
        ['@snapmath_study_goal', studyGoal ?? 'exam-score'],
        ['@snapmath_starting_level', startingLevel],
        ['@snapmath_weak_area', weakArea ?? 'not-sure'],
        [journeyStageKey(), 'right-place'],
      ]);
    } catch {
      setSaving(false);
      setSaveFailed(true);
      return;
    }
    router.replace('/right-place');
  };

  const goBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const stepLabels = [
    isAr ? 'الهدف' : 'Your goal',
    isAr ? 'مسارك' : 'Your path',
    isAr ? 'المستوى' : 'Your level',
    isAr ? 'نقاط الدعم' : 'Support areas',
    isAr ? 'الوقت اليومي' : 'Daily time',
  ];

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      {/* Subtle top glow */}
      <View style={[s.topGlow, { backgroundColor: withAlpha(theme.accent, 0.06), shadowColor: theme.logoShadow }]} />

      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {/* Top bar */}
        <View style={[s.topBar, isAr && s.topBarRtl]}>
          {step > 1 ? (
            <TouchableOpacity
              onPress={goBack}
              style={[s.topBarBtn, { backgroundColor: ui.panelRaised, borderColor: ui.accentBorder }]}
              activeOpacity={0.8}>
              <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.text} />
            </TouchableOpacity>
          ) : (
            <View style={[s.topBarBtn, { opacity: 0 }]} />
          )}
          <Text style={[s.stepBadge, { color: theme.text, backgroundColor: ui.panelRaised, borderColor: theme.border }]}>
            {step} / {TOTAL_STEPS} · {stepLabels[step - 1] ?? ''}
          </Text>
          <View style={[s.topBarBtn, { opacity: 0 }]} />
        </View>

        <StepHeader step={step} theme={theme} />

        {/* Step content */}
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <Animated.View style={{ transform: [{ translateX: slideAnim }] }}>
            <TeacherVideoPanel
              key={`coach-${step}`}
              clipId={(['goal', 'welcome', 'placementIntro', 'weakAreas', 'dailyTime'] as const)[step - 1]}
              isAr={isAr}
            />
            {step === 1 && <Step1 selected={studyGoal} onSelect={setStudyGoal} isAr={isAr} theme={theme} />}
            {step === 2 && <Step2 goal={studyGoal} isAr={isAr} theme={theme} />}
            {step === 3 && <Step3 selected={startingLevel} onSelect={setStartingLevel} isAr={isAr} theme={theme} />}
            {step === 4 && <Step4 selected={weakArea} onSelect={setWeakArea} isAr={isAr} theme={theme} />}
            {step === 5 && <Step5 selected={goal ?? ''} onSelect={setGoal} isAr={isAr} theme={theme} />}
          </Animated.View>
        </ScrollView>

        {saveFailed ? (
          <Text style={[s.saveError, { color: theme.danger }]}>
            {isAr ? 'تعذر حفظ إجاباتك. حاول مرة أخرى.' : 'Your answers could not be saved. Please try again.'}
          </Text>
        ) : null}

        {/* CTA */}
        <View style={s.ctaArea}>
          <TouchableOpacity
            style={[s.ctaWrap, { opacity: canContinue() && !saving ? 1 : 0.45 }]}
            onPress={goNext}
            disabled={!canContinue() || saving}
            activeOpacity={0.9}>
            <LinearGradient colors={theme.primaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[s.cta, isAr && s.ctaRtl]}>
              <Text style={[s.ctaText, { color: theme.primaryInk }]}>
                {step < TOTAL_STEPS
                  ? t('onbContinue')
                  : saving
                    ? (isAr ? 'جارٍ الحفظ…' : 'Saving…')
                    : (isAr ? 'ابدأ التقييم' : 'Start assessment')}
              </Text>
              <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.primaryInk} />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: { flex: 1 },

  topGlow: {
    position: 'absolute',
    top: -80,
    alignSelf: 'center',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'transparent',
    shadowColor: WHITE,
    shadowOpacity: 0.35,
    shadowRadius: 70,
    shadowOffset: { width: 0, height: 0 },
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  topBarRtl: { flexDirection: 'row-reverse' },
  topBarBtn: {
    minWidth: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'center',
  },
  skipBtn: {
    minWidth: 72,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 14,
    fontFamily: 'Amiri_400Regular',
  },

  scrollContent: { paddingHorizontal: 24, paddingBottom: 20 },

  stepWrap: { paddingTop: 4 },

  interstitial: { flex: 1, justifyContent: 'center', paddingHorizontal: 4 },
  interstitialCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  interstitialCardText: {
    flex: 1,
    fontFamily: 'IBMPlexSansArabic_500Medium',
    fontSize: 15,
    lineHeight: 23,
  },
  founderName: {
    fontFamily: 'IBMPlexSansArabic_700Bold',
    fontSize: 14,
    textAlign: 'left',
  },
  founderTitle: {
    fontFamily: 'IBMPlexSansArabic_500Medium',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'left',
    marginTop: 2,
  },
  saveError: {
    paddingHorizontal: 24,
    paddingVertical: 6,
    textAlign: 'center',
    fontSize: 13,
    fontFamily: 'IBMPlexSansArabic_500Medium',
  },

  stepTitle: {
    fontSize: 26,
    fontWeight: '700',
    fontFamily: 'Amiri_700Bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  stepSub: {
    fontSize: 15,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 10,
  },

  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'transparent',
  },

  cardList: { gap: 12 },

  // Goal cards
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  goalCardRtl: { flexDirection: 'row-reverse' },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalLabel: { fontSize: 15, fontWeight: '600', fontFamily: 'Amiri_700Bold', flex: 1 },

  // CTA
  ctaArea: { paddingHorizontal: 24, paddingBottom: 8 },
  ctaWrap: { borderRadius: 28, overflow: 'hidden' },
  cta: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 28,
  },
  ctaRtl: { flexDirection: 'row-reverse' },
  ctaText: { color: WHITE, fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  textRtl: { textAlign: 'right' },
});
