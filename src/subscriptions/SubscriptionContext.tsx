import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';
import { onAuthStateChanged, onIdTokenChanged } from 'firebase/auth';

import { auth } from '../../firebaseConfig';
import type { SubscriptionTier } from './subscriptionAccess';
import { buildPaywallDisplayPlans, type DisplayPlan, type ReferencePlanDisplay } from './paywallPresentation';
import referencePlanDisplay from './planDisplay.json';
import { isTesterAccount, readTesterFreePreview, writeTesterFreePreview, type TesterIdentity } from './testerAccess';

type BillingMode = 'revenuecat' | 'unconfigured';
export type SubscriptionDuration = 'monthly' | 'semester' | 'annual';

type SubscriptionContextValue = {
  currentTier: SubscriptionTier;
  currentPeriodEndsAt: string | null;
  isLoading: boolean;
  hasRevenueCatConfig: boolean;
  billingMode: BillingMode;
  customerInfo: CustomerInfo | null;
  currentOffering: PurchasesOffering | null;
  packagesByDuration: Partial<Record<SubscriptionDuration, PurchasesPackage>>;
  displayPlans: Record<SubscriptionDuration, DisplayPlan>;
  refresh: () => Promise<void>;
  purchaseDuration: (
    duration: SubscriptionDuration,
  ) => Promise<'purchased' | 'cancelled' | 'unavailable'>;
  restorePurchases: () => Promise<boolean>;
  /** True only for allow-listed owner tester accounts. */
  testerModeAvailable: boolean;
  /** Tester mode unlocks every Premium feature without a purchase. */
  testerMode: boolean;
  setTesterMode: (on: boolean) => Promise<void>;
};

type ExtraBillingConfig = {
  premiumPlanDisplay?: ReferencePlanDisplay;
  revenueCatIosApiKey?: unknown;
  revenueCatEntitlementId?: unknown;
  revenueCatOfferingId?: unknown;
};

const extra = (Constants.expoConfig?.extra ?? {}) as ExtraBillingConfig;
const IOS_API_KEY =
  typeof extra.revenueCatIosApiKey === 'string' ? extra.revenueCatIosApiKey.trim() : '';
const ENTITLEMENT_ID =
  typeof extra.revenueCatEntitlementId === 'string' ? extra.revenueCatEntitlementId.trim() : 'premium';
const OFFERING_ID =
  typeof extra.revenueCatOfferingId === 'string' ? extra.revenueCatOfferingId.trim() : 'default';

