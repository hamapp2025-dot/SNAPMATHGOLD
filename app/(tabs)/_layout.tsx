import React from 'react';
import { Tabs } from 'expo-router';
import LuxuryTabBar from '../../components/LuxuryTabBar';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { useT } from '../../src/config/LanguageContext';

export default function TabsLayout() {
  const { theme } = useAppTheme();
  const { isAr, t } = useT();

  return (
    <Tabs
      tabBar={(props) => <LuxuryTabBar {...props} theme={theme} isAr={isAr} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabHome'),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: isAr ? 'استكشف' : 'Explore',
        }}
      />
      <Tabs.Screen
        name="ai-chat"
        options={{
          title: t('tabCoach'),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: isAr ? 'المحفوظات' : 'Bookmarks',
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: t('tabPractice'),
          href: null,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: isAr ? 'التقدم' : 'Progress',
          tabBarAccessibilityLabel: isAr ? 'فتح التقدم' : 'Open progress',
          href: null,
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: isAr ? 'الترتيب' : 'League',
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabProfile'),
        }}
      />

      <Tabs.Screen name="exams" options={{ href: null }} />
      <Tabs.Screen name="curriculum" options={{ href: null }} />
      <Tabs.Screen name="parent" options={{ href: null }} />
    </Tabs>
  );
}

