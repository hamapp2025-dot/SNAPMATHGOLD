import type { AppTheme } from './themes';
import { withAlpha } from './colorUtils';

export type ThemeSemantics = {
  panel: string;
  panelRaised: string;
  accentSoft: string;
  accentStrong: string;
  accentBorder: string;
  glass: string;
  glassStrong: string;
  inverseSoft: string;
  scrim: string;
  success: string;
  successSoft: string;
  dangerSoft: string;
  switchTrackOff: string;
  switchThumb: string;
};

export function getThemeSemantics(theme: AppTheme): ThemeSemantics {
  const isLight = theme.id === 'light';

  return {
    panel: theme.surface,
    panelRaised: isLight ? withAlpha(theme.surfaceSoft, 0.96) : withAlpha(theme.surfaceSoft, 0.92),
    accentSoft: theme.accentSurface,
    accentStrong: withAlpha(theme.accentSurface, isLight ? 0.88 : 0.72),
    accentBorder: withAlpha(theme.accentForeground, isLight ? 0.24 : 0.3),
    glass: theme.glass,
    glassStrong: isLight ? 'rgba(253,252,250,0.92)' : 'rgba(13,20,36,0.92)',
    inverseSoft: isLight ? withAlpha(theme.surface, 0.96) : withAlpha(theme.midnight[1], 0.82),
    scrim: isLight ? withAlpha('#0F172A', 0.22) : withAlpha('#050816', 0.56),
    success: theme.success,
    successSoft: withAlpha(theme.success, isLight ? 0.12 : 0.15),
    dangerSoft: isLight ? 'rgba(208,52,42,0.1)' : 'rgba(227,93,75,0.12)',
    switchTrackOff: isLight ? withAlpha(theme.text, 0.14) : withAlpha(theme.text, 0.18),
    switchThumb: isLight ? theme.surface : theme.onMidnight,
  };
}
