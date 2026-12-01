import React, { useCallback, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { useT } from '../../src/config/LanguageContext';
import { TurnlyText } from '../../src/components/TurnlyText';
import { TurnlyButton, TurnlySkeleton } from '../../src/components/TurnlyUI';
import { ALL_UNITS } from '../../src/data/grade12';
import { useScoreHistory } from '../../src/hooks/useScoreHistory';
import { buildCompletedLessonIdSet, isLessonCompleted } from '../../src/utils/lessonProgress';
import { useLearning } from '../../src/learning/useLearning';
import { CLIP_BY_ID } from '../../src/learning/catalog';
import LanguageToggle from '../../src/components/LanguageToggle';
import { DailyGoalRing } from '../../src/learning/DailyGoalRing';
import { LearningCard, LearningNotice, LearningPrimaryAction } from '../../src/learning/LearningUI';
import { useXP } from '../../src/hooks/useXP';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import TeacherAvatar from '../../src/media/TeacherAvatar';
import TeacherVideoPanel from '../../src/media/TeacherVideoPanel';
import { withAlpha } from '../../src/theme/colorUtils';

export default function ForYouScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const insets = useSafeAreaInsets();
  const learning = useLearning();
  const { lessonHistory } = useScoreHistory();
  const { totalXP } = useXP();
  const { currentTier } = useSubscription();
  const [dailyGoal, setDailyGoal] = useState('20');
  const [studentName, setStudentName] = useState('');
  const completed = useMemo(() => buildCompletedLessonIdSet(lessonHistory), [lessonHistory]);
  const unitRailRef = useRef<ScrollView>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    AsyncStorage.multiGet(['@snapmath_goal', '@snapmath_name']).then(([goalEntry, nameEntry]) => {
      if (!active) return;
      if (/^(10|20|30|60)$/.test(goalEntry[1] ?? '')) setDailyGoal(goalEntry[1]!);
      setStudentName(nameEntry[1]?.trim() ?? '');
    }).catch(() => {});
    return () => { active = false; };
  }, []));

  const placementComplete = !!learning.state.placement?.completedAt;
  const clip = learning.plan ? CLIP_BY_ID.get(learning.plan.clipId) : null;
  const clipTitle = clip ? (isAr ? clip.titleAr : clip.titleEn) : '';
  const completedSteps = learning.progress?.completedSteps ?? 0;
  const currentPlanStep = Math.min(completedSteps, 2);
  const weekDays = useMemo(() => {
    const today = new Date(`${learning.today}T12:00:00`);
    const firstDay = new Date(today);
    firstDay.setDate(today.getDate() - today.getDay());
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(firstDay);
      date.setDate(firstDay.getDate() + index);
      return {
        key: date.toISOString().slice(0, 10),
        date: date.getDate(),
        label: (isAr ? ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'])[index],
      };
    });
  }, [learning.today, isAr]);

  if (learning.loading) {
    return (
      <View style={[styles.root, { backgroundColor: theme.bg }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 14) + 14, paddingBottom: insets.bottom + 126 }]}>
          <TurnlySkeleton style={{ height: 64, width: '82%', borderRadius: 20 }} />
          <TurnlySkeleton style={{ height: 270, borderRadius: 30 }} />
          <TurnlySkeleton style={{ height: 225, borderRadius: 24 }} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 14) + 14, paddingBottom: insets.bottom + 148 }]}
      >
        <View style={[styles.greeting, isAr && styles.rtl]}>
          <View style={{ flex: 1 }}>
            <TurnlyText variant="kicker" style={[styles.kicker, { color: theme.muted }]}>{isAr ? 'سناب ماث أكاديمي' : 'SNAPMATH ACADEMY'}</TurnlyText>
            <TurnlyText variant="heading" numberOfLines={1} style={[styles.greetingTitle, { color: theme.text }]}>
              {isAr
                ? `مرحباً${studentName ? `، ${studentName}` : ''}`
                : `Hello${studentName ? `, ${studentName}` : ''}`}
            </TurnlyText>
          </View>
          <View style={[styles.headerActions, isAr && styles.rtl]}>
            <LanguageToggle />
            <TurnlyButton
              testID="home-journey"
              variant="glass"
              small
              style={{ width: 44, height: 44, paddingHorizontal: 0 }}
              label={isAr ? 'مسارك' : 'Your journey'}
              onPress={() => router.push('/your-journey')}
            >
              <Ionicons name="git-branch-outline" size={18} color={theme.accent} />
            </TurnlyButton>
            <TurnlyButton
              testID="home-curriculum"
              variant="glass"
              small
              style={{ width: 44, height: 44, paddingHorizontal: 0 }}
              label={isAr ? 'فتح المنهج' : 'Open curriculum'}
              onPress={() => router.push('/(tabs)/curriculum')}
            >
              <Ionicons name="grid-outline" size={19} color={theme.accent} />
            </TurnlyButton>
          </View>
        </View>

        <View testID="home-week-strip" style={[styles.weekStrip, isAr && styles.rtl]}>
          {weekDays.map(day => {
            const isToday = day.key === learning.today;
            return (
              <View
                key={day.key}
                style={[
                  styles.weekDay,
                  { backgroundColor: isToday ? withAlpha(theme.accent, 0.18) : theme.surface, borderColor: isToday ? theme.accent : theme.border },
                ]}
              >
                <TurnlyText style={[styles.weekLabel, { color: isToday ? theme.accent : theme.muted }]}>{day.label}</TurnlyText>
                <TurnlyText variant="number" style={[styles.weekDate, { color: isToday ? theme.text : theme.muted }]}>{day.date}</TurnlyText>
                {isToday ? <View style={[styles.todayDot, { backgroundColor: theme.accent }]} /> : <View style={styles.todayDot} />}
              </View>
            );
          })}
        </View>

        <LearningCard style={[styles.goalSummary, isAr && styles.rtl]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <DailyGoalRing
              value={((learning.progress?.completedSteps ?? 0) / 3) * 100}
              goalLabel={isAr ? 'مسار اليوم' : 'Today’s path'}
              progressLabel={isAr
                ? `${learning.progress?.completedSteps ?? 0} من 3 خطوات · هدف ${dailyGoal} دقيقة`
                : `${learning.progress?.completedSteps ?? 0} of 3 steps · ${dailyGoal}-min goal`}
              theme={theme}
              isAr={isAr}
            />
          </View>
          <View style={styles.statColumn}>
            <View style={[styles.streakSummary, { borderColor: theme.border, backgroundColor: theme.surfaceSoft }, isAr && styles.rtl]}>
              <Ionicons name="flame" size={16} color={theme.gold} />
              <TurnlyText variant="number" style={[styles.streakNumber, { color: theme.text }]}>{learning.summary.streak}</TurnlyText>
              <TurnlyText style={[styles.streakLabel, { color: theme.muted }]}>{isAr ? 'أيام' : 'days'}</TurnlyText>
            </View>
            <View style={[styles.streakSummary, { borderColor: theme.border, backgroundColor: theme.surfaceSoft }, isAr && styles.rtl]}>
              <Ionicons name="star" size={15} color={theme.gold} />
              <TurnlyText variant="number" style={[styles.streakNumber, { color: theme.text }]}>{totalXP}</TurnlyText>
              <TurnlyText style={[styles.streakLabel, { color: theme.muted }]}>{isAr ? 'نجوم' : 'stars'}</TurnlyText>
            </View>
          </View>
        </LearningCard>

        <LearningCard style={[styles.coachCard, isAr && styles.rtl]}>
          <TeacherAvatar size={48} />
          <View style={{ flex: 1 }}>
            <TurnlyText style={[styles.coachGreeting, { color: theme.text }, isAr && { textAlign: 'right' }]}>
              {isAr ? `أهلاً ${studentName || 'بك'}!` : `Hey ${studentName || 'there'}!`}
            </TurnlyText>
            <TurnlyText style={[styles.coachMessage, { color: theme.muted }, isAr && { textAlign: 'right' }]}>
              {isAr
                ? 'اخترت لك الأنشطة التالية اليوم. ابدأ بخطوة قصيرة، ثم تابع بالتمرين والمراجعة.'
                : 'Below are the activities I’ve picked out for you today. Start with one short lesson, then practice and review.'}
            </TurnlyText>
          </View>
        </LearningCard>
        <TeacherVideoPanel clipId="todayPlan" isAr={isAr} compact />

        {learning.error ? (
          <LearningCard>
            <LearningNotice tone="danger">{isAr ? 'تعذر تحميل تقدمك المحفوظ. أعد المحاولة.' : 'Your saved learning progress could not be loaded. Try again.'}</LearningNotice>
            <TurnlyButton variant="outline" label={isAr ? 'إعادة المحاولة' : 'Retry'} onPress={learning.retryLoad}>
              <TurnlyText style={{ color: theme.text }}>{isAr ? 'إعادة المحاولة' : 'Retry'}</TurnlyText>
            </TurnlyButton>
          </LearningCard>
        ) : (
          <View testID="home-today-plan" style={styles.todayPlan}>
            <View style={[styles.todayPlanHeading, isAr && styles.rtl]}>
              <View style={{ flex: 1 }}>
                <TurnlyText variant="kicker" style={[styles.kicker, { color: theme.accent }]}>
                  {isAr ? 'خطة اليوم' : 'TODAY’S PLAN'}
                </TurnlyText>
                <TurnlyText variant="heading" style={[styles.sectionTitle, { color: theme.text }]}>
                  {placementComplete
                    ? (isAr ? '١٠–١٥ دقيقة مركزة' : 'A focused 10–15 minutes')
                    : (isAr ? 'خطوتك الأولى' : 'Your first step')}
                </TurnlyText>
              </View>
              <TurnlyText variant="number" style={[styles.planDuration, { color: theme.accent }]}>
                {placementComplete ? '10–15 min' : '10 Q'}
              </TurnlyText>
            </View>
            {!placementComplete ? (
              <LearningCard>
                <LearningNotice>{isAr ? 'أكمل تقييم تحديد المستوى لفتح خطتك اليومية.' : 'Finish the placement check to unlock your daily plan.'}</LearningNotice>
                <LearningPrimaryAction
                  label={learning.state.placement ? (isAr ? 'أكمل التقييم' : 'Continue assessment') : (isAr ? 'ابدأ التقييم' : 'Start assessment')}
                  icon={isAr ? 'arrow-back' : 'arrow-forward'}
                  onPress={() => router.push('/placement')}
                />
              </LearningCard>
            ) : (
              <View style={styles.timeline}>
                {[
                  { key: 'lesson', icon: 'play-circle-outline' as const, title: isAr ? 'درس قصير' : 'Short lesson', detail: clipTitle || (isAr ? 'فكرة واحدة يشرحها المعلم' : 'One concept with your teacher') },
                  { key: 'practice', icon: 'pencil-outline' as const, title: isAr ? 'تدريب موجّه' : 'Guided practice', detail: isAr ? 'أسئلة قصيرة وتغذية راجعة' : 'Quick questions with feedback' },
                  { key: 'review', icon: 'refresh-outline' as const, title: isAr ? 'مراجعة' : 'Review', detail: learning.plan?.reviewIds.length
                    ? (isAr ? 'راجع الأسئلة المستحقة' : 'Revisit questions due today')
                    : (isAr ? 'ثبّت الفكرة الأخيرة' : 'Lock in today’s idea') },
                ].map((task, index) => {
                  const done = index < completedSteps;
                  const active = index === currentPlanStep && !learning.progress?.complete;
                  return (
                    <View key={task.key} style={styles.timelineRow}>
                      <View style={styles.timelineRail}>
                        <View style={[styles.timelineNode, { backgroundColor: done ? theme.success : active ? theme.accent : theme.surface, borderColor: done ? theme.success : active ? theme.accent : theme.border }]}>
                          <Ionicons name={done ? 'checkmark' : task.icon} size={16} color={done || active ? theme.primaryInk : theme.muted} />
                        </View>
                        {index < 2 ? <View style={[styles.timelineLine, { backgroundColor: theme.border }]} /> : null}
                      </View>
                      <Pressable
                        testID={`home-plan-${task.key}`}
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: '/daily-plan', params: { day: learning.today } })}
                        style={[styles.taskCard, { backgroundColor: active ? theme.surface : theme.surfaceSoft, borderColor: active ? theme.accent : theme.border }]}
                      >
                        {active ? (
                          <LinearGradient
                            colors={[withAlpha(theme.accent, 0.14), withAlpha(theme.primary, 0.04)]}
                            style={StyleSheet.absoluteFillObject}
                          />
                        ) : null}
                        <View style={[styles.taskCardCopy, isAr && styles.rtl]}>
                          <View style={{ flex: 1 }}>
                            <TurnlyText style={[styles.taskTitle, { color: theme.text }]}>{task.title}</TurnlyText>
                            <TurnlyText style={[styles.taskDetail, { color: theme.muted }]} numberOfLines={2}>{task.detail}</TurnlyText>
                          </View>
                          {active ? (
                            <View style={[styles.continuePill, { backgroundColor: theme.accent }]}>
                              <TurnlyText style={[styles.continueLabel, { color: theme.primaryInk }]}>{isAr ? 'تابع' : 'Continue'}</TurnlyText>
                              <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={14} color={theme.primaryInk} />
                            </View>
                          ) : (
                            <TurnlyText style={[styles.taskStatus, { color: done ? theme.success : theme.muted }]}>
                              {done ? (isAr ? 'مكتمل' : 'Done') : (isAr ? 'التالي' : 'Up next')}
                            </TurnlyText>
                          )}
                        </View>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
            {currentTier === 'free' ? (
              <Pressable
                testID="home-premium-banner"
                accessibilityRole="button"
                onPress={() => router.push('/subscription')}
                style={[styles.subscriptionBanner, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.3) }, isAr && styles.rtl]}
              >
                <Ionicons name="sparkles-outline" size={18} color={theme.accent} />
                <TurnlyText style={[styles.subscriptionCopy, { color: theme.text }]}>
                  {isAr ? 'افتح كل الدروس مع Premium' : 'Unlock every lesson with Premium'}
                </TurnlyText>
                <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={18} color={theme.accent} />
              </Pressable>
            ) : null}
            {learning.progress?.complete ? (
              <LearningPrimaryAction
                label={isAr ? 'راجع خطة اليوم' : 'Review today’s plan'}
                icon={isAr ? 'arrow-back' : 'arrow-forward'}
                onPress={() => router.push({ pathname: '/daily-plan', params: { day: learning.today } })}
              />
            ) : null}
            <TurnlyButton
              testID="home-open-journey"
              variant="ghost"
              small
              label={isAr ? 'افتح رحلتك' : 'Open your journey'}
              onPress={() => router.push('/your-journey')}
            >
              <TurnlyText style={{ color: theme.accent, fontSize: 14, fontWeight: '700' }}>
                {isAr ? 'استكشف مسارك الكامل' : 'Explore your full learning path'}
              </TurnlyText>
            </TurnlyButton>
          </View>
        )}

        <View style={[styles.sectionHeading, isAr && styles.rtl]}>
          <View style={{ flex: 1 }}>
            <TurnlyText variant="heading" style={[styles.sectionTitle, { color: theme.text }]}>
              {isAr ? 'مسارك القادم' : 'Your learning path'}
            </TurnlyText>
            <TurnlyText style={[styles.sectionSub, { color: theme.muted }]}>
              {isAr ? 'دروس المنهج حسب الترتيب' : 'Upcoming lessons, in curriculum order'}
            </TurnlyText>
          </View>
          <TurnlyButton variant="ghost" small label={isAr ? 'المنهج' : 'Curriculum'} onPress={() => router.push('/(tabs)/curriculum')}>
            <TurnlyText style={{ color: theme.accent, fontSize: 13 }}>{isAr ? 'المنهج' : 'Curriculum'}</TurnlyText>
          </TurnlyButton>
        </View>

        <LearningCard style={styles.pathCard}>
          {getNextLessons(completed).map(({ unit, lesson }, index) => {
            const isCurrent = clip?.lessonId === lesson.id;
            return (
              <TurnlyButton
                key={lesson.id}
                testID={`home-path-lesson-${lesson.id}`}
                variant="ghost"
                label={isAr ? `ابدأ ${lesson.titleAr}` : `Start ${lesson.titleEn}`}
                onPress={() => router.push({ pathname: '/lesson-player', params: { unitId: unit.id, lessonId: lesson.id } })}
                style={[styles.pathLesson, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}
              >
                <View style={[styles.pathNode, { backgroundColor: isCurrent ? theme.accent : theme.surfaceSoft, borderColor: isCurrent ? theme.accent : theme.border }]}>
                  <Ionicons name={isCurrent ? 'play' : 'ellipse-outline'} size={14} color={isCurrent ? theme.primaryInk : theme.muted} />
                </View>
                <View style={[styles.pathLessonCopy, isAr && styles.alignEnd]}>
                  <TurnlyText style={[styles.pathUnit, { color: theme.muted }, isAr && { textAlign: 'right' }]} numberOfLines={1}>
                    {isAr ? unit.titleAr.replace(/^الوحدة\s+\d+\s*·\s*/, '') : unit.titleEn.replace(/^Unit\s+\d+\s*·\s*/, '')}
                  </TurnlyText>
                  <TurnlyText style={[styles.pathLessonTitle, { color: theme.text }, isAr && { textAlign: 'right' }]} numberOfLines={2}>
                    {isAr ? lesson.titleAr : lesson.titleEn}
                  </TurnlyText>
                </View>
                <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={18} color={theme.muted} />
              </TurnlyButton>
            );
          })}
        </LearningCard>

        <View style={[styles.sectionHeading, styles.unitsHeading, isAr && styles.rtl]}>
          <View style={{ flex: 1 }}>
            <TurnlyText variant="heading" style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'وحدات المنهج' : 'Your units'}</TurnlyText>
            <TurnlyText style={[styles.sectionSub, { color: theme.muted }]}>{isAr ? 'اختر موضوعك التالي بهدوء.' : 'Choose a topic when you’re ready.'}</TurnlyText>
          </View>
          <TurnlyButton variant="ghost" small label={isAr ? 'عرض الكل' : 'See all'} onPress={() => router.push('/(tabs)/curriculum')}>
            <TurnlyText style={{ color: theme.accent, fontSize: 13 }}>{isAr ? 'عرض الكل' : 'See all'}</TurnlyText>
          </TurnlyButton>
        </View>

        <View style={styles.railFrame}>
          <ScrollView
            key={isAr ? 'units-ar' : 'units-en'}
            ref={unitRailRef}
            horizontal
            onContentSizeChange={() => {
              if (isAr) unitRailRef.current?.scrollToEnd({ animated: false });
            }}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.unitRail, isAr && styles.rtl]}
          >
            {ALL_UNITS.map((unit, index) => {
              const completedCount = unit.lessons.filter((lesson) => isLessonCompleted(completed, lesson)).length;
              const pct = Math.round(completedCount / Math.max(unit.lessons.length, 1) * 100);
              const label = isAr ? unit.titleAr.replace(/^الوحدة\s+\d+\s*·\s*/, '') : unit.titleEn.replace(/^Unit\s+\d+\s*·\s*/, '');
              return (
                <UnitThumbnail
                  key={unit.id}
                  index={index}
                  title={label}
                  lessonCount={unit.lessons.length}
                  progress={pct}
                  isAr={isAr}
                  theme={theme}
                  onPress={() => router.push({ pathname: '/chapter', params: { unitId: unit.id } })}
                />
              );
            })}
          </ScrollView>
          <LinearGradient
            pointerEvents="none"
            colors={isAr ? ['transparent', theme.bg] : [theme.bg, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.railFade, isAr ? styles.railFadeStartRtl : styles.railFadeStartLtr]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={isAr ? [theme.bg, 'transparent'] : ['transparent', theme.bg]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.railFade, isAr ? styles.railFadeEndRtl : styles.railFadeEndLtr]}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function getNextLessons(completed: Set<string>) {
  const ordered = ALL_UNITS.flatMap(unit => unit.lessons.map(lesson => ({ unit, lesson })));
  const firstPending = ordered.findIndex(({ lesson }) => !isLessonCompleted(completed, lesson));
  const start = firstPending < 0 ? Math.max(0, ordered.length - 4) : firstPending;
  return ordered.slice(start, start + 4);
}

