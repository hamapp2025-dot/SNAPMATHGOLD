import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import PremiumAccessScreen from '../../components/PremiumAccessScreen';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { withAlpha } from '../../src/theme/colorUtils';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../../src/subscriptions/subscriptionAccess';
import { COURSE, UNIT_BY_ID, type Assessment, type CourseItem } from '../../src/learning/khan/course';
import { masteryPoints } from '../../src/learning/khan/mastery';
import { assessmentTaken, assessmentTitle, isItemDone, itemHref, unitUpNext, upNextHref } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import { KindBadge, MasteryLegend, MasteryStrip, ProgressLine, ScreenHeader, SkillMeter, formatClock, styles as ui } from '../../src/learning/khan/KhanUI';

export default function UnitScreen() {
  const { unitId } = useLocalSearchParams<{ unitId?: string }>();
  const { currentTier } = useSubscription();
  if (!canOpenUnit(currentTier, unitId)) return <PremiumAccessScreen feature="grade12Path" />;
  return <UnitContent unitId={unitId ?? ''} />;
}

function UnitContent({ unitId }: { unitId: string }) {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const unit = UNIT_BY_ID.get(unitId);
  if (!unit) {
    return (
      <View style={[s.root, { backgroundColor: theme.bg }]}>
        <ScreenHeader title={isAr ? 'الوحدة غير موجودة' : 'Unit not found'} isAr={isAr} />
      </View>
    );
  }
  const points = masteryPoints(khan.state.levels, unit.skillIds);
  const next = unitUpNext(khan.state, unit.id);
  const title = (en: string, ar: string) => (isAr ? ar : en);
  const nextLabel = next
    ? next.type === 'item' ? title(next.item.titleEn, next.item.titleAr) : assessmentTitle(next.assessment, isAr)
    : null;
  const half = unit.quizzes.length > 1 ? Math.ceil(unit.skillIds.length / 2) : unit.lessons.length;

  const ItemRow = ({ item }: { item: CourseItem }) => {
    const done = isItemDone(khan.state, item);
    const level = khan.state.levels[item.skillId] ?? 0;
    return (
      <TouchableOpacity testID={`unit-item-${item.id}`} onPress={() => router.push(itemHref(item) as never)} style={s.itemRow} activeOpacity={0.8}>
        <KindBadge kind={item.kind} size={34} done={item.kind !== 'exercise' && done} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={[s.itemTitle, { color: theme.text }, isAr && ui.rtl]}>{title(item.titleEn, item.titleAr)}</Text>
          {item.kind === 'video' ? (
            <Text style={[s.itemMeta, { color: theme.muted }, isAr && ui.rtl]}>
              {isAr ? 'فيديو' : 'Video'} · {formatClock(item.durationSec ?? 0)}
            </Text>
          ) : item.kind === 'article' ? (
            <Text style={[s.itemMeta, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? 'مقالة · أمثلة محلولة' : 'Article · worked examples'}</Text>
          ) : (
            <SkillMeter level={level} isAr={isAr} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const AssessmentRow = ({ assessment }: { assessment: Assessment }) => {
    const taken = assessmentTaken(khan.state, assessment);
    return (
      <TouchableOpacity testID={`unit-${assessment.id}`} onPress={() => router.push(`/learn/practice?ref=${encodeURIComponent(assessment.id)}` as never)}
        style={[s.assess, { backgroundColor: withAlpha(theme.accent, 0.08), borderColor: withAlpha(theme.accent, 0.3) }]} activeOpacity={0.85}>
        <KindBadge kind={assessment.kind} size={40} done={taken} />
        <View style={{ flex: 1 }}>
          <Text style={[s.itemTitle, { color: theme.text }, isAr && ui.rtl]}>{assessmentTitle(assessment, isAr)}</Text>
          <Text style={[s.itemMeta, { color: theme.muted }, isAr && ui.rtl]}>
            {assessment.kind === 'quiz'
              ? (isAr ? 'ارفع مستوى المهارات أعلاه' : 'Level up the skills above')
              : (isAr ? 'ارفع مستوى كل مهارات الوحدة' : 'Level up every skill in this unit')}
            {` · ${assessment.questionCount} ${isAr ? 'أسئلة' : 'questions'}`}
          </Text>
        </View>
        <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={18} color={theme.muted} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScreenHeader isAr={isAr} subtitle={isAr ? COURSE.titleAr : COURSE.titleEn} title={`${isAr ? 'الوحدة' : 'Unit'} ${unit.number}`} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={[s.unitTitle, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }, isAr && ui.rtl]}>
          {title(unit.titleEn, unit.titleAr)}
        </Text>

        <View testID="unit-mastery" style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={s.pointsRow}>
            <Text style={[s.points, { color: theme.text }]}>{points.earned}/{points.total}</Text>
            <Text style={[s.pointsLabel, { color: theme.muted }]}>{isAr ? 'نقاط إتقان' : 'mastery points'}</Text>
            <View style={{ flex: 1 }} />
            <Text style={[s.percent, { color: theme.accent }]}>{points.percent}%</Text>
          </View>
          <ProgressLine value={points.percent / 100} height={8} />
          <MasteryStrip levels={khan.state.levels} skillIds={unit.skillIds} style={{ marginTop: 12 }} />
          <View style={{ marginTop: 10 }}><MasteryLegend isAr={isAr} /></View>
        </View>

        {next && nextLabel ? (
          <TouchableOpacity testID="unit-up-next" onPress={() => router.push(upNextHref(next) as never)} activeOpacity={0.85}
            style={[s.upNext, { backgroundColor: theme.accent }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.upNextKicker, { color: withAlpha(theme.primaryInk, 0.7) }, isAr && ui.rtl]}>{isAr ? 'التالي إلك' : 'Up next for you'}</Text>
              <Text numberOfLines={2} style={[s.upNextTitle, { color: theme.primaryInk }, isAr && ui.rtl]}>{nextLabel}</Text>
            </View>
            <View style={[s.upNextBtn, { backgroundColor: theme.primaryInk }]}>
              <Ionicons name={next.type === 'item' && next.item.kind === 'video' ? 'play' : isAr ? 'arrow-back' : 'arrow-forward'} size={20} color={theme.accent} />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.itemTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'خلّصت كل شي بهالوحدة. أعد الاختبار لترفع للإتقان.' : 'You’ve done everything in this unit. Retake the unit test to reach Mastered.'}</Text>
          </View>
        )}

        {unit.lessons.map((lesson, index) => (
          <React.Fragment key={lesson.id}>
            <View style={[s.lesson, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.lessonKicker, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? `الدرس ${index + 1}` : `Lesson ${index + 1}`}</Text>
              <Text style={[s.lessonTitle, { color: theme.text }, isAr && ui.rtl]}>{title(lesson.titleEn, lesson.titleAr)}</Text>
              <View style={[s.divider, { backgroundColor: theme.border }]} />
              {lesson.items.map(item => <ItemRow key={item.id} item={item} />)}
            </View>
            {unit.quizzes.length > 1 && index === half - 1 ? <AssessmentRow assessment={unit.quizzes[0]} /> : null}
          </React.Fragment>
        ))}
        {unit.quizzes.length > 1 ? <AssessmentRow assessment={unit.quizzes[1]} /> : unit.quizzes[0] ? <AssessmentRow assessment={unit.quizzes[0]} /> : null}
        <AssessmentRow assessment={unit.test} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 14 },
  unitTitle: { fontSize: 28, lineHeight: 38 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16 },
  pointsRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 10 },
  points: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pointsLabel: { fontSize: 13 },
  percent: { fontSize: 18, fontWeight: '800' },
  upNext: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 16 },
  upNextKicker: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  upNextTitle: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  upNextBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  lesson: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12 },
  lessonKicker: { fontSize: 12, fontWeight: '600' },
  lessonTitle: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  divider: { height: 1, marginVertical: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  itemTitle: { fontSize: 15, fontWeight: '600', lineHeight: 21 },
  itemMeta: { fontSize: 12 },
  assess: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 20, padding: 14 },
});
