import type { PurchasesPackage } from 'react-native-purchases';

export type PlanDuration = 'monthly' | 'semester' | 'annual';
export type ReferencePlanDisplay = {
  currency?: string;
  trialDays?: number;
  monthly?: number;
  semester?: number;
  annual?: number;
};
export type DisplayPlan = {
  price: string;
  priceSource: 'store' | 'reference';
  trialDays: number;
};

/** Reference display copy is never a purchasable offering or entitlement. */
export function buildPaywallDisplayPlans(
  packages: Partial<Record<PlanDuration, PurchasesPackage>>,
  reference: ReferencePlanDisplay = {},
): Record<PlanDuration, DisplayPlan> {
  const durations: PlanDuration[] = ['monthly', 'semester', 'annual'];
  return Object.fromEntries(durations.map(duration => {
    const product = packages[duration]?.product;
    const intro = product?.introPrice;
    const daysPerUnit: Record<string, number> = { DAY: 1, WEEK: 7 };
    const actualTrialDays = intro?.price === 0
      ? (daysPerUnit[String(intro.periodUnit)] ?? 0) * intro.periodNumberOfUnits * intro.cycles
      : 0;
    const amount = reference[duration];
    const referencePrice = typeof amount === 'number' && Number.isFinite(amount) && amount > 0
      ? new Intl.NumberFormat('en-US', { style: 'currency', currency: reference.currency || 'USD' }).format(amount)
      : '—';
    return [duration, {
      price: product?.priceString || referencePrice,
      priceSource: product?.priceString ? 'store' : 'reference',
      trialDays: product
        ? actualTrialDays
        : typeof reference.trialDays === 'number' ? reference.trialDays : 0,
    }];
  })) as Record<PlanDuration, DisplayPlan>;
}
