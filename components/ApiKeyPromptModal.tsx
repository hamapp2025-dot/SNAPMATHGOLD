import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TurnlyText as Text, TurnlyTextInput as TextInput } from '../src/components/TurnlyText';
import { Ionicons } from '@expo/vector-icons';
import { GlassCard, TurnlyButton, TurnlySheet } from '../src/components/TurnlyUI';

import { useAppTheme } from '../src/theme/ThemeContext';
import { withAlpha } from '../src/theme/colorUtils';

type ApiKeyPromptModalProps = {
  visible: boolean;
  title: string;
  subtitle: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
  isAr: boolean;
  error?: string | null;
  hint?: string;
  saveLabel: string;
  cancelLabel: string;
};

export default function ApiKeyPromptModal({
  visible,
  title,
  subtitle,
  placeholder,
  value,
  onChangeText,
  onClose,
  onSave,
  isAr,
  error = null,
  hint,
  saveLabel,
  cancelLabel,
}: ApiKeyPromptModalProps) {
  const { theme } = useAppTheme();

  return (
    <TurnlySheet
      visible={visible}
      onClose={onClose}
      footer={
        <View style={[s.actions, isAr && s.rowRtl]}>
          <TurnlyButton variant="outline" label={cancelLabel} onPress={onClose} style={{ flex: 1 }}>
            <Text style={{ color: theme.text }}>{cancelLabel}</Text>
          </TurnlyButton>
          <TurnlyButton label={saveLabel} onPress={onSave} style={{ flex: 1 }}>
            <Text style={{ color: '#0B1530' }}>{saveLabel}</Text>
          </TurnlyButton>
        </View>
      }
    >
        <GlassCard style={s.card}>
          <View style={[s.headerRow, isAr && s.rowRtl]}>
            <View style={[s.iconWrap, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
              <Ionicons name="key-outline" size={20} color={theme.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.title, { color: theme.text }, isAr && s.textRtl]}>{title}</Text>
              <Text style={[s.subtitle, { color: theme.muted }, isAr && s.textRtl]}>{subtitle}</Text>
            </View>
          </View>

          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={theme.muted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            textContentType="none"
            selectionColor={theme.accent}
            style={[
              s.input,
              {
                backgroundColor: theme.surfaceSoft,
                borderColor: error ? theme.danger : theme.border,
                color: theme.text,
              },
              isAr && s.textRtl,
            ]}
          />

          {hint ? (
            <Text style={[s.hint, { color: theme.muted }, isAr && s.textRtl]}>{hint}</Text>
          ) : null}

          {error ? (
            <View style={[s.errorRow, isAr && s.rowRtl]}>
              <Ionicons name="alert-circle-outline" size={16} color={theme.danger} />
              <Text style={[s.errorText, { color: theme.danger }, isAr && s.textRtl]}>{error}</Text>
            </View>
          ) : null}

        </GlassCard>
    </TurnlySheet>
  );
}

const s = StyleSheet.create({
  card: {
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Amiri_700Bold',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: 'Amiri_400Regular',
  },
  input: {
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    paddingVertical: 0,
    fontSize: 14,
    fontFamily: 'Amiri_400Regular',
  },
  hint: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'Amiri_400Regular',
  },
  errorRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'Amiri_400Regular',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  textRtl: {
    textAlign: 'right',
  },
});
