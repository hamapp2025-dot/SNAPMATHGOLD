import React, { useRef, useEffect, useMemo } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { TurnlySkeleton } from '../../src/components/TurnlyUI';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { getExamBlueprint } from '../../src/data/exams';
import { SEMESTER_1_UNITS, SEMESTER_2_UNITS } from '../../src/data/grade12';
import PremiumAccessScreen from '../../components/PremiumAccessScreen';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { withAlpha } from '../../src/theme/colorUtils';
import { useT } from '../../src/config/LanguageContext';
import LanguageToggle from '../../src/components/LanguageToggle';
import { useScoreHistory } from '../../src/hooks/useScoreHistory';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import { canAccessFeature } from '../../src/subscriptions/subscriptionAccess';
import { buildCompletedLessonIdSet, countCompletedLessonsInUnit } from '../../src/utils/lessonProgress';

function SkeletonBlock({ style }: { style?: any }) {
  return <TurnlySkeleton style={style} />;
}

function UnitCard({
  unit,
  isAr,
  index,
  progress,
  onPress,
}: {
  unit: (typeof SEMESTER_1_UNITS)[number];
  isAr: boolean;
  index: number;
  progress: number;
  onPress: () => void;
}) {
  const { t } = useT();
  const { theme } = useAppTheme();
  const scaleAnim = useRef(new Animated.Value(0.94)).current;
  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      delay: index * 55,
      friction: 7,
    }).start();
  }, []);

  const num = unit.titleEn.match(/^Unit (\d+)/)?.[1] ?? `${index + 1}`;
  const topicEn = unit.titleEn.replace(/^Unit \d+ · /, '');
  const topicAr = unit.titleAr.replace(/^الوحدة \d+ · /, '');
  const icon = (unit.icon as keyof typeof Ionicons.glyphMap) ?? 'book-outline';
  const isStarted = progress > 0;
  const isLocked = false;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={onPress}
        style={[
          s.unitCard,
          { backgroundColor: theme.surface, borderColor: theme.cardBorder },
          isLocked && s.unitCardLocked,
        ]}>
        {isStarted && (
          <LinearGradient
            colors={[`${theme.accent}22`, 'transparent']}
            style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
          />
        )}
        <View style={[s.unitCardInner, isAr && { flexDirection: 'row-reverse' }]}>
          {/* Icon bubble */}
          <View
            style={[
              s.iconBubble,
              {
                backgroundColor: isLocked ? theme.surfaceSoft : withAlpha(theme.gold, 0.16),
                borderColor: isLocked ? theme.border : withAlpha(theme.accent, 0.34),
              },
            ]}>
            <Ionicons name={isLocked ? 'lock-closed-outline' : icon} size={22} color={isLocked ? theme.muted : theme.accent} />
          </View>

          <View style={{ flex: 1 }}>
            <View style={[s.unitMeta, isAr && { flexDirection: 'row-reverse' }]}>
              <Text style={[s.unitNum, { color: theme.accent }]}>{isAr ? `الوحدة ${num}` : `Unit ${num}`}</Text>
              <Text style={[s.lessonCount, { color: theme.muted }]}>
                {unit.lessons.length} {isAr ? 'درس' : 'lessons'}
              </Text>
            </View>
            <Text style={[s.unitTopic, { color: theme.text }, isAr && { textAlign: 'right' }]} numberOfLines={2}>
              {isAr ? topicAr : topicEn}
            </Text>

            {/* Progress bar */}
            <View style={[s.progressTrack, { backgroundColor: theme.surfaceSoft }]}>
              <View style={[s.progressFill, { width: `${progress}%` as any, backgroundColor: isStarted ? theme.accent : 'transparent' }]} />
            </View>
            <Text style={[s.progressLabel, { color: theme.muted }, isAr && { textAlign: 'right' }]}>
              {isStarted
                ? t('curriculumPercentComplete', { progress })
                : isLocked
                ? t('curriculumLocked')
                : t('curriculumNotStarted')}
            </Text>
          </View>

          {/* Status indicator */}
          <View style={s.statusCol}>
            {isStarted ? (
              <View style={[s.startedBadge, { backgroundColor: theme.gold }]}>
                <Ionicons name="play" size={11} color={theme.primaryInk} />
              </View>
            ) : isLocked ? (
              <Ionicons name="chevron-forward" size={16} color={theme.muted} />
            ) : (
              <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={16} color={theme.muted} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function CurriculumScreen() {
  // Free users can browse the full curriculum; premium is enforced when opening
  // a locked unit's chapter/lesson (Unit 1 is free).
  return <CurriculumContent />;
}

function CurriculumContent() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { t, isAr } = useT();
  const { lessonHistory, isLoading } = useScoreHistory();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  // Compute real progress per unit from lesson history
  const unitProgress = useMemo(() => {
    const progressMap: Record<string, number> = {};
    const allUnits = [...SEMESTER_1_UNITS, ...SEMESTER_2_UNITS];
    const completedLessonIds = buildCompletedLessonIdSet(lessonHistory);
    for (const unit of allUnits) {
      const completedCount = countCompletedLessonsInUnit(completedLessonIds, unit);
      const pct = unit.lessons.length > 0 ? Math.round((completedCount / unit.lessons.length) * 100) : 0;
      progressMap[unit.id] = pct;
    }
    return progressMap;
  }, [lessonHistory]);

  const totalLessons = [...SEMESTER_1_UNITS, ...SEMESTER_2_UNITS].reduce((acc, u) => acc + u.lessons.length, 0);
  const totalUnits = SEMESTER_1_UNITS.length + SEMESTER_2_UNITS.length;
  const overallProgress = Math.round(
    Object.values(unitProgress).reduce((a, b) => a + b, 0) / totalUnits
  );

  const sem1Progress = Math.round(
    SEMESTER_1_UNITS.reduce((s, u) => s + (unitProgress[u.id] ?? 0), 0) / SEMESTER_1_UNITS.length
  );
  const sem2Progress = Math.round(
    SEMESTER_2_UNITS.reduce((s, u) => s + (unitProgress[u.id] ?? 0), 0) / SEMESTER_2_UNITS.length
  );
  const semester1Drill = getExamBlueprint('wb1-drill');
  const semester2Drill = getExamBlueprint('wb2-drill');
  const mixedSimulator = getExamBlueprint('tawjihi-full');
  if (isLoading) {
    return (
      <View style={[s.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={[s.header, isAr && s.rowRtl]}>
            <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
              <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.text} />
            </TouchableOpacity>
            <Text variant="heading" style={[s.headerTitle, { color: theme.text }]}>{t('curriculumTitle')}</Text>
            <LanguageToggle />
          </View>

          <View style={[s.courseOverview, { backgroundColor: theme.surface, borderColor: theme.cardBorder }]}>
            <SkeletonBlock style={{ height: 18, width: '54%', marginBottom: 9 }} />
            <SkeletonBlock style={{ height: 13, width: '38%', marginBottom: 18 }} />
            <SkeletonBlock style={{ height: 4, width: '100%' }} />
          </View>
          <SkeletonBlock style={{ height: 20, width: '70%', marginBottom: 12 }} />

          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[s.unitCard, { borderColor: theme.border, backgroundColor: theme.surface }]}>
              <View style={s.unitCardInner}>
                <SkeletonBlock style={{ width: 48, height: 48, borderRadius: 24 }} />
                <View style={{ flex: 1 }}>
                  <SkeletonBlock style={{ height: 12, width: '45%', marginBottom: 6 }} />
                  <SkeletonBlock style={{ height: 18, width: '80%', marginBottom: 8 }} />
                  <SkeletonBlock style={{ height: 4, width: '100%', marginBottom: 6 }} />
                  <SkeletonBlock style={{ height: 11, width: '40%' }} />
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={[s.header, isAr && s.rowRtl]}>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
            <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.text} />
          </TouchableOpacity>
          <Text variant="heading" style={[s.headerTitle, { color: theme.text }]}>
            {t('curriculumTitle')}
          </Text>
          <LanguageToggle />
        </View>

        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={[s.courseOverview, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[s.courseTitleRow, isAr && s.rowRtl]}>
              <View style={[s.courseIcon, { backgroundColor: theme.accentSurface, borderColor: theme.glassBorder }]}>
                <Ionicons name="school-outline" size={21} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="heading" style={[s.courseTitle, { color: theme.text }]}>{t('curriculumGrade12Math')}</Text>
                <Text style={[s.courseMeta, { color: theme.muted }]}>
                  {t('curriculumOverviewSummary', { units: totalUnits, lessons: totalLessons })}
                </Text>
              </View>
            </View>
            <View style={[s.courseProgressRow, isAr && s.rowRtl]}>
              <Text style={[s.courseProgressLabel, { color: theme.muted }]}>{t('curriculumOverallProgress')}</Text>
              <Text style={[s.courseProgressValue, { color: theme.accent }]}>{overallProgress}%</Text>
            </View>
            <View style={[s.courseProgressTrack, { backgroundColor: theme.surfaceSoft }]}>
              <View style={[s.progressFill, { width: `${overallProgress}%` as any, backgroundColor: theme.gold }]} />
            </View>
          </View>
        </Animated.View>

        {/* Semester 1 */}
        <View style={[s.semesterHeader, isAr && s.rowRtl]}>
          <LinearGradient colors={theme.primaryGradient} style={s.semBadge}>
            <Text style={[s.semBadgeText, { color: theme.primaryInk }]}>{isAr ? 'الفصل الأول' : 'Semester 1'}</Text>
          </LinearGradient>
          <View style={[s.semProgress, { backgroundColor: theme.surfaceSoft }]}>
              <View style={[s.semProgressFill, { width: `${sem1Progress}%` as any, backgroundColor: theme.gold }]} />
          </View>
          <Text style={[s.semPct, { color: sem1Progress > 0 ? theme.accent : theme.muted }]}>{sem1Progress}%</Text>
        </View>

        {SEMESTER_1_UNITS.map((unit, i) => (
          <UnitCard
            key={unit.id}
            unit={unit}
            isAr={isAr}
            index={i}
            progress={unitProgress[unit.id] ?? 0}
            onPress={() => router.push({ pathname: '/chapter', params: { unitId: unit.id } })}
          />
        ))}

        {/* Semester 2 */}
        <View style={[s.semesterHeader, s.semesterHeader2, isAr && s.rowRtl]}>
          <LinearGradient colors={theme.primaryGradient} style={s.semBadge}>
            <Text style={[s.semBadgeText, { color: theme.primaryInk }]}>{isAr ? 'الفصل الثاني' : 'Semester 2'}</Text>
          </LinearGradient>
          <View style={[s.semProgress, { backgroundColor: theme.surfaceSoft }]}>
              <View style={[s.semProgressFill, { width: `${sem2Progress}%` as any, backgroundColor: theme.gold }]} />
          </View>
          <Text style={[s.semPct, { color: sem2Progress > 0 ? theme.accent : theme.muted }]}>{sem2Progress}%</Text>
        </View>

        {SEMESTER_2_UNITS.map((unit, i) => (
          <UnitCard
            key={unit.id}
            unit={unit}
            isAr={isAr}
            index={SEMESTER_1_UNITS.length + i}
            progress={unitProgress[unit.id] ?? 0}
            onPress={() => router.push({ pathname: '/chapter', params: { unitId: unit.id } })}
          />
        ))}

        {/* Live resources */}
        <View style={[s.lockedSection, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[s.lockedHeader, isAr && s.rowRtl]}>
            <View style={[s.lockIconCircle, { backgroundColor: withAlpha(theme.accent, 0.12) }]}>
              <Ionicons name="library-outline" size={18} color={theme.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.lockedTitle, { color: theme.text }, isAr && { textAlign: 'right' }]}>
                {t('curriculumResourcesTitle')}
              </Text>
              <Text style={[s.lockedSub, { color: theme.muted }, isAr && { textAlign: 'right' }]}>
                {t('curriculumResourcesSub')}
              </Text>
            </View>
          </View>
          {[
            {
              key: 'textbook',
              icon: 'document-text-outline' as const,
              title: t('curriculumTextbook'),
              subtitle: t('curriculumTextbookSub'),
              onPress: () => router.push('/textbook'),
            },
            {
              key: semester1Drill.id,
              icon: 'flash-outline' as const,
              title: isAr ? semester1Drill.titleAr : semester1Drill.titleEn,
              subtitle: isAr
                ? `${semester1Drill.questions} سؤال · ${semester1Drill.minutes} دقيقة`
                : `${semester1Drill.questions} questions · ${semester1Drill.minutes} min`,
              onPress: () => router.push({ pathname: '/exam', params: { examId: semester1Drill.id } }),
            },
            {
              key: semester2Drill.id,
              icon: 'flash-outline' as const,
              title: isAr ? semester2Drill.titleAr : semester2Drill.titleEn,
              subtitle: isAr
                ? `${semester2Drill.questions} سؤال · ${semester2Drill.minutes} دقيقة`
                : `${semester2Drill.questions} questions · ${semester2Drill.minutes} min`,
              onPress: () => router.push({ pathname: '/exam', params: { examId: semester2Drill.id } }),
            },
            {
              key: mixedSimulator.id,
              icon: 'school-outline' as const,
              title: isAr ? mixedSimulator.titleAr : mixedSimulator.titleEn,
              subtitle: isAr
                ? `${mixedSimulator.questions} سؤال حقيقي من بنك الأسئلة الحالي`
                : `${mixedSimulator.questions} live-bank questions available now`,
              onPress: () => router.push({ pathname: '/exam', params: { examId: mixedSimulator.id } }),
            },
          ].map((item) => (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.85}
              onPress={item.onPress}
              style={[s.lockedRow, { borderColor: theme.border }, isAr && s.rowRtl]}>
              <Ionicons name={item.icon} size={16} color={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[s.lockedRowText, { color: theme.text }, isAr && { textAlign: 'right' }]}>{item.title}</Text>
                <Text style={[s.lockedSub, { color: theme.muted }, isAr && { textAlign: 'right' }]}>{item.subtitle}</Text>
              </View>
              <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={16} color={theme.muted} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, direction: 'ltr' },
  scroll: { paddingHorizontal: 18, paddingTop: 56, paddingBottom: 132 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  rowRtl: { flexDirection: 'row-reverse' },
  headerTitle: { fontSize: 20, fontWeight: '700', fontFamily: 'Amiri_700Bold' },

  courseOverview: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 22 },
  courseTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  courseIcon: { width: 44, height: 44, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  courseTitle: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  courseMeta: { fontSize: 13, marginTop: 2, fontFamily: 'Amiri_400Regular' },
  courseProgressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  courseProgressLabel: { fontSize: 12, fontFamily: 'Amiri_400Regular' },
  courseProgressValue: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  courseProgressTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },

  // Semester header
  semesterHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  semesterHeader2: { marginTop: 18 },
  semBadge: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  semBadgeText: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  semProgress: { flex: 1, height: 3, borderRadius: 2, overflow: 'hidden' },
  semProgressFill: { height: '100%', borderRadius: 3 },
  semPct: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold' },

  // Unit card
  unitCard: { borderRadius: 26, borderWidth: 1, borderColor: '#1B2438', backgroundColor: '#0D1424', marginBottom: 10, overflow: 'hidden' },
  unitCardLocked: { opacity: 0.65 },
  unitCardInner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  iconBubble: { width: 62, height: 62, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  unitMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  unitNum: { fontSize: 11, fontWeight: '700', fontFamily: 'Amiri_700Bold', letterSpacing: 0.3 },
  lessonCount: { fontSize: 11, fontFamily: 'Amiri_400Regular' },
  unitTopic: { fontSize: 14, fontWeight: '700', fontFamily: 'Amiri_700Bold', lineHeight: 22, marginBottom: 8 },
  progressTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 2, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressLabel: { fontSize: 11, fontFamily: 'Amiri_400Regular' },
  statusCol: { flexShrink: 0 },
  startedBadge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  // Locked section
  lockedSection: { borderRadius: 20, borderWidth: 1, padding: 16, marginTop: 12 },
  lockedHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  lockIconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1C2140', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  lockedTitle: { fontSize: 15, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  lockedSub: { fontSize: 12, marginTop: 2, fontFamily: 'Amiri_400Regular' },
  lockedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
  lockedRowText: { fontSize: 14, fontFamily: 'Amiri_400Regular' },
  textRtl: { textAlign: 'right' },
});
