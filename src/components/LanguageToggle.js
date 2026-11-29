import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TurnlyText as Text } from './TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from './TurnlyTouchable';
import { useT } from '../config/LanguageContext';
import { useAppTheme } from '../theme/ThemeContext';
import { withAlpha } from '../theme/colorUtils';

export default function LanguageToggle() {
  const { lang, setLang, t, isAr } = useT();
  const { theme } = useAppTheme();
  const options = [
    {
      key: 'en',
      label: t('langEn'),
      accessibilityLabel: isAr ? 'اللغة الإنجليزية' : 'English',
    },
    {
      key: 'ar',
      label: t('langAr'),
      accessibilityLabel: isAr ? 'اللغة العربية' : 'Arabic',
    },
  ];

  return (
    <View
      style={[
        s.wrap,
        {
          backgroundColor: theme.surfaceSoft,
          borderColor: theme.border,
          shadowColor: theme.logoShadow,
        },
      ]}>
      {options.map((option) => {
        const selected = lang === option.key;

        return (
          <TouchableOpacity
            key={option.key}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={option.accessibilityLabel}
            accessibilityState={{ selected }}
            style={[
              s.btn,
              selected && {
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: withAlpha(theme.accent, 0.24),
                shadowColor: theme.logoShadow,
                shadowOpacity: 0.14,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 3 },
                elevation: 2,
              },
            ]}
            onPress={() => setLang(option.key)}>
            <Text
              numberOfLines={1}
              style={[
                s.label,
                option.key === 'en' ? s.labelEn : s.labelAr,
                { color: theme.text },
                selected && s.labelActive,
              ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    direction: 'ltr',
    borderWidth: 1,
    borderRadius: 16,
    padding: 3,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  btn: {
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    minWidth: 74,
  },
  label: {
    fontSize: 12,
    fontFamily: 'IBMPlexSansArabic_600SemiBold',
    letterSpacing: 0.2,
  },
  labelEn: {
    fontFamily: 'IBMPlexSansArabic_600SemiBold',
    letterSpacing: 0.2,
  },
  labelAr: {
    fontFamily: 'IBMPlexSansArabic_600SemiBold',
    letterSpacing: 0.2,
  },
  labelActive: {
    transform: [{ scale: 1.02 }],
  },
});
