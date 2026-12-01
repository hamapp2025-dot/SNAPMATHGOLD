import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningHeader, LearningPrimaryAction, LearningScreen } from '../src/learning/LearningUI';
import { useNotifications } from '../src/hooks/useNotifications';
import { saveJourneyStage } from '../src/learning/journeyFlow';

const TIMES = [
  { hour: 8, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 19, minute: 0 },
  { hour: 21, minute: 0 },
];

function timeLabel(hour: number, minute: number, isAr: boolean) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString(isAr ? 'ar-JO' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function NotificationsPromptScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const reminder = useNotifications();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const finish = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await saveJourneyStage('complete');
      router.replace('/(tabs)');
    } catch {
      setMessage(isAr ? 'تعذر حفظ اختيارك. حاول مرة أخرى.' : 'Your choice could not be saved. Please try again.');
      setBusy(false);
    }
  };

  const enableReminder = async () => {
    if (!reminder.supported) {
      await finish();
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const enabled = await reminder.toggle(true, isAr);
      if (enabled) {
        await saveJourneyStage('complete');
        router.replace('/(tabs)');
      } else {
        setMessage(isAr
          ? 'لم يتم تفعيل التذكير. يمكنك تشغيله لاحقاً من الإعدادات.'
          : 'Reminder permission wasn’t granted. You can turn it on later in Settings.');
        setBusy(false);
      }
    } catch {
      setMessage(isAr
        ? 'تعذر إعداد التذكير الآن. يمكنك المحاولة لاحقاً من الإعدادات.'
        : 'We couldn’t set the reminder right now. You can try later in Settings.');
      setBusy(false);
    }
  };

  const setReminderTime = async (hour: number, minute: number) => {
    await reminder.setTime(hour, minute, isAr);
  };

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'تذكير هدفك اليومي' : 'Your daily reminder'} />
      <LearningCard style={{ alignItems: 'center', paddingVertical: 26, gap: 13 }}>
        <View style={{ width: 66, height: 66, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accentSurface }}>
          <Ionicons name="notifications-outline" size={30} color={theme.accent} />
        </View>
        <TurnlyText variant="heading" style={{ color: theme.text, fontSize: 27, lineHeight: 35, textAlign: 'center' }}>
          {isAr ? 'خطوة صغيرة كل يوم' : 'Keep your daily goal close'}
        </TurnlyText>
        <TurnlyText style={{ color: theme.muted, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>
          {isAr
            ? 'يمكننا تذكيرك بجلسة الرياضيات اليومية. اختر وقتاً مناسباً، ويمكنك تغيير رأيك لاحقاً.'
            : 'We can remind you when it’s time for a short math session. Choose a time that works for you; you can change it later.'}
        </TurnlyText>
      </LearningCard>

      {reminder.supported ? (
        <LearningCard style={{ gap: 12 }}>
          <TurnlyText variant="kicker" style={{ color: theme.accent }}>
            {isAr ? 'وقت التذكير' : 'REMIND ME'}
          </TurnlyText>
          <View style={{ flexDirection: isAr ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 8 }}>
            {TIMES.map(time => {
              const selected = reminder.hour === time.hour && reminder.minute === time.minute;
              return (
                <TurnlyText
                  key={`${time.hour}:${time.minute}`}
                  onPress={() => { void setReminderTime(time.hour, time.minute); }}
                  accessibilityRole="button"
                  style={{
                    overflow: 'hidden',
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: selected ? theme.accent : theme.border,
                    backgroundColor: selected ? theme.accentSurface : theme.surface,
                    color: selected ? theme.accent : theme.text,
                    fontSize: 14,
                  }}
                >
                  {timeLabel(time.hour, time.minute, isAr)}
                </TurnlyText>
              );
            })}
          </View>
          {reminder.enabled ? (
            <TurnlyText style={{ color: theme.success, fontSize: 13 }}>
              {isAr ? 'تذكيرك اليومي مفعّل.' : 'Your daily reminder is on.'}
            </TurnlyText>
          ) : null}
        </LearningCard>
      ) : (
        <LearningCard style={{ flexDirection: isAr ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="information-circle-outline" size={19} color={theme.muted} />
          <TurnlyText style={{ flex: 1, color: theme.muted, fontSize: 13, lineHeight: 20, textAlign: isAr ? 'right' : 'left' }}>
            {isAr
              ? 'يمكنك تشغيل التذكيرات لاحقاً من الإعدادات على جهاز يدعمها.'
              : 'You can turn reminders on later in Settings on a supported device.'}
          </TurnlyText>
        </LearningCard>
      )}

      {message ? (
        <TurnlyText style={{ color: theme.danger, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>
          {message}
        </TurnlyText>
      ) : null}

      <LearningPrimaryAction
        testID={reminder.supported ? 'notifications-enable' : 'notifications-continue'}
        label={busy
          ? (isAr ? 'جارٍ الحفظ…' : 'Saving…')
          : reminder.supported
            ? (isAr ? 'فعّل التذكير اليومي' : 'Enable daily reminder')
            : (isAr ? 'متابعة إلى خطتي' : 'Continue to my plan')}
        icon={reminder.supported ? 'notifications-outline' : 'arrow-forward'}
        disabled={busy}
        onPress={() => { void enableReminder(); }}
      />
      {reminder.supported ? (
        <TurnlyText
          testID="notifications-not-now"
          accessibilityRole="button"
          onPress={() => { void finish(); }}
          style={{ color: theme.muted, fontSize: 13, textAlign: 'center', paddingVertical: 10 }}
        >
          {isAr ? 'ليس الآن' : 'Not now'}
        </TurnlyText>
      ) : null}
    </LearningScreen>
  );
}
