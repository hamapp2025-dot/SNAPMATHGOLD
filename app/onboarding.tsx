import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { auth } from '../firebaseConfig';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import { ChoiceCard, RiseIn, SmoothProgressBar } from '../src/onboarding/motion';
import { ALL_UNITS } from '../src/data/grade12';
import { useNotifications } from '../src/hooks/useNotifications';
import { haptic } from '../src/utils/haptics';
import {
  FLOW_STEP_KEY, ONBOARDING_KEY, loadAnswers, loadFlowStep, saveAnswers, saveFlowStep,
  type OnboardingAnswers,
} from '../src/onboarding/flow/answers';
import { OVERALL_TOTAL, PART_A, STEPS, overallIndex, type Option, type StepDef } from '../src/onboarding/flow/steps';
import {
  FirstStepView, InfoView, MethodologyView, NameView, PlanContainsView, SocialProofView, SummaryView, TeacherNoteView,
} from '../src/onboarding/flow/StepViews';

export { ONBOARDING_KEY };

/** Pause after a pick so the pop and tick register before the next question slides in. */
const AUTO_ADVANCE_MS = 480;

const TOPICS: Option[] = ALL_UNITS.map(unit => ({
  id: unit.id,
  en: unit.titleEn.replace(/^Unit \d+ · /, ''),
  ar: unit.titleAr.replace(/^الوحدة \d+ · /, ''),
  icon: 'book-outline',
}));

function Heading({ title, sub, isAr }: { title: string; sub?: string; isAr: boolean }) {
  const { theme } = useAppTheme();
  return (
    <View style={s.heading}>
      <Text style={[s.stepTitle, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }]}>{title}</Text>
      {sub ? <Text style={[s.stepSub, { color: theme.muted }]}>{sub}</Text> : null}
    </View>
  );
}

