import React, { useMemo, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { useSubscription, type SubscriptionDuration } from '../src/subscriptions/SubscriptionContext';
import { stabilizeMixedMathText } from '../src/utils/bidi';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import { RiseIn } from '../src/onboarding/motion';
import { FeatureList, PlanPop, ReviewsRow, TrialTimeline } from '../src/onboarding/PaywallParts';
import { PAYWALL_REVIEWS } from '../src/config/paywallReviews';
import { haptic } from '../src/utils/haptics';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';
import OnboardingPaywall from '../src/onboarding/OnboardingPaywall';

const DURATION_ORDER: SubscriptionDuration[] = ['monthly', 'semester', 'annual'];

export default function SubscriptionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ source?: string | string[] }>();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const {
    currentTier,
    currentPeriodEndsAt,
    hasRevenueCatConfig,
    isLoading: subscriptionLoading,
    packagesByDuration,
    displayPlans,
    purchaseDuration,
    restorePurchases,
  } = useSubscription();
  const [selectedKey, setSelectedKey] = useState<SubscriptionDuration>('annual');
  const [busy, setBusy] = useState(false);
  const source = Array.isArray(params.source) ? params.source[0] : params.source;
  const isOnboardingFlow = source === 'onboarding';

  const plans = useMemo(() => DURATION_ORDER.map((key) => ({
    key,
    title: isAr
      ? ({ monthly: 'شهري', semester: 'فصلي', annual: 'سنوي' } as const)[key]
      : ({ monthly: 'Monthly', semester: 'Semester', annual: 'Annual' } as const)[key],
    period: isAr
      ? ({ monthly: 'كل شهر', semester: 'كل فصل دراسي', annual: 'كل سنة' } as const)[key]
      : ({ monthly: 'Billed monthly', semester: 'Billed per semester', annual: 'Billed yearly' } as const)[key],
    ...displayPlans[key],
  })), [displayPlans, isAr]);

  const selectedPlan = plans.find((plan) => plan.key === selectedKey) ?? plans[2];
  const selectedPackage = packagesByDuration[selectedKey];
  const isPremiumActive = currentTier !== 'free';
  const renewalDate = currentPeriodEndsAt ? new Date(currentPeriodEndsAt) : null;
  const renewalLabel = renewalDate && !Number.isNaN(renewalDate.valueOf())
    ? renewalDate.toLocaleDateString(isAr ? 'ar-JO-u-nu-latn' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;
  const canPurchase = hasRevenueCatConfig && !!selectedPackage && selectedPlan.priceSource === 'store';

  const handleBack = () => {
    if (isOnboardingFlow) {
      void continueAfterPaywall();
      return;
    }
    if (navigation.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/profile');
  };

  // After the paywall the teacher-led placement check builds the personal plan.
  const continueAfterPaywall = async () => {
    await saveJourneyStage('placement').catch(() => {});
    router.replace('/placement');
  };

  if (isOnboardingFlow) {
    return <OnboardingPaywall isAr={isAr} onDone={continueAfterPaywall} />;
  }
  // Tester tools replay: show the onboarding paywall without touching the journey.
  if (source === 'tester-replay') {
    return <OnboardingPaywall isAr={isAr} onDone={async () => { if (navigation.canGoBack()) router.back(); else router.replace('/(tabs)/profile'); }} />;
  }


  const handlePrimaryAction = async () => {
    if (isPremiumActive) {
      try {
        await Linking.openURL('https://apps.apple.com/account/subscriptions');
      } catch {
        Alert.alert(
          isAr ? 'إدارة الاشتراك' : 'Manage subscription',
          isAr ? 'يمكنك إدارة اشتراكك من إعدادات المتجر.' : 'Manage your subscription in your store account settings.',
        );
      }
      return;
    }
    if (!canPurchase) return;

    setBusy(true);
    try {
      const result = await purchaseDuration(selectedKey);
      if (result === 'unavailable') {
        Alert.alert(
          isAr ? 'الشراء غير متاح مؤقتاً' : 'Purchases are temporarily unavailable',
          isAr ? 'يرجى المحاولة مرة أخرى بعد قليل.' : 'Please try again shortly.',
        );
      } else if (result === 'purchased') {
        if (isOnboardingFlow) {
          await continueAfterPaywall();
          return;
        }
        Alert.alert(
          isAr ? 'تم تفعيل الاشتراك' : 'Subscription active',
          isAr ? 'تم تأكيد اشتراكك من المتجر.' : 'Your subscription was confirmed by the store.',
        );
      }
    } catch {
      Alert.alert(
        isAr ? 'تعذر إكمال العملية' : 'Could not complete purchase',
        isAr ? 'يرجى المحاولة مرة أخرى.' : 'Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    if (!hasRevenueCatConfig) return;
    setBusy(true);
    try {
      const restored = await restorePurchases();
      if (restored && isOnboardingFlow) {
        await continueAfterPaywall();
        return;
      }
      Alert.alert(
        restored ? (isAr ? 'تمت الاستعادة' : 'Purchases restored') : (isAr ? 'لم يتم العثور على اشتراك' : 'No active subscription found'),
        restored
          ? (isAr ? 'تمت مزامنة اشتراكك مع هذا الجهاز.' : 'Your subscription is synced with this device.')
          : (isAr ? 'لم نعثر على اشتراك نشط لهذا الحساب.' : 'There is no active subscription to restore.'),
      );
    } catch {
      Alert.alert(
        isAr ? 'تعذرت الاستعادة' : 'Could not restore purchases',
        isAr ? 'يرجى المحاولة مرة أخرى.' : 'Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const trialSteps = selectedPlan.trialDays > 0 ? [
    { icon: 'lock-open-outline' as const, title: isAr ? 'اليوم' : 'Today', detail: isAr ? 'افتح كل الدروس والتدريب الموجّه.' : 'Unlock every lesson and guided practice.' },
    { icon: 'notifications-outline' as const, title: isAr ? `اليوم ${Math.max(1, selectedPlan.trialDays - 2)}` : `Day ${Math.max(1, selectedPlan.trialDays - 2)}`, detail: isAr ? 'نذكّرك قبل انتهاء الفترة التجريبية.' : 'We remind you before your trial ends.' },
    { icon: 'card-outline' as const, title: isAr ? `اليوم ${selectedPlan.trialDays}` : `Day ${selectedPlan.trialDays}`, detail: isAr ? 'يبدأ الاشتراك ما لم تلغِه قبلها.' : 'Your subscription starts unless you cancel before.' },
  ] : null;
  const features = [
    { icon: 'play-circle-outline' as const, text: isAr ? 'كل دروس منهج التوجيهي مع الأستاذ' : 'Every Tawjihi lesson with your teacher' },
    { icon: 'checkmark-done-outline' as const, text: isAr ? 'تدريب موجّه مع تغذية راجعة فورية' : 'Guided practice with instant feedback' },
    { icon: 'sparkles-outline' as const, text: isAr ? 'مساعد ذكي يشرح الحل خطوة بخطوة' : 'AI helper that explains each step' },
    { icon: 'trending-up-outline' as const, text: isAr ? 'خطتك الشخصية وتقدمك محفوظان' : 'Your personal plan and progress, saved' },
  ];

  const primaryLabel = isPremiumActive
    ? (isAr ? 'إدارة الاشتراك' : 'Manage subscription')
    : selectedPlan.trialDays > 0
        ? (isAr ? 'ابدأ الفترة التجريبية' : 'Start free trial')
        : (isAr ? `متابعة مع ${selectedPlan.title}` : `Continue with ${selectedPlan.title}`);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: Math.max(insets.bottom, 12) + 20 },
        ]}
      >
        <View style={[styles.header, isAr && styles.rowRtl]}>
          <TouchableOpacity
            testID="paywall-back"
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'رجوع' : 'Go back'}
            onPress={handleBack}
            style={styles.backButton}
          >
            <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={22} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{isAr ? 'الاشتراك' : 'Premium'}</Text>
          <View style={styles.backButton} />
        </View>

        <RiseIn delay={40} distance={22} style={styles.hero}>
          <View style={[styles.heroMark, { backgroundColor: theme.accentSurface, borderColor: theme.glassBorder }]}>
            <Ionicons name="sparkles-outline" size={23} color={theme.accent} />
          </View>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>{isAr ? 'دعمك في التوجيهي' : 'YOUR EXAM-SEASON COMPANION'}</Text>
          <Text style={[styles.heroTitle, { color: theme.text }, isAr && styles.arabicText]}>
            {isAr ? 'كل فكرة أوضح، خطوة بخطوة' : 'Make every idea click.'}
          </Text>
          <Text style={[styles.heroCopy, { color: theme.muted }, isAr && styles.arabicText]}>
            {isAr
              ? 'دروس مركزة، أمثلة محلولة، وتدريب يساعدك تدخل الامتحان بثقة.'
              : 'Focused lessons, worked examples, and practice for a steadier exam day.'}
          </Text>
        </RiseIn>

        {/* Empty until the owner records the paywall clip; renders nothing meanwhile. */}
        <TeacherVideoPanel clipId="paywall" isAr={isAr} compact voice />

        <View style={[styles.featureCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <FeatureList items={features} isAr={isAr} delay={260} />
        </View>

        <ReviewsRow reviews={PAYWALL_REVIEWS} isAr={isAr} />

        {isPremiumActive ? (
          <View style={[styles.activeNote, { backgroundColor: theme.surface, borderColor: theme.border }]} testID="subscription-active">
            <Ionicons name="checkmark-circle" size={19} color={theme.success} />
            <Text style={[styles.activeText, { color: theme.text }, isAr && styles.arabicText]}>
              {isAr
                ? `اشتراكك نشط${renewalLabel ? ` حتى ${renewalLabel}` : ''}.`
                : `Your subscription is active${renewalLabel ? ` through ${renewalLabel}` : ''}.`}
            </Text>
          </View>
        ) : null}

        <View style={[styles.sectionHeader, isAr && styles.rowRtl]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{isAr ? 'اختر المدة' : 'Choose your plan'}</Text>
          <Text style={[styles.sectionAside, { color: theme.muted }]}>{isAr ? 'إلغاء في أي وقت' : 'Cancel anytime'}</Text>
        </View>

        <RiseIn delay={520} style={styles.planList}>
          {plans.map((plan) => {
            const selected = plan.key === selectedKey;
            const annual = plan.key === 'annual';
            return (
              <PlanPop key={plan.key} selected={selected}>
              <TouchableOpacity
                testID={`plan-${plan.key}`}
                accessibilityRole="radio"
                aria-checked={selected}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  if (plan.key !== selectedKey) haptic.select();
                  setSelectedKey(plan.key);
                }}
                activeOpacity={0.85}
                style={[
                  styles.planCard,
                  { backgroundColor: theme.surface, borderColor: selected ? theme.accent : theme.border },
                  selected && { backgroundColor: theme.accentSurface },
                ]}
              >
                <View style={[styles.planCopy, isAr && styles.rowRtl]}>
                  <View style={[styles.radio, { borderColor: selected ? theme.accent : theme.muted }]}>
                    {selected ? <View style={[styles.radioDot, { backgroundColor: theme.accent }]} /> : null}
                  </View>
                  <View style={[styles.planNameBlock, isAr && styles.alignEnd]}>
                    <View style={[styles.planNameRow, isAr && styles.rowRtl]}>
                      <Text style={[styles.planName, { color: theme.text }]}>{plan.title}</Text>
                      {annual ? (
                        <View style={[styles.bestValue, { backgroundColor: theme.accentSurface, borderColor: theme.glassBorder }]}>
                          <Text style={[styles.bestValueText, { color: theme.accent }]}>{isAr ? 'أفضل قيمة' : 'BEST VALUE'}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={[styles.planPeriod, { color: theme.muted }]}>{plan.period}</Text>
                  </View>
                  <View style={[styles.priceBlock, isAr && styles.alignStart]}>
                    <Text style={[styles.price, { color: theme.text }]}>{stabilizeMixedMathText(plan.price, isAr)}</Text>
                    {plan.priceSource === 'reference' ? (
                      <Text style={[styles.referenceLabel, { color: theme.muted }]}>{isAr ? 'دولار أمريكي' : 'USD'}</Text>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
              </PlanPop>
            );
          })}
        </RiseIn>

        {trialSteps && !isPremiumActive ? (
          <View style={[styles.featureCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }, isAr && styles.arabicText]}>
              {isAr ? 'كيف تعمل الفترة التجريبية' : 'How your free trial works'}
            </Text>
            <TrialTimeline key={`${selectedKey}-${selectedPlan.trialDays}`} steps={trialSteps} isAr={isAr} delay={680} />
          </View>
        ) : null}

        <View style={[styles.trialNote, { borderColor: theme.glassBorder, backgroundColor: theme.accentSurface }, isAr && styles.rowRtl]}>
          <Ionicons name="time-outline" size={17} color={theme.accent} />
          <Text style={[styles.trialText, { color: theme.text }, isAr && styles.arabicText]}>
            {selectedPlan.trialDays > 0
              ? (isAr
                ? `${selectedPlan.trialDays} أيام تجريبية للمشتركين الجدد المؤهلين فقط؛ يؤكد المتجر أهليتك قبل الشراء.`
                : `${selectedPlan.trialDays}-day free trial for eligible new subscribers; the store confirms eligibility before purchase.`)
              : (isAr
                ? 'راجع السعر وفترة الاشتراك في المتجر قبل تأكيد الشراء.'
                : 'Review the price and renewal period in the store before confirming your purchase.')}
          </Text>
        </View>

        {!canPurchase && !isPremiumActive ? (
          <View testID="purchases-unavailable" style={[styles.unavailableNote, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
            <Ionicons name="time-outline" size={17} color={theme.muted} />
            <Text style={[styles.unavailableText, { color: theme.muted }, isAr && styles.arabicText]}>
              {isAr ? 'الشراء غير متاح مؤقتاً.' : 'Purchases are temporarily unavailable.'}
            </Text>
          </View>
        ) : null}

        <TurnlyButton
          testID="paywall-primary"
          label={primaryLabel}
          onPress={handlePrimaryAction}
          disabled={busy || subscriptionLoading || (!isPremiumActive && !canPurchase)}
          style={[styles.primaryButton, isPremiumActive && { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Text style={[styles.primaryText, { color: isPremiumActive ? theme.text : theme.primaryButtonInk }, isAr && styles.arabicText]}>
            {stabilizeMixedMathText(busy ? (isAr ? 'جارٍ...' : 'Please wait…') : primaryLabel, isAr)}
          </Text>
          {!isPremiumActive ? <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={17} color={theme.primaryButtonInk} /> : null}
        </TurnlyButton>

        {isOnboardingFlow ? (
          <TouchableOpacity
            testID="paywall-continue-free"
            accessibilityRole="button"
            onPress={() => { void continueAfterPaywall(); }}
            style={styles.continueFree}
          >
            <Text style={[styles.continueFreeText, { color: theme.muted }, isAr && styles.arabicText]}>
              {isAr ? 'المتابعة بالخطة المجانية' : 'Continue with the free plan'}
            </Text>
          </TouchableOpacity>
        ) : null}

        <Text style={[styles.renewalTerms, { color: theme.muted }, isAr && styles.arabicText]}>
          {stabilizeMixedMathText(
            selectedPlan.trialDays > 0
              ? (isAr
                ? `بعد الفترة التجريبية: ${selectedPlan.price}، ${selectedPlan.period}. `
                : `After the trial: ${selectedPlan.price}. ${selectedPlan.period}. `)
              : `${selectedPlan.price}. ${selectedPlan.period}. `,
            isAr,
          )}
          {isAr
            ? 'يتجدد الاشتراك تلقائياً ما لم يتم إلغاؤه قبل 24 ساعة على الأقل من نهاية الفترة. تُحصّل الدفعة من حساب المتجر، ويمكنك إدارة الاشتراك أو إلغاؤه من إعدادات الحساب.'
            : 'Subscription renews automatically unless canceled at least 24 hours before the current period ends. Payment is charged to your store account; manage or cancel in account settings.'}
        </Text>

        <View style={[styles.footerLinks, isAr && styles.rowRtl]}>
          <TouchableOpacity testID="paywall-restore" onPress={handleRestore} disabled={!hasRevenueCatConfig || busy}>
            <Text style={[styles.link, { color: hasRevenueCatConfig ? theme.accent : theme.muted }]}>{isAr ? 'استعادة المشتريات' : 'Restore purchases'}</Text>
          </TouchableOpacity>
          <View style={[styles.linkDivider, { backgroundColor: theme.border }]} />
          <TouchableOpacity testID="paywall-terms" onPress={() => router.push('/legal?document=terms')}>
            <Text style={[styles.link, { color: theme.muted }]}>{isAr ? 'الشروط' : 'Terms'}</Text>
          </TouchableOpacity>
          <View style={[styles.linkDivider, { backgroundColor: theme.border }]} />
          <TouchableOpacity testID="paywall-privacy" onPress={() => router.push('/legal?document=privacy')}>
            <Text style={[styles.link, { color: theme.muted }]}>{isAr ? 'الخصوصية' : 'Privacy'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  rowRtl: {},
  alignEnd: {},
  alignStart: {},
  arabicText: { writingDirection: 'rtl', textAlign: 'right' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 42 },
  backButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold' },
  hero: { alignItems: 'center', paddingTop: 4, paddingBottom: 8 },
  heroMark: { width: 48, height: 48, borderWidth: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  eyebrow: { fontSize: 11, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '600', letterSpacing: 1.4 },
  heroTitle: { fontSize: 29, lineHeight: 38, fontFamily: 'CormorantGaramond_600SemiBold', fontWeight: '600', textAlign: 'center', marginTop: 4 },
  heroCopy: { fontSize: 14, lineHeight: 21, fontFamily: 'IBM Plex Sans Arabic', textAlign: 'center', maxWidth: 330, marginTop: 2 },
  featureCard: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 12 },
  benefitLine: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 17 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  benefitText: { fontSize: 11, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '500' },
  activeNote: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 11 },
  activeText: { flex: 1, fontSize: 13, lineHeight: 19, fontFamily: 'IBM Plex Sans Arabic' },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 1 },
  sectionTitle: { fontSize: 19, fontFamily: 'Cairo_700Bold' },
  sectionAside: { fontSize: 12, fontFamily: 'IBM Plex Sans Arabic' },
  planList: { gap: 9 },
  planCard: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  planCopy: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 9, height: 9, borderRadius: 5 },
  planNameBlock: { flex: 1, alignItems: 'flex-start' },
  planNameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  planName: { fontSize: 15, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '600' },
  bestValue: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  bestValueText: { fontSize: 9, letterSpacing: 0.5, fontWeight: '700', fontFamily: 'IBM Plex Sans Arabic' },
  planPeriod: { fontSize: 11, fontFamily: 'IBM Plex Sans Arabic', marginTop: 1 },
  priceBlock: { alignItems: 'flex-end', maxWidth: 125 },
  price: { fontSize: 16, fontWeight: '700', fontFamily: 'IBM Plex Sans Arabic', fontVariant: ['tabular-nums'] },
  referenceLabel: { fontSize: 9, fontFamily: 'IBM Plex Sans Arabic', marginTop: 1, textAlign: 'right' },
  trialNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, borderWidth: 1, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 10 },
  trialText: { flex: 1, fontSize: 12, lineHeight: 18, fontFamily: 'IBM Plex Sans Arabic' },
  unavailableNote: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  unavailableText: { fontSize: 13, fontFamily: 'IBM Plex Sans Arabic' },
  primaryButton: { width: '100%', minHeight: 54 },
  continueFree: { minHeight: 40, alignItems: 'center', justifyContent: 'center', marginTop: -7 },
  continueFreeText: { fontSize: 13, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '600', textDecorationLine: 'underline' },
  primaryText: { fontSize: 16, fontWeight: '700', fontFamily: 'IBM Plex Sans Arabic' },
  renewalTerms: { fontSize: 11, lineHeight: 17, fontFamily: 'IBM Plex Sans Arabic', textAlign: 'center', marginTop: -5 },
  footerLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 13, paddingTop: 1, paddingBottom: 4 },
  link: { fontSize: 12, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '500' },
  linkDivider: { width: 1, height: 14 },
});
