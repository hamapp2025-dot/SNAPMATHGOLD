import Constants from 'expo-constants';

// Single source for the student-facing contact address. Change `extra.supportEmail`
// in app.json; the app, support screen and in-app policies all read it from here.
export const SUPPORT_EMAIL: string =
  (Constants.expoConfig?.extra?.supportEmail as string | undefined) || 'support@snapmathacademy.com';