function OptionList({ options, isSelected, onPick, isAr, disabled }: {
  options: Option[]; isSelected: (id: string) => boolean; onPick: (id: string) => void; isAr: boolean; disabled: boolean;
}) {
  return (
    <View style={s.cardList}>
      {options.map((option, index) => (
        <RiseIn key={option.id} delay={140 + index * 60} distance={14}>
          <ChoiceCard
            testID={`onboarding-option-${option.id}`}
            label={isAr ? option.ar : option.en}
            icon={option.icon}
            selected={isSelected(option.id)}
            onPress={() => onPick(option.id)}
            isAr={isAr}
            disabled={disabled}
            pill
          />
        </RiseIn>
      ))}
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr, lang, setLang } = useT();
  const insets = useSafeAreaInsets();
  const reminders = useNotifications();

  const [index, setIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<OnboardingAnswers>({});
  const [advancing, setAdvancing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answersRef = useRef<OnboardingAnswers>({});

  useEffect(() => {
    let active = true;
    void (async () => {
      const [saved, stepId, name] = await Promise.all([
        loadAnswers(),
        loadFlowStep(),
        AsyncStorage.getItem('@snapmath_name').catch(() => null),
      ]);
      if (!active) return;
      const merged: OnboardingAnswers = { appLanguage: lang, ...saved };
      if (!merged.name && name && name !== 'Guest' && name !== 'ضيف') merged.name = name;
      answersRef.current = merged;
      setAnswers(merged);
      const resumeAt = stepId ? STEPS.findIndex(step => step.id === stepId) : -1;
      setIndex(resumeAt >= 0 ? resumeAt : 0);
      void saveJourneyStage('questions').catch(() => {});
    })();
    return () => {
      active = false;
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const step: StepDef | null = index === null ? null : STEPS[index] ?? null;

  const update = useCallback((patch: Partial<OnboardingAnswers>) => {
    const next = { ...answersRef.current, ...patch };
    answersRef.current = next;
    setAnswers(next);
    void saveAnswers(next).catch(() => {});
  }, []);

  const goTo = useCallback((nextIndex: number, dir: 1 | -1) => {
    setDirection(dir);
    setIndex(nextIndex);
    setAdvancing(false);
    setNotice('');
    const id = STEPS[nextIndex]?.id;
    if (id) void saveFlowStep(id);
  }, []);

  const finish = async () => {
    setBusy(true);
    setSaveFailed(false);
    try {
      await saveAnswers(answersRef.current);
      await AsyncStorage.multiSet([
        [ONBOARDING_KEY, '1'],
        ['@snapmath_seen_welcome', '1'],
      ]);
      await AsyncStorage.removeItem(FLOW_STEP_KEY);
      await saveJourneyStage('paywall');
    } catch {
      setBusy(false);
      setSaveFailed(true);
      return;
    }
    haptic.success();
    router.replace({ pathname: '/subscription', params: { source: 'onboarding' } });
  };

  const forward = async () => {
    if (index === null) return;
    const current = STEPS[index];
    // Step 10: account creation sits between the two parts.
    if (current.id === PART_A[PART_A.length - 1].id) {
      const nextId = STEPS[index + 1].id;
      await saveFlowStep(nextId);
      if (!auth.currentUser) {
        await saveJourneyStage('questions').catch(() => {});
        router.replace({ pathname: '/auth', params: { mode: 'signup', next: '/onboarding' } });
        return;
      }
    }
    if (index >= STEPS.length - 1) {
      await finish();
      return;
    }
    goTo(index + 1, 1);
  };

  const back = () => {
    if (index === null || index === 0 || advancing) return;
    haptic.light();
    goTo(index - 1, -1);
  };

  const pickSingle = (id: string) => {
    if (!step?.field || advancing || busy) return;
    update({ [step.field]: id } as Partial<OnboardingAnswers>);
    if (step.id === 'appLanguage' && (id === 'ar' || id === 'en') && id !== lang) void (setLang as unknown as (next: string) => Promise<void>)(id);
    if (step.id === 'reminder') {
      const [h, m] = id.split(':').map(Number);
      void reminders.setTime(h, m, isAr).catch(() => {});
    }
    setAdvancing(true);
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => { void forward(); }, AUTO_ADVANCE_MS);
  };

  const toggleMulti = (id: string) => {
    if (!step?.field) return;
    haptic.select();
    const list = (answersRef.current[step.field] as string[] | undefined) ?? [];
    update({ [step.field]: list.includes(id) ? list.filter(item => item !== id) : [...list, id] } as Partial<OnboardingAnswers>);
  };

  const enableReminders = async () => {
    if (!reminders.supported) {
      update({ reminderEnabled: false });
      void forward();
      return;
    }
    setBusy(true);
    try {
      const on = await reminders.toggle(true, isAr);
      update({ reminderEnabled: on });
      if (!on) {
        setNotice(isAr ? 'ما تفعّل التذكير. بتقدر تشغّله لاحقاً من الإعدادات.' : 'Reminders weren’t allowed. You can turn them on later in Settings.');
      }
    } catch {
      update({ reminderEnabled: false });
    } finally {
      setBusy(false);
    }
    void forward();
  };

  if (index === null || !step) {
    return <View style={[s.container, { backgroundColor: theme.bg }]} />;
  }

  const name = (answers.name ?? '').trim();
  const title = isAr ? step.title.ar : step.title.en;
  const sub = step.sub ? (isAr ? step.sub.ar : step.sub.en) : undefined;
  const multiValue = step.field ? (answers[step.field] as string[] | undefined) ?? [] : [];
  const hasVideo = !!step.clip;
  const position = overallIndex(step.id);

  const continueDisabled = busy
    || (step.kind === 'name' && name.length === 0)
    || (step.kind === 'multi' && multiValue.length === 0);
  const showContinue = step.kind !== 'single' && step.kind !== 'notifications';
  const continueLabel = step.id === 'planContains'
    ? (isAr ? 'يلّا نبدأ' : 'Let’s go')
    : step.id === 'socialProof' && !auth.currentUser
      ? (isAr ? 'أنشئ حسابي' : 'Create my account')
      : (isAr ? 'متابعة' : 'Continue');
  const slideFrom = (isAr ? -1 : 1) * direction * 42;

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[s.scrollContent, !hasVideo && { paddingTop: insets.top + 64 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {hasVideo ? (
              <TeacherVideoPanel key={`coach-${step.id}`} clipId={step.clip!} isAr={isAr} voice underStatusBar controlsTop={48} />
            ) : null}
            <RiseIn key={`step-${step.id}`} fromX={slideFrom} distance={0} duration={420}>
              {step.kind === 'info' ? <InfoView icon={step.icon} isAr={isAr} /> : null}
              {step.kind === 'notifications' ? <InfoView icon={step.icon} isAr={isAr} /> : null}
              <Heading
                isAr={isAr}
                title={step.id === 'goal' && name ? (isAr ? `${name}، ${title}` : `${name}, ${title.charAt(0).toLowerCase()}${title.slice(1)}`) : title}
                sub={sub}
              />
              {step.kind === 'name' ? (
                <NameView value={answers.name ?? ''} onChange={value => update({ name: value })} onSubmit={() => { if (name) void forward(); }} isAr={isAr} />
              ) : null}
              {step.kind === 'single' && step.options ? (
                <OptionList options={step.options} isSelected={id => answers[step.field!] === id} onPick={pickSingle} isAr={isAr} disabled={advancing || busy} />
              ) : null}
              {step.kind === 'multi' ? (
                <OptionList options={step.id === 'topics' ? TOPICS : step.options ?? []} isSelected={id => multiValue.includes(id)} onPick={toggleMulti} isAr={isAr} disabled={busy} />
              ) : null}
              {step.kind === 'socialProof' ? <SocialProofView isAr={isAr} /> : null}
              {step.kind === 'methodology' ? <MethodologyView isAr={isAr} /> : null}
              {step.kind === 'teacherNote' ? <TeacherNoteView name={name} isAr={isAr} /> : null}
              {step.kind === 'firstStep' ? <FirstStepView isAr={isAr} /> : null}
              {step.kind === 'summary' ? (
                <SummaryView answers={answers} isAr={isAr} topicLabel={id => {
                  const topic = TOPICS.find(item => item.id === id);
                  return topic ? (isAr ? topic.ar : topic.en) : id;
                }} />
              ) : null}
              {step.kind === 'planContains' ? <PlanContainsView isAr={isAr} name={name} /> : null}
            </RiseIn>
          </ScrollView>

          {/* Back + progress float over the video. */}
          <View style={[s.topBar, { top: insets.top + 6 }]}>
            {index > 0 ? (
              <TouchableOpacity
                testID="onboarding-back"
                accessibilityRole="button"
                accessibilityLabel={isAr ? 'رجوع' : 'Back'}
                onPress={back}
                style={[s.topBarBtn, !hasVideo && { backgroundColor: theme.surface }]}
                activeOpacity={0.8}>
                <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={22} color={hasVideo ? '#FFFFFF' : theme.text} />
              </TouchableOpacity>
            ) : (
              <View style={[s.topBarBtn, { opacity: 0 }]} />
            )}
            <View style={s.progressWrap}>
              <SmoothProgressBar
                testID="onboarding-progress"
                value={(position / OVERALL_TOTAL) * 100}
                height={6}
                rtl={isAr}
                trackColor={hasVideo ? 'rgba(255,255,255,0.22)' : theme.surfaceSoft}
              />
            </View>
            <View style={[s.topBarBtn, { backgroundColor: 'transparent' }]} />
          </View>

          {saveFailed ? (
            <Text style={[s.saveError, { color: theme.danger }]}>
              {isAr ? 'تعذر حفظ إجاباتك. حاول مرة أخرى.' : 'Your answers could not be saved. Please try again.'}
            </Text>
          ) : null}
          {notice ? <Text style={[s.saveError, { color: theme.muted }]}>{notice}</Text> : null}

          {step.kind === 'notifications' ? (
            <View style={s.ctaArea}>
              <TurnlyButton testID="onboarding-allow-reminders" label={isAr ? 'شغّل التذكير' : 'Turn on reminders'} onPress={() => { void enableReminders(); }} disabled={busy} style={s.cta}>
                <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{isAr ? 'شغّل التذكير' : 'Turn on reminders'}</Text>
              </TurnlyButton>
              <TouchableOpacity testID="onboarding-skip-reminders" onPress={() => { update({ reminderEnabled: false }); void forward(); }} style={s.secondary}>
                <Text style={[s.secondaryText, { color: theme.muted }]}>{isAr ? 'مش هلّق' : 'Not now'}</Text>
              </TouchableOpacity>
            </View>
          ) : showContinue || saveFailed ? (
            <View style={s.ctaArea}>
              <TurnlyButton
                testID="onboarding-continue"
                label={continueLabel}
                onPress={() => { void (saveFailed ? finish() : forward()); }}
                disabled={continueDisabled && !saveFailed}
                style={s.cta}
              >
                <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>
                  {saveFailed ? (isAr ? 'حاول مرة أخرى' : 'Try again') : continueLabel}
                </Text>
                <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.primaryButtonInk} />
              </TurnlyButton>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  topBar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  topBarBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(8,11,22,0.45)', alignItems: 'center', justifyContent: 'center' },
  progressWrap: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 24 },
  heading: { marginTop: 6, marginBottom: 18 },
  stepTitle: { fontSize: 28, lineHeight: 38, textAlign: 'center', marginBottom: 6 },
  stepSub: { fontSize: 15, lineHeight: 22, textAlign: 'center', paddingHorizontal: 8 },
  cardList: { gap: 10 },
  saveError: { paddingHorizontal: 24, paddingVertical: 6, textAlign: 'center', fontSize: 13 },
  ctaArea: { paddingHorizontal: 20, paddingBottom: 8, gap: 4 },
  cta: { width: '100%', minHeight: 56 },
  ctaText: { fontSize: 17, fontWeight: '700' },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '600' },
});
