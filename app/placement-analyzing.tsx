import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningHeader, LearningScreen } from '../src/learning/LearningUI';
import { summarizePlacement } from '../src/learning/placementSummary';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { useLearning } from '../src/learning/useLearning';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';

export default function PlacementAnalyzingScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const placement = learning.state.placement;
  const summary = useMemo(
    () => placement?.completedAt ? summarizePlacement(placement) : null,
    [placement],
  );

  useEffect(() => {
    if (learning.loading) return;
    if (!summary) {
      router.replace('/placement');
      return;
    }

    const timer = setTimeout(() => {
      void saveJourneyStage('placement-result')
        .catch(() => {})
        .finally(() => router.replace('/placement-result'));
    }, 9200);

    return () => clearTimeout(timer);
  }, [learning.loading, router, summary]);

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'تحليل إجاباتك' : 'Your results'} />
      <TeacherVideoPanel clipId="analyzing" isAr={isAr} compact />
      <LearningCard style={{ alignItems: 'center', paddingVertical: 34, gap: 18 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accentSurface }}>
          <ActivityIndicator color={theme.accent} size="large" />
        </View>
        <TurnlyText variant="heading" style={{ color: theme.text, fontSize: 25, textAlign: 'center' }}>
          {isAr ? 'نرتّب نقطة بدايتك' : 'Finding your starting point'}
        </TurnlyText>
        <TurnlyText style={{ color: theme.muted, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>
          {summary
            ? (isAr
              ? `نراجع إجاباتك الـ${summary.answered} لنحدد أين تبدأ خطتك.`
              : `We’re reviewing your ${summary.answered} answers to shape a useful first plan.`)
            : (isAr ? 'نراجع إجاباتك لنجهز خطتك الشخصية.' : 'We’re reviewing your answers to prepare your personal plan.')}
        </TurnlyText>
        <View style={{ width: '100%', gap: 12, marginTop: 4 }}>
          {[
            isAr ? 'تجميع إجاباتك حسب الموضوع' : 'Grouping answers by topic',
            isAr ? 'تحديد ما تتقنه وما يحتاج تدريباً' : 'Spotting strengths and practice areas',
            isAr ? 'ترتيب أول درس وخطة اليوم' : 'Choosing your first lesson and daily path',
          ].map((label, index) => (
            <View key={label} style={{ flexDirection: isAr ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: theme.accentSurface, alignItems: 'center', justifyContent: 'center' }}>
                <TurnlyText style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>{index + 1}</TurnlyText>
              </View>
              <TurnlyText style={{ flex: 1, color: theme.text, fontSize: 14, lineHeight: 21, textAlign: isAr ? 'right' : 'left' }}>
                {label}
              </TurnlyText>
            </View>
          ))}
        </View>
      </LearningCard>
    </LearningScreen>
  );
}
