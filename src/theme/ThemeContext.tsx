import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppTheme, DEFAULT_THEME_ID, THEMES, ThemeId } from './themes';
import { APPEARANCE_STORAGE_KEY, migrateAppearance, resolveAppearance, type AppearancePreference } from './appearance';

type ThemeContextValue = {
  themeId: ThemeId;
  theme: AppTheme;
  setThemeId: (nextThemeId: ThemeId) => Promise<boolean>;
  canUseThemeId: (nextThemeId: ThemeId) => boolean;
  appearance: AppearancePreference;
  setAppearance: (next: AppearancePreference) => Promise<boolean>;
  appearanceReady: boolean;
  appearanceSaveError: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const phoneAppearance = useColorScheme();
  const [appearance, setAppearanceState] = useState<AppearancePreference>('dark');
  const [appearanceReady, setAppearanceReady] = useState(false);
  const [appearanceSaveError, setAppearanceSaveError] = useState(false);
  const selectionVersion = useRef(0);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const canUseThemeId = useCallback((id: ThemeId) => Object.hasOwn(THEMES, id), []);

  useEffect(() => {
    let cancelled = false;
    const version = selectionVersion.current;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(APPEARANCE_STORAGE_KEY);
        if (!cancelled && version === selectionVersion.current) setAppearanceState(migrateAppearance(saved));
      } catch {
        if (!cancelled && version === selectionVersion.current) setAppearanceSaveError(true);
      } finally {
        if (!cancelled) setAppearanceReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const setAppearance = useCallback(async (next: AppearancePreference) => {
    if (!['light', 'dark', 'system'].includes(next)) return false;
    const version = ++selectionVersion.current;
    setAppearanceState(next);
    setAppearanceSaveError(false);
    // Serialize rapid selections so an older save cannot overwrite the latest.
    const write = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(APPEARANCE_STORAGE_KEY, next));
    writes.current = write;
    try {
      await write;
      return true;
    } catch {
      if (version === selectionVersion.current) setAppearanceSaveError(true);
      return false;
    }
  }, []);
  const setThemeId = useCallback((id: ThemeId) => canUseThemeId(id)
    ? setAppearance(id === 'light' ? 'light' : 'dark')
    : Promise.resolve(false), [canUseThemeId, setAppearance]);

  const resolvedThemeId = resolveAppearance(appearance, phoneAppearance);
  useEffect(() => {
    if (!appearanceReady || Platform.OS === 'web') return;
    // Native sheets, keyboards and other system controls follow explicit choices too.
    Appearance.setColorScheme(appearance === 'system' ? null : appearance);
  }, [appearance, appearanceReady]);
  useEffect(() => () => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(null);
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const palette = THEMES[resolvedThemeId];
    document.documentElement.style.colorScheme = resolvedThemeId === 'light' ? 'light' : 'dark';
    document.body.style.backgroundColor = palette.bg;
  }, [resolvedThemeId]);

  const value = useMemo<ThemeContextValue>(() => {
    return {
      themeId: resolvedThemeId,
      theme: THEMES[resolvedThemeId] ?? THEMES[DEFAULT_THEME_ID],
      setThemeId,
      canUseThemeId,
      appearance,
      setAppearance,
      appearanceReady,
      appearanceSaveError,
    };
  }, [appearance, appearanceReady, appearanceSaveError, canUseThemeId, resolvedThemeId, setAppearance, setThemeId]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside AppThemeProvider');
  }
  return ctx;
}

export function useOptionalAppTheme(): ThemeContextValue | null {
  return useContext(ThemeContext);
}

