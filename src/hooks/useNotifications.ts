import { useCallback, useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { safeParseBoolean, safeParseInt } from '../utils/storage';

const KEY_REMINDER_ENABLED = '@snapmath_reminder_enabled';
const KEY_REMINDER_HOUR = '@snapmath_reminder_hour';
const KEY_REMINDER_MINUTE = '@snapmath_reminder_minute';
const SCHEDULED_ID_KEY = '@snapmath_notif_id';
const IS_EXPO_GO =
  Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo';
const NOTIFICATIONS_SUPPORTED = Platform.OS !== 'web' && !IS_EXPO_GO;

export async function requestNotificationPermission(): Promise<boolean> {
  if (!NOTIFICATIONS_SUPPORTED) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function scheduleDaily(hour: number, minute: number, isAr: boolean) {
  if (!NOTIFICATIONS_SUPPORTED) return null;
  const prevId = await AsyncStorage.getItem(SCHEDULED_ID_KEY);
  if (prevId) await Notifications.cancelScheduledNotificationAsync(prevId).catch(() => {});

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: isAr ? 'حان وقت هدفك اليومي' : 'Your daily goal is ready',
      body: isAr ? 'أنجز جلسة رياضيات قصيرة اليوم وحافظ على تقدّمك.' : 'Complete a short math session today and keep your progress moving.',
      data: { pathname: '/daily-plan' },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  await AsyncStorage.setItem(SCHEDULED_ID_KEY, id);
  return id;
}

const TRIAL_REMINDER_ID_KEY = '@snapmath_trial_reminder_id';

/**
 * One-off reminder two days before a free trial ends (BoldVoice's "Remind me
 * before my trial ends"). Returns false when notifications aren't allowed.
 */
export async function scheduleTrialEndReminder(trialDays: number, isAr: boolean): Promise<boolean> {
  if (!NOTIFICATIONS_SUPPORTED || trialDays < 3) return false;
  const granted = await requestNotificationPermission();
  if (!granted) return false;
  const prevId = await AsyncStorage.getItem(TRIAL_REMINDER_ID_KEY);
  if (prevId) await Notifications.cancelScheduledNotificationAsync(prevId).catch(() => {});
  const date = new Date(Date.now() + (trialDays - 2) * 24 * 60 * 60 * 1000);
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: isAr ? 'تجربتك المجانية بتخلص بعد يومين' : 'Your free trial ends in 2 days',
      body: isAr
        ? 'إذا ما بدّك تكمّل، بتقدر تلغي من إعدادات اشتراكات المتجر قبل نهاية التجربة.'
        : 'If you don’t want to continue, cancel in your store subscription settings before it ends.',
      sound: true,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
  });
  await AsyncStorage.setItem(TRIAL_REMINDER_ID_KEY, id);
  return true;
}

export async function refreshDailyReminderLanguage(isAr: boolean): Promise<void> {
  if (!NOTIFICATIONS_SUPPORTED) return;
  const [enabled, hour, minute, previousId] = await AsyncStorage.multiGet([
    KEY_REMINDER_ENABLED,
    KEY_REMINDER_HOUR,
    KEY_REMINDER_MINUTE,
    SCHEDULED_ID_KEY,
  ]).then(values => values.map(([, value]) => value ?? ''));
  if (enabled !== 'true' || !previousId) return;
  await scheduleDaily(safeParseInt(hour, 19), safeParseInt(minute, 0), isAr);
}

export type NotifState = {
  supported: boolean;
  enabled: boolean;
  hour: number;
  minute: number;
  permissionGranted: boolean;
  toggle: (on: boolean, isAr?: boolean) => Promise<boolean>;
  setTime: (h: number, m: number, isAr?: boolean) => Promise<void>;
};

export function useNotifications(): NotifState {
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState(19);
  const [minute, setMinute] = useState(0);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    (async () => {
      const vals = await AsyncStorage.multiGet([
        KEY_REMINDER_ENABLED,
        KEY_REMINDER_HOUR,
        KEY_REMINDER_MINUTE,
      ]);
      const map = Object.fromEntries(vals.map(([k, v]) => [k, v ?? '']));
      setEnabled(safeParseBoolean(map[KEY_REMINDER_ENABLED], false));
      setHour(safeParseInt(map[KEY_REMINDER_HOUR], 19));
      setMinute(safeParseInt(map[KEY_REMINDER_MINUTE], 0));

      if (!NOTIFICATIONS_SUPPORTED) {
        setPermissionGranted(false);
        return;
      }

      const { status } = await Notifications.getPermissionsAsync();
      setPermissionGranted(status === 'granted');
    })();
  }, []);

  const toggle = useCallback(async (on: boolean, isAr = false) => {
    if (!NOTIFICATIONS_SUPPORTED) {
      setEnabled(false);
      setPermissionGranted(false);
      await AsyncStorage.setItem(KEY_REMINDER_ENABLED, 'false');
      return false;
    }

    if (on) {
      const granted = await requestNotificationPermission();
      setPermissionGranted(granted);
      if (!granted) {
        setEnabled(false);
        await AsyncStorage.setItem(KEY_REMINDER_ENABLED, 'false');
        return false;
      }
      await scheduleDaily(hour, minute, isAr);
    } else {
      const prevId = await AsyncStorage.getItem(SCHEDULED_ID_KEY);
      if (prevId) await Notifications.cancelScheduledNotificationAsync(prevId).catch(() => {});
      await AsyncStorage.removeItem(SCHEDULED_ID_KEY);
    }
    setEnabled(on);
    await AsyncStorage.setItem(KEY_REMINDER_ENABLED, String(on));
    return on;
  }, [hour, minute]);

  const setTime = useCallback(async (h: number, m: number, isAr = false) => {
    setHour(h);
    setMinute(m);
    await AsyncStorage.multiSet([
      [KEY_REMINDER_HOUR, String(h)],
      [KEY_REMINDER_MINUTE, String(m)],
    ]);
    if (enabled) {
      await scheduleDaily(h, m, isAr);
    }
  }, [enabled]);

  return { supported: NOTIFICATIONS_SUPPORTED, enabled, hour, minute, permissionGranted, toggle, setTime };
}
