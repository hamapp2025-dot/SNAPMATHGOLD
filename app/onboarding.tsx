import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { withAlpha } from '../src/theme/colorUtils';
import { getThemeSemantics } from '../src/theme/themeSemantics';
import { journeyStageKey } from '../src/learning/journeyFlow';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import { ChoiceCard, RiseIn, SmoothProgressBar } from '../src/onboarding/motion';
import { haptic } from '../src/utils/haptics';

const TOTAL_STEPS = 5;
/** Pause after a pick so the pop and tick register before the next question slides in. */
const AUTO_ADVANCE_MS = 480;
export const ONBOARDING_KEY = '@snapmath_onboarding_done';

type Option = { id: string; labelEn: string; labelAr: string; icon: string };

const STUDY_GOALS: Option[] = [
  { id: 'exam-score', labelEn: 'Improve my exam score', labelAr: 'أرفع علامتي في الامتحان', icon: 'trending-up-outline' },
  { id: 'understand', labelEn: 'Understand the big ideas', labelAr: 'أفهم الأفكار الأساسية', icon: 'bulb-outline' },
  { id: 'consistency', labelEn: 'Build a steady study habit', labelAr: 'أبني عادة دراسة منتظمة', icon: 'calendar-outline' },
];

const LEARNING_LEVELS: Option[] = [
  { id: 'new', labelEn: 'I’m new to these topics', labelAr: 'هذه المواضيع جديدة عليّ', icon: 'leaf-outline' },
  { id: 'developing', labelEn: 'I know some of the basics', labelAr: 'أعرف بعض الأساسيات', icon: 'trending-up-outline' },
  { id: 'confident', labelEn: 'I’m ready for a challenge', labelAr: 'أنا مستعد للتحدي', icon: 'flash-outline' },
];

const WEAK_AREAS: Option[] = [
  { id: 'polynomials', labelEn: 'Polynomials and factors', labelAr: 'كثيرات الحدود والتحليل', icon: 'git-branch-outline' },
  { id: 'calculus', labelEn: 'Differentiation and integration', labelAr: 'التفاضل والتكامل', icon: 'trending-up-outline' },
  { id: 'trigonometry', labelEn: 'Trigonometry', labelAr: 'حساب المثلثات', icon: 'triangle-outline' },
  { id: 'statistics', labelEn: 'Probability and statistics', labelAr: 'الاحتمالات والإحصاء', icon: 'bar-chart-outline' },
  { id: 'not-sure', labelEn: 'I’m not sure yet', labelAr: 'لست متأكداً بعد', icon: 'help-circle-outline' },
];

const DAILY_GOALS: Option[] = [
  { id: '10', labelEn: '10 min / day', labelAr: '١٠ دقائق / يوم', icon: 'flash-outline' },
  { id: '20', labelEn: '20 min / day', labelAr: '٢٠ دقيقة / يوم', icon: 'flame-outline' },
  { id: '30', labelEn: '30 min / day', labelAr: '٣٠ دقيقة / يوم', icon: 'trending-up-outline' },
  { id: '60', labelEn: '1 hour / day', labelAr: 'ساعة / يوم', icon: 'trophy-outline' },
];

// Steps 2 and 3 have their own slots so they never replay the welcome or placement lines.
const CLIPS = ['goal', 'howItWorks', 'yourLevel', 'weakAreas', 'dailyTime'] as const;

function Heading({ title, sub, isAr }: { title: string; sub: string; isAr: boolean }) {
  const { theme } = useAppTheme();
  return (
    <View style={s.heading}>
      <Text style={[s.stepTitle, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }]}>{title}</Text>
      <Text style={[s.stepSub, { color: theme.muted }]}>{sub}</Text>
    </View>
  );
}

