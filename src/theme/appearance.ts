export type AppearancePreference = 'light' | 'dark' | 'system';

/**
 * Only choices made in Settings from build 68 onwards are stored here. Earlier
 * builds wrote `@snapmath_theme_id`, which could hold Light or System without
 * the student having picked it, so first run and onboarding opened in Light on
 * a phone set to light mode. That legacy value is deliberately ignored: the
 * premium dark/gold look is the default until the student chooses otherwise.
 */
export const APPEARANCE_STORAGE_KEY = '@snapmath_appearance_choice';
export const LEGACY_APPEARANCE_STORAGE_KEY = '@snapmath_theme_id';

export function migrateAppearance(value: string | null): AppearancePreference {
  if (value === 'light' || value === 'system' || value === 'dark') return value;
  // All historical color themes use the owner's dark visual system.
  return 'dark';
}

export function resolveAppearance(preference: AppearancePreference, phone: string | null | undefined): 'light' | 'midnight' {
  return preference === 'light' || (preference === 'system' && phone === 'light') ? 'light' : 'midnight';
}
