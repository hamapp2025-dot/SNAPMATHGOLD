import { TURNLY_PRIMARY_BUTTON_GRADIENT, TURNLY_TOKENS, type TurnlyPalette } from './turnlyTokens';
export { TURNLY_PRIMARY_BUTTON_GRADIENT, TURNLY_TOKENS } from './turnlyTokens';

export type ThemeId = 'midnight' | 'light';
export type ThemeTier = 'free';

export type AppTheme = Omit<TurnlyPalette, 'muted'> & {
  id: ThemeId;
  nameEn: string;
  nameAr: string;
  tier: ThemeTier;
  bg: string;
  surface: string;
  surfaceSoft: string;
  mutedSurface: string;
  /** Legacy screens use muted as a foreground, not the donor's surface token. */
  muted: string;
  text: string;
  primaryInk: string;
  primaryButtonInk: string;
  primaryGradient: [string, string, string];
  primaryButtonGradient: [string, string, string];
  accent: string;
  danger: string;
  logoGradient: [string, string];
  logoGlyph: string;
  logoShadow: string;
};

function makeTheme(id: ThemeId, palette: TurnlyPalette, nameEn: string, nameAr: string): AppTheme {
  const actionGradient: [string, string, string] = id === 'midnight'
    ? ['#F6D27A', '#DE9F21', '#B57423']
    : [palette.primary, palette.primary, palette.primary];
  return {
    ...palette,
    id,
    nameEn,
    nameAr,
    tier: 'free',
    bg: palette.background,
    surface: palette.card,
    surfaceSoft: palette.muted,
    mutedSurface: palette.muted,
    muted: palette.mutedForeground,
    text: palette.foreground,
    primaryInk: palette.onPrimary,
    primaryButtonInk: '#0B1530',
    primaryGradient: actionGradient,
    primaryButtonGradient: TURNLY_PRIMARY_BUTTON_GRADIENT,
    accent: palette.goldText,
    danger: palette.destructive,
    logoGradient: [palette.goldLight, palette.gold],
    logoGlyph: palette.onPrimary,
    logoShadow: palette.goldDeep,
  };
}

export const THEMES: Record<ThemeId, AppTheme> = {
  midnight: makeTheme('midnight', TURNLY_TOKENS.dark, 'Midnight', 'ليلي'),
  light: makeTheme('light', TURNLY_TOKENS.light, 'Light', 'فاتح'),
};

export const DEFAULT_THEME_ID: ThemeId = 'midnight';