function OptionList({ options, selected, onPick, isAr, disabled }: {
  options: Option[]; selected: string | null; onPick: (id: string) => void; isAr: boolean; disabled: boolean;
}) {
  return (
    <View style={s.cardList}>
      {options.map((option, index) => (
        <RiseIn key={option.id} delay={140 + index * 70} distance={14}>
          <ChoiceCard
            testID={`onboarding-option-${option.id}`}
            label={isAr ? option.labelAr : option.labelEn}
            icon={option.icon as any}
            selected={selected === option.id}
            onPress={() => onPick(option.id)}
            isAr={isAr}
            disabled={disabled}
          />
        </RiseIn>
      ))}
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const ui = getThemeSemantics(theme);

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [grade, setGrade] = useState<string | null>('g12');
  const [studyGoal, setStudyGoal] = useState<string | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [startUnit, setStartUnit] = useState<string | null>('u1');
  const [startingLevel, setStartingLevel] = useState<string | null>(null);
  const [weakArea, setWeakArea] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, []);

  const completeOnboarding = async (finalGoal: string | null) => {
    setSaving(true);
    setSaveFailed(false);
    try {
      await AsyncStorage.multiSet([
        [ONBOARDING_KEY, '1'],
        ['@snapmath_seen_welcome', '1'],
        ['@snapmath_grade', grade ?? 'g12'],
        ['@snapmath_goal', finalGoal ?? '20'],
        ['@snapmath_start_unit', startUnit ?? 'u1'],
        ['@snapmath_study_goal', studyGoal ?? 'exam-score'],
        ['@snapmath_starting_level', startingLevel ?? 'developing'],
        ['@snapmath_weak_area', weakArea ?? 'not-sure'],
        [journeyStageKey(), 'right-place'],
      ]);
    } catch {
      setSaving(false);
      setAdvancing(false);
      setSaveFailed(true);
      return;
    }
    haptic.success();
    router.replace('/right-place');
  };

  const goForward = (finalGoal: string | null = goal) => {
    if (step < TOTAL_STEPS) {
      setDirection(1);
      setStep(current => current + 1);
      setAdvancing(false);
    } else {
      void completeOnboarding(finalGoal);
    }
  };

  /** Single-choice pick: record, let the pop + tick play, then slide to the next step. */
  const pick = (setter: (id: string) => void) => (id: string) => {
    if (advancing || saving) return;
    setter(id);
    setAdvancing(true);
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => goForward(step === TOTAL_STEPS ? id : goal), AUTO_ADVANCE_MS);
  };

  const goBack = () => {
    if (step <= 1 || advancing) return;
    haptic.light();
    setDirection(-1);
    setStep(current => current - 1);
  };

  const stepLabels = [
    isAr ? 'الهدف' : 'Your goal',
    isAr ? 'مسارك' : 'Your path',
    isAr ? 'المستوى' : 'Your level',
    isAr ? 'نقاط الدعم' : 'Support areas',
    isAr ? 'الوقت اليومي' : 'Daily time',
  ];
  const slideFrom = (isAr ? -1 : 1) * direction * 42;
  const selectedGoal = STUDY_GOALS.find(item => item.id === studyGoal);

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={[s.topBar, isAr && s.rowRtl]}>
          {step > 1 ? (
            <TouchableOpacity
              testID="onboarding-back"
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'رجوع' : 'Back'}
              onPress={goBack}
              style={[s.topBarBtn, { backgroundColor: ui.panelRaised, borderColor: ui.accentBorder }]}
              activeOpacity={0.8}>
              <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={22} color={theme.text} />
            </TouchableOpacity>
          ) : (
            <View style={[s.topBarBtn, { opacity: 0 }]} />
          )}
          <View style={s.progressWrap}>
            <SmoothProgressBar testID="onboarding-progress" value={(step / TOTAL_STEPS) * 100} height={6} rtl={isAr} />
          </View>
          <Text style={[s.stepCount, { color: theme.muted }]}>{step}/{TOTAL_STEPS}</Text>
        </View>
        <Text style={[s.stepBadge, { color: theme.accent }]}>{stepLabels[step - 1]}</Text>

        <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <RiseIn key={`step-${step}`} fromX={slideFrom} distance={0} duration={420}>
            <TeacherVideoPanel key={`coach-${step}`} clipId={CLIPS[step - 1]} isAr={isAr} voice />
            {step === 1 ? (
              <>
                <Heading isAr={isAr} title={isAr ? 'ما هدفك في الرياضيات؟' : 'What is your math goal?'} sub={isAr ? 'سنرتب خطتك حول ما تريد تحقيقه.' : 'We’ll shape your learning path around what matters to you.'} />
                <OptionList options={STUDY_GOALS} selected={studyGoal} onPick={pick(setStudyGoal)} isAr={isAr} disabled={advancing} />
              </>
            ) : null}
            {step === 2 ? (
              <>
                <Heading
                  isAr={isAr}
                  title={isAr ? 'خطوات قصيرة، مصممة لهدفك' : 'Small steps, shaped around your goal'}
                  sub={isAr
                    ? `سنبدأ بهدفك: ${selectedGoal?.labelAr ?? 'تعلّم الرياضيات'}، ثم نختار نقطة بداية مناسبة ونبني عليها.`
                    : `We’ll start with ${selectedGoal?.labelEn.toLowerCase() ?? 'your math goals'}, find the right starting point, and build from there.`}
                />
                {[
                  { icon: 'play-circle-outline', text: isAr ? 'درس قصير بفكرة واحدة' : 'A short lesson, one idea at a time' },
                  { icon: 'checkmark-circle-outline', text: isAr ? 'تدريب موجّه مع تغذية راجعة فورية' : 'Guided practice with instant feedback' },
                  { icon: 'refresh-circle-outline', text: isAr ? 'مراجعة لما يحتاج إلى تثبيت' : 'Review exactly where you need it' },
                ].map((item, index) => (
                  <RiseIn key={item.text} delay={200 + index * 140}>
                    <View style={[s.pathRow, { backgroundColor: theme.surface, borderColor: theme.border }, isAr && s.rowRtl]}>
                      <View style={[s.pathIcon, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
                        <Ionicons name={item.icon as any} size={20} color={theme.accent} />
                      </View>
                      <Text style={[s.pathText, { color: theme.text }, isAr && s.rtl]}>{item.text}</Text>
                    </View>
                  </RiseIn>
                ))}
              </>
            ) : null}
            {step === 3 ? (
              <>
                <Heading isAr={isAr} title={isAr ? 'كيف تصف مستواك الآن؟' : 'Where are you starting from?'} sub={isAr ? 'هذا يساعدنا على اختيار بداية مناسبة؛ التقييم القصير سيضبط خطتك أكثر.' : 'This gives us a starting point; the short assessment will fine-tune your plan.'} />
                <OptionList options={LEARNING_LEVELS} selected={startingLevel} onPick={pick(setStartingLevel)} isAr={isAr} disabled={advancing} />
              </>
            ) : null}
            {step === 4 ? (
              <>
                <Heading isAr={isAr} title={isAr ? 'أي المواضيع تحتاج فيها إلى دعم؟' : 'Where would you like more support?'} sub={isAr ? 'اختر الأقرب إليك الآن؛ تقييم المستوى سيحدد خطتك بدقة.' : 'Choose what feels closest. Your placement check will refine the plan.'} />
                <OptionList options={WEAK_AREAS} selected={weakArea} onPick={pick(setWeakArea)} isAr={isAr} disabled={advancing} />
              </>
            ) : null}
            {step === 5 ? (
              <>
                <Heading isAr={isAr} title={isAr ? 'كم من الوقت يمكنك تخصيصه يومياً؟' : 'How much time can you set aside each day?'} sub={isAr ? 'اختر هدفاً واقعياً؛ يمكنك تغييره لاحقاً.' : 'Choose a realistic daily goal. You can change it later.'} />
                <OptionList options={DAILY_GOALS} selected={goal} onPick={pick(setGoal)} isAr={isAr} disabled={advancing || saving} />
              </>
            ) : null}
          </RiseIn>
        </ScrollView>

        {saveFailed ? (
          <Text style={[s.saveError, { color: theme.danger }]}>
            {isAr ? 'تعذر حفظ إجاباتك. حاول مرة أخرى.' : 'Your answers could not be saved. Please try again.'}
          </Text>
        ) : null}

        {step === 2 || saveFailed ? (
          <View style={s.ctaArea}>
            <TurnlyButton
              testID="onboarding-continue"
              label={saveFailed ? (isAr ? 'حاول مرة أخرى' : 'Try again') : t('onbContinue')}
              onPress={() => (saveFailed ? void completeOnboarding(goal) : goForward())}
              style={s.cta}
            >
              <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>
                {saveFailed ? (isAr ? 'حاول مرة أخرى' : 'Try again') : t('onbContinue')}
              </Text>
              <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.primaryButtonInk} />
            </TurnlyButton>
          </View>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 8 },
  rowRtl: { flexDirection: 'row-reverse' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  topBarBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  progressWrap: { flex: 1 },
  stepCount: { fontSize: 12, minWidth: 28, textAlign: 'center', fontVariant: ['tabular-nums'] },
  stepBadge: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textAlign: 'center', marginTop: 10, marginBottom: 12 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 24 },
  heading: { marginTop: 4, marginBottom: 18 },
  stepTitle: { fontSize: 27, lineHeight: 37, textAlign: 'center', marginBottom: 6 },
  stepSub: { fontSize: 15, lineHeight: 22, textAlign: 'center', paddingHorizontal: 8 },
  cardList: { gap: 10 },
  pathRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 10 },
  pathIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pathText: { flex: 1, fontSize: 15, lineHeight: 22 },
  saveError: { paddingHorizontal: 24, paddingVertical: 6, textAlign: 'center', fontSize: 13 },
  ctaArea: { paddingHorizontal: 20, paddingBottom: 8 },
  cta: { width: '100%', minHeight: 56 },
  ctaText: { fontSize: 17, fontWeight: '700' },
});
