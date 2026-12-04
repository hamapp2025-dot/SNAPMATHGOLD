import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { useLearning } from '../src/learning/useLearning';
import { withAlpha } from '../src/theme/colorUtils';
import { useScoreHistory, type ScoreEntry } from '../src/hooks/useScoreHistory';
import { useXP } from '../src/hooks/useXP';
import { ALL_UNITS } from '../src/data/grade12';
import { buildCompletedLessonIdSet, countCompletedLessonsInUnit } from '../src/utils/lessonProgress';
import ProgressReportSection from '../src/learning/khan/ProgressReportSection';
import { LearningCard, LearningHeader, LearningNotice, LearningPrimaryAction, LearningProgress, LearningScreen } from '../src/learning/LearningUI';

function ScoreRow({ entry, isAr, theme }: { entry: ScoreEntry; isAr: boolean; theme: ReturnType<typeof useAppTheme>['theme'] }) {
  return (
    <View style={[styles.legacyRow, { borderColor: theme.border, backgroundColor: theme.surface }, isAr && styles.rowRtl]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.legacyTitle, { color: theme.text }, isAr && styles.rtl]} numberOfLines={1}>{isAr ? entry.titleAr : entry.titleEn}</Text>
        <Text style={[styles.legacyMeta, { color: theme.muted }, isAr && styles.rtl]}>
          {isAr ? `${entry.correct}/${entry.total} صحيحة · +${entry.xpEarned} XP` : `${entry.correct}/${entry.total} correct · +${entry.xpEarned} XP`}
        </Text>
      </View>
      <Text style={[styles.legacyScore, { color: theme.accent }]}>{entry.score}%</Text>
    </View>
  );
}

