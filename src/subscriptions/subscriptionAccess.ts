export type SubscriptionTier = 'free' | 'premium';
export type SubscriptionFeatureKey = 'grade12Path' | 'mathscan' | 'aiChat' | 'premiumThemes';

export const SubscriptionFeatureCopy = {
  grade12Path: {
    icon: 'school-outline',
    shortLabelEn: 'Grade 12 Path',
    shortLabelAr: 'مسار الصف 12',
    titleEn: 'Unlock the Grade 12 path',
    titleAr: 'افتح مسار الصف الثاني عشر',
    bodyEn: 'Subscribe to Premium to open the Jordan Grade 12 curriculum, lessons, exams, and guided practice.',
    bodyAr: 'اشترك في الخطة المميزة لفتح منهاج الصف الثاني عشر الأردني والدروس والاختبارات والتدريب الموجّه.',
    highlightsEn: [
      'Full Jordan Grade 12 curriculum map',
      'Lesson player, chapter flow, exams, and practice',
      'Progress tracking across the learning path',
    ],
    highlightsAr: [
      'خريطة كاملة لمنهاج الصف 12 الأردني',
      'الدروس والفصول والاختبارات والتدريب',
      'تتبّع التقدم عبر المسار الدراسي',
    ],
  },
  mathscan: {
    icon: 'scan-outline',
    shortLabelEn: 'MathScan',
    shortLabelAr: 'حلّ بالصورة',
    titleEn: 'MathScan is part of Premium',
    titleAr: 'حلّ بالصورة ضمن الخطة المميزة',
    bodyEn: 'Subscribe to Premium to scan textbook questions and get step-by-step Jordan-style guidance.',
    bodyAr: 'اشترك في الخطة المميزة لمسح أسئلة الكتاب والحصول على إرشاد خطوة بخطوة بأسلوب الأردن.',
    highlightsEn: [
      'Scan textbook questions for step-by-step help',
      'Jordan-style guidance for harder problems',
      'Focused review when practice gets stuck',
    ],
    highlightsAr: [
      'مسح أسئلة الكتاب مع حل خطوة بخطوة',
      'إرشاد بأسلوب الأردن للمسائل الأصعب',
      'مراجعة مركّزة عند صعوبة التدريب',
    ],
  },
  aiChat: {
    icon: 'chatbubble-ellipses-outline',
    shortLabelEn: 'AI Coach',
    shortLabelAr: 'المدرّب الذكي',
    titleEn: 'AI Coach is part of Premium',
    titleAr: 'المدرّب الذكي ضمن الخطة المميزة',
    bodyEn: 'Subscribe to Premium for Grade 12 explanations and guided math help.',
    bodyAr: 'اشترك في الخطة المميزة للحصول على شروحات الصف الثاني عشر والمساعدة الموجّهة في الرياضيات.',
    highlightsEn: [
      'AI math tutoring for Grade 12',
      'Jordan Grade 12 explanations and exam coaching',
      'Help reviewing topics and practice',
    ],
    highlightsAr: [
      'مدرب ذكي لرياضيات الصف الثاني عشر',
      'شروحات الصف 12 الأردني والتدريب للامتحان',
      'مساعدة في مراجعة المواضيع والتدريب',
    ],
  },
  premiumThemes: {
    icon: 'color-palette-outline',
    shortLabelEn: 'Premium Themes',
    shortLabelAr: 'الثيمات المميزة',
    titleEn: 'Premium themes need a subscription',
    titleAr: 'الثيمات المميزة تتطلب اشتراكاً',
    bodyEn: 'Subscribe to Premium to unlock additional themes and profile styling.',
    bodyAr: 'اشترك في الخطة المميزة لفتح ثيمات إضافية وتنسيق الملف الشخصي.',
    highlightsEn: [
      'Additional themes across the app',
      'More profile styling options',
      'A consistent Premium experience',
    ],
    highlightsAr: [
      'ثيمات إضافية في التطبيق',
      'خيارات أكثر لتنسيق الملف الشخصي',
      'تجربة مميزة متناسقة',
    ],
  },
} as const;

export const FREE_UNIT_IDS = ['u1'];

export function isUnitFree(unitId: string | null | undefined): boolean {
  return !!unitId && FREE_UNIT_IDS.includes(unitId);
}

export function canAccessFeature(currentTier: SubscriptionTier, _feature: SubscriptionFeatureKey): boolean {
  return currentTier === 'premium';
}

export function hasTierAccess(currentTier: SubscriptionTier, requiredTier: SubscriptionTier): boolean {
  return requiredTier === 'free' || currentTier === 'premium';
}

export function canOpenUnit(currentTier: SubscriptionTier, unitId: string | null | undefined): boolean {
  return isUnitFree(unitId) || canAccessFeature(currentTier, 'grade12Path');
}

export function getTierLabel(tier: SubscriptionTier, isAr: boolean): string {
  if (tier === 'premium') return isAr ? 'المميزة' : 'Premium';
  return isAr ? 'المجانية' : 'Free';
}

export function getFeatureGateContent(feature: SubscriptionFeatureKey, isAr: boolean) {
  const details = SubscriptionFeatureCopy[feature];
  return {
    requiredTier: 'premium' as const,
    icon: details.icon,
    title: isAr ? details.titleAr : details.titleEn,
    body: isAr ? details.bodyAr : details.bodyEn,
  };
}

export function getFeatureShortLabel(feature: SubscriptionFeatureKey, isAr: boolean): string {
  const details = SubscriptionFeatureCopy[feature];
  return isAr ? details.shortLabelAr : details.shortLabelEn;
}

export function getFeatureGateHighlights(feature: SubscriptionFeatureKey, isAr: boolean): string[] {
  const details = SubscriptionFeatureCopy[feature];
  return [...(isAr ? details.highlightsAr : details.highlightsEn)];
}
