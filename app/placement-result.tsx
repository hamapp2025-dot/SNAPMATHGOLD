import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningHeader, LearningPrimaryAction, LearningScreen } from '../src/learning/LearningUI';
import { summarizePlacement } from '../src/learning/placementSummary';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { useLearning } from '../src/learning/useLearning';
import { PopIn, RiseIn, SmoothProgressBar } from '../src/onboarding/motion';
import { haptic } from '../src/utils/haptics';

export default function PlacementResultScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const placement = learning.state.placement;
  const result = useMemo(
    () => placement?.completedAt ? summarizePlacement(placement) : null,
    [placement],
  );

  // Never leave the student on a loading card: without a finished assessment,
  // go back to the level check (it resumes unanswered questions).
  const missing = !learning.loading && !learning.error && !placement?.completedAt;
  useEffect(() => {
    if (!missing) return;
    void saveJourneyStage('placement').catch(() => {}).finally(() => router.replace('/placement'));
  }, [missing, router]);

  const continueToPlan = async () => {
    haptic.medium();
    await saveJourneyStage('personalized-plan');
    router.replace('/personalized-plan');
  };

  if (learning.loading || !result || !placement) {
    return (
      <LearningScreen>
        <LearningHeader title={isAr ? 'نتيجة التقييم' : 'Assessment results'} onBack={() => router.replace('/placement')} />
        <LearningCard style={{ gap: 12 }}>
          <TurnlyText style={{ color: theme.muted, fontSize: 14 }}>
            {learning.error
              ? (isAr ? 'تعذر قراءة إجاباتك المحفوظة.' : 'Your saved answers could not be read.')
              : (isAr ? 'يجري تحميل إجاباتك المحفوظة…' : 'Loading your saved answers…')}
          </TurnlyText>
          {learning.error ? (
            <LearningPrimaryAction label={isAr ? 'إعادة المحاولة' : 'Try again'} icon="refresh-outline" onPress={learning.retryLoad} />
          ) : null}
        </LearningCard>
      </LearningScreen>
    );
  }

  const levelLabel = placement.level === 'foundation'
    ? (isAr ? 'أساس قوي يبدأ الآن' : 'A strong foundation starts here')
    : placement.level === 'advancing'
      ? (isAr ? 'مستعد للتقدم' : 'Ready to stretch your skills')
      : (isAr ? 'أنت تبني ثباتك' : 'You’re building consistency');

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'نتيجة التقييم' : 'Your assessment'} />
      <RiseIn delay={60}>
      <LearningCard style={{ gap: 8 }}>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>
          {isAr ? 'نقطة البداية' : 'YOUR STARTING POINT'}
        </TurnlyText>
        <TurnlyText variant="heading" style={{ color: theme.text, fontSize: 28, lineHeight: 36 }}>
          {levelLabel}
        </TurnlyText>
        <TurnlyText style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}>
          {isAr
            ? `أجبت بشكل صحيح عن ${result.correct} من ${result.total} أسئلة. هذه نقطة بداية وليست علامة نهائية.`
            : `You answered ${result.correct} of ${result.total} questions correctly. This is a starting point, not a final grade.`}
        </TurnlyText>
        <View style={{ marginTop: 6 }}>
          <SmoothProgressBar value={result.accuracy} height={9} fromZero delay={450} rtl={isAr} />
        </View>
        <PopIn delay={900}>
          <TurnlyText style={{ color: theme.accent, fontSize: 14, fontWeight: '700', textAlign: isAr ? 'right' : 'left' }}>
            {isAr ? `دقة ${result.accuracy}%` : `${result.accuracy}% accuracy`}
          </TurnlyText>
        </PopIn>
      </LearningCard>
      </RiseIn>

      <RiseIn delay={260}>
      <LearningCard style={{ gap: 16 }}>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>
          {isAr ? 'حسب الموضوع' : 'BY TOPIC'}
        </TurnlyText>
        {result.topics.map((topic, topicIndex) => (
          <View key={topic.id} style={{ gap: 7 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <TurnlyText style={{ color: theme.text, fontSize: 14, flex: 1, textAlign: isAr ? 'right' : 'left' }}>
                {isAr ? topic.titleAr : topic.titleEn}
              </TurnlyText>
              <TurnlyText style={{ color: theme.muted, fontSize: 12 }}>
                {isAr
                  ? `${topic.correct}/${topic.answered}`
                  : `${topic.correct}/${topic.answered}`}
              </TurnlyText>
            </View>
            <SmoothProgressBar
              value={topic.percentage ?? 0}
              height={6}
              fromZero
              delay={700 + topicIndex * 140}
              rtl={isAr}
              color={topic.percentage !== null && topic.percentage >= 70 ? theme.success : theme.accent}
            />
          </View>
        ))}
      </LearningCard>
      </RiseIn>

      <LearningPrimaryAction
        testID="placement-results-plan"
        label={isAr ? 'اعرض خطتك الشخصية' : 'See my personalized plan'}
        icon={isAr ? 'arrow-back' : 'arrow-forward'}
        onPress={() => { void continueToPlan(); }}
      />
    </LearningScreen>
  );
}