function UnitThumbnail({ index, title, lessonCount, progress, isAr, theme, onPress }: {
  index: number; title: string; lessonCount: number; progress: number; isAr: boolean; theme: ReturnType<typeof useAppTheme>['theme']; onPress: () => void;
}) {
  return (
    <TurnlyButton testID={`home-unit-${index}`} variant="ghost" label={isAr ? `فتح ${title}` : `Open ${title}`} onPress={onPress} style={styles.unitCard}>
      <View style={[styles.unitArt, { backgroundColor: UNIT_ART[index % UNIT_ART.length].background }]}>
        <UnitMathIllustration index={index} />
        <TurnlyText variant="number" style={styles.unitIndex}>{String(index + 1).padStart(2, '0')}</TurnlyText>
      </View>
      <View style={[styles.unitInfo, isAr && { alignItems: 'flex-end' }]}>
        <TurnlyText style={[styles.unitTitle, { color: theme.text }, isAr && { textAlign: 'right' }]} numberOfLines={2}>{title}</TurnlyText>
        <TurnlyText style={[styles.unitMeta, { color: theme.muted }]}>{lessonCount} {isAr ? 'دروس' : 'lessons'}</TurnlyText>
        <View style={styles.unitProgressTrack}>
          <View style={[styles.unitProgressFill, { width: `${progress}%`, backgroundColor: theme.gold }]} />
        </View>
      </View>
    </TurnlyButton>
  );
}