export default function ProgressScreen() {
  const router = useRouter();
  const segments = useSegments();
  const isTabScreen = segments.some(segment => segment === '(tabs)');
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const { history, clearHistory } = useScoreHistory();
  const { totalXP, level, xpProgress } = useXP();
  const [showEarlier, setShowEarlier] = useState(false);

  const unitProgress = useMemo(() => {
    const completed = buildCompletedLessonIdSet(history);
    return ALL_UNITS.map(unit => ({
      id: unit.id,
      title: isAr ? unit.titleAr.replace(/^الوحدة \d+ · /, '') : unit.titleEn.replace(/^Unit \d+ · /, ''),
      done: countCompletedLessonsInUnit(completed, unit),
      total: unit.lessons.length,
    }));
  }, [history, isAr]);

  const clearLegacyHistory = () => {
    Alert.alert(
      isAr ? 'مسح النشاط السابق؟' : 'Clear earlier activity?',
      isAr ? 'سيُحذف سجل النتائج القديم. لا يمكن التراجع.' : 'This removes the earlier score history. This cannot be undone.',
      [
        { text: isAr ? 'إلغاء' : 'Cancel', style: 'cancel' },
        { text: isAr ? 'مسح' : 'Clear', style: 'destructive', onPress: () => void clearHistory() },
      ],
    );
  };

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'تقدمي' : 'My progress'} onBack={isTabScreen ? undefined : () => router.back()} />
      {learning.loading ? (
        <>
          <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
          <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
        </>
      ) : learning.error ? (
        <LearningCard>
          <LearningNotice tone="danger">{isAr ? 'تعذر تحميل تقدم التعلم المحفوظ.' : 'Saved learning progress could not be loaded.'}</LearningNotice>
          <LearningPrimaryAction label={isAr ? 'إعادة المحاولة' : 'Retry'} onPress={learning.retryLoad} icon="refresh-outline" />
        </LearningCard>
      ) : (
        <>
          <LearningCard style={styles.summaryCard}>
            <View style={[styles.summaryTop, isAr && styles.rowRtl]}>
              <View style={[styles.scoreMark, { backgroundColor: theme.accentSurface }]}>
                <Ionicons name="trending-up-outline" size={20} color={theme.accent} />
              </View>
              <View style={styles.scoreBlock}>
                <Text style={[styles.eyebrow, { color: theme.muted }]}>{isAr ? 'إتقان المهارات المقاسة' : 'ASSESSED SKILL MASTERY'}</Text>
                <View style={[styles.scoreLine, isAr && styles.rowRtl]}>
                  <Text style={[styles.bigScore, { color: theme.text }]}>
                    {learning.summary.score === null ? '—' : `${learning.summary.score}%`}
                  </Text>
                  <Text style={[styles.coverage, { color: theme.muted }]}>
                    {isAr
                      ? `${learning.summary.assessedSkills} من ${learning.summary.totalSkills} مهارة`
                      : `${learning.summary.assessedSkills} of ${learning.summary.totalSkills} skills`}
                  </Text>
                </View>
              </View>
            </View>
            {learning.summary.score === null ? (
              <Text style={[styles.explainer, { color: theme.muted }, isAr && styles.rtl]}>
                {isAr ? 'أكمل تقييماً أو تدريباً لتظهر المهارات التي جرى قياسها.' : 'Complete an assessment or practice to see measured skills here.'}
              </Text>
            ) : null}
            {learning.summary.improvement !== null && learning.summary.improvement > 0 ? (
              <View style={[styles.improvement, { backgroundColor: withAlpha(theme.success, 0.12) }]}>
                <Ionicons name="arrow-up" size={15} color={theme.success} />
                <Text style={{ color: theme.success, fontSize: 13 }}>
                  {isAr ? `تحسن ${learning.summary.improvement} نقطة مئوية` : `Up ${learning.summary.improvement} percentage points`}
                </Text>
              </View>
            ) : null}
          </LearningCard>

          <View style={[styles.metricRow, isAr && styles.rowRtl]}>
            <LearningCard style={styles.metricCard}>
              <Ionicons name="flame-outline" size={19} color={theme.accent} />
              <Text style={[styles.metricValue, { color: theme.text }]}>{learning.summary.streak}</Text>
              <Text style={[styles.metricLabel, { color: theme.muted }]}>{isAr ? 'أيام متتالية' : 'day streak'}</Text>
            </LearningCard>
            <LearningCard style={styles.metricCard}>
              <Ionicons name="checkmark-done-outline" size={19} color={theme.accent} />
              <Text style={[styles.metricValue, { color: theme.text }]}>{learning.summary.weeklyQuestions}</Text>
              <Text style={[styles.metricLabel, { color: theme.muted }]}>{isAr ? 'سؤال هذا الأسبوع' : 'questions this week'}</Text>
            </LearningCard>
          </View>

          <ProgressReportSection />

          <View style={[styles.sectionHeading, isAr && styles.rowRtl]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'سجل التدريب' : 'Practice history'}</Text>
            <Text style={[styles.sectionMeta, { color: theme.muted }]}>{isAr ? 'آخر 7 أيام' : 'Last 7 days'}</Text>
          </View>
          <LearningCard style={styles.historyCard}>
            <HistoryChart attempts={learning.state.attempts} isAr={isAr} theme={theme} />
            <Text style={[styles.chartCaption, { color: theme.muted }, isAr && styles.rtl]}>
              {isAr ? 'الأعمدة تعرض دقة إجاباتك الأولى في كل يوم؛ لا تظهر الأيام بلا إجابات كإنجاز.' : 'Bars show first-attempt accuracy each day; days without answers stay empty.'}
            </Text>
          </LearningCard>

          <LearningCard style={styles.weekCard}>
            <View style={[styles.weekHeading, isAr && styles.rowRtl]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'هذا الأسبوع' : 'This week'}</Text>
              <Text style={[styles.weekMeta, { color: theme.muted }]}>{isAr ? `${learning.summary.weeklyActiveDays} أيام نشطة` : `${learning.summary.weeklyActiveDays} active days`}</Text>
            </View>
            <LearningProgress
              value={learning.summary.weeklyQuestions ? learning.summary.weeklyCorrect / learning.summary.weeklyQuestions * 100 : 0}
              label={learning.summary.weeklyQuestions
                ? (isAr ? `${learning.summary.weeklyCorrect} من ${learning.summary.weeklyQuestions} صحيحة` : `${learning.summary.weeklyCorrect} of ${learning.summary.weeklyQuestions} correct`)
                : (isAr ? 'لا توجد إجابات مسجلة هذا الأسبوع' : 'No answers recorded this week')}
            />
          </LearningCard>

          <View style={[styles.sectionHeading, isAr && styles.rowRtl]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'إتقان المهارات' : 'Skill mastery'}</Text>
            <Text style={[styles.sectionMeta, { color: theme.muted }]}>{isAr ? 'يتغير مع التدريب' : 'Grows with practice'}</Text>
          </View>
          <LearningCard style={styles.masteryCard}>
            {learning.summary.mastery.map((skill, index) => (
              <View key={skill.id} style={[styles.masteryRow, index > 0 && { borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
                <View style={[styles.masteryHeading, isAr && styles.rowRtl]}>
                  <Text style={[styles.skillName, { color: theme.text }, isAr && styles.rtl]} numberOfLines={2}>{isAr ? skill.titleAr : skill.titleEn}</Text>
                  <Text style={[styles.skillScore, { color: skill.score === null ? theme.muted : theme.accent }]}>
                    {skill.score === null ? (isAr ? 'لم تُقَس بعد' : 'Not assessed') : `${skill.score}%`}
                  </Text>
                </View>
                <View style={[styles.bar, { backgroundColor: theme.surfaceSoft }]}>
                  {skill.score !== null ? <View style={[styles.barFill, { width: `${skill.score}%`, backgroundColor: theme.gold }]} /> : null}
                </View>
              </View>
            ))}
          </LearningCard>
        </>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: showEarlier }}
        onPress={() => setShowEarlier(value => !value)}
        style={[styles.earlierToggle, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        <Text style={[styles.earlierTitle, { color: theme.text }]}>{isAr ? 'النشاط السابق' : 'Earlier activity'}</Text>
        <Ionicons name={showEarlier ? 'chevron-up' : 'chevron-down'} size={18} color={theme.muted} />
      </TouchableOpacity>
      {showEarlier ? (
        <View style={styles.earlierContent}>
          <LearningCard style={styles.legacySummary}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'النقاط القديمة' : 'Legacy XP'}</Text>
            <View style={[styles.legacyXpRow, isAr && styles.rowRtl]}>
              <Text style={[styles.metricValue, { color: theme.text }]}>{totalXP} XP</Text>
              <Text style={[styles.legacyMeta, { color: theme.muted }]}>{isAr ? `المستوى ${level}` : `Level ${level}`}</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: theme.surfaceSoft }]}>
              <View style={[styles.barFill, { width: `${Math.round(xpProgress * 100)}%`, backgroundColor: theme.gold }]} />
            </View>
          </LearningCard>
          <Text style={[styles.sectionTitle, { color: theme.muted }]}>{isAr ? 'إكمال الوحدات' : 'UNIT COMPLETION'}</Text>
          <LearningCard style={styles.legacySummary}>
            {unitProgress.map(unit => (
              <View key={unit.id} style={styles.unitRow}>
                <Text style={[styles.skillName, { color: theme.text }, isAr && styles.rtl]}>{unit.title}</Text>
                <Text style={[styles.legacyMeta, { color: theme.muted }]}>{unit.done}/{unit.total}</Text>
              </View>
            ))}
          </LearningCard>
          <Text style={[styles.sectionTitle, { color: theme.muted }]}>{isAr ? 'سجل النتائج القديم' : 'EARLIER SCORES'}</Text>
          {history.length ? history.slice(0, 8).map(entry => <ScoreRow key={entry.id} entry={entry} isAr={isAr} theme={theme} />) : (
            <Text style={[styles.legacyMeta, { color: theme.muted }]}>{isAr ? 'لا توجد نتائج قديمة.' : 'No earlier results.'}</Text>
          )}
          {history.length ? (
            <TurnlyButton variant="outline" label={isAr ? 'مسح سجل النتائج القديم' : 'Clear earlier score history'} onPress={clearLegacyHistory} style={styles.clearButton}>
              <Text style={{ color: theme.text }}>{isAr ? 'مسح سجل النتائج القديم' : 'Clear earlier score history'}</Text>
            </TurnlyButton>
          ) : null}
        </View>
      ) : null}
      <View style={{ height: 20 }} />
    </LearningScreen>
  );
}

