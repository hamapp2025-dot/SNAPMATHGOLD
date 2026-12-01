import React, { useEffect, useState } from 'react';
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
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';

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
  const continueToPaywall = async () => {
    await saveJourneyStage('paywall');
    router.replace({ pathname: '/subscription', params: { source: 'onboarding' } });
  };

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'خطتك الشخصية' : 'Your personalized plan'} onBack={() => router.back()} />
      <TeacherVideoPanel clipId="planReveal" isAr={isAr} compact />
      <LearningCard style={{ gap: 14, paddingVertical: 24 }}>
        <ViewIcon color={theme.accent} />
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>
          {isAr ? 'خطة مبنية على تقييمك' : 'BUILT FROM YOUR PLACEMENT'}
        </TurnlyText>
        <TurnlyText variant="heading" style={{ color: theme.text, fontSize: 29, lineHeight: 38 }}>
          {isAr ? levelLabel.ar : levelLabel.en}
        </TurnlyText>
        <TurnlyText style={{ color: theme.muted, fontSize: 15, lineHeight: 23 }}>
          {isAr
              ? `اخترت ${selfLevelLabel}. ويضعك التقييم القصير في مستوى ${levelLabel.ar.toLowerCase()}؛ سنركز على ${studyGoalLabel} بخطوات قصيرة.`
              : `You described yourself as ${selfLevelLabel.toLowerCase()}. Your placement check points to this starting level; we’ll focus on ${studyGoalLabel} with short, guided steps.`}
        </TurnlyText>
      </LearningCard>

      <LearningCard style={{ gap: 12 }}>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>{isAr ? 'مسار اليوم' : 'TODAY’S PATH'}</TurnlyText>
        <PlanStep icon="play-circle-outline" title={isAr ? 'فكرة قصيرة' : 'One short lesson'} detail={clip ? (isAr ? clip.titleAr : clip.titleEn) : (isAr ? 'الدرس التالي من المنهج' : 'Your next curriculum lesson')} theme={theme} isAr={isAr} />
        <PlanStep icon="checkmark-circle-outline" title={isAr ? 'طبّق الفكرة' : 'Practice the idea'} detail={isAr ? 'أسئلة قصيرة مع تغذية راجعة فورية' : 'Short questions with immediate feedback'} theme={theme} isAr={isAr} />
        <PlanStep icon="refresh-circle-outline" title={isAr ? 'راجع ما يحتاج تثبيتاً' : 'Review what needs practice'} detail={isAr ? 'تتغير المراجعة مع إجاباتك' : 'Review adapts to your answers'} theme={theme} isAr={isAr} />
        <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 2 }} />
        <TurnlyText style={{ color: theme.muted, fontSize: 14 }}>
          {isAr ? `هدفك اليومي: ${goal} دقيقة` : `Your daily goal: ${goal} minutes`}
        </TurnlyText>
      </LearningCard>

      <LearningPrimaryAction
        testID="personalized-plan-start"
        label={isAr ? 'متابعة' : 'Continue'}
        icon={isAr ? 'arrow-back' : 'arrow-forward'}
        onPress={() => { void continueToPaywall(); }}
      />
    </LearningScreen>
  );
}

function ViewIcon({ color }: { color: string }) {
  return (
    <View style={{ width: 56, height: 56, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}20` }}>
      <Ionicons name="sparkles-outline" size={27} color={color} />
    </View>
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
