import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText as Text, TurnlyTextInput as TextInput } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { ALL_ITEMS, ASSESSMENTS, UNIT_BY_ID, UNITS, type ItemKind } from '../../src/learning/khan/course';
import { masteryPoints } from '../../src/learning/khan/mastery';
import { assessmentTitle, isItemDone, itemHref } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import { KindBadge, MasteryStrip, formatClock, styles as ui } from '../../src/learning/khan/KhanUI';

type Filter = 'all' | ItemKind | 'assessment';
const FILTERS: { id: Filter; en: string; ar: string }[] = [
  { id: 'all', en: 'All', ar: 'الكل' },
  { id: 'video', en: 'Videos', ar: 'فيديوهات' },
  { id: 'article', en: 'Articles', ar: 'مقالات' },
  { id: 'exercise', en: 'Exercises', ar: 'تمارين' },
  { id: 'assessment', en: 'Quizzes & tests', ar: 'اختبارات' },
];

/** Removes Arabic diacritics and normalises letter forms so search is forgiving. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [unitFilter, setUnitFilter] = useState<string | null>(null);
  const q = normalize(query.trim());
  const searching = q.length > 0 || filter !== 'all' || unitFilter !== null;

  const results = useMemo(() => {
    if (!searching) return [];
    const items = filter === 'assessment' ? [] : ALL_ITEMS
      .filter(item => filter === 'all' || item.kind === filter)
      .filter(item => !unitFilter || item.unitId === unitFilter)
      .filter(item => !q || normalize(`${item.titleEn} ${item.titleAr} ${UNIT_BY_ID.get(item.unitId)?.titleEn} ${UNIT_BY_ID.get(item.unitId)?.titleAr}`).includes(q))
      .map(item => ({ key: item.id, kind: item.kind as ItemKind | 'quiz' | 'test', title: isAr ? item.titleAr : item.titleEn, unitId: item.unitId, href: itemHref(item), done: item.kind !== 'exercise' && isItemDone(khan.state, item), duration: item.durationSec }));
    const assessments = filter === 'all' || filter === 'assessment' ? ASSESSMENTS
      .filter(assessment => !unitFilter || assessment.unitId === unitFilter)
      .map(assessment => ({ key: assessment.id, kind: assessment.kind as ItemKind | 'quiz' | 'test', title: `${assessmentTitle(assessment, isAr)} · ${isAr ? UNIT_BY_ID.get(assessment.unitId)?.titleAr : UNIT_BY_ID.get(assessment.unitId)?.titleEn}`, unitId: assessment.unitId, href: `/learn/practice?ref=${encodeURIComponent(assessment.id)}`, done: false, duration: undefined as number | undefined }))
      .filter(result => !q || normalize(result.title).includes(q) || normalize('quiz test اختبار').includes(q)) : [];
    return [...items, ...assessments];
  }, [searching, filter, unitFilter, q, isAr, khan.state]);

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 130 }]} showsVerticalScrollIndicator={false}>
        <Text style={[s.title, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'استكشف' : 'Explore'}</Text>
        <View style={[s.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search" size={18} color={theme.muted} />
          <TextInput testID="explore-search" value={query} onChangeText={setQuery} placeholder={isAr ? 'ابحث عن درس أو فيديو أو تمرين' : 'Search lessons, videos, exercises'}
            placeholderTextColor={theme.muted} style={[s.input, { color: theme.text, textAlign: isAr ? 'right' : 'left' }]} returnKeyType="search" />
          {query ? <TouchableOpacity onPress={() => setQuery('')} accessibilityLabel={isAr ? 'مسح' : 'Clear'}><Ionicons name="close-circle" size={18} color={theme.muted} /></TouchableOpacity> : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          {FILTERS.map(option => (
            <TouchableOpacity key={option.id} testID={`explore-filter-${option.id}`} onPress={() => setFilter(option.id)}
              style={[s.chip, { borderColor: filter === option.id ? theme.accent : theme.border, backgroundColor: filter === option.id ? theme.accent : theme.surface }]}>
              <Text style={[s.chipText, { color: filter === option.id ? theme.primaryInk : theme.text }]}>{isAr ? option.ar : option.en}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          <TouchableOpacity onPress={() => setUnitFilter(null)} style={[s.chip, { borderColor: !unitFilter ? theme.accent : theme.border, backgroundColor: theme.surface }]}>
            <Text style={[s.chipText, { color: theme.text }]}>{isAr ? 'كل الوحدات' : 'All units'}</Text>
          </TouchableOpacity>
          {UNITS.map(unit => (
            <TouchableOpacity key={unit.id} testID={`explore-unit-${unit.id}`} onPress={() => setUnitFilter(unitFilter === unit.id ? null : unit.id)}
              style={[s.chip, { borderColor: unitFilter === unit.id ? theme.accent : theme.border, backgroundColor: theme.surface }]}>
              <Text style={[s.chipText, { color: theme.text }]}>{isAr ? `الوحدة ${unit.number}` : `Unit ${unit.number}`}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {searching ? (
          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.meta, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? `${results.length} نتيجة` : `${results.length} results`}</Text>
            {results.length === 0 ? <Text style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'ما في نتائج. جرّب كلمة ثانية.' : 'No results. Try another word.'}</Text> : null}
            {results.map(result => (
              <TouchableOpacity key={result.key} testID={`explore-result-${result.key}`} onPress={() => router.push(result.href as never)} style={s.row}>
                <KindBadge kind={result.kind} size={34} done={result.done} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{result.title}</Text>
                  <Text style={[s.meta, { color: theme.muted }, isAr && ui.rtl]}>
                    {`${isAr ? 'الوحدة' : 'Unit'} ${UNIT_BY_ID.get(result.unitId)?.number ?? ''}${result.duration ? ` · ${formatClock(result.duration)}` : ''}`}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <>
            <Text style={[s.section, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'رياضيات التوجيهي' : 'Tawjihi Math'}</Text>
            {UNITS.map(unit => {
              const points = masteryPoints(khan.state.levels, unit.skillIds);
              return (
                <TouchableOpacity key={unit.id} testID={`explore-open-${unit.id}`} activeOpacity={0.85}
                  onPress={() => router.push(`/learn/unit?unitId=${encodeURIComponent(unit.id)}` as never)}
                  style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={s.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.meta, { color: theme.accent }, isAr && ui.rtl]}>{isAr ? `الوحدة ${unit.number}` : `Unit ${unit.number}`}</Text>
                      <Text style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? unit.titleAr : unit.titleEn}</Text>
                    </View>
                    <Text style={[s.meta, { color: theme.muted }]}>{points.percent}%</Text>
                  </View>
                  <MasteryStrip levels={khan.state.levels} skillIds={unit.skillIds} />
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity testID="explore-more-practice" onPress={() => router.push('/(tabs)/practice')} style={[s.card, s.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <KindBadge kind="exercise" size={34} />
              <View style={{ flex: 1 }}>
                <Text style={[s.rowTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'تحدّي اليوم وأوراق الامتحانات' : 'Daily challenge and exam papers'}</Text>
                <Text style={[s.meta, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? 'تدريب إضافي' : 'Extra practice'}</Text>
              </View>
              <Ionicons name={isAr ? 'chevron-back' : 'chevron-forward'} size={18} color={theme.muted} />
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },
  title: { fontSize: 30, fontWeight: '800' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, minHeight: 56 },
  input: { flex: 1, fontSize: 15, borderWidth: 0, backgroundColor: 'transparent' },
  chips: { gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontSize: 13, fontWeight: '700' },
  section: { fontSize: 19, fontWeight: '800', marginTop: 6 },
  card: { borderWidth: 1, borderRadius: 20, padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12 },
});
