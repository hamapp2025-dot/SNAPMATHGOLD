import React, { useCallback, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { useT } from '../../src/config/LanguageContext';
import { TurnlyText } from '../../src/components/TurnlyText';
import { GlassCard, MidnightHero, TurnlyButton, TurnlySkeleton } from '../../src/components/TurnlyUI';
import { useScoreHistory } from '../../src/hooks/useScoreHistory';
import { ALL_UNITS, findLessonById, type Grade12Lesson, type Grade12Unit } from '../../src/data/grade12';
import { buildCompletedLessonIdSet, isLessonCompleted } from '../../src/utils/lessonProgress';
import { readLastLessonVisit, type LessonResumePoint } from '../../src/utils/lessonResume';

export default function ForYouScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const insets = useSafeAreaInsets();
  const { lessonHistory, isLoading } = useScoreHistory();
  const [lastVisit, setLastVisit] = useState<LessonResumePoint | null>(null);
  const [userName, setUserName] = useState('');
  const completed = useMemo(() => buildCompletedLessonIdSet(lessonHistory), [lessonHistory]);
  const unitRailRef = useRef<ScrollView>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    readLastLessonVisit().then((point) => { if (active) setLastVisit(point); });
    AsyncStorage.getItem('@snapmath_name').then((name) => { if (active && name) setUserName(name.trim()); }).catch(() => {});
    return () => { active = false; };
  }, []));

  const firstIncomplete = useMemo(() => {
    for (const unit of ALL_UNITS) {
      const lesson = unit.lessons.find((item) => !isLessonCompleted(completed, item));
      if (lesson) return { unit, lesson };
    }
    return null;
  }, [completed]);
  const realLastLesson = lastVisit ? findLessonById(lastVisit.lessonId) : null;
  const lastIsCompleted = !!realLastLesson && isLessonCompleted(completed, realLastLesson.lesson);
  const target = realLastLesson && !lastIsCompleted
    ? { unit: realLastLesson.unit, lesson: realLastLesson.lesson }
    : firstIncomplete ?? (realLastLesson ? { unit: realLastLesson.unit, lesson: realLastLesson.lesson } : { unit: ALL_UNITS[0], lesson: ALL_UNITS[0].lessons[0] });
  const isReview = !!realLastLesson && lastIsCompleted && !firstIncomplete;
  const targetTitle = isAr ? target.unit.titleAr.replace(/^الوحدة\s+\d+\s*·\s*/, '') : target.unit.titleEn.replace(/^Unit\s+\d+\s*·\s*/, '');
  const unitQuestionCount = target.unit.lessons.reduce((sum, lesson) => sum + lesson.practiceQ.length, 0);
  const cta = isReview ? (isAr ? 'راجع الدرس' : 'Review lesson') : realLastLesson && !lastIsCompleted ? (isAr ? 'تابع الدرس' : 'Continue lesson') : (isAr ? 'ابدأ الدرس الأول' : 'Start first lesson');

  const openLesson = useCallback((unit: Grade12Unit, lesson: Grade12Lesson) => {
    router.push({ pathname: '/lesson-player', params: { unitId: unit.id, lessonId: lesson.id } });
  }, [router]);

  const lessonTitle = isAr ? target.lesson.titleAr : target.lesson.titleEn;

  if (isLoading) {
    return (
      <View style={[styles.root, { backgroundColor: theme.bg }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 14) + 14, paddingBottom: insets.bottom + 126 }]}>
          <TurnlySkeleton style={{ height: 64, width: '82%', borderRadius: 20 }} />
          <TurnlySkeleton style={{ height: 232, borderRadius: 30 }} />
          <TurnlySkeleton style={{ height: 170, borderRadius: 26 }} />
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
            <TurnlyText variant="heading" style={[styles.greetingTitle, { color: theme.text }]}>
              {isAr ? `مرحباً${userName ? ` ${userName}` : ''}` : `Hello${userName ? `, ${userName}` : ''}`}
            </TurnlyText>
          </View>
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

        <MidnightHero style={styles.continueHero}>
          <TurnlyText variant="kicker" style={styles.heroKicker}>{isAr ? 'تابع التعلّم' : 'PICK UP WHERE YOU LEFT OFF'}</TurnlyText>
          <TurnlyText variant="heading" style={styles.heroTitle}>{targetTitle}</TurnlyText>
          <TurnlyText style={styles.heroLesson} numberOfLines={2}>{lessonTitle}</TurnlyText>
          <View style={[styles.heroMeta, isAr && styles.rtl]}>
            <TurnlyText style={styles.heroMetaText}>
              {isAr
                ? `${target.unit.lessons.filter((lesson) => isLessonCompleted(completed, lesson)).length} من ${target.unit.lessons.length} دروس مكتملة`
                : `${target.unit.lessons.filter((lesson) => isLessonCompleted(completed, lesson)).length} of ${target.unit.lessons.length} lessons complete`}
            </TurnlyText>
            <TurnlyText variant="number" style={[styles.heroPercent, { color: theme.goldText }]}>
              {Math.round((target.unit.lessons.filter((lesson) => isLessonCompleted(completed, lesson)).length / Math.max(target.unit.lessons.length, 1)) * 100)}%
            </TurnlyText>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round((target.unit.lessons.filter((lesson) => isLessonCompleted(completed, lesson)).length / Math.max(target.unit.lessons.length, 1)) * 100)}%`, backgroundColor: theme.gold }]} />
          </View>
          <TurnlyButton
            testID="home-continue"
            label={cta}
            onPress={() => openLesson(target.unit, target.lesson)}
            style={styles.heroButton}
          >
            <TurnlyText style={styles.buttonText}>{cta}</TurnlyText>
            <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={17} color="#0B1530" />
          </TurnlyButton>
        </MidnightHero>

        <View style={[styles.sectionHeading, isAr && styles.rtl]}>
          <View style={{ flex: 1 }}>
            <TurnlyText variant="heading" style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'خطة اليوم' : "Today's short plan"}</TurnlyText>
            <TurnlyText style={[styles.sectionSub, { color: theme.muted }]}>{isAr ? 'جلسة واحدة، ثم تدريب لتثبيت الفكرة.' : 'One lesson, then practice to make it stick.'}</TurnlyText>
          </View>
        </View>

        <GlassCard style={styles.planCard}>
          <PlanRow
            number="01"
            title={isAr ? 'أكمل الدرس التالي' : 'Continue the next lesson'}
            detail={lessonTitle}
            icon="book-outline"
            color={theme}
            isAr={isAr}
            onPress={() => openLesson(target.unit, target.lesson)}
          />
          <View style={[styles.planDivider, { backgroundColor: theme.border }]} />
          <PlanRow
            number="02"
            title={isAr ? 'تدرّب على الوحدة' : 'Practice this unit'}
            detail={isAr ? `${unitQuestionCount} سؤالاً في الوحدة` : `${unitQuestionCount} questions in this unit`}
            icon="create-outline"
            color={theme}
            isAr={isAr}
            onPress={() => router.push({ pathname: '/practice-session', params: { unitId: target.unit.id } })}
          />
        </GlassCard>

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

function PlanRow({ number, title, detail, icon, color, isAr, onPress }: {
  number: string; title: string; detail: string; icon: keyof typeof Ionicons.glyphMap; color: ReturnType<typeof useAppTheme>['theme']; isAr: boolean; onPress: () => void;
}) {
  return (
    <TurnlyButton variant="ghost" label={title} onPress={onPress} style={styles.planRow} accessibilityHint={detail}>
      <View style={[styles.planIcon, { backgroundColor: color.surfaceSoft, borderColor: color.border }]}>
        <Ionicons name={icon} size={19} color={color.accent} />
      </View>
      <View style={{ flex: 1, alignItems: isAr ? 'flex-end' : 'flex-start' }}>
        <TurnlyText style={[styles.planTitle, { color: color.text }, isAr && { textAlign: 'right' }]}>{title}</TurnlyText>
        <TurnlyText style={[styles.planDetail, { color: color.muted }, isAr && { textAlign: 'right' }]} numberOfLines={1}>{detail}</TurnlyText>
      </View>
      <TurnlyText variant="number" style={[styles.planNumber, { color: color.accent }]}>{number}</TurnlyText>
    </TurnlyButton>
  );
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
  kicker: { fontSize: 13, textTransform: 'uppercase' },
  greetingTitle: { fontSize: 29, lineHeight: 38, marginTop: 2 },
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
