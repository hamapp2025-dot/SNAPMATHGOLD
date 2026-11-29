// src/config/theme.js
// Shared design tokens for dark gold SnapMath look.

export const BG = '#070B17';
export const SURFACE = '#0D1424';
export const SURFACE_BORDER = '#1B2438';
export const INPUT_BG = '#283149';

export const TEXT_PRIMARY = '#F1EDE2';
export const TEXT_SECONDARY = '#D2D1D0';
export const TEXT_TERTIARY = '#969CAE';

export const GOLD = '#EFBC45';
export const GOLD_LIGHT = '#F8DB92';
export const GOLD_MUTED = '#BF7D22';
export const GOLD_DIM = 'rgba(239,188,69,0.22)';
export const GOLD_TINT = 'rgba(239,188,69,0.12)';
export const GOLD_BTN_TEXT = '#070B17';

export const GOLD_BUTTON_GRADIENT = {
  colors: ['#F6D27A', '#DE9F21', '#B57423'],
  start: { x: 0, y: 0.5 },
  end: { x: 1, y: 0.5 },
};

export const ECLIPSE_GLOW = {
  colors: ['rgba(222,159,33,0.20)', 'rgba(239,188,69,0.08)', 'rgba(7,11,23,0)'],
  locations: [0, 0.55, 1],
};

export const SCREEN_PADDING_H = 20;
export const CARD_BORDER_RADIUS = 26;
export const BUTTON_PILL_RADIUS = 999;

export const TYPE_SCALE = {
  h1: 34,
  h2: 26,
  h3: 20,
  body: 15,
  bodySmall: 13,
  caption: 13,
};

export const SPACING = {
  section: 18,
  card: 18,
  gap: 12,
};

export const SECTION_LABEL_STYLE = {
  color: TEXT_TERTIARY,
  fontSize: 13,
  letterSpacing: 1.6,
  marginBottom: 10,
};

export const FONTS = {
  headingEn: 'CormorantGaramond_600SemiBold',
  headlineEn: 'CormorantGaramond_700Bold',
  sectionLabel: 'IBMPlexSansArabic_500Medium',
  semiEn: 'IBMPlexSansArabic_600SemiBold',
  bodyEn: 'IBMPlexSansArabic_400Regular',
  headingAr: 'Cairo_700Bold',
  bodyAr: 'IBMPlexSansArabic_400Regular',
  tab: 'IBMPlexSansArabic_600SemiBold',
};

// Used in legacy screens that render an Arabic heading style directly.
export const arabicHeading = {
  fontFamily: 'Cairo_700Bold',
  textAlign: 'right',
};