const PLAN_PRODUCT_IDS: Record<SubscriptionDuration, string> = {
  monthly: 'premium_monthly',
  semester: 'premium_semester',
  annual: 'premium_annual',
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

function mapPackagesByDuration(
  offering: PurchasesOffering | null,
): Partial<Record<SubscriptionDuration, PurchasesPackage>> {
  if (!offering) return {};
  const packages: Partial<Record<SubscriptionDuration, PurchasesPackage>> = {};

  for (const pkg of offering.availablePackages) {
    const matchingDuration = (Object.keys(PLAN_PRODUCT_IDS) as SubscriptionDuration[]).find(
      (duration) => pkg.product.identifier === PLAN_PRODUCT_IDS[duration],
    );
    if (matchingDuration) packages[matchingDuration] = pkg;
  }

  return packages;
}

function resolvePremiumAccess(customerInfo: CustomerInfo | null): boolean {
  if (!customerInfo) return false;

  if (customerInfo.entitlements.active[ENTITLEMENT_ID]?.isActive) return true;

  // Keep existing paid customers' access if their active subscription remains
  // associated with a legacy entitlement while the catalog is being retired.
  return (
    Object.keys(customerInfo.entitlements.active ?? {}).length > 0 ||
    customerInfo.activeSubscriptions.length > 0
  );
}

function resolveCurrentPeriodEndsAt(customerInfo: CustomerInfo | null): string | null {
  if (!customerInfo) return null;
  const activeEntitlement =
    customerInfo.entitlements.active[ENTITLEMENT_ID] ??
    Object.values(customerInfo.entitlements.active ?? {})[0];
  return activeEntitlement?.expirationDate ?? null;
}

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [currentTier, setCurrentTier] = useState<SubscriptionTier>('free');
  const [currentPeriodEndsAt, setCurrentPeriodEndsAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [currentOffering, setCurrentOffering] = useState<PurchasesOffering | null>(null);
  const [authUser, setAuthUser] = useState<TesterIdentity>(() => {
    const user = auth.currentUser;
    return user ? { uid: user.uid, email: user.email, emailVerified: user.emailVerified } : null;
  });
  const [freePreview, setFreePreview] = useState(false);
  const packagesByDuration = useMemo(
    () => mapPackagesByDuration(currentOffering),
    [currentOffering],
  );
  const displayPlans = useMemo(
    () => buildPaywallDisplayPlans(packagesByDuration, extra.premiumPlanDisplay ?? referencePlanDisplay),
    [packagesByDuration],
  );
  const configuredRef = useRef(false);
  const transitioningUserRef = useRef(false);
  const currentAuthUidRef = useRef<string | null | undefined>(undefined);
  const hasRevenueCatConfig = Platform.OS === 'ios' && IOS_API_KEY.length > 0;

  const applyCustomerInfo = useCallback((info: CustomerInfo | null) => {
    setCustomerInfo(info);
    setCurrentPeriodEndsAt(resolveCurrentPeriodEndsAt(info));
    setCurrentTier(resolvePremiumAccess(info) ? 'premium' : 'free');
  }, []);

  const clearSubscriptionState = useCallback(() => {
    setCustomerInfo(null);
    setCurrentPeriodEndsAt(null);
    setCurrentOffering(null);
    setCurrentTier('free');
  }, []);

  const refresh = useCallback(async () => {
    if (!hasRevenueCatConfig) {
      clearSubscriptionState();
      setIsLoading(false);
      return;
    }

    try {
      const [offerings, info] = await Promise.all([
        Purchases.getOfferings(),
        Purchases.getCustomerInfo(),
      ]);
      const selectedOffering =
        (OFFERING_ID && offerings.all?.[OFFERING_ID]) || offerings.current || null;
      setCurrentOffering(selectedOffering);
      applyCustomerInfo(info);
    } catch {
      clearSubscriptionState();
    } finally {
      setIsLoading(false);
    }
  }, [applyCustomerInfo, clearSubscriptionState, hasRevenueCatConfig]);

  useEffect(() => {
    let cancelled = false;
    let listenerRegistered = false;

    const handleCustomerInfoUpdate = (info: CustomerInfo) => {
      if (!cancelled && !transitioningUserRef.current) applyCustomerInfo(info);
    };

    async function bootstrap() {
      if (!hasRevenueCatConfig) {
        if (!cancelled) {
          clearSubscriptionState();
          setIsLoading(false);
        }
        return;
      }

      try {
        if (__DEV__) {
          await Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
        }

        if (!(await Purchases.isConfigured())) {
          Purchases.configure({
            apiKey: IOS_API_KEY,
            appUserID: auth.currentUser?.uid ?? undefined,
          });
        }
        configuredRef.current = true;

        Purchases.addCustomerInfoUpdateListener(handleCustomerInfoUpdate);
        listenerRegistered = true;
        if (!cancelled) await refresh();
      } catch {
        if (!cancelled) {
          clearSubscriptionState();
          setIsLoading(false);
        }
      }
    }

    void bootstrap();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!hasRevenueCatConfig || !configuredRef.current) return;

      const nextUid = user?.uid ?? null;
      if (nextUid !== currentAuthUidRef.current) {
        currentAuthUidRef.current = nextUid;
        transitioningUserRef.current = true;
        clearSubscriptionState();
      }

      try {
        const info = nextUid
          ? (await Purchases.logIn(nextUid)).customerInfo
          : await Purchases.logOut();
        applyCustomerInfo(info);
      } catch {
        clearSubscriptionState();
      } finally {
        transitioningUserRef.current = false;
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
      if (listenerRegistered) {
        Purchases.removeCustomerInfoUpdateListener(handleCustomerInfoUpdate);
      }
    };
  }, [applyCustomerInfo, clearSubscriptionState, hasRevenueCatConfig, refresh]);

  const purchaseDuration = useCallback(
    async (duration: SubscriptionDuration) => {
      if (!hasRevenueCatConfig) return 'unavailable' as const;

      const selectedPackage = packagesByDuration[duration];
      if (!selectedPackage) return 'unavailable' as const;

      try {
        const result = await Purchases.purchasePackage(selectedPackage);
        applyCustomerInfo(result.customerInfo);
        return 'purchased' as const;
      } catch (error: any) {
        if (error?.userCancelled) return 'cancelled' as const;
        throw error;
      }
    },
    [applyCustomerInfo, hasRevenueCatConfig, packagesByDuration],
  );

  const restorePurchases = useCallback(async () => {
    if (!hasRevenueCatConfig) return false;
    const info = await Purchases.restorePurchases();
    applyCustomerInfo(info);
    return resolvePremiumAccess(info);
  }, [applyCustomerInfo, hasRevenueCatConfig]);

  // Tester Premium follows the signed-in account (UID or verified email) and is
  // on by default; testers can switch to a free preview to test the paywall.
  useEffect(() => onIdTokenChanged(auth, (user) => setAuthUser(
    user ? { uid: user.uid, email: user.email, emailVerified: user.emailVerified } : null,
  )), []);
  const testerModeAvailable = isTesterAccount(authUser);
  useEffect(() => {
    let active = true;
    setFreePreview(false);
    void readTesterFreePreview(authUser).then((on) => { if (active) setFreePreview(on); });
    return () => { active = false; };
  }, [authUser?.uid, testerModeAvailable]); // eslint-disable-line react-hooks/exhaustive-deps
  const testerMode = testerModeAvailable && !freePreview;
  const setTesterMode = useCallback(async (on: boolean) => {
    if (!isTesterAccount(authUser)) return;
    await writeTesterFreePreview(authUser, !on);
    setFreePreview(!on);
  }, [authUser]);
  const effectiveTier: SubscriptionTier = testerMode ? 'premium' : currentTier;

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      currentTier: effectiveTier,
      currentPeriodEndsAt,
      isLoading,
      hasRevenueCatConfig,
      billingMode: hasRevenueCatConfig ? 'revenuecat' : 'unconfigured',
      customerInfo,
      currentOffering,
      packagesByDuration,
      displayPlans,
      refresh,
      purchaseDuration,
      restorePurchases,
      testerModeAvailable,
      testerMode,
      setTesterMode,
    }),
    [
      effectiveTier,
      testerModeAvailable,
      testerMode,
      setTesterMode,
      currentPeriodEndsAt,
      isLoading,
      hasRevenueCatConfig,
      customerInfo,
      currentOffering,
      packagesByDuration,
      displayPlans,
      refresh,
      purchaseDuration,
      restorePurchases,
    ],
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used inside SubscriptionProvider');
  }
  return context;
}
