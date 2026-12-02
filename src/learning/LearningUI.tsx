import React from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';
import { useT } from '../config/LanguageContext';
import { TurnlyText } from '../components/TurnlyText';
import { TurnlyButton } from '../components/TurnlyUI';
import { withAlpha } from '../theme/colorUtils';
import { stabilizeMixedMathText } from '../utils/bidi';
import { getLocalizedQuestionOption } from '../utils/questionOptions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SmoothProgressBar } from '../onboarding/motion';

/** `heroTop`: the first child is a full-bleed video that starts under the status bar. */
export function LearningScreen({ children, contentStyle, heroTop = false }: { children: React.ReactNode; contentStyle?: StyleProp<ViewStyle>; heroTop?: boolean }) {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={[ui.root, { backgroundColor: theme.bg }]} contentContainerStyle={[ui.content, { paddingTop: heroTop ? 0 : insets.top + 18, paddingBottom: insets.bottom + 32 }, contentStyle]} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

export function LearningHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  return (
    <View style={[ui.header, isAr && ui.rowRtl]}>
      {onBack ? (
        <TurnlyButton variant="glass" small label={isAr ? 'رجوع' : 'Back'} onPress={onBack} style={ui.back}>
          <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={19} color={theme.text} />
        </TurnlyButton>
      ) : null}
      <TurnlyText variant="heading" style={[ui.headerTitle, { color: theme.text }, isAr && ui.textRtl]}>{title}</TurnlyText>
    </View>
  );
}

export function LearningProgress({ value, label, inverse = false }: { value: number; label?: string; inverse?: boolean }) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  return (
    <View style={ui.progressWrap} accessibilityLabel={label}>
      <SmoothProgressBar value={value} rtl={isAr} color={theme.gold} trackColor={inverse ? 'rgba(243,238,226,0.18)' : theme.surfaceSoft} />
      {label ? <TurnlyText style={[ui.progressLabel, { color: inverse ? '#C9CDDB' : theme.muted }]}>{label}</TurnlyText> : null}
    </View>
  );
}

export function LearningCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { theme } = useAppTheme();
  return <View style={[ui.card, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>{children}</View>;
}

export function LearningPrimaryAction({
  label,
  onPress,
  icon,
  disabled,
  secondary = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  secondary?: boolean;
  testID?: string;
}) {
  const { theme } = useAppTheme();
  return (
    <TurnlyButton testID={testID} variant={secondary ? 'ghost' : undefined} label={label} onPress={onPress} disabled={disabled} style={ui.action}>
      <TurnlyText style={[ui.actionText, { color: secondary ? theme.accent : theme.primaryButtonInk }]}>{label}</TurnlyText>
      {icon ? <Ionicons name={icon} size={17} color={secondary ? theme.accent : theme.primaryButtonInk} /> : null}
    </TurnlyButton>
  );
}

export function LearningQuestionCard({
  prompt,
  options,
  selected,
  onSelect,
  disabled,
  questionNumber,
}: {
  prompt: string;
  options: string[];
  selected: number | null;
  onSelect: (index: number) => void;
  disabled?: boolean;
  questionNumber?: string;
}) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  return (
    <LearningCard>
      {questionNumber ? <TurnlyText style={[ui.questionNumber, { color: theme.accent }, isAr && ui.textRtl]}>{questionNumber}</TurnlyText> : null}
      <TurnlyText style={[ui.prompt, { color: theme.text, fontWeight: '700' }, isAr && ui.textRtl]}>{stabilizeMixedMathText(prompt, isAr)}</TurnlyText>
      <View style={ui.options} accessibilityRole="radiogroup" accessibilityLabel={isAr ? 'خيارات الإجابة' : 'Answer choices'}>
        {options.map((option, index) => {
          const active = selected === index;
          return (
            <TurnlyButton
              key={`${index}-${option}`}
              testID={`learning-option-${index}`}
              variant="outline"
              label={`${isAr ? 'الخيار' : 'Option'} ${index + 1}: ${option}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              aria-checked={active}
              onPress={() => onSelect(index)}
              disabled={disabled}
              style={[
                ui.option,
                isAr && ui.rowRtl,
                { borderColor: active ? theme.accent : theme.border, backgroundColor: active ? theme.accentSurface : theme.surface },
              ]}>
              <View style={[ui.optionIndex, { borderColor: active ? theme.accent : theme.border, backgroundColor: active ? theme.accent : theme.surface }]}>
                <TurnlyText style={{ color: active ? theme.primaryInk : theme.muted }}>{String.fromCharCode(65 + index)}</TurnlyText>
              </View>
              <TurnlyText style={[ui.optionText, { color: theme.text }, isAr && ui.textRtl]}>{stabilizeMixedMathText(getLocalizedQuestionOption(option, isAr), isAr)}</TurnlyText>
            </TurnlyButton>
          );
        })}
      </View>
    </LearningCard>
  );
}

export function LearningNotice({ children, tone = 'muted' }: { children: string; tone?: 'muted' | 'danger' }) {
  const { theme } = useAppTheme();
  return (
    <View style={[ui.notice, { backgroundColor: tone === 'danger' ? withAlpha(theme.danger, 0.12) : theme.surfaceSoft, borderColor: tone === 'danger' ? theme.danger : theme.border }]}>
      <TurnlyText style={{ color: tone === 'danger' ? theme.danger : theme.muted }}>{children}</TurnlyText>
    </View>
  );
}

const ui = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 48, paddingBottom: 44, gap: 16 },
  header: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  rowRtl: {},
  textRtl: { textAlign: 'right' },
  back: { width: 42, minHeight: 42, paddingHorizontal: 0 },
  headerTitle: { flex: 1, fontSize: 22 },
  progressWrap: { gap: 6 },
  progressTrack: { height: 7, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  progressLabel: { fontSize: 12 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 12 },
  action: { width: '100%', minHeight: 54 },
  actionText: { fontSize: 15 },
  questionNumber: { fontSize: 13 },
  prompt: { fontSize: 20, lineHeight: 30 },
  options: { gap: 9, marginTop: 5 },
  option: { minHeight: 52, justifyContent: 'flex-start', borderRadius: 15, paddingHorizontal: 12, gap: 10 },
  optionIndex: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, fontSize: 15, lineHeight: 22 },
  notice: { borderWidth: 1, borderRadius: 15, padding: 14 },
});
