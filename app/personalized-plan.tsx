import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningHeader, LearningPrimaryAction, LearningScreen } from '../src/learning/LearningUI';
import { CLIP_BY_ID } from '../src/learning/catalog';
import { useLearning } from '../src/learning/useLearning';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { firstRecordedClip } from '../src/media/teacherMediaConfig';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import { auth } from '../firebaseConfig';
import { Halo, PopIn, ProjectionChart, RiseIn } from '../src/onboarding/motion';
import { haptic } from '../src/utils/haptics';

/** Weekly gain used for the illustrative projection, by daily minutes. */
const WEEKLY_GAIN: Record<string, number> = { '10': 0.05, '20': 0.075, '30': 0.095, '60': 0.115 };

const LEVELS: Record<string, { en: string; ar: string }> = {
  foundation: { en: 'Build the foundations', ar: 'ثبّت الأساسيات' },
  building: { en: 'Build steady confidence', ar: 'ابنِ ثقتك خطوة خطوة' },
  advancing: { en: 'Stretch your skills', ar: 'طوّر مهاراتك' },
};

export default function PersonalizedPlanScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const [goal, setGoal] = useState('20');
  const [selfLevel, setSelfLevel] = useState<string | null>(null);
  const [studyGoal, setStudyGoal] = useState<string | null>(null);
  const clip = learning.plan ? CLIP_BY_ID.get(learning.plan.clipId) : null;

  useEffect(() => {
    AsyncStorage.multiGet(['@snapmath_goal', '@snapmath_starting_level', '@snapmath_study_goal']).then(values => {
      const saved = Object.fromEntries(values.map(([key, value]) => [key, value ?? '']));
      if (/^(10|20|30|60)$/.test(saved['@snapmath_goal'])) setGoal(saved['@snapmath_goal']);
      if (saved['@snapmath_starting_level']) setSelfLevel(saved['@snapmath_starting_level']);
      if (saved['@snapmath_study_goal']) setStudyGoal(saved['@snapmath_study_goal']);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!learning.loading && !learning.state.placement?.completedAt) {
      router.replace('/placement');
    }
  }, [learning.loading, learning.state.placement?.completedAt, router]);

  const studyGoalLabel = studyGoal === 'understand'
    ? (isAr ? 'فهم الأفكار الأساسية' : 'understanding the big ideas')
    : studyGoal === 'consistency'
      ? (isAr ? 'بناء عادة دراسة منتظمة' : 'building a steady study habit')
      : studyGoal === 'exam-score'
        ? (isAr ? 'رفع علامة الامتحان' : 'improving your exam score')
        : (isAr ? 'هدفك الدراسي' : 'your study goal');
  const level = learning.state.placement?.level ?? 'building';
  const levelLabel = LEVELS[level] ?? LEVELS.building;
  const selfLevelLabel = selfLevel === 'new'
    ? (isAr ? 'بداية جديدة' : 'A fresh start')
    : selfLevel === 'confident'
      ? (isAr ? 'مستعد للتحدي' : 'Ready for a challenge')
      : selfLevel === 'developing'
        ? (isAr ? 'بناء الأساسيات' : 'Building the basics')
        : (isAr ? 'مستواك الحالي' : 'your current level');
  const [chartWidth, setChartWidth] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => haptic.success(), 250);
    return () => clearTimeout(timer);
  }, []);
  const projection = useMemo(() => {
    const accuracy = learning.state.placement?.accuracy ?? 50;
    const start = Math.max(0.14, Math.min(0.7, accuracy / 100 * 0.85));
    const gain = WEEKLY_GAIN[goal] ?? WEEKLY_GAIN['20'];
    return [0, 1, 2, 3, 4].map(week => Math.min(0.96, start + gain * 4 * (1 - Math.pow(1 - week / 4, 1.5))));
  }, [goal, learning.state.placement?.accuracy]);

  // Like BoldVoice, the account is created once the student has seen their plan, then the paywall follows.
  const continueToPaywall = async () => {
    haptic.medium();
    if (!auth.currentUser) {
      await saveJourneyStage('signup');
      router.replace({ pathname: '/auth', params: { mode: 'signup', next: '/subscription' } });
      return;
    }
    await saveJourneyStage('paywall');
    router.replace({ pathname: '/subscription', params: { source: 'onboarding' } });
  };

  return (
    <LearningScreen>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 6 }}>
        <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
          <Halo size={92} color={theme.accent} delay={200} />
          <PopIn delay={80}>
            <View style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent }}>
              <Ionicons name="sparkles" size={34} color={theme.primaryInk} />
            </View>
          </PopIn>
        </View>
        <RiseIn delay={260}>
          <TurnlyText testID="plan-ready-title" variant="heading" style={{ color: theme.text, fontSize: 31, lineHeight: 40, textAlign: 'center' }}>
            {isAr ? 'خطتك جاهزة!' : 'Your plan is ready!'}
          </TurnlyText>
          <TurnlyText style={{ color: theme.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 4 }}>
            {isAr ? levelLabel.ar : levelLabel.en}
          </TurnlyText>
        </RiseIn>
      </View>

      <RiseIn delay={420}>
        <TeacherVideoPanel clipId={firstRecordedClip('planRevealPersonal', 'planReveal') ?? 'planReveal'} isAr={isAr} compact voice />
      </RiseIn>

      <RiseIn delay={560}>
        <LearningCard style={{ gap: 10 }}>
          <TurnlyText variant="kicker" style={{ color: theme.accent, textAlign: isAr ? 'right' : 'left' }}>
            {isAr ? 'أين ستكون بعد 4 أسابيع' : 'WHERE YOU’LL BE IN 4 WEEKS'}
          </TurnlyText>
          <View onLayout={event => setChartWidth(event.nativeEvent.layout.width)}>
            {chartWidth > 0 ? (
              <ProjectionChart
                points={projection}
                width={chartWidth}
                delay={900}
                isAr={isAr}
                startLabel={isAr ? 'أنت الآن' : 'You now'}
                endLabel={isAr ? 'هدفك بعد 4 أسابيع' : 'Your 4-week goal'}
                labels={isAr ? ['اليوم', 'أ1', 'أ2', 'أ3', 'أ4'] : ['Today', 'W1', 'W2', 'W3', 'W4']}
              />
            ) : <View style={{ height: 170 }} />}
          </View>
          <TurnlyText style={{ color: theme.muted, fontSize: 12, lineHeight: 18, textAlign: isAr ? 'right' : 'left' }}>
            {isAr
              ? `تقدير توضيحي مبني على تقييمك وهدف ${goal} دقيقة يومياً، وليس وعداً بنتيجة.`
              : `An illustration based on your placement and a ${goal}-minute daily goal, not a guaranteed result.`}
          </TurnlyText>
        </LearningCard>
      </RiseIn>

      <RiseIn delay={720}>
        <LearningCard style={{ gap: 12 }}>
          <TurnlyText variant="kicker" style={{ color: theme.accent, textAlign: isAr ? 'right' : 'left' }}>{isAr ? 'مسار اليوم' : 'TODAY’S PATH'}</TurnlyText>
          <TurnlyText style={{ color: theme.muted, fontSize: 14, lineHeight: 21, textAlign: isAr ? 'right' : 'left' }}>
            {isAr
              ? `اخترت ${selfLevelLabel}، وسنركز على ${studyGoalLabel} بخطوات قصيرة.`
              : `You described yourself as ${selfLevelLabel.toLowerCase()}; we’ll focus on ${studyGoalLabel} with short, guided steps.`}
          </TurnlyText>
          {[
            { icon: 'play-circle-outline' as const, title: isAr ? 'فكرة قصيرة' : 'One short lesson', detail: clip ? (isAr ? clip.titleAr : clip.titleEn) : (isAr ? 'الدرس التالي من المنهج' : 'Your next curriculum lesson') },
            { icon: 'checkmark-circle-outline' as const, title: isAr ? 'طبّق الفكرة' : 'Practice the idea', detail: isAr ? 'أسئلة قصيرة مع تغذية راجعة فورية' : 'Short questions with immediate feedback' },
            { icon: 'refresh-circle-outline' as const, title: isAr ? 'راجع ما يحتاج تثبيتاً' : 'Review what needs practice', detail: isAr ? 'تتغير المراجعة مع إجاباتك' : 'Review adapts to your answers' },
          ].map((step, index) => (
            <RiseIn key={step.title} delay={900 + index * 150}>
              <PlanStep icon={step.icon} title={step.title} detail={step.detail} theme={theme} isAr={isAr} />
            </RiseIn>
          ))}
          <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 2 }} />
          <TurnlyText style={{ color: theme.muted, fontSize: 14, textAlign: isAr ? 'right' : 'left' }}>
            {isAr ? `هدفك اليومي: ${goal} دقيقة` : `Your daily goal: ${goal} minutes`}
          </TurnlyText>
        </LearningCard>
      </RiseIn>

      <RiseIn delay={1100}>
        <LearningPrimaryAction
          testID="personalized-plan-start"
          label={isAr ? 'ابدأ خطتي' : 'Start my plan'}
          icon={isAr ? 'arrow-back' : 'arrow-forward'}
          onPress={() => { void continueToPaywall(); }}
        />
      </RiseIn>
    </LearningScreen>
  );
}

function PlanStep({ icon, title, detail, theme, isAr }: {
  icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; theme: ReturnType<typeof useAppTheme>['theme']; isAr: boolean;
}) {
  return (
    <View style={{ minHeight: 54, flexDirection: isAr ? 'row-reverse' : 'row', alignItems: 'center', gap: 12 }}>
      <Ionicons name={icon} size={21} color={theme.accent} />
      <View style={{ flex: 1, alignItems: isAr ? 'flex-end' : 'flex-start', gap: 2 }}>
        <TurnlyText style={{ color: theme.text, fontSize: 15, fontWeight: '600' }}>{title}</TurnlyText>
        <TurnlyText style={{ color: theme.muted, fontSize: 13, lineHeight: 19, textAlign: isAr ? 'right' : 'left' }}>{detail}</TurnlyText>
      </View>
    </View>
  );
}