function HistoryChart({ attempts, isAr, theme }: {
  attempts: ReturnType<typeof useLearning>['state']['attempts'];
  isAr: boolean;
  theme: ReturnType<typeof useAppTheme>['theme'];
}) {
  const days = useMemo(() => {
    const today = new Date();
    const result = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index, 12);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const items = attempts.filter(item => item.day === key && item.kind !== 'retry');
      const correct = items.filter(item => item.correct).length;
      return {
        key,
        label: date.toLocaleDateString(isAr ? 'ar-JO-u-nu-latn' : 'en-US', { weekday: 'narrow' }),
        count: items.length,
        score: items.length ? Math.round(correct / items.length * 100) : 0,
      };
    });
    return result; // the app-wide RTL direction mirrors the row for Arabic
  }, [attempts, isAr]);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={isAr ? 'مخطط دقة التدريب لآخر سبعة أيام' : 'Practice accuracy chart for the last seven days'}
      style={[styles.chartRow, isAr && styles.rowRtl]}
    >
      {days.map(day => (
        <View key={day.key} style={styles.chartColumn}>
          <Text style={[styles.chartValue, { color: day.count ? theme.accent : theme.muted }]}>
            {day.count ? `${day.score}%` : '—'}
          </Text>
          <View style={[styles.chartTrack, { backgroundColor: theme.surfaceSoft }]}>
            {day.count ? <View style={[styles.chartFill, { height: `${day.score}%`, backgroundColor: theme.gold }]} /> : null}
          </View>
          <Text style={[styles.chartCount, { color: theme.muted }]}>{day.count || ''}</Text>
          <Text style={[styles.chartDay, { color: theme.text }]}>{day.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { height: 220, borderRadius: 22, opacity: 0.55 },
  summaryCard: { gap: 14 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  scoreMark: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  scoreBlock: { flex: 1, gap: 3 },
  eyebrow: { fontSize: 11, letterSpacing: 0.5 },
  scoreLine: { flexDirection: 'row', alignItems: 'baseline', gap: 9, flexWrap: 'wrap' },
  bigScore: { fontSize: 31, fontFamily: 'Amiri_700Bold' },
  coverage: { fontSize: 13 },
  explainer: { fontSize: 13, lineHeight: 21 },
  improvement: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', gap: 5, alignItems: 'center' },
  metricRow: { flexDirection: 'row', gap: 10 },
  metricCard: { flex: 1, minHeight: 114, justifyContent: 'center', alignItems: 'flex-start', gap: 4, padding: 14 },
  metricValue: { fontSize: 24, fontFamily: 'Amiri_700Bold' },
  metricLabel: { fontSize: 12 },
  weekCard: { gap: 12 },
  historyCard: { gap: 12 },
  chartRow: { height: 134, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8, paddingTop: 5 },
  chartColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  chartValue: { fontSize: 10, minHeight: 14, fontVariant: ['tabular-nums'] },
  chartTrack: { flex: 1, width: 18, maxHeight: 84, borderRadius: 99, overflow: 'hidden', justifyContent: 'flex-end' },
  chartFill: { width: '100%', borderRadius: 99, minHeight: 3 },
  chartCount: { fontSize: 10, height: 12, fontVariant: ['tabular-nums'] },
  chartDay: { fontSize: 11, textAlign: 'center' },
  chartCaption: { fontSize: 12, lineHeight: 18 },
  weekHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontFamily: 'Amiri_700Bold' },
  weekMeta: { fontSize: 12 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  sectionMeta: { fontSize: 12 },
  masteryCard: { paddingVertical: 4, gap: 0 },
  masteryRow: { paddingVertical: 13, gap: 8 },
  masteryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  skillName: { flex: 1, fontSize: 14, fontFamily: 'Amiri_700Bold' },
  skillScore: { fontSize: 13, fontFamily: 'Amiri_700Bold' },
  bar: { height: 6, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99 },
  earlierToggle: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  earlierTitle: { fontSize: 15, fontFamily: 'Amiri_700Bold' },
  earlierContent: { gap: 10 },
  legacySummary: { gap: 10 },
  legacyXpRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 },
  legacyRow: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowRtl: {},
  legacyTitle: { fontSize: 14, fontFamily: 'Amiri_700Bold' },
  legacyMeta: { fontSize: 12, fontFamily: 'Amiri_400Regular' },
  legacyScore: { fontSize: 14, fontFamily: 'Amiri_700Bold' },
  clearButton: { marginTop: 2 },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
