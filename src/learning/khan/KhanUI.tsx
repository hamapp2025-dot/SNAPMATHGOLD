import React from 'react';
import { StyleSheet, Text as NativeText, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText as Text } from '../../components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../components/TurnlyTouchable';
import { useAppTheme } from '../../theme/ThemeContext';
import { withAlpha } from '../../theme/colorUtils';
import { isFormulaRun, splitMathSegments, stabilizeMixedMathText } from '../../utils/bidi';
import type { AppTheme } from '../../theme/themes';
import type { ItemKind } from './course';
import { LEVEL_LABEL, type SkillLevel } from './mastery';

export const KIND_ICON: Record<ItemKind | 'quiz' | 'test', keyof typeof Ionicons.glyphMap> = {
  video: 'play', article: 'document-text-outline', exercise: 'pencil', quiz: 'flash-outline', test: 'ribbon-outline',
};

export function levelColor(theme: AppTheme, level: SkillLevel): string {
  switch (level) {
    case 4: return theme.goldDeep;
    case 3: return theme.gold;
    case 2: return withAlpha(theme.gold, 0.5);
    case 1: return withAlpha(theme.coral, 0.55);
    default: return theme.surfaceSoft;
  }
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

export function formatBytes(bytes: number | null | undefined, isAr: boolean): string {
  if (!bytes) return isAr ? '—' : '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} ${isAr ? 'غ.ب' : 'GB'}`;
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} ${isAr ? 'م.ب' : 'MB'}`;
}

export function formatMinutes(seconds: number, isAr: boolean): string {
  const minutes = Math.round(seconds / 60);
  return isAr ? `${minutes} د` : `${minutes} min`;
}

/** Text with math kept in reading order inside Arabic sentences. */
export function MathText({ children, isAr, style, numberOfLines }: { children: string; isAr: boolean; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const { theme } = useAppTheme();
  const segments = splitMathSegments(stabilizeMixedMathText(children, isAr));
  return (
    <Text numberOfLines={numberOfLines} style={[isAr && styles.rtl, style]}>
      {segments.map((segment, index) => (segment.math && isFormulaRun(segment.text)
        // Formulas inside Arabic sentences render as a left-to-right math chip.
        ? <NativeText key={index} testID="math-inline" style={{ writingDirection: 'ltr', backgroundColor: withAlpha(theme.accent, 0.12) }}>{`\u2009${segment.text}\u2009`}</NativeText>
        : segment.text))}
    </Text>
  );
}

export function KindBadge({ kind, size = 36, done }: { kind: ItemKind | 'quiz' | 'test'; size?: number; done?: boolean }) {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.kind, { width: size, height: size, borderRadius: size / 2, backgroundColor: done ? theme.accent : withAlpha(theme.accent, 0.14) }]}>
      <Ionicons name={done ? 'checkmark' : KIND_ICON[kind]} size={size * 0.48} color={done ? theme.primaryInk : theme.accent} />
    </View>
  );
}

/** Four-step level meter, like a skill's mastery bar. */
export function SkillMeter({ level, isAr, showLabel = true }: { level: SkillLevel; isAr: boolean; showLabel?: boolean }) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.meterRow}>
      <View style={styles.meter}>
        {[1, 2, 3, 4].map(step => (
          <View key={step} style={[styles.meterCell, { backgroundColor: level >= step ? levelColor(theme, level) : theme.surfaceSoft }]} />
        ))}
      </View>
      {showLabel ? <Text style={[styles.meterLabel, { color: level ? theme.text : theme.muted }]}>{isAr ? LEVEL_LABEL[level].ar : LEVEL_LABEL[level].en}</Text> : null}
    </View>
  );
}

/** One square per skill, coloured by level — the unit's mastery strip. */
export function MasteryStrip({ levels, skillIds, style }: { levels: Record<string, SkillLevel>; skillIds: string[]; style?: StyleProp<ViewStyle> }) {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.strip, style]}>
      {skillIds.map(id => (
        <View key={id} style={[styles.stripCell, { backgroundColor: levelColor(theme, levels[id] ?? 0), borderColor: (levels[id] ?? 0) === 1 ? theme.coral : 'transparent' }]} />
      ))}
    </View>
  );
}

export function MasteryLegend({ isAr }: { isAr: boolean }) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.legend}>
      {([4, 3, 2, 1, 0] as SkillLevel[]).map(level => (
        <View key={level} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: levelColor(theme, level), borderColor: level === 1 ? theme.coral : theme.border }]} />
          <Text style={[styles.legendText, { color: theme.muted }]}>{isAr ? LEVEL_LABEL[level].ar : LEVEL_LABEL[level].en}</Text>
        </View>
      ))}
    </View>
  );
}

export function ProgressLine({ value, color, height = 6 }: { value: number; color?: string; height?: number }) {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: theme.surfaceSoft }]}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, borderRadius: height / 2, backgroundColor: color ?? theme.accent }} />
    </View>
  );
}

export function ScreenHeader({ title, subtitle, isAr, right }: { title: string; subtitle?: string; isAr: boolean; right?: React.ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
      <TouchableOpacity testID="khan-back" accessibilityRole="button" accessibilityLabel={isAr ? 'رجوع' : 'Back'}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        style={[styles.headerBtn, { backgroundColor: theme.surface }]}>
        <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={22} color={theme.text} />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text numberOfLines={1} style={[styles.headerSub, { color: theme.muted }, isAr && styles.rtl]}>{subtitle}</Text> : null}
        <Text numberOfLines={1} style={[styles.headerTitle, { color: theme.text }, isAr && styles.rtl]}>{title}</Text>
      </View>
      {right ?? <View style={styles.headerBtn} />}
    </View>
  );
}

export const styles = StyleSheet.create({
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  kind: { alignItems: 'center', justifyContent: 'center' },
  meterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meter: { flexDirection: 'row', gap: 3 },
  meterCell: { width: 16, height: 6, borderRadius: 3 },
  meterLabel: { fontSize: 12, fontWeight: '600' },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  stripCell: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 12, height: 12, borderRadius: 4, borderWidth: 1 },
  legendText: { fontSize: 11 },
  track: { width: '100%', overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerSub: { fontSize: 12, fontWeight: '600' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
});
