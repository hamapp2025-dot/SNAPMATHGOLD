import React from 'react';
import { Stack } from 'expo-router';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { useT } from '../../src/config/LanguageContext';

export default function LearnLayout() {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  return (
    <Stack screenOptions={{ headerShown: false, animation: isAr ? 'slide_from_left' : 'slide_from_right', contentStyle: { backgroundColor: theme.bg } }}>
      <Stack.Screen name="practice" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
    </Stack>
  );
}
