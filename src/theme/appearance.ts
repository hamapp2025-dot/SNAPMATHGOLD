export type AppearancePreference = 'light' | 'dark' | 'system';
export const APPEARANCE_STORAGE_KEY = '@snapmath_theme_id';

export function migrateAppearance(value: string | null): AppearancePreference {
  if (value === 'light' || value === 'system' || value === 'dark') return value;
  // All historical color themes use the owner's dark visual system.
  return 'dark';
}

export function resolveAppearance(preference: AppearancePreference, phone: string | null | undefined): 'light' | 'midnight' {
  return preference === 'light' || (preference === 'system' && phone === 'light') ? 'light' : 'midnight';
}