const UNIT_ART = [
  { background: '#17264B', formula: 'f(x)', accent: '#F0C45E', kind: 'curve' },
  { background: '#173A48', formula: 'sin θ', accent: '#70D0C3', kind: 'circle' },
  { background: '#352A4D', formula: 'dy/dx', accent: '#D3A9F1', kind: 'slope' },
  { background: '#493329', formula: 'a + bi', accent: '#F1A77B', kind: 'complex' },
  { background: '#213B37', formula: '∫ f(x) dx', accent: '#91D09C', kind: 'area' },
  { background: '#453B24', formula: 'u · v', accent: '#F2CF76', kind: 'vector' },
  { background: '#26364F', formula: 'σ²', accent: '#92BDE6', kind: 'bars' },
];

function UnitMathIllustration({ index }: { index: number }) {
  const art = UNIT_ART[index % UNIT_ART.length];
  if (art.kind === 'curve') {
    return (
      <View style={styles.mathArt}>
        <View style={[styles.axisX, { backgroundColor: `${art.accent}55` }]} />
        <View style={[styles.axisY, { backgroundColor: `${art.accent}55` }]} />
        <View style={[styles.curveLine, { borderColor: art.accent }]} />
        <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
      </View>
    );
  }
  if (art.kind === 'circle') {
    return (
      <View style={styles.mathArt}>
        <View style={[styles.unitCircle, { borderColor: art.accent }]} />
        <View style={[styles.circleDiameter, { backgroundColor: `${art.accent}77` }]} />
        <View style={[styles.circlePoint, { backgroundColor: art.accent }]} />
        <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
      </View>
    );
  }
  if (art.kind === 'slope') {
    return (
      <View style={styles.mathArt}>
        <View style={[styles.slopeAxes, { backgroundColor: `${art.accent}55` }]} />
        <View style={[styles.slopeLine, { backgroundColor: art.accent }]} />
        <View style={[styles.slopeTangent, { backgroundColor: `${art.accent}88` }]} />
        <View style={[styles.slopePoint, { backgroundColor: art.accent }]} />
        <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
      </View>
    );
  }
  if (art.kind === 'complex') {
    return (
      <View style={styles.mathArt}>
        <View style={[styles.complexAxisX, { backgroundColor: `${art.accent}70` }]} />
        <View style={[styles.complexAxisY, { backgroundColor: `${art.accent}70` }]} />
        <View style={[styles.complexVector, { backgroundColor: art.accent }]} />
        <View style={[styles.complexPoint, { backgroundColor: art.accent }]} />
        <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
      </View>
    );
  }
  if (art.kind === 'vector') {
    return (
      <View style={styles.mathArt}>
        <View style={[styles.vectorBase, { backgroundColor: `${art.accent}70` }]} />
        <View style={[styles.vectorA, { backgroundColor: art.accent }]} />
        <View style={[styles.vectorB, { backgroundColor: '#E7C872' }]} />
        <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
      </View>
    );
  }
  if (art.kind === 'area') {
    return (
      <View style={styles.mathArt}>
        <View style={[styles.axisX, { backgroundColor: `${art.accent}77` }]} />
        <View style={[styles.axisY, { backgroundColor: `${art.accent}77` }]} />
        <View style={{ position: 'absolute', left: 36, bottom: 30, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
          {[12, 17, 23, 31, 41, 53, 66].map((height, i) => (
            <View key={i} style={{ width: 11, height, backgroundColor: `${art.accent}66`, borderTopWidth: 2, borderTopColor: art.accent }} />
          ))}
        </View>
        <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
      </View>
    );
  }
  return (
    <View style={styles.mathArt}>
      {art.kind === 'probability' ? (
        <View style={styles.probabilityBars}>
          {[24, 42, 32, 56, 38].map((height, i) => (
            <View key={i} style={{ width: 7, height, borderRadius: 4, backgroundColor: i === 3 ? art.accent : `${art.accent}88` }} />
          ))}
        </View>
      ) : (
        <View style={styles.distributionBars}>
          {[22, 38, 53, 38, 22].map((height, i) => (
            <View key={i} style={{ width: 8, height, borderRadius: 4, backgroundColor: i === 2 ? art.accent : `${art.accent}88` }} />
          ))}
        </View>
      )}
      <TurnlyText style={[styles.mathFormula, { color: art.accent }]}>{art.formula}</TurnlyText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 18 },
  rtl: { flexDirection: 'row-reverse' },
  greeting: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weekStrip: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  weekDay: { flex: 1, minWidth: 0, minHeight: 62, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 5 },
  weekLabel: { fontSize: 11, fontWeight: '700' },
  weekDate: { fontSize: 14 },
  todayDot: { width: 4, height: 4, borderRadius: 2 },
  goalSummary: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  statColumn: { width: 104, gap: 8 },
  streakSummary: { minHeight: 40, borderWidth: 1, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 10 },
  streakNumber: { fontSize: 17, lineHeight: 22 },
  streakLabel: { fontSize: 12 },
  coachCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  coachGreeting: { fontSize: 16, fontWeight: '700' },
  coachMessage: { fontSize: 13, lineHeight: 20, marginTop: 3 },
  todayPlan: { gap: 12 },
  todayPlanHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  planDuration: { fontSize: 13, fontWeight: '700' },
  timeline: { gap: 9 },
  timelineRow: { minHeight: 86, flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  timelineRail: { width: 30, alignItems: 'center' },
  timelineNode: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  timelineLine: { flex: 1, width: 2, marginTop: 3, marginBottom: -9 },
  taskCard: { flex: 1, minHeight: 78, borderRadius: 20, borderWidth: 1, overflow: 'hidden', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  taskCardCopy: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  taskTitle: { fontSize: 15, fontWeight: '700' },
  taskDetail: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  taskStatus: { fontSize: 11, fontWeight: '700' },
  continuePill: { minHeight: 34, borderRadius: 999, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  continueLabel: { fontSize: 12, fontWeight: '700' },
  subscriptionBanner: { minHeight: 50, borderRadius: 17, borderWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  subscriptionCopy: { flex: 1, fontSize: 13, fontWeight: '600' },
  pathCard: { paddingVertical: 4, gap: 0 },
  pathLesson: { minHeight: 68, width: '100%', flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 5, borderRadius: 0 },
  pathNode: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pathLessonCopy: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 2 },
  alignEnd: { alignItems: 'flex-end' },
  pathUnit: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 },
  pathLessonTitle: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  kicker: { fontSize: 13, textTransform: 'uppercase' },
  greetingTitle: { fontSize: 23, lineHeight: 31, marginTop: 2 },
  continueHero: { gap: 8 },
  heroKicker: { color: '#F5CE73', fontSize: 13 },
  heroTitle: { color: '#F3EEE2', fontSize: 30, lineHeight: 38 },
  heroLesson: { color: 'rgba(243,238,226,0.78)', fontSize: 15, lineHeight: 23 },
  heroMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  heroMetaText: { color: 'rgba(243,238,226,0.74)', fontSize: 13 },
  heroPercent: { color: '#F5CE73', fontSize: 14 },
  progressTrack: { height: 5, borderRadius: 999, backgroundColor: 'rgba(243,238,226,0.18)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: '#EFBC45' },
  heroButton: { alignSelf: 'flex-start', marginTop: 8 },
  buttonText: { color: '#0B1530', fontSize: 15 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionTitle: { fontSize: 22, lineHeight: 29 },
  sectionSub: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  planCard: { padding: 6, gap: 4 },
  planRow: { width: '100%', minHeight: 70, justifyContent: 'flex-start', paddingHorizontal: 12, borderRadius: 20 },
  planIcon: { width: 42, height: 42, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  planTitle: { fontSize: 15 },
  planDetail: { fontSize: 13, marginTop: 2 },
  planNumber: { fontSize: 13, opacity: 0.75 },
  planDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: 14 },
  unitsHeading: { marginTop: 2 },
  unitRail: { gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
  railFrame: { position: 'relative', marginHorizontal: -20, overflow: 'hidden' },
  railFade: { position: 'absolute', top: 0, bottom: 4, width: 24, zIndex: 2 },
  railFadeStartLtr: { left: 0 },
  railFadeEndLtr: { right: 0 },
  railFadeStartRtl: { right: 0 },
  railFadeEndRtl: { left: 0 },
  unitCard: { width: 184, height: 232, padding: 0, borderRadius: 24, overflow: 'hidden', backgroundColor: 'transparent', justifyContent: 'flex-start', alignItems: 'stretch', flexDirection: 'column' },
  unitArt: { height: 130, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', borderRadius: 22, width: '100%' },
  mathArt: { width: 118, height: 88, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  mathFormula: { position: 'absolute', left: 7, bottom: 2, fontSize: 15, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '600' },
  axisX: { position: 'absolute', width: 86, height: 1, top: 48, left: 18 },
  axisY: { position: 'absolute', width: 1, height: 68, top: 9, left: 58 },
  curveLine: { position: 'absolute', width: 62, height: 42, left: 31, top: 18, borderTopWidth: 3, borderRightWidth: 3, borderRadius: 30, transform: [{ rotate: '-24deg' }] },
  unitCircle: { width: 70, height: 70, borderWidth: 2, borderRadius: 36 },
  circleDiameter: { position: 'absolute', width: 68, height: 1, transform: [{ rotate: '-32deg' }] },
  circlePoint: { position: 'absolute', width: 8, height: 8, borderRadius: 4, top: 18, right: 30 },
  slopeAxes: { position: 'absolute', width: 80, height: 1, top: 57, left: 24, transform: [{ rotate: '-45deg' }] },
  slopeLine: { position: 'absolute', width: 64, height: 2, top: 45, left: 26, transform: [{ rotate: '-32deg' }] },
  slopeTangent: { position: 'absolute', width: 55, height: 1, top: 35, left: 48, transform: [{ rotate: '18deg' }] },
  slopePoint: { position: 'absolute', width: 8, height: 8, borderRadius: 4, top: 35, left: 54 },
  complexAxisX: { position: 'absolute', width: 82, height: 1, top: 52, left: 23 },
  complexAxisY: { position: 'absolute', width: 1, height: 65, top: 7, left: 57 },
  complexVector: { position: 'absolute', width: 2, height: 47, left: 74, top: 20, transform: [{ rotate: '-48deg' }] },
  complexPoint: { position: 'absolute', width: 8, height: 8, borderRadius: 4, top: 17, right: 30 },
  vectorBase: { position: 'absolute', width: 86, height: 1, top: 58, left: 22 },
  vectorA: { position: 'absolute', width: 2, height: 47, left: 55, top: 18, transform: [{ rotate: '-38deg' }] },
  vectorB: { position: 'absolute', width: 2, height: 36, left: 77, top: 22, transform: [{ rotate: '38deg' }] },
  probabilityBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 7, height: 62, paddingBottom: 4 },
  distributionBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 7, height: 62, paddingBottom: 4 },
  unitIndex: { position: 'absolute', right: 14, top: 12, color: 'rgba(248,219,146,0.70)', fontSize: 14 },
  unitInfo: { paddingTop: 10, paddingHorizontal: 3, alignItems: 'flex-start', gap: 4 },
  unitTitle: { fontSize: 15, lineHeight: 21, minHeight: 42 },
  unitMeta: { fontSize: 13 },
  unitProgressTrack: { height: 3, width: '100%', borderRadius: 999, backgroundColor: 'rgba(239,188,69,0.16)', marginTop: 5, overflow: 'hidden' },
  unitProgressFill: { height: '100%', backgroundColor: '#EFBC45', borderRadius: 999 },
});
