import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { TurnlyText } from '../src/components/TurnlyText';
import { TurnlyButton, GlassCard } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { LEGAL_LAST_UPDATED, fillLegalText, legalDocuments } from '../src/legal/documents';
import { SUPPORT_EMAIL } from '../src/config/contact';

export default function LegalScreen() {
  const { document } = useLocalSearchParams<{ document?: string }>();
  const content = legalDocuments[document === 'privacy' ? 'privacy' : 'terms'];
  const { isAr } = useT();
  const language = isAr ? 'ar' : 'en';
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation();
  const textStyle = { color: theme.text, textAlign: isAr ? 'right' as const : 'left' as const };
  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 32 }]}>
        <View style={[styles.header, isAr && { flexDirection: 'row-reverse' }]}>
          <TurnlyButton testID="legal-back" variant="ghost" small label={isAr ? 'رجوع' : 'Back'} onPress={() => navigation.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}>
            <Ionicons name={isAr ? 'arrow-forward' : 'arrow-back'} size={22} color={theme.text} />
          </TurnlyButton>
          <TurnlyText variant="heading" style={[styles.title, textStyle]}>{content[language]}</TurnlyText>
        </View>
        <TurnlyText style={[textStyle, { color: theme.muted }]}>{LEGAL_LAST_UPDATED[language]}</TurnlyText>
        {content.sections.map((section, index) => (
          <GlassCard key={section.en} style={styles.section}>
            <TurnlyText variant="heading" style={[styles.sectionTitle, textStyle]}>{index + 1}. {section[language]}</TurnlyText>
            {section.paragraphs.map(paragraph => <TurnlyText key={paragraph.en} style={textStyle}>{fillLegalText(paragraph[language], SUPPORT_EMAIL)}</TurnlyText>)}
          </GlassCard>
        ))}
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1 }, content: { paddingHorizontal: 18, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontSize: 28 }, sectionTitle: { fontSize: 23 }, section: { gap: 12 },
});
