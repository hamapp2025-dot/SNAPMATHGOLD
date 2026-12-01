import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { ALL_UNITS, getLocalizedFormula, getLocalizedFormulaLabel } from '../src/data/grade12';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { stabilizeMixedMathText } from '../src/utils/bidi';

export default function FormulaLibraryScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, isAr && styles.rowRtl]}>
        <TouchableOpacity accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
          <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.text} />
        </TouchableOpacity>
        <Text variant="heading" style={[styles.title, { color: theme.text }, isAr && styles.rtl]}>
          {isAr ? 'مكتبة القوانين' : 'Formula Library'}
        </Text>
        <View style={styles.back} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {ALL_UNITS.map((unit) => (
          <View key={unit.id} style={[styles.unitCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.unitHeading, isAr && styles.rowRtl]}>
              <View style={[styles.unitIcon, { backgroundColor: theme.accentSurface }]}>
                <Ionicons name="calculator-outline" size={19} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.unitTitle, { color: theme.text }, isAr && styles.rtl]}>
                  {isAr ? unit.titleAr : unit.titleEn}
                </Text>
                <Text style={[styles.lessonCount, { color: theme.muted }, isAr && styles.rtl]}>
                  {unit.lessons.length} {isAr ? 'دروس' : 'lessons'}
                </Text>
              </View>
            </View>

            {unit.lessons.map((lesson) => (
              <View key={lesson.id} style={[styles.lessonBlock, { borderTopColor: theme.border }]}>
                <Text style={[styles.lessonTitle, { color: theme.muted }, isAr && styles.rtl]}>
                  {isAr ? lesson.titleAr : lesson.titleEn}
                </Text>
                {lesson.keyFormulas.map((item, index) => (
                  <View key={`${lesson.id}-${index}`} style={[styles.formulaCard, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
                    <Text style={[styles.formulaLabel, { color: theme.accent }, isAr && styles.rtl]}>
                      {getLocalizedFormulaLabel(item.label, isAr, index)}
                    </Text>
                    <Text style={[styles.formula, { color: theme.text }, isAr && styles.rtl]}>
                      {stabilizeMixedMathText(getLocalizedFormula(item, isAr), isAr)}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))}
        <View style={{ height: 28 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 56, paddingHorizontal: 18, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowRtl: { flexDirection: 'row-reverse' },
  back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 22 },
  content: { paddingHorizontal: 18, paddingBottom: 28, gap: 14 },
  unitCard: { borderWidth: 1, borderRadius: 22, padding: 15, gap: 12 },
  unitHeading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  unitIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  unitTitle: { fontSize: 16, fontWeight: '700', lineHeight: 22 },
  lessonCount: { fontSize: 12, marginTop: 2 },
  lessonBlock: { borderTopWidth: 1, paddingTop: 12, gap: 8 },
  lessonTitle: { fontSize: 13, fontWeight: '600' },
  formulaCard: { borderWidth: 1, borderRadius: 15, padding: 12, gap: 5 },
  formulaLabel: { fontSize: 12, fontWeight: '700' },
  formula: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
