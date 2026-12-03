import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText as Text } from '../components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../components/TurnlyTouchable';
import { TurnlyButton } from '../components/TurnlyUI';
import { useAppTheme } from '../theme/ThemeContext';
import { withAlpha } from '../theme/colorUtils';
import { useSubscription } from '../subscriptions/SubscriptionContext';
import referencePlanDisplay from '../subscriptions/planDisplay.json';
import { stabilizeMixedMathText } from '../utils/bidi';
import { haptic } from '../utils/haptics';
import { scheduleTrialEndReminder } from '../hooks/useNotifications';
import TeacherVideoPanel from '../media/TeacherVideoPanel';
import { RiseIn } from './motion';
import { PlanPop, TrialTimeline } from './PaywallParts';

type Duration = 'annual' | 'monthly';

function formatMoney(amount: number, currency: string, isAr: boolean) {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * BoldVoice-style two-part onboarding paywall.
 * Part 1: how the free trial works (with real dates) and a trial-end reminder toggle.
 * Part 2: choose Annual (default) or Monthly for after the trial.
 * Prices come from the store; reference prices only show when the store is unavailable,
 * and purchasing stays disabled in that case.
 */
export default function OnboardingPaywall({ isAr, onDone }: { isAr: boolean; onDone: () => Promise<void> }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const { displayPlans, packagesByDuration, hasRevenueCatConfig, isLoading, purchaseDuration, restorePurchases } = useSubscription();
  const [part, setPart] = useState<1 | 2>(1);
  const [remind, setRemind] = useState(true);
  const [selected, setSelected] = useState<Duration>('annual');
  const [busy, setBusy] = useState(false);

  const trialDays = displayPlans[selected].trialDays || displayPlans.annual.trialDays || 0;
  const locale = isAr ? 'ar-JO-u-nu-latn' : 'en-US';
  const dateAfter = (days: number) => new Date(Date.now() + days * 86400000)
    .toLocaleDateString(locale, { month: 'long', day: 'numeric' });

  const numbers = useMemo(() => {
    const amount = (key: Duration) => {
      const product = packagesByDuration[key]?.product;
      if (product && typeof product.price === 'number') return { value: product.price, currency: product.currencyCode || 'USD' };
      const ref = (referencePlanDisplay as Record<string, number | string>)[key];
      return typeof ref === 'number' ? { value: ref, currency: String(referencePlanDisplay.currency || 'USD') } : null;
    };
    const annual = amount('annual');
    const monthly = amount('monthly');
    const saving = annual && monthly && annual.currency === monthly.currency && monthly.value > 0
      ? Math.round((1 - annual.value / (monthly.value * 12)) * 100)
      : null;
    const perMonth = annual ? formatMoney(annual.value / 12, annual.currency, isAr) : null;
    return { saving: saving && saving > 0 ? saving : null, perMonth };
  }, [packagesByDuration, isAr]);

  const plans: Array<{ key: Duration; title: string; price: string; detail: string }> = [
    {
      key: 'annual',
      title: isAr ? 'سنوي' : 'Annual',
      price: displayPlans.annual.price,
      detail: numbers.perMonth ? (isAr ? `${numbers.perMonth} بالشهر، يُدفع سنوياً` : `${numbers.perMonth}/month, billed yearly`) : (isAr ? 'يُدفع سنوياً' : 'Billed yearly'),
    },
    {
      key: 'monthly',
      title: isAr ? 'شهري' : 'Monthly',
      price: displayPlans.monthly.price,
      detail: isAr ? 'يُدفع كل شهر' : 'Billed monthly',
    },
  ];
  const chosen = plans.find(plan => plan.key === selected) ?? plans[0];
  const canPurchase = hasRevenueCatConfig && !!packagesByDuration[selected] && displayPlans[selected].priceSource === 'store';
  const period = selected === 'annual' ? (isAr ? 'سنة' : 'year') : (isAr ? 'شهر' : 'month');
  const redeemLine = trialDays > 0
    ? (isAr ? `${trialDays} أيام مجاناً، بعدها ${chosen.price} كل ${period}` : `Redeem ${trialDays} days free, then ${chosen.price}/${period}`)
    : (isAr ? `${chosen.price} كل ${period}` : `${chosen.price}/${period}`);

  const steps = [
    { icon: 'lock-open-outline' as const, title: isAr ? 'اليوم' : 'Today', detail: isAr ? 'وصول كامل لكل الدروس والتدريب.' : 'Full access to every lesson and practice.' },
    { icon: 'notifications-outline' as const, title: isAr ? `اليوم ${Math.max(1, trialDays - 2)} · ${dateAfter(trialDays - 2)}` : `Day ${Math.max(1, trialDays - 2)} · ${dateAfter(trialDays - 2)}`, detail: isAr ? 'بنذكّرك إنو التجربة قرّبت تخلص.' : 'We remind you your trial is ending soon.' },
    { icon: 'card-outline' as const, title: isAr ? `اليوم ${trialDays} · ${dateAfter(trialDays)}` : `Day ${trialDays} · ${dateAfter(trialDays)}`, detail: isAr ? 'يبدأ الاشتراك إلا إذا ألغيت قبلها.' : 'Your subscription starts unless you cancel before.' },
  ];

  const purchase = async () => {
    if (!canPurchase || busy) return;
    setBusy(true);
    try {
      const result = await purchaseDuration(selected);
      if (result === 'purchased') {
        haptic.success();
        if (remind && trialDays > 0) await scheduleTrialEndReminder(trialDays, isAr).catch(() => false);
        await onDone();
        return;
      }
      if (result === 'unavailable') {
        Alert.alert(isAr ? 'الشراء غير متاح مؤقتاً' : 'Purchases are temporarily unavailable', isAr ? 'يرجى المحاولة مرة أخرى بعد قليل.' : 'Please try again shortly.');
      }
    } catch {
      Alert.alert(isAr ? 'تعذر إكمال العملية' : 'Could not complete purchase', isAr ? 'يرجى المحاولة مرة أخرى.' : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    if (!hasRevenueCatConfig || busy) return;
    setBusy(true);
    try {
      const restored = await restorePurchases();
      if (restored) { await onDone(); return; }
      Alert.alert(isAr ? 'لم يتم العثور على اشتراك' : 'No active subscription found', isAr ? 'لم نعثر على اشتراك نشط لهذا الحساب.' : 'There is no active subscription to restore.');
    } catch {
      Alert.alert(isAr ? 'تعذرت الاستعادة' : 'Could not restore purchases', isAr ? 'يرجى المحاولة مرة أخرى.' : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const unavailable = !canPurchase ? (
    <View testID="purchases-unavailable" style={[styles.note, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
      <Ionicons name="time-outline" size={16} color={theme.muted} />
      <Text style={[styles.noteText, { color: theme.muted }, isAr && styles.rtl]}>
        {isAr ? 'الشراء غير متاح مؤقتاً على هذا الجهاز. الأسعار المعروضة مرجعية.' : 'Purchases aren’t available on this device right now. Prices shown are for reference.'}
      </Text>
    </View>
  ) : null;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
        <View style={styles.header}>
          {part === 2 ? (
            <TouchableOpacity testID="paywall-back" accessibilityRole="button" accessibilityLabel={isAr ? 'رجوع' : 'Back'} onPress={() => setPart(1)} style={styles.iconBtn}>
              <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={22} color={theme.text} />
            </TouchableOpacity>
          ) : <View style={styles.iconBtn} />}
          <View style={styles.iconBtn} />
          <TouchableOpacity testID="paywall-close" accessibilityRole="button" accessibilityLabel={isAr ? 'إغلاق' : 'Close'} onPress={() => { void onDone(); }} style={styles.iconBtn}>
            <Ionicons name="close" size={22} color={theme.muted} />
          </TouchableOpacity>
        </View>

        {part === 1 ? (
          <RiseIn key="part1" distance={16}>
            <TeacherVideoPanel clipId="paywall" isAr={isAr} compact voice />
            <Text style={[styles.title, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }]}>
              {trialDays > 0
                ? (isAr ? `كيف بتشتغل تجربتك المجانية لمدة ${trialDays} أيام` : `How your free ${trialDays}-day trial works`)
                : (isAr ? 'كيف بيشتغل اشتراكك' : 'How your subscription works')}
            </Text>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <TrialTimeline steps={trialDays > 0 ? steps : steps.slice(0, 1)} isAr={isAr} delay={200} />
            </View>
            {trialDays > 0 ? (
              <View style={[styles.toggleRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Ionicons name="notifications-outline" size={20} color={theme.accent} />
                <Text style={[styles.toggleText, { color: theme.text }, isAr && styles.rtl]}>{isAr ? 'ذكّرني قبل ما تخلص التجربة' : 'Remind me before my trial ends'}</Text>
                <Switch
                  testID="paywall-remind"
                  value={remind}
                  onValueChange={value => { haptic.select(); setRemind(value); }}
                  trackColor={{ true: theme.accent, false: theme.border }}
                />
              </View>
            ) : null}
            <TurnlyButton testID="paywall-start-trial" label="" onPress={() => { haptic.medium(); setPart(2); }} style={styles.primary}>
              <Text style={[styles.primaryText, { color: theme.primaryButtonInk }]}>
                {trialDays > 0 ? (isAr ? `ابدأ تجربة ${trialDays} أيام` : `Start ${trialDays}-day trial`) : (isAr ? 'متابعة' : 'Continue')}
              </Text>
            </TurnlyButton>
            <Text style={[styles.fine, { color: theme.muted }]}>{isAr ? 'بدون دفع اليوم. ألغِ بأي وقت.' : 'Nothing to pay today. Cancel anytime.'}</Text>
          </RiseIn>
        ) : (
          <RiseIn key="part2" distance={16}>
            <Text style={[styles.title, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }]}>
              {trialDays > 0 ? (isAr ? 'اختار خطتك لبعد التجربة المجانية' : 'Pick a plan for after your free trial') : (isAr ? 'اختار خطتك' : 'Pick your plan')}
            </Text>
            <View style={styles.plans}>
              {plans.map(plan => {
                const isSel = plan.key === selected;
                return (
                  <PlanPop key={plan.key} selected={isSel}>
                    <TouchableOpacity
                      testID={`plan-${plan.key}`}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSel }}
                      onPress={() => { if (!isSel) haptic.select(); setSelected(plan.key); }}
                      activeOpacity={0.85}
                      style={[styles.plan, { backgroundColor: isSel ? withAlpha(theme.accent, 0.1) : theme.surface, borderColor: isSel ? theme.accent : theme.border }]}
                    >
                      {plan.key === 'annual' && numbers.saving ? (
                        <View style={styles.badgeWrap} pointerEvents="none">
                          <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                            <Text style={[styles.badgeText, { color: theme.primaryInk }]}>{isAr ? `وفّر ${numbers.saving}٪` : `SAVE ${numbers.saving}%`}</Text>
                          </View>
                        </View>
                      ) : null}
                      <View style={styles.planRow}>
                        <View style={[styles.radio, { borderColor: isSel ? theme.accent : theme.muted }]}>
                          {isSel ? <View style={[styles.radioDot, { backgroundColor: theme.accent }]} /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.planName, { color: theme.text }, isAr && styles.rtl]}>{plan.title}</Text>
                          <Text style={[styles.planDetail, { color: theme.muted }, isAr && styles.rtl]}>{stabilizeMixedMathText(plan.detail, isAr)}</Text>
                        </View>
                        <Text style={[styles.price, { color: theme.text }]}>{stabilizeMixedMathText(plan.price, isAr)}</Text>
                      </View>
                    </TouchableOpacity>
                  </PlanPop>
                );
              })}
            </View>
            <Text testID="paywall-redeem-line" style={[styles.redeem, { color: theme.text }]}>{stabilizeMixedMathText(redeemLine, isAr)}</Text>
            {unavailable}
            <TurnlyButton testID="paywall-primary" label="" onPress={() => { void purchase(); }} disabled={busy || isLoading || !canPurchase} style={styles.primary}>
              <Text style={[styles.primaryText, { color: theme.primaryButtonInk }]}>
                {busy ? (isAr ? 'جارٍ…' : 'Please wait…') : trialDays > 0 ? (isAr ? 'ابدأ تجربتي المجانية' : 'Start my free trial') : (isAr ? 'اشترك' : 'Subscribe')}
              </Text>
            </TurnlyButton>
            <TouchableOpacity testID="paywall-continue-free" onPress={() => { void onDone(); }} style={styles.secondary}>
              <Text style={[styles.secondaryText, { color: theme.muted }]}>{isAr ? 'المتابعة بالخطة المجانية' : 'Continue with the free plan'}</Text>
            </TouchableOpacity>
            <Text style={[styles.terms, { color: theme.muted }]}>
              {isAr
                ? 'يتجدد الاشتراك تلقائياً ما لم يتم إلغاؤه قبل 24 ساعة على الأقل من نهاية الفترة. تُحصّل الدفعة من حساب المتجر، ويمكنك الإلغاء من إعدادات الحساب. أهلية التجربة المجانية يحددها المتجر.'
                : 'Renews automatically unless canceled at least 24 hours before the period ends. Payment is charged to your store account; cancel in account settings. The store confirms free-trial eligibility.'}
            </Text>
            <View style={styles.links}>
              <TouchableOpacity testID="paywall-restore" onPress={() => { void restore(); }} disabled={!hasRevenueCatConfig || busy}>
                <Text style={[styles.link, { color: hasRevenueCatConfig ? theme.accent : theme.muted }]}>{isAr ? 'استعادة المشتريات' : 'Restore purchases'}</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="paywall-terms" onPress={() => router.push('/legal?document=terms')}>
                <Text style={[styles.link, { color: theme.muted }]}>{isAr ? 'الشروط' : 'Terms'}</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="paywall-privacy" onPress={() => router.push('/legal?document=privacy')}>
                <Text style={[styles.link, { color: theme.muted }]}>{isAr ? 'الخصوصية' : 'Privacy'}</Text>
              </TouchableOpacity>
            </View>
          </RiseIn>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 14 },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 27, lineHeight: 36, textAlign: 'center', marginVertical: 12 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, marginTop: 12 },
  toggleText: { flex: 1, fontSize: 15, fontWeight: '600' },
  primary: { width: '100%', minHeight: 56, marginTop: 16 },
  primaryText: { fontSize: 17, fontWeight: '700' },
  fine: { fontSize: 12, textAlign: 'center', marginTop: 8 },
  plans: { gap: 14, marginTop: 6 },
  plan: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 16 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 11, height: 11, borderRadius: 6 },
  planName: { fontSize: 17, fontWeight: '700' },
  planDetail: { fontSize: 13, marginTop: 2 },
  price: { fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  badgeWrap: { position: 'absolute', top: -12, left: 0, right: 0, alignItems: 'center', zIndex: 2 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  redeem: { fontSize: 15, fontWeight: '600', textAlign: 'center', marginTop: 16 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12 },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18 },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  terms: { fontSize: 11, lineHeight: 17, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingVertical: 8 },
  link: { fontSize: 12, fontWeight: '500' },
});
