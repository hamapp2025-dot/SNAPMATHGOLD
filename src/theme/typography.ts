export const TURNLY_FONTS = {
  latinHeadingMedium: 'CormorantGaramond_500Medium',
  latinHeadingSemibold: 'CormorantGaramond_600SemiBold',
  latinHeadingBold: 'CormorantGaramond_700Bold',
  arabicHeading: 'Cairo_700Bold',
  arabicHeadingHeavy: 'Cairo_800ExtraBold',
  bodyRegular: 'IBMPlexSansArabic_400Regular',
  bodyMedium: 'IBMPlexSansArabic_500Medium',
  bodySemibold: 'IBMPlexSansArabic_600SemiBold',
  bodyBold: 'IBMPlexSansArabic_700Bold',
} as const;

export type TurnlyTextVariant = 'body' | 'heading' | 'kicker' | 'number';

export function fontForWeight(weight?: string | number, arabic = false) {
  const key = String(weight ?? '400');
  if (arabic) return key === '800' || key === '900' ? TURNLY_FONTS.arabicHeadingHeavy : TURNLY_FONTS.arabicHeading;
  if (key === '700' || key === '800' || key === '900') return TURNLY_FONTS.bodyBold;
  if (key === '600') return TURNLY_FONTS.bodySemibold;
  if (key === '500') return TURNLY_FONTS.bodyMedium;
  return TURNLY_FONTS.bodyRegular;
}
