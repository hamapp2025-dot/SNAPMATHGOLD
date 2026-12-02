import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningScreen } from '../src/learning/LearningUI';
import { summarizePlacement } from '../src/learning/placementSummary';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { useLearning } from '../src/learning/useLearning';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import { ChecklistRow, PopIn, ProgressRing, RiseIn } from '../src/onboarding/motion';
import { haptic } from '../src/utils/haptics';

/** Ring fill time. Long enough for the teacher's line and the checklist to land, short enough not to drag. */
const ANALYSIS_MS = 6800;
/** Percent at which each checklist item ticks off. */
const STEP_AT = [22, 48, 74, 97];
const QUOTE_MS = 2600;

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
  const [percent, setPercent] = useState(0);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [done, setDone] = useState(false);
  const tickedRef = useRef(0);
  const leftRef = useRef(false);

  const steps = [
    isAr ? 'تجميع إجاباتك حسب الموضوع' : 'Grouping your answers by topic',
    isAr ? 'تحديد ما تتقنه' : 'Spotting what you already know',
    isAr ? 'تحديد ما يحتاج تدريباً' : 'Finding what needs practice',
    isAr ? 'ترتيب أول درس وخطة اليوم' : 'Choosing your first lesson and daily path',
  ];
  // Study advice from the teacher, not student reviews: we only show real reviews once the owner supplies them.
  const quotes = isAr
    ? [
        '«عشر دقائق كل يوم أفضل من ساعتين قبل الامتحان.»',
        '«الخطأ في التدريب هو أسرع طريق للفهم.»',
        '«افهم الفكرة أولاً، والقانون سيبقى معك.»',
      ]
    : [
        '“Ten minutes every day beats two hours the night before.”',
        '“A mistake in practice is the fastest route to understanding.”',
        '“Understand the idea first — the formula will stay with you.”',
      ];

  useEffect(() => {
    if (learning.loading) return;
    if (!summary) router.replace('/placement');
  }, [learning.loading, router, summary]);

  useEffect(() => {
    const timer = setInterval(() => setQuoteIndex(index => (index + 1) % 3), QUOTE_MS);
    return () => clearInterval(timer);
  }, []);

  const onPercent = useCallback((value: number) => {
    setPercent(value);
    while (tickedRef.current < STEP_AT.length && value >= STEP_AT[tickedRef.current]) {
      tickedRef.current += 1;
      haptic.light();
    }
  }, []);

  const onDone = useCallback(() => {
    setPercent(100);
    tickedRef.current = STEP_AT.length;
    setDone(true);
    haptic.success();
  }, []);

  useEffect(() => {
    if (!done || !summary || leftRef.current) return;
    const timer = setTimeout(() => {
      leftRef.current = true;
      void saveJourneyStage('placement-result')
        .catch(() => {})
        .finally(() => router.replace('/placement-result'));
    }, 900);
    return () => clearTimeout(timer);
  }, [done, router, summary]);

  const ticked = STEP_AT.filter(at => percent >= at).length;

  return (
    <LearningScreen heroTop>
      <TeacherVideoPanel clipId="analyzing" isAr={isAr} compact voice underStatusBar />
      <LearningCard style={styles.card}>
        <ProgressRing duration={ANALYSIS_MS} onPercent={onPercent} onDone={onDone}>
          {done ? (
            <PopIn style={[styles.doneBadge, { backgroundColor: theme.accent }]}>
              <Ionicons name="checkmark" size={40} color={theme.primaryInk} />
            </PopIn>
          ) : (
            <TurnlyText testID="analysis-percent" style={[styles.percent, { color: theme.text }]}>{percent}%</TurnlyText>
          )}
        </ProgressRing>
        <RiseIn delay={150}>
          <TurnlyText variant="heading" style={[styles.title, { color: theme.text }]}>
            {done
              ? (isAr ? 'جاهز! نقطة بدايتك واضحة' : 'Done! Your starting point is set')
              : (isAr ? 'نحلّل إجاباتك…' : 'Analyzing your answers…')}
          </TurnlyText>
          <TurnlyText style={[styles.sub, { color: theme.muted }]}>
            {summary
              ? (isAr ? `نراجع إجاباتك الـ${summary.answered} لنبني خطتك.` : `Reviewing your ${summary.answered} answers to build your plan.`)
              : (isAr ? 'نراجع إجاباتك لنجهز خطتك.' : 'Reviewing your answers to prepare your plan.')}
          </TurnlyText>
        </RiseIn>
        <View style={styles.checklist}>
          {steps.map((label, index) => (
            <RiseIn key={label} delay={300 + index * 110}>
              <ChecklistRow label={label} done={index < ticked} active={index === ticked} isAr={isAr} />
            </RiseIn>
          ))}
        </View>
      </LearningCard>
      <View style={[styles.quoteCard, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
        <Animated.View key={quoteIndex} entering={FadeIn.duration(420)} exiting={FadeOut.duration(220)}>
          <TurnlyText testID="analysis-quote" style={[styles.quote, { color: theme.text }, isAr && styles.rtl]}>{quotes[quoteIndex]}</TurnlyText>
          <TurnlyText style={[styles.quoteBy, { color: theme.accent }, isAr && styles.rtl]}>
            {isAr ? '— أستاذك في سناب ماث' : '— Your SnapMath teacher'}
          </TurnlyText>
        </Animated.View>
      </View>
    </LearningScreen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', paddingVertical: 26, gap: 16 },
  percent: { fontSize: 38, fontWeight: '700', fontVariant: ['tabular-nums'] },
  doneBadge: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 23, lineHeight: 32, textAlign: 'center' },
  sub: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 4 },
  checklist: { width: '100%', gap: 10, marginTop: 4 },
  quoteCard: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 14, minHeight: 92, justifyContent: 'center' },
  quote: { fontSize: 15, lineHeight: 23, fontStyle: 'italic', textAlign: 'center' },
  quoteBy: { fontSize: 12, marginTop: 6, textAlign: 'center', fontWeight: '600' },
  rtl: { writingDirection: 'rtl' },
});
