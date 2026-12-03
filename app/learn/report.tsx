import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { addDays } from '../../src/learning/engine';
import { ITEM_BY_ID, ASSESSMENT_BY_ID, SKILL_TITLE } from '../../src/learning/khan/course';
import { activityBetween, LEVEL_LABEL } from '../../src/learning/khan/mastery';
import { assessmentTitle } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import { KindBadge, ScreenHeader, formatMinutes, styles as ui } from '../../src/learning/khan/KhanUI';

type Range = 'today' | 'week' | 'month';
const RANGE_DAYS: Record<Range, number> = { today: 0, week: 6, month: 29 };

/** Progress report for today, the last 7 days or the last 30 days. */
export default function ReportScreen() {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const [range, setRange] = useState<Range>('week');
  const from = addDays(khan.today, -RANGE_DAYS[range]);
  const data = useMemo(() => activityBetween(khan.state, from, khan.today), [khan.state, from, khan.today]);
  const correct = data.sessions.reduce((sum, session) => sum + session.correct, 0);
  const answered = data.sessions.reduce((sum, session) => sum + session.total, 0);
  const levelUps = data.sessions.flatMap(session => session.changes.filter(change => change.to > change.from));
  const days = Array.from({ length: RANGE_DAYS[range] + 1 }, (_, index) => addDays(from, index));
  const maxSeconds = Math.max(60, ...days.map(day => khan.state.activity[day]?.seconds ?? 0));

  const tabs: { id: Range; en: string; ar: string }[] = [
    { id: 'today', en: 'Today', ar: 'اليوم' }, { id: 'week', en: '7 days', ar: '7 أيام' }, { id: 'month', en: '30 days', ar: '30 يوم' },
  ];
  const stats = [
    { en: 'Learning time', ar: 'وقت التعلّم', value: formatMinutes(data.seconds, isAr) },
    { en: 'Energy points', ar: 'نقاط الطاقة', value: String(data.energy) },
    { en: 'Questions right', ar: 'إجابات صحيحة', value: `${correct}/${answered}` },
    { en: 'Skills levelled up', ar: 'مهارات ارتفعت', value: String(levelUps.length) },
  ];

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScreenHeader isAr={isAr} title={isAr ? 'تقرير التقدّم' : 'Progress report'} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={[s.segment, { backgroundColor: theme.surface }]}>
          {tabs.map(tab => (
            <TouchableOpacity key={tab.id} testID={`report-${tab.id}`} onPress={() => setRange(tab.id)}
              style={[s.segBtn, range === tab.id && { backgroundColor: theme.accent }]}>
              <Text style={[s.segText, { color: range === tab.id ? theme.primaryInk : theme.text }]}>{isAr ? tab.ar : tab.en}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.grid}>
          {stats.map(stat => (
            <View key={stat.en} style={[s.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.statValue, { color: theme.text }]}>{stat.value}</Text>
              <Text style={[s.statLabel, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? stat.ar : stat.en}</Text>
            </View>
          ))}
        </View>

        {range !== 'today' ? (
          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.cardTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'دقائق التعلّم يوميًا' : 'Minutes per day'}</Text>
            <View style={[s.chart, { direction: 'ltr' }]}>
              {days.map(day => {
                const seconds = khan.state.activity[day]?.seconds ?? 0;
                return <View key={day} style={[s.bar, { height: Math.max(3, (seconds / maxSeconds) * 90), backgroundColor: seconds ? theme.accent : theme.surfaceSoft }]} />;
              })}
            </View>
          </View>
        ) : null}

        <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[s.cardTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'النشاط' : 'Activity'}</Text>
          {data.sessions.length === 0 && data.videos.length === 0 ? (
            <Text style={[s.empty, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? 'ما في نشاط بهالفترة بعد.' : 'No activity in this period yet.'}</Text>
          ) : null}
          {data.sessions.slice().reverse().map(session => {
            const item = ITEM_BY_ID.get(session.refId);
            const assessment = ASSESSMENT_BY_ID.get(session.refId);
            const title = item ? (isAr ? item.titleAr : item.titleEn) : assessment ? assessmentTitle(assessment, isAr) : session.refId;
            return (
              <View key={session.id} style={s.row}>
                <KindBadge kind={session.kind === 'exercise' ? 'exercise' : session.kind} size={32} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{title}</Text>
                  <Text style={[s.rowMeta, { color: theme.muted }, isAr && ui.rtl]}>
                    {`${session.correct}/${session.total} · +${session.energy} ${isAr ? 'طاقة' : 'energy'} · ${session.day}`}
                  </Text>
                  {session.changes.filter(change => change.to !== change.from).map(change => (
                    <Text key={change.skillId} numberOfLines={1} style={[s.rowMeta, { color: theme.accent }, isAr && ui.rtl]}>
                      {`${isAr ? SKILL_TITLE.get(change.skillId)?.ar : SKILL_TITLE.get(change.skillId)?.en} → ${isAr ? LEVEL_LABEL[change.to].ar : LEVEL_LABEL[change.to].en}`}
                    </Text>
                  ))}
                </View>
              </View>
            );
          })}
          {data.videos.map(([itemId, video]) => {
            const item = ITEM_BY_ID.get(itemId);
            if (!item) return null;
            return (
              <View key={itemId} style={s.row}>
                <KindBadge kind="video" size={32} done={video.completed} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? item.titleAr : item.titleEn}</Text>
                  <Text style={[s.rowMeta, { color: theme.muted }, isAr && ui.rtl]}>
                    {video.completed ? (isAr ? 'شاهدته كامل' : 'Watched') : (isAr ? 'شاهدت جزءًا' : 'Partly watched')}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 14 },
  segment: { flexDirection: 'row', borderRadius: 16, padding: 4 },
  segBtn: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  segText: { fontSize: 14, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48%', flexGrow: 1, borderWidth: 1, borderRadius: 18, padding: 14 },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 12, marginTop: 2 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 96 },
  bar: { flex: 1, borderRadius: 3 },
  empty: { fontSize: 14 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowMeta: { fontSize: 12, marginTop: 2 },
});
