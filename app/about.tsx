import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SampleFounderAvatar from '../components/SampleFounderAvatar';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton, GlassCard } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { withAlpha } from '../src/theme/colorUtils';
import { useT } from '../src/config/LanguageContext';
import { getInitials, runtimeConfig } from '../src/config/runtimeConfig';
import { founderMedia } from '../src/media/founderMedia';

/** About SnapMath: the founder's story lives here, not on the student's profile. */
export default function AboutScreen() {
  const { isAr } = useT();
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation();
  const align = { textAlign: isAr ? 'right' as const : 'left' as const };
  const founderImageSource = founderMedia.founderImageSource;

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 32 }]}>
        <View style={s.header}>
          <TurnlyButton testID="about-back" variant="ghost" small label={isAr ? 'رجوع' : 'Back'} onPress={() => (navigation.canGoBack() ? router.back() : router.replace('/settings'))}>
            <Ionicons name={isAr ? 'arrow-forward' : 'arrow-back'} size={22} color={theme.text} />
          </TurnlyButton>
          <Text variant="heading" style={[s.title, { color: theme.text }, align]}>{isAr ? 'عن SnapMath' : 'About SnapMath'}</Text>
        </View>

        <GlassCard style={s.card}>
          <Text style={[s.body, { color: theme.text }, align]}>
            {isAr
              ? 'SnapMath تطبيق لتحضير رياضيات التوجيهي الأردني: دروس قصيرة، أمثلة محلولة، تدريب يومي وحلّ المسائل بالكاميرا.'
              : 'SnapMath prepares Jordanian Tawjihi students for the math exam: short lessons, worked examples, daily practice and camera problem solving.'}
          </Text>
        </GlassCard>

        <GlassCard style={[s.card, s.founderRow]}>
          {founderImageSource ? (
            <View style={[s.avatar, { backgroundColor: withAlpha(theme.accent, 0.14), borderColor: withAlpha(theme.accent, 0.28) }]}>
              <Image source={founderImageSource} style={s.avatarImage} />
            </View>
          ) : (
            <SampleFounderAvatar theme={theme} initials={getInitials(runtimeConfig.founderName)} size={54} />
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[s.name, { color: theme.text }, align]}>{runtimeConfig.founderName}</Text>
            <Text style={[s.role, { color: theme.accent }, align]}>{isAr ? runtimeConfig.founderTitleAr : runtimeConfig.founderTitleEn}</Text>
            <Text style={[s.body, { color: theme.muted }, align]}>{isAr ? runtimeConfig.founderMessageAr : runtimeConfig.founderMessageEn}</Text>
            <TouchableOpacity testID="about-textbook" activeOpacity={0.85} onPress={() => router.push('/textbook')} style={[s.btn, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
              <Ionicons name="document-text-outline" size={16} color={theme.accent} />
              <Text style={[s.btnText, { color: theme.accent }]}>{isAr ? 'افتح الكتاب المدرسي' : 'Open textbook'}</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 26, lineHeight: 34 },
  card: { padding: 16, gap: 8 },
  founderRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 27, borderWidth: 1, overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  name: { fontSize: 16, fontWeight: '700' },
  role: { fontSize: 13, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 22 },
  btn: { marginTop: 8, alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { fontSize: 13, fontWeight: '700' },
});
