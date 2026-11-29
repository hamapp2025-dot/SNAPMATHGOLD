import React, { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { useSubscription } from '../src/subscriptions/SubscriptionContext';
import { stabilizeMixedMathText } from '../src/utils/bidi';
import { withAlpha } from '../src/theme/colorUtils';

const TERMS_URL = 'https://snapmathacademy.com/terms';
const PRIVACY_URL = 'https://snapmathacademy.com/privacy';

type Plan = {
  key: 'monthly' | 'semester' | 'annual';
  title: string;
  subtitle: string;
  price: string;
  priceNote: string;
  accent: string;
  gradient: [string, string, string];
  tint: string;
  icon: keyof typeof Ionicons.glyphMap;
  ink: string;
};

function PlanCard({
  plan,
  selected,
  onSelect,
  isAr,
  theme,
}: {
  plan: Plan;
  selected: boolean;
  onSelect: () => void;
  isAr: boolean;
  theme: any;
}) {
  return (
    <TouchableOpacity
      onPress={onSelect}
      activeOpacity={0.88}
      style={[
        s.planCard,
        {
          backgroundColor: theme.surface,
          borderColor: selected ? plan.accent : theme.border,
          shadowColor: selected ? plan.accent : 'transparent',
        },
        selected && s.planCardHL,
      ]}>
      {selected ? (
        <LinearGradient colors={[plan.tint, 'rgba(255,255,255,0.01)']} style={StyleSheet.absoluteFillObject} />
      ) : null}

      <View style={[s.planToneRow, isAr && s.rowRtl]}>
        <LinearGradient colors={plan.gradient} style={s.planIconWrap}>
          <Ionicons name={plan.icon} size={18} color={plan.ink} />
        </LinearGradient>
      </View>

      <View style={[s.planHeader, isAr && s.rowRtl]}>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              s.planTitle,
              { color: theme.text },
              isAr ? s.textRtlFlow : s.textLtrFlow,
              isAr && s.textRtl,
            ]}>
            {stabilizeMixedMathText(plan.title, isAr)}
          </Text>
          <Text
            style={[
              s.planSubtitle,
              { color: theme.muted },
              isAr ? s.textRtlFlow : s.textLtrFlow,
              isAr && s.textRtl,
            ]}>
            {stabilizeMixedMathText(plan.subtitle, isAr)}
          </Text>
        </View>
      </View>

      <View style={[s.priceRow, { borderColor: selected ? plan.accent : theme.border }, selected && { backgroundColor: plan.tint }, isAr && s.rowRtl]}>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              s.priceValue,
              { color: theme.text },
              isAr ? s.textRtlFlow : s.textLtrFlow,
              isAr && s.textRtl,
            ]}>
            {stabilizeMixedMathText(plan.price, isAr)}
          </Text>
          <Text
            style={[
              s.priceNote,
              { color: theme.muted },
              isAr ? s.textRtlFlow : s.textLtrFlow,
              isAr && s.textRtl,
            ]}>
            {stabilizeMixedMathText(plan.priceNote, isAr)}
          </Text>
        </View>
        <View style={[s.radioCircle, { borderColor: selected ? plan.accent : 'rgba(255,255,255,0.2)' }, selected && { backgroundColor: plan.accent }]}>
          {selected ? <Ionicons name="checkmark" size={16} color={plan.ink} /> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function SubscriptionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const {
    billingMode,
    currentTier,
    currentPeriodEndsAt,
    hasRevenueCatConfig,
    isLoading: subscriptionLoading,
    packagesByDuration,
    purchaseDuration,
    restorePurchases,
  } = useSubscription();
  const [selectedKey, setSelectedKey] = useState<Plan['key']>('annual');
  const [loading, setLoading] = useState(false);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(tabs)/profile');
  };

  const plans: Plan[] = [
    {
      key: 'monthly',
      title: isAr ? 'شهري' : 'Monthly',
      subtitle: isAr ? 'فوترة شهرية' : 'Billed monthly',
      price: '—',
      priceNote: isAr ? 'يتجدد شهرياً' : 'Renews monthly',
      accent: theme.gold,
      gradient: theme.primaryButtonGradient,
      tint: withAlpha(theme.gold, 0.16),
      icon: 'calendar-outline',
      ink: theme.primaryButtonInk,
    },
    {
      key: 'semester',
      title: isAr ? 'فصلي' : 'Semester',
      subtitle: isAr ? 'فوترة كل ستة أشهر' : 'Billed every six months',
      price: '—',
      priceNote: isAr ? 'يتجدد كل 6 أشهر' : 'Renews every 6 months',
      accent: theme.gold,
      gradient: theme.primaryButtonGradient,
      tint: withAlpha(theme.gold, 0.16),
      icon: 'school-outline',
      ink: theme.primaryButtonInk,
    },
    {
      key: 'annual',
      title: isAr ? 'سنوي' : 'Annual',
      subtitle: isAr ? 'فوترة سنوية' : 'Billed yearly',
      price: '—',
      priceNote: isAr ? 'يتجدد سنوياً' : 'Renews yearly',
      accent: theme.gold,
      gradient: theme.primaryButtonGradient,
      tint: withAlpha(theme.gold, 0.16),
      icon: 'trophy-outline',
      ink: theme.primaryButtonInk,
    },
  ];

  const plansWithPricing = plans.map((plan) => {
    const pkg = packagesByDuration[plan.key];
    if (!pkg) return { ...plan, price: isAr ? 'غير متاح' : 'Unavailable' };

    return {
      ...plan,
      price: pkg.product.priceString || (isAr ? 'غير متاح' : 'Unavailable'),
    };
  });

  const selectedPlan = plansWithPricing.find((p) => p.key === selectedKey) ?? plansWithPricing[0];
  const selectedPackage = packagesByDuration[selectedKey];
  const renewalDate = currentPeriodEndsAt ? new Date(currentPeriodEndsAt) : null;
  const renewalLabel = renewalDate && !Number.isNaN(renewalDate.valueOf())
    ? renewalDate.toLocaleDateString(isAr ? 'ar-JO' : 'en-US', {
        month: isAr ? 'long' : 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;
  const isPremiumActive = currentTier !== 'free';
  const isCurrentSelectionActive = isPremiumActive;
  const currentPlanSummary = isPremiumActive
    ? (isAr
        ? `اشتراك Premium نشط${renewalLabel ? ` حتى ${renewalLabel}` : ''}.`
        : `Premium is active${renewalLabel ? ` through ${renewalLabel}` : ''}.`)
    : (isAr
        ? 'تتضمن جميع المدد وصول Premium نفسه.'
        : 'Every billing term includes the same Premium access.');
  const primaryActionLabel = loading || subscriptionLoading
    ? (isAr ? 'جارٍ...' : 'Loading…')
    : isCurrentSelectionActive
      ? (isAr ? 'إدارة الاشتراك' : 'Manage subscription')
    : billingMode === 'revenuecat'
      ? selectedPackage
        ? (isAr ? `اشترك في ${selectedPlan.title}` : `Subscribe to ${selectedPlan.title}`)
        : (isAr ? 'الخطة غير جاهزة بعد' : 'Plan not ready yet')
      : (isAr ? 'الشراء غير متاح هنا' : 'Purchases unavailable here');

  const handlePrimaryAction = async () => {
    if (!hasRevenueCatConfig) {
      Alert.alert(
        isAr ? 'الشراء غير متاح' : 'Purchases unavailable',
        isAr
          ? 'افتح التطبيق على جهاز iOS للوصول إلى الشراء عبر App Store.'
          : 'Open the iOS app to use App Store purchases.',
      );
      return;
    }

    if (isCurrentSelectionActive) {
      try {
        await Linking.openURL('https://apps.apple.com/account/subscriptions');
      } catch {
        Alert.alert(
          isAr ? 'إدارة الاشتراك' : 'Manage subscription',
          isAr
            ? 'يمكنك إدارة اشتراك App Store من إعدادات الجهاز.'
            : 'Manage your App Store subscription in device Settings.',
        );
      }
      return;
    }

    setLoading(true);
    try {
      const result = await purchaseDuration(selectedKey);

      if (result === 'unavailable') {
        Alert.alert(
          isAr ? 'الخطة غير جاهزة بعد' : 'Plan not ready yet',
          isAr
            ? 'لم يتم تحميل سعر هذه الخطة من App Store بعد.'
            : 'This plan’s price has not loaded from the App Store.',
        );
        return;
      }

      if (result === 'cancelled') {
        return;
      }

      Alert.alert(
        isAr ? 'تم تفعيل الاشتراك' : 'Subscription activated',
        isAr
        ? `تم تفعيل اشتراك Premium (${selectedPlan.title}).`
          : `Your Premium subscription (${selectedPlan.title}) is active.`,
      );
    } catch (_) {
      Alert.alert(
        isAr ? 'تعذر إكمال العملية' : 'Could not complete purchase',
        isAr ? 'يرجى المحاولة مرة أخرى.' : 'Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!hasRevenueCatConfig) {
      openSupport();
      return;
    }

    setLoading(true);
    try {
      const restored = await restorePurchases();
      Alert.alert(
        restored ? (isAr ? 'تمت الاستعادة' : 'Purchases restored') : (isAr ? 'لا يوجد اشتراك' : 'No active purchases found'),
        restored
          ? (isAr ? 'تمت مزامنة اشتراكك الحالي مع هذا الجهاز.' : 'Your current subscription was synced to this device.')
          : (isAr ? 'لم نعثر على مشتريات نشطة لهذا الحساب.' : 'We could not find any active purchases for this account.'),
      );
    } catch {
      Alert.alert(
        isAr ? 'تعذر الاستعادة' : 'Could not restore purchases',
        isAr ? 'يرجى المحاولة مرة أخرى.' : 'Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const openSupport = () => {
    router.push('/support');
  };

  return (
    <View style={[s.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={[s.header, isAr && s.rowRtl]}>
          <TouchableOpacity onPress={handleBack} activeOpacity={0.8}>
            <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.text} />
          </TouchableOpacity>
          <Text
            style={[
              s.headerTitle,
              { color: theme.text },
              isAr ? s.textRtlFlow : s.textLtrFlow,
            ]}>
            {stabilizeMixedMathText(isAr ? 'الاشتراك' : 'Subscription', isAr)}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Hero */}
        <View style={s.heroWrap}>
          <LinearGradient colors={theme.primaryButtonGradient} style={[s.heroIconCircle, { shadowColor: theme.gold }]}>
            <Ionicons name="trophy" size={32} color={theme.primaryButtonInk} />
          </LinearGradient>
          <Text
            style={[
              s.title,
              { color: theme.text },
              isAr ? s.textRtlFlow : s.textLtrFlow,
            ]}>
            {stabilizeMixedMathText(
              isAr ? 'اختر خطتك' : 'Choose Your Plan',
              isAr,
            )}
          </Text>
          <Text
            style={[
              s.titleSub,
              { color: theme.muted },
              isAr ? s.textRtlFlow : s.textLtrFlow,
            ]}>
            {stabilizeMixedMathText(
              isAr
                ? 'اشتراك Premium واحد، اختر المدة المناسبة لك.'
                : 'One Premium subscription. Choose the billing term that suits you.',
              isAr,
            )}
          </Text>
        </View>

        <Text
          style={[
            s.currentPlanLine,
            { color: isPremiumActive ? theme.accent : theme.muted },
            isAr ? s.textRtlFlow : s.textLtrFlow,
            isAr && s.textRtl,
          ]}>
          {stabilizeMixedMathText(currentPlanSummary, isAr)}
        </Text>

        {/* Plan cards */}
        {plansWithPricing.map((plan) => (
          <PlanCard
            key={plan.key}
            plan={plan}
            selected={selectedKey === plan.key}
            onSelect={() => setSelectedKey(plan.key)}
            isAr={isAr}
            theme={theme}
          />
        ))}

        <Text
          style={[
            s.guarantee,
            { color: theme.muted },
            isAr ? s.textRtlFlow : s.textLtrFlow,
          ]}>
          {stabilizeMixedMathText(
            billingMode === 'revenuecat'
              ? (isAr
                    ? 'تظهر الأسعار وأهلية أي عرض متاح في App Store قبل تأكيد الشراء.'
                    : 'The App Store shows the price and any eligible offer before purchase.')
              : (isAr
                  ? 'تظهر الأسعار وأهلية العروض داخل تطبيق iOS المرتبط بمتجر App Store.'
                  : 'Prices and offer eligibility appear in the iOS app connected to the App Store.'),
            isAr,
          )}
        </Text>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[s.bottom, { backgroundColor: theme.bg }]}>
        <TurnlyButton
          label={primaryActionLabel}
          onPress={handlePrimaryAction}
          disabled={loading || subscriptionLoading}
          style={[s.cta, { shadowColor: selectedPlan.accent }]}>
            <Ionicons name={billingMode === 'revenuecat' ? 'card-outline' : 'bookmark-outline'} size={18} color={theme.primaryButtonInk} />
            <Text
              style={[
                s.ctaText,
                { color: theme.primaryButtonInk },
                isAr ? s.textRtlFlow : s.textLtrFlow,
              ]}>
              {stabilizeMixedMathText(primaryActionLabel, isAr)}
            </Text>
        </TurnlyButton>

        <View style={[s.linksRow, isAr && s.rowRtl]}>
          {hasRevenueCatConfig ? (
            <TouchableOpacity onPress={handleRestore}>
              <Text style={[s.linkText, { color: theme.muted }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
                {stabilizeMixedMathText(isAr ? 'استعادة المشتريات' : 'Restore Purchases', isAr)}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={openSupport}>
              <Text style={[s.linkText, { color: theme.muted }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
                {stabilizeMixedMathText(isAr ? 'تواصل مع الدعم' : 'Contact Support', isAr)}
              </Text>
            </TouchableOpacity>
          )}
          <Text style={[s.linkDot, { color: theme.muted }]}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
            <Text style={[s.linkText, { color: theme.muted }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
              {stabilizeMixedMathText(isAr ? 'الشروط' : 'Terms', isAr)}
            </Text>
          </TouchableOpacity>
          <Text style={[s.linkDot, { color: theme.muted }]}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
            <Text style={[s.linkText, { color: theme.muted }, isAr ? s.textRtlFlow : s.textLtrFlow]}>
              {stabilizeMixedMathText(isAr ? 'الخصوصية' : 'Privacy', isAr)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 160 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  rowRtl: { flexDirection: 'row-reverse' },
  headerTitle: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold' },

  heroWrap: { alignItems: 'center', marginBottom: 24, marginTop: 8 },
  heroIconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 12, shadowColor: '#EFBC45', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 4 } },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center', fontFamily: 'Amiri_700Bold' },
  titleSub: { fontSize: 13, textAlign: 'center', marginTop: 4, lineHeight: 20, fontFamily: 'Amiri_400Regular' },
  currentPlanLine: { textAlign: 'center', fontSize: 13, lineHeight: 20, marginTop: -10, marginBottom: 18, fontFamily: 'Amiri_400Regular' },
  planCard: { borderRadius: 22, borderWidth: 1.5, padding: 18, marginBottom: 14, overflow: 'hidden' },
  planCardHL: { shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
  planToneRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  planIconWrap: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  planHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  planTitle: { fontSize: 20, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  planSubtitle: { fontSize: 13, marginTop: 2, fontFamily: 'Amiri_400Regular' },
  priceRow: { marginTop: 14, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' },
  priceValue: { fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  priceNote: { fontSize: 12, marginTop: 2, fontFamily: 'Amiri_400Regular' },
  radioCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  guarantee: { textAlign: 'center', fontSize: 13, marginTop: 6, marginBottom: 8, fontFamily: 'Amiri_400Regular' },

  bottom: { position: 'absolute', left: 20, right: 20, bottom: 24 },
  cta: { borderRadius: 28, height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: '#EFBC45', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
  ctaText: { fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  linksRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 14 },
  linkText: { fontSize: 12, fontFamily: 'Amiri_400Regular' },
  linkDot: { fontSize: 12 },
  textRtl: { textAlign: 'right' },
  textRtlFlow: { writingDirection: 'rtl' },
  textLtrFlow: { writingDirection: 'ltr' },
});
