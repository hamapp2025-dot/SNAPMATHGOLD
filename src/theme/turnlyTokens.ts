export type TurnlyPalette = {
  foreground: string;
  background: string;
  card: string;
  cardBorder: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accentSurface: string;
  accentForeground: string;
  destructive: string;
  border: string;
  input: string;
  gold: string;
  goldDeep: string;
  goldLight: string;
  goldText: string;
  coral: string;
  success: string;
  midnight: [string, string, string];
  onMidnight: string;
  glass: string;
  glassBorder: string;
};

export const TURNLY_TOKENS: Record<'dark' | 'light', TurnlyPalette> = {
  dark: {
    foreground: '#F1EDE2',
    background: '#070B17',
    card: '#0D1424',
    cardBorder: '#1B2438',
    primary: '#EBB948',
    onPrimary: '#070B17',
    secondary: '#19223A',
    secondaryForeground: '#F0D99E',
    muted: '#151C2E',
    mutedForeground: '#969CAE',
    accentSurface: '#3F3217',
    accentForeground: '#F5CE73',
    destructive: '#E35D4B',
    border: '#1D263A',
    input: '#283149',
    gold: '#EFBC45',
    goldDeep: '#BF7D22',
    goldLight: '#F8DB92',
    goldText: '#EFBC45',
    coral: '#F07A5E',
    success: '#40BF8D',
    midnight: ['#0B1530', '#142049', '#213059'],
    onMidnight: '#F3EEE2',
    glass: 'rgba(13,20,36,0.78)',
    glassBorder: 'rgba(239,188,69,0.22)',
  },
  light: {
    foreground: '#101B32',
    background: '#F2F4F8',
    card: '#FDFCFA',
    cardBorder: '#DADFE8',
    primary: '#152451',
    onPrimary: '#FBF7EE',
    secondary: '#E0E5F0',
    secondaryForeground: '#152451',
    muted: '#E6E9EF',
    mutedForeground: '#5A6378',
    accentSurface: '#FAEDCC',
    accentForeground: '#71480F',
    destructive: '#D0342A',
    border: '#D5DAE3',
    input: '#CBD1DC',
    gold: '#DE9F21',
    goldDeep: '#A3661F',
    goldLight: '#F6D27A',
    goldText: '#8A5A12',
    coral: '#C85A42',
    success: '#277C60',
    midnight: ['#0B1530', '#142049', '#213059'],
    onMidnight: '#F3EEE2',
    glass: 'rgba(253,252,250,0.78)',
    glassBorder: 'rgba(222,159,33,0.26)',
  },
};

export const TURNLY_PRIMARY_BUTTON_GRADIENT: [string, string, string] = ['#F6D27A', '#DE9F21', '#B57423'];
