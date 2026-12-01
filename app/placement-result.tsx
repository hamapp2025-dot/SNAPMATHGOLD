import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningHeader, LearningPrimaryAction, LearningScreen } from '../src/learning/LearningUI';
import { summarizePlacement } from '../src/learning/placementSummary';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { useLearning } from '../src/learning/useLearning';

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

  const continueToPlan = async () => {
    await saveJourneyStage('personalized-plan');
    router.replace('/personalized-plan');
  };

  if (learning.loading || !result || !placement) {
    return (
      <LearningScreen>
        <LearningHeader title={isAr ? 'نتيجة التقييم' : 'Assessment results'} onBack={() => router.replace('/placement')} />
        <LearningCard>
          <TurnlyText style={{ color: theme.muted, fontSize: 14 }}>
            {isAr ? 'يجري تحميل إجاباتك المحفوظة…' : 'Loading your saved answers…'}
          </TurnlyText>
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
        <View style={[styles.scoreTrack, { backgroundColor: theme.surfaceSoft }]}>
          <View style={[styles.scoreFill, { width: `${result.accuracy}%`, backgroundColor: theme.accent }]} />
        </View>
        <TurnlyText style={{ color: theme.accent, fontSize: 14, fontWeight: '700' }}>
          {isAr ? `دقة ${result.accuracy}%` : `${result.accuracy}% accuracy`}
        </TurnlyText>
      </LearningCard>

      <LearningCard style={{ gap: 16 }}>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>
          {isAr ? 'حسب الموضوع' : 'BY TOPIC'}
        </TurnlyText>
        {result.topics.map(topic => (
          <View key={topic.id} style={{ gap: 7 }}>
            <View style={{ flexDirection: isAr ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <TurnlyText style={{ color: theme.text, fontSize: 14, flex: 1, textAlign: isAr ? 'right' : 'left' }}>
                {isAr ? topic.titleAr : topic.titleEn}
              </TurnlyText>
              <TurnlyText style={{ color: theme.muted, fontSize: 12 }}>
                {isAr
                  ? `${topic.correct}/${topic.answered}`
                  : `${topic.correct}/${topic.answered}`}
              </TurnlyText>
            </View>
            <View style={[styles.topicTrack, { backgroundColor: theme.surfaceSoft }]}>
              <View style={[
                styles.topicFill,
                {
                  width: `${topic.percentage ?? 0}%`,
                  backgroundColor: topic.percentage !== null && topic.percentage >= 70 ? theme.success : theme.accent,
                  alignSelf: isAr ? 'flex-end' : 'flex-start',
                },
              ]} />
            </View>
          </View>
        ))}
      </LearningCard>

      <LearningPrimaryAction
        testID="placement-results-plan"
        label={isAr ? 'اعرض خطتك الشخصية' : 'See my personalized plan'}
        icon={isAr ? 'arrow-back' : 'arrow-forward'}
        onPress={() => { void continueToPlan(); }}
      />
    </LearningScreen>
  );
}

const styles = {
  scoreTrack: { height: 9, borderRadius: 99, overflow: 'hidden' as const, marginTop: 6 },
  scoreFill: { height: '100%' as const, borderRadius: 99 },
  topicTrack: { height: 6, borderRadius: 99, overflow: 'hidden' as const },
  topicFill: { height: '100%' as const, borderRadius: 99 },
};
