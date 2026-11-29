export const PREMIUM_GOLD_LIGHT = '#F8DB92';
export const PREMIUM_GOLD = '#EFBC45';
export const PREMIUM_GOLD_DEEP = '#BF7D22';
export const PREMIUM_GOLD_INK = '#070B17';

export const PREMIUM_GOLD_GRADIENT: [string, string] = [PREMIUM_GOLD_LIGHT, PREMIUM_GOLD];
export const PREMIUM_GOLD_DEEP_GRADIENT: [string, string] = [PREMIUM_GOLD, PREMIUM_GOLD_DEEP];
export const PREMIUM_GOLD_TRIO: [string, string, string] = [
  PREMIUM_GOLD_LIGHT,
  PREMIUM_GOLD,
  PREMIUM_GOLD_DEEP,
];

export function premiumGoldTint(alpha: number) {
  return `rgba(239,188,69,${alpha})`;
}
