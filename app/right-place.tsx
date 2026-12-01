import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { TurnlyText } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity } from '../src/components/TurnlyTouchable';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { withAlpha } from '../src/theme/colorUtils';
import { ALL_UNITS } from '../src/data/grade12';
import TeacherAvatar from '../src/media/TeacherAvatar';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { PopIn, RiseIn } from '../src/onboarding/motion';
import { haptic } from '../src/utils/haptics';

export default function RightPlaceScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const lessonCount = useMemo(() => ALL_UNITS.reduce((count, unit) => count + unit.lessons.length, 0), []);

  const benefits = [
    {
      icon: 'play-circle-outline' as const,
      title: isAr ? 'دروس قصيرة وواضحة' : 'Short, clear lessons',
      detail: isAr ? 'فكرة واحدة في كل خطوة' : 'One idea at a time',
    },
    {
      icon: 'checkmark-done-outline' as const,
      title: isAr ? 'تدريب بعد كل فكرة' : 'Practice after each idea',
      detail: isAr ? 'جرّب، تعلّم، ثم أعد المحاولة' : 'Try it, learn, and retry',
    },
    {
      icon: 'compass-outline' as const,
      title: isAr ? 'مسار يناسب مستواك' : 'A path shaped around you',
      detail: isAr ? 'نبدأ بتقييم قصير لإيجاد نقطة البداية' : 'A short check finds your starting point',
    },
  ];

  // The account is created after the plan reveal, so this step goes straight to the level check.
  const continueToPlacement = async () => {
    haptic.medium();
    await saveJourneyStage('placement').catch(() => {});
    router.replace('/placement');
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TeacherVideoPanel clipId="hook" isAr={isAr} compact voice />
        <RiseIn delay={120} style={styles.top}>
          <PopIn delay={80}><TeacherAvatar size={62} /></PopIn>
          <TurnlyText variant="kicker" style={[styles.kicker, { color: theme.accent }]}>
            {isAr ? 'خطوتك التالية' : 'YOUR NEXT STEP'}
          </TurnlyText>
          <TurnlyText variant="heading" style={[styles.title, { color: theme.text }, isAr && styles.rtl]}>
            {isAr ? 'أنت في المكان الصحيح!' : 'You’re in the right place!'}
          </TurnlyText>
          <TurnlyText style={[styles.subtitle, { color: theme.muted }, isAr && styles.rtl]}>
            {isAr
              ? 'سنساعدك على بناء فهم أقوى للرياضيات، خطوة بعد خطوة.'
              : 'We’ll help you build stronger math understanding, one step at a time.'}
          </TurnlyText>
        </RiseIn>

        <RiseIn delay={320}>
        <LinearGradient
          colors={[withAlpha(theme.accent, 0.2), withAlpha(theme.primary, 0.08)]}
          style={[styles.statCard, { borderColor: withAlpha(theme.accent, 0.28) }, isAr && styles.rowRtl]}
        >
          <View style={[styles.statIcon, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
            <Ionicons name="book-outline" size={22} color={theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <TurnlyText variant="number" style={[styles.statValue, { color: theme.text }]}>
              {ALL_UNITS.length} {isAr ? 'وحدات' : 'units'} · {lessonCount} {isAr ? 'دروس' : 'lessons'}
            </TurnlyText>
            <TurnlyText style={{ color: theme.muted, fontSize: 13 }}>
              {isAr ? 'في منهج الصف الثاني عشر' : 'in the Grade 12 curriculum'}
            </TurnlyText>
          </View>
        </LinearGradient>
        </RiseIn>

        <TurnlyText variant="heading" style={[styles.sectionTitle, { color: theme.text }, isAr && styles.rtl]}>
          {isAr ? 'مع سناب ماث، يمكنك:' : 'With SnapMath, you can:'}
        </TurnlyText>
        <View style={styles.benefits}>
          {benefits.map((benefit, index) => (
            <RiseIn key={benefit.title} delay={480 + index * 120}>
            <View
              style={[
                styles.benefit,
                { backgroundColor: theme.surface, borderColor: theme.border },
                isAr && styles.rowRtl,
              ]}
            >
              <View style={[styles.benefitIcon, { backgroundColor: withAlpha(theme.accent, 0.12) }]}>
                <Ionicons name={benefit.icon} size={20} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <TurnlyText style={[styles.benefitTitle, { color: theme.text }, isAr && styles.rtl]}>
                  {benefit.title}
                </TurnlyText>
                <TurnlyText style={[styles.benefitDetail, { color: theme.muted }, isAr && styles.rtl]}>
                  {benefit.detail}
                </TurnlyText>
              </View>
              <Ionicons name="checkmark-circle" size={18} color={theme.success} />
            </View>
            </RiseIn>
          ))}
        </View>

        <TurnlyTouchableOpacity
          testID="right-place-great"
          accessibilityRole="button"
          onPress={() => { void continueToPlacement(); }}
          style={[styles.primary, { backgroundColor: theme.accent }]}
        >
          <TurnlyText style={[styles.primaryText, { color: theme.primaryInk }]}>
            {isAr ? 'رائع، لنبدأ' : 'Great, let’s go'}
          </TurnlyText>
          <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={19} color={theme.primaryInk} />
        </TurnlyTouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 18 },
  top: { alignItems: 'center', gap: 8 },
  kicker: { fontSize: 12, letterSpacing: 1.4, fontWeight: '700', marginTop: 6 },
  title: { fontSize: 29, textAlign: 'center', lineHeight: 38 },
  subtitle: { fontSize: 15, lineHeight: 23, textAlign: 'center', maxWidth: 340 },
  statCard: { borderRadius: 22, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 17, fontWeight: '700', marginBottom: 3 },
  sectionTitle: { fontSize: 21, lineHeight: 28, marginTop: 2 },
  benefits: { gap: 10 },
  benefit: { minHeight: 76, borderWidth: 1, borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  benefitIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  benefitTitle: { fontSize: 15, fontWeight: '700' },
  benefitDetail: { fontSize: 13, marginTop: 2 },
  primary: { minHeight: 54, borderRadius: 999, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { fontSize: 17, fontWeight: '700' },
  guest: { alignItems: 'center', paddingVertical: 4 },
  guestText: { fontSize: 14, textDecorationLine: 'underline' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  rowRtl: { flexDirection: 'row-reverse' },
});
