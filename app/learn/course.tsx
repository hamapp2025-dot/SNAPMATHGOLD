import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../../src/subscriptions/subscriptionAccess';
import { COURSE, COURSE_SKILL_IDS, UNITS } from '../../src/learning/khan/course';
import { masteryPoints } from '../../src/learning/khan/mastery';
import { courseUpNext, upNextHref } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import { MasteryLegend, MasteryStrip, ProgressLine, ScreenHeader, styles as ui } from '../../src/learning/khan/KhanUI';

/** Course page: overall mastery and every unit with its own mastery strip. */
export default function CourseScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const { currentTier } = useSubscription();
  const khan = useKhan();
  const points = masteryPoints(khan.state.levels, COURSE_SKILL_IDS);
  const next = courseUpNext(khan.state);

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScreenHeader isAr={isAr} title={isAr ? COURSE.titleAr : COURSE.titleEn} subtitle={isAr ? 'دوراتي' : 'My courses'} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View testID="course-mastery" style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={s.row}>
            <Text style={[s.big, { color: theme.text }]}>{points.percent}%</Text>
            <Text style={[s.muted, { color: theme.muted }]}>{isAr ? `إتقان المنهاج · ${points.earned}/${points.total} نقطة` : `course mastery · ${points.earned}/${points.total} points`}</Text>
          </View>
          <ProgressLine value={points.percent / 100} height={8} />
          <MasteryStrip levels={khan.state.levels} skillIds={COURSE_SKILL_IDS} style={{ marginTop: 12 }} />
          <View style={{ marginTop: 10 }}><MasteryLegend isAr={isAr} /></View>
          {next ? (
            <TouchableOpacity testID="course-continue" onPress={() => router.push(upNextHref(next) as never)} style={[s.continue, { backgroundColor: theme.accent }]}>
              <Text style={[s.continueText, { color: theme.primaryInk }]}>{isAr ? 'تابع التعلّم' : 'Continue learning'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {UNITS.map(unit => {
          const unitPoints = masteryPoints(khan.state.levels, unit.skillIds);
          const locked = !canOpenUnit(currentTier, unit.id);
          return (
            <TouchableOpacity key={unit.id} testID={`course-unit-${unit.id}`} activeOpacity={0.85}
              onPress={() => router.push(`/learn/unit?unitId=${encodeURIComponent(unit.id)}` as never)}
              style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={s.row}>
                <Text style={[s.unitNum, { color: theme.accent }]}>{isAr ? `الوحدة ${unit.number}` : `Unit ${unit.number}`}</Text>
                <View style={{ flex: 1 }} />
                {locked ? <Ionicons name="lock-closed" size={16} color={theme.muted} /> : <Text style={[s.muted, { color: theme.muted }]}>{unitPoints.percent}%</Text>}
              </View>
              <Text style={[s.unitTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? unit.titleAr : unit.titleEn}</Text>
              <Text style={[s.muted, { color: theme.muted }, isAr && ui.rtl]}>
                {isAr ? `${unit.lessons.length} دروس · ${unit.quizzes.length} اختبار قصير · اختبار وحدة` : `${unit.lessons.length} lessons · ${unit.quizzes.length} quiz${unit.quizzes.length === 1 ? '' : 'zes'} · unit test`}
              </Text>
              <MasteryStrip levels={khan.state.levels} skillIds={unit.skillIds} style={{ marginTop: 10 }} />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 12 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  big: { fontSize: 28, fontWeight: '800' },
  muted: { fontSize: 13 },
  unitNum: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  unitTitle: { fontSize: 17, fontWeight: '800' },
  continue: { marginTop: 12, borderRadius: 16, paddingVertical: 13, alignItems: 'center' },
  continueText: { fontSize: 15, fontWeight: '800' },
});
