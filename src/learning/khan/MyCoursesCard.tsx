import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TurnlyText as Text } from '../../components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../components/TurnlyTouchable';
import { useAppTheme } from '../../theme/ThemeContext';
import { withAlpha } from '../../theme/colorUtils';
import { COURSE, COURSE_SKILL_IDS, UNIT_BY_ID } from './course';
import { masteryPoints } from './mastery';
import { assessmentTitle, courseUpNext, upNextHref } from './progress';
import { useKhan } from './useKhan';
import { KindBadge, MasteryStrip, ProgressLine, formatClock, styles as ui } from './KhanUI';

/** Home: "My courses" with the course mastery and an "Up next" resume. */
export default function MyCoursesCard({ isAr }: { isAr: boolean }) {
  const router = useRouter();
  const { theme } = useAppTheme();
  const khan = useKhan();
  const points = masteryPoints(khan.state.levels, COURSE_SKILL_IDS);
  const next = courseUpNext(khan.state);
  const unit = next ? UNIT_BY_ID.get(next.type === 'item' ? next.item.unitId : next.assessment.unitId) : undefined;
  const nextTitle = next ? (next.type === 'item' ? (isAr ? next.item.titleAr : next.item.titleEn) : assessmentTitle(next.assessment, isAr)) : '';
  const nextKind = next ? (next.type === 'item' ? next.item.kind : next.assessment.kind) : 'video';
  const resumeAt = next?.type === 'item' && next.item.kind === 'video' ? khan.state.videos[next.item.id]?.positionSec ?? 0 : 0;

  return (
    <View testID="home-my-courses" style={s.wrap}>
      <View style={s.headRow}>
        <Text style={[s.kicker, { color: theme.accent }]}>{isAr ? 'دوراتي' : 'MY COURSES'}</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity testID="home-course-all" onPress={() => router.push('/learn/course' as never)}>
          <Text style={[s.link, { color: theme.accent }]}>{isAr ? 'كل الوحدات' : 'All units'}</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity testID="home-course-card" activeOpacity={0.9} onPress={() => router.push('/learn/course' as never)}
        style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={s.titleRow}>
          <View style={[s.icon, { backgroundColor: withAlpha(theme.accent, 0.14) }]}><Ionicons name="school" size={22} color={theme.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={[s.title, { color: theme.text }, isAr && ui.rtl]}>{isAr ? COURSE.titleAr : COURSE.titleEn}</Text>
            <Text style={[s.meta, { color: theme.muted }, isAr && ui.rtl]}>
              {isAr ? `${points.percent}% إتقان · ${points.earned}/${points.total} نقطة` : `${points.percent}% mastery · ${points.earned}/${points.total} points`}
            </Text>
          </View>
        </View>
        <ProgressLine value={points.percent / 100} />
        <MasteryStrip levels={khan.state.levels} skillIds={COURSE_SKILL_IDS} style={{ marginTop: 10 }} />
      </TouchableOpacity>
      {next ? (
        <TouchableOpacity testID="home-up-next" activeOpacity={0.9} onPress={() => router.push(upNextHref(next) as never)}
          style={[s.next, { backgroundColor: theme.accent }]}>
          <KindBadge kind={nextKind} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={[s.nextKicker, { color: withAlpha(theme.primaryInk, 0.7) }, isAr && ui.rtl]}>
              {isAr ? `التالي · الوحدة ${unit?.number ?? ''}` : `Up next · Unit ${unit?.number ?? ''}`}
              {resumeAt > 5 ? (isAr ? ` · أكمل من ${formatClock(resumeAt)}` : ` · resume at ${formatClock(resumeAt)}`) : ''}
            </Text>
            <Text numberOfLines={2} style={[s.nextTitle, { color: theme.primaryInk }, isAr && ui.rtl]}>{nextTitle}</Text>
          </View>
          <Ionicons name={nextKind === 'video' ? 'play-circle' : isAr ? 'arrow-back-circle' : 'arrow-forward-circle'} size={34} color={theme.primaryInk} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center' },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  link: { fontSize: 13, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 22, padding: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  meta: { fontSize: 13, marginTop: 2 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 14 },
  nextKicker: { fontSize: 12, fontWeight: '700' },
  nextTitle: { fontSize: 16, fontWeight: '800', marginTop: 2 },
});
