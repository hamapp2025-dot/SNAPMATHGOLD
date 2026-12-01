import React, { useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity } from '../src/components/TurnlyTouchable';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { ALL_UNITS } from '../src/data/grade12';
import { useLearning } from '../src/learning/useLearning';
import { useScoreHistory } from '../src/hooks/useScoreHistory';
import { useXP } from '../src/hooks/useXP';
import { useSubscription } from '../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../src/subscriptions/subscriptionAccess';
import { buildCompletedLessonIdSet, isLessonCompleted } from '../src/utils/lessonProgress';
import { withAlpha } from '../src/theme/colorUtils';
import TeacherAvatar from '../src/media/TeacherAvatar';

export default function YourJourneyScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const insets = useSafeAreaInsets();
  const learning = useLearning();
  const { history, lessonHistory } = useScoreHistory();
  const { streak } = useXP();
  const { currentTier } = useSubscription();
  const scrollRef = useRef<ScrollView>(null);
  const completed = useMemo(() => buildCompletedLessonIdSet(lessonHistory), [lessonHistory]);
  const orderedLessons = useMemo(
    () => ALL_UNITS.flatMap(unit => unit.lessons.map(lesson => ({ unit, lesson }))),
    [],
  );
  const nextActivity = useMemo(
    () => orderedLessons.find(({ lesson }) => !isLessonCompleted(completed, lesson)),
    [completed, orderedLessons],
  );
  const placement = learning.state.placement;
  const placementScore = placement?.accuracy ?? placement?.baselineScore ?? null;
  const placementDate = placement?.completedAt
    ? new Date(placement.completedAt).toLocaleDateString(isAr ? 'ar-JO' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  const openNextActivity = () => {
    if (!placement?.completedAt) {
      router.push('/placement');
      return;
    }
    if (nextActivity) {
      router.push({
        pathname: '/lesson-player',
        params: { unitId: nextActivity.unit.id, lessonId: nextActivity.lesson.id },
      });
      return;
    }
    router.push('/progress');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 14) + 10, paddingBottom: insets.bottom + 156 }]}
      >
        <View style={[styles.header, isAr && styles.rowRtl]}>
          <TurnlyTouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'رجوع' : 'Go back'}
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={20} color={theme.text} />
          </TurnlyTouchableOpacity>
          <View style={{ flex: 1 }}>
            <TurnlyText variant="kicker" style={{ color: theme.accent }}>
              {isAr ? 'مسار التعلّم' : 'LEARNING PATH'}
            </TurnlyText>
            <TurnlyText variant="heading" style={[styles.title, { color: theme.text }, isAr && styles.rtl]}>
              {isAr ? 'رحلتك' : 'Your Journey'}
            </TurnlyText>
          </View>
          <View style={[styles.streakBadge, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.25) }, isAr && styles.rowRtl]}>
            <Ionicons name="flame" size={16} color={theme.accent} />
            <TurnlyText variant="number" style={{ color: theme.text }}>{streak}</TurnlyText>
          </View>
        </View>

        <TurnlyTouchableOpacity
          testID="journey-placement-node"
          accessibilityRole="button"
          onPress={() => router.push(placement?.completedAt ? '/placement-result' : '/placement')}
          style={[styles.placementCard, { backgroundColor: theme.surface, borderColor: theme.border }, isAr && styles.rowRtl]}
        >
          <View style={[styles.placementIcon, { backgroundColor: withAlpha(theme.accent, 0.14), borderColor: withAlpha(theme.accent, 0.3) }]}>
            <Ionicons name={placement?.completedAt ? 'checkmark' : 'clipboard-outline'} size={22} color={theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <TurnlyText style={[styles.unitPillText, { color: theme.accent }]}>
              {isAr ? 'تقييم تحديد المستوى' : 'PLACEMENT CHECK'}
            </TurnlyText>
            <TurnlyText style={[styles.placementTitle, { color: theme.text }, isAr && styles.rtl]}>
              {placement?.completedAt
                ? (isAr ? 'نتيجة البداية' : 'Starting point')
                : (isAr ? 'ابدأ من هنا' : 'Start here')}
            </TurnlyText>
            <TurnlyText style={[styles.placementMeta, { color: theme.muted }, isAr && styles.rtl]}>
              {placement?.completedAt
                ? `${placementDate} · ${placementScore ?? 0}%`
                : (isAr ? 'تقييم قصير يحدد نقطة البداية' : 'A short check sets your starting point')}
            </TurnlyText>
          </View>
          {placementScore !== null ? (
            <View style={[styles.scoreBadge, { backgroundColor: withAlpha(theme.accent, 0.16), borderColor: withAlpha(theme.accent, 0.3) }]}>
              <TurnlyText variant="number" style={{ color: theme.accent }}>{Math.round(placementScore)}%</TurnlyText>
            </View>
          ) : null}
        </TurnlyTouchableOpacity>

        {ALL_UNITS.map((unit, unitIndex) => {
          const unitDone = unit.lessons.filter(lesson => isLessonCompleted(completed, lesson)).length;
          const percent = Math.round(unitDone / Math.max(unit.lessons.length, 1) * 100);
          const available = canOpenUnit(currentTier, unit.id);
          const unitTitle = isAr ? unit.titleAr : unit.titleEn;
          const unitLabel = isAr
            ? `الوحدة ${unitIndex + 1}`
            : `UNIT ${unitIndex + 1}`;
          return (
            <View key={unit.id} style={styles.unitSection}>
              <View style={[styles.unitHeader, isAr && styles.rowRtl]}>
                <View style={[styles.unitPill, { backgroundColor: withAlpha(theme.accent, 0.14), borderColor: withAlpha(theme.accent, 0.27) }]}>
                  <TurnlyText style={[styles.unitPillText, { color: theme.accent }]}>{unitLabel}</TurnlyText>
                </View>
                <TurnlyText style={[styles.unitTitle, { color: theme.text }, isAr && styles.rtl]} numberOfLines={2}>
                  {unitTitle.replace(/^(Unit|الوحدة)\s*\d+\s*[·–-]?\s*/i, '')}
                </TurnlyText>
              </View>
              <View style={[styles.unitProgressTrack, { backgroundColor: theme.surfaceSoft }]}>
                <LinearGradient colors={theme.primaryGradient} style={[styles.unitProgressFill, { width: `${percent}%` }]} />
              </View>
              <TurnlyText style={[styles.unitProgressLabel, { color: theme.muted }, isAr && styles.rtl]}>
                {percent}% · {unitDone}/{unit.lessons.length} {isAr ? 'دروس' : 'lessons'}
              </TurnlyText>

              <View style={styles.nodes}>
                {unit.lessons.map((lesson, lessonIndex) => {
                  const isDone = isLessonCompleted(completed, lesson);
                  const score = history.find(entry => entry.lessonId === lesson.id && entry.type === 'lesson')?.score;
                  const isCurrent = !isDone && !!nextActivity && nextActivity.lesson.id === lesson.id;
                  const locked = !available && unitIndex > 0;
                  const reversed = (lessonIndex % 2 === 1) !== isAr;
                  return (
                    <View key={lesson.id} style={styles.nodeColumn}>
                      <TurnlyTouchableOpacity
                        testID={`journey-node-${lesson.id}`}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: locked }}
                        onPress={() => {
                          if (locked) {
                            router.push('/subscription');
                            return;
                          }
                          router.push({ pathname: '/lesson-player', params: { unitId: unit.id, lessonId: lesson.id } });
                        }}
                        style={[
                          styles.nodeRow,
                          reversed && styles.nodeRowReverse,
                        ]}
                      >
                        <View style={styles.nodeAvatarWrap}>
                          <TeacherAvatar size={52} />
                          <View style={[
                            styles.nodeStatus,
                            { backgroundColor: isDone ? theme.success : isCurrent ? theme.accent : theme.surface, borderColor: theme.bg },
                          ]}>
                            <Ionicons
                              name={locked ? 'lock-closed' : isDone ? 'checkmark' : isCurrent ? 'play' : 'ellipse'}
                              size={12}
                              color={isDone || isCurrent ? theme.primaryInk : theme.muted}
                            />
                          </View>
                        </View>
                        <View style={[styles.nodeCard, { backgroundColor: theme.surface, borderColor: isCurrent ? theme.accent : theme.border }]}>
                          <View style={[styles.nodeCardTop, isAr && styles.rowRtl]}>
                            <TurnlyText style={[styles.nodeOrdinal, { color: theme.accent }]}>
                              {isAr ? `درس ${lessonIndex + 1}` : `LESSON ${lessonIndex + 1}`}
                            </TurnlyText>
                            {locked ? (
                              <Ionicons name="lock-closed" size={15} color={theme.muted} />
                            ) : isDone ? (
                              <View style={[styles.scoreBadgeSmall, { backgroundColor: withAlpha(theme.success, 0.14) }]}>
                                <Ionicons name="star" size={11} color={theme.success} />
                                <TurnlyText style={{ color: theme.success, fontSize: 11, fontWeight: '700' }}>
                                  {score === undefined ? '✓' : `${Math.round(score)}%`}
                                </TurnlyText>
                              </View>
                            ) : isCurrent ? (
                              <View style={[styles.freeBadge, { backgroundColor: withAlpha(theme.accent, 0.12) }]}>
                                <TurnlyText style={{ color: theme.accent, fontSize: 10, fontWeight: '700' }}>
                                  {isAr ? 'التالي' : 'NEXT'}
                                </TurnlyText>
                              </View>
                            ) : null}
                          </View>
                          <TurnlyText style={[styles.lessonTitle, { color: theme.text }]} numberOfLines={2}>
                            {isAr ? lesson.titleAr : lesson.titleEn}
                          </TurnlyText>
                          {locked ? (
                            <TurnlyText style={[styles.lessonSub, { color: theme.muted }]}>
                              {isAr ? 'متاح مع Premium' : 'Premium lesson'}
                            </TurnlyText>
                          ) : null}
                        </View>
                      </TurnlyTouchableOpacity>
                      {lessonIndex < unit.lessons.length - 1 ? (
                        <View style={[styles.connector, reversed && styles.connectorReverse, isAr && styles.connectorRtl]}>
                          <View style={[styles.connectorLine, { backgroundColor: withAlpha(theme.accent, 0.3) }]} />
                          <View style={[styles.connectorDot, { backgroundColor: withAlpha(theme.accent, 0.5) }]} />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.floatingActions, { bottom: insets.bottom + 14 }, isAr && styles.floatingActionsRtl]}>
        <TurnlyTouchableOpacity
          testID="journey-start-next"
          accessibilityRole="button"
          onPress={openNextActivity}
          style={styles.startButton}
        >
          <LinearGradient colors={theme.primaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.startGradient}>
            <TurnlyText style={[styles.startLabel, { color: theme.primaryInk }]}>
              {isAr ? 'ابدأ النشاط التالي' : 'Start Next Activity'}
            </TurnlyText>
            <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.primaryInk} />
          </LinearGradient>
        </TurnlyTouchableOpacity>
        <TurnlyTouchableOpacity
          testID="journey-scroll-top"
          accessibilityRole="button"
          accessibilityLabel={isAr ? 'العودة إلى الأعلى' : 'Scroll to top'}
          onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          style={[styles.scrollTop, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-up" size={18} color={theme.text} />
        </TurnlyTouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 27, lineHeight: 34 },
  streakBadge: { borderWidth: 1, borderRadius: 999, minWidth: 52, height: 38, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  placementCard: { borderWidth: 1, borderRadius: 22, padding: 14, minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 12 },
  placementIcon: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  unitPill: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  unitPillText: { fontSize: 11, letterSpacing: 0.8, fontWeight: '700' },
  placementTitle: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  placementMeta: { fontSize: 12, marginTop: 2 },
  scoreBadge: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7 },
  unitSection: { gap: 9 },
  unitHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unitTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  unitProgressTrack: { height: 5, borderRadius: 5, overflow: 'hidden' },
  unitProgressFill: { height: '100%', borderRadius: 5 },
  unitProgressLabel: { fontSize: 12, marginTop: -4 },
  nodes: { gap: 0, paddingTop: 5 },
  nodeColumn: { minHeight: 92 },
  nodeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 },
  nodeRowReverse: { flexDirection: 'row-reverse' },
  nodeRowRtl: { flexDirection: 'row-reverse' },
  nodeAvatarWrap: { width: 62, height: 62, alignItems: 'center', justifyContent: 'center' },
  nodeStatus: { position: 'absolute', right: -1, bottom: 0, width: 23, height: 23, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  nodeCard: { flex: 1, minHeight: 66, borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9, justifyContent: 'center' },
  nodeCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nodeOrdinal: { fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  lessonTitle: { fontSize: 14, fontWeight: '600', lineHeight: 19, marginTop: 3 },
  lessonSub: { fontSize: 11, marginTop: 2 },
  scoreBadgeSmall: { flexDirection: 'row', gap: 4, alignItems: 'center', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  freeBadge: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  connector: { height: 20, marginLeft: 29, alignItems: 'flex-start', justifyContent: 'center' },
  connectorReverse: { marginLeft: 0, marginRight: 29, alignItems: 'flex-end' },
  connectorRtl: { marginLeft: 0, marginRight: 29, alignItems: 'flex-end' },
  connectorLine: { width: 2, height: 20, borderRadius: 2 },
  connectorDot: { position: 'absolute', width: 6, height: 6, borderRadius: 3, top: 7, left: -2 },
  floatingActions: { position: 'absolute', left: 18, right: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  floatingActionsRtl: { flexDirection: 'row-reverse' },
  startButton: { flex: 1, borderRadius: 999, overflow: 'hidden' },
  startGradient: { minHeight: 54, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  startLabel: { fontSize: 15, fontWeight: '700' },
  scrollTop: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rowRtl: { flexDirection: 'row-reverse' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
