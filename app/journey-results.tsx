import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { LearningCard, LearningHeader, LearningNotice, LearningPrimaryAction, LearningScreen } from '../src/learning/LearningUI';
import { CLIP_BY_ID, QUESTION_BY_ID } from '../src/learning/catalog';
import { planProgress } from '../src/learning/engine';
import { useLearning } from '../src/learning/useLearning';
import { XP_CORRECT_ANSWER, XP_LESSON_COMPLETE, XP_PERFECT_QUIZ, useXP } from '../src/hooks/useXP';

export default function JourneyResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string | string[] }>();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const { addXP } = useXP();
  const [rewardStatus, setRewardStatus] = useState<'pending' | 'saved' | 'error'>('pending');
  const day = Array.isArray(params.day) ? params.day[0] : params.day ?? learning.today;
  const plan = learning.state.plans[day] ?? null;
  const clip = plan ? CLIP_BY_ID.get(plan.clipId) ?? null : null;
  const attempts = useMemo(
    () => learning.state.attempts.filter(item => item.planDay === day && (item.kind === 'practice' || item.kind === 'review')),
    [day, learning.state.attempts],
  );
  const correct = attempts.filter(item => item.correct).length;
  const score = attempts.length ? Math.round(correct / attempts.length * 100) : 0;
  const complete = !!plan && planProgress(learning.state, plan).complete;
  const reward = XP_LESSON_COMPLETE + correct * XP_CORRECT_ANSWER + (attempts.length > 0 && score === 100 ? XP_PERFECT_QUIZ : 0);
  const improvedSkill = clip ? learning.summary.mastery.find(item => item.id === clip.lessonId) : null;
  const topicLabel = improvedSkill ? (isAr ? improvedSkill.titleAr : improvedSkill.titleEn) : null;

  useEffect(() => {
    if (!complete || learning.loading || learning.error || !plan) return;
    let mounted = true;
    addXP(reward, `daily-plan:${day}`).then(() => {
      if (mounted) setRewardStatus('saved');
    }).catch(() => {
      if (mounted) setRewardStatus('error');
    });
    return () => { mounted = false; };
  }, [addXP, complete, day, learning.error, learning.loading, plan, reward]);

  if (learning.loading) {
    return <LearningScreen><LearningHeader title={isAr ? 'نتيجة اليوم' : 'Today’s results'} onBack={() => router.back()} /><LearningCard><TurnlyText style={{ color: theme.muted }}>{isAr ? 'يجري تحميل نتيجتك…' : 'Loading your results…'}</TurnlyText></LearningCard></LearningScreen>;
  }

  if (learning.error || !complete) {
    return (
      <LearningScreen>
        <LearningHeader title={isAr ? 'نتيجة اليوم' : 'Today’s results'} onBack={() => router.back()} />
        <LearningCard>
          <LearningNotice tone={learning.error ? 'danger' : undefined}>
            {learning.error
              ? (isAr ? 'تعذر تحميل نتيجة اليوم المحفوظة.' : 'Saved results could not be loaded.')
              : (isAr ? 'أكمل الدرس والتدريب والمراجعة لعرض نتيجتك.' : 'Finish the lesson, practice and review to see your results.')}
          </LearningNotice>
          <LearningPrimaryAction label={isAr ? 'العودة إلى خطة اليوم' : 'Return to today’s plan'} onPress={() => router.replace({ pathname: '/daily-plan', params: { day } })} icon="arrow-back" />
        </LearningCard>
      </LearningScreen>
    );
  }

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'نتيجة اليوم' : 'Today’s results'} />
      <LearningCard style={{ alignItems: 'center', gap: 9, paddingVertical: 25 }}>
        <View style={{ width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: `${theme.success}20` }}>
          <Ionicons name="checkmark" size={29} color={theme.success} />
        </View>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>{isAr ? 'أكملت مسار اليوم' : 'TODAY’S PATH COMPLETE'}</TurnlyText>
        <TurnlyText variant="heading" style={{ color: theme.text, fontSize: 32, lineHeight: 40 }}>
          {attempts.length ? `${score}%` : (isAr ? 'أحسنت!' : 'Well done!')}
        </TurnlyText>
        {attempts.length ? (
          <TurnlyText style={{ color: theme.muted, fontSize: 14 }}>
            {isAr ? `${correct} من ${attempts.length} إجابات صحيحة` : `${correct} of ${attempts.length} answers correct`}
          </TurnlyText>
        ) : null}
      </LearningCard>

      <LearningCard style={{ gap: 12 }}>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>{isAr ? 'ما أنجزته' : 'WHAT YOU WORKED ON'}</TurnlyText>
        <ResultRow icon="book-outline" text={clip ? (isAr ? clip.titleAr : clip.titleEn) : (isAr ? 'فكرة من المنهج' : 'A curriculum concept')} theme={theme} isAr={isAr} />
        <ResultRow
          icon="sparkles-outline"
          text={learning.summary.improvement && learning.summary.improvement > 0
            ? (isAr ? `تحسن تقدمك ${learning.summary.improvement} نقطة مئوية منذ التقييم` : `Your overall score improved ${learning.summary.improvement} percentage points since placement`)
            : topicLabel
              ? (isAr ? `تدرّبت على ${topicLabel} · ${improvedSkill?.score}% تقدير إتقان` : `You practiced ${topicLabel} · ${improvedSkill?.score}% estimated mastery`)
              : (isAr ? 'تم حفظ تدريبك ليظهر أثره مع مزيد من الإجابات.' : 'Your practice is saved; topic progress will become clearer with more answers.')}
          theme={theme} isAr={isAr}
        />
        <ResultRow
          icon="flame-outline"
          text={isAr ? `${learning.summary.streak} أيام متتالية` : `${learning.summary.streak}-day streak`}
          theme={theme} isAr={isAr}
        />
        <View style={{ height: 1, backgroundColor: theme.border }} />
        <View style={{ flexDirection: isAr ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TurnlyText style={{ color: theme.muted }}>{isAr ? 'نقاط الخبرة المكتسبة' : 'XP earned'}</TurnlyText>
          <TurnlyText variant="number" style={{ color: theme.gold, fontSize: 21 }}>+{reward} XP</TurnlyText>
        </View>
        {rewardStatus === 'error' ? (
          <LearningNotice tone="danger">{isAr ? 'تعذر حفظ نقاط الخبرة. حاول إعادة فتح النتيجة.' : 'XP could not be saved. Reopen this result to retry.'}</LearningNotice>
        ) : null}
      </LearningCard>

      <LearningPrimaryAction
        testID="journey-results-continue"
        label={isAr ? 'متابعة مساري' : 'Continue my path'}
        icon={isAr ? 'arrow-back' : 'arrow-forward'}
        onPress={() => router.replace('/(tabs)')}
      />
      {rewardStatus === 'pending' ? (
        <TurnlyText style={{ color: theme.muted, fontSize: 12, textAlign: 'center' }}>
          {isAr ? 'يجري حفظ نقاط الخبرة…' : 'Saving your XP…'}
        </TurnlyText>
      ) : null}
    </LearningScreen>
  );
}

function ResultRow({ icon, text, theme, isAr }: {
  icon: keyof typeof Ionicons.glyphMap; text: string; theme: ReturnType<typeof useAppTheme>['theme']; isAr: boolean;
}) {
  return (
    <View style={{ flexDirection: isAr ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 10 }}>
      <Ionicons name={icon} size={18} color={theme.accent} style={{ marginTop: 2 }} />
      <TurnlyText style={{ color: theme.text, flex: 1, fontSize: 14, lineHeight: 21, textAlign: isAr ? 'right' : 'left' }}>{text}</TurnlyText>
    </View>
  );
}
