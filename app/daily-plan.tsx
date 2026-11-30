import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { withAlpha } from '../src/theme/colorUtils';
import { TurnlyText } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { ConceptVideoCard } from '../src/learning/ConceptVideoCard';
import PremiumAccessScreen from '../components/PremiumAccessScreen';
import { useSubscription } from '../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../src/subscriptions/subscriptionAccess';
import { CLIP_BY_ID, CONCEPT_CLIPS, QUESTION_BY_ID } from '../src/learning/catalog';
import { planProgress } from '../src/learning/engine';
import { useLearning } from '../src/learning/useLearning';
import { LearningCard, LearningHeader, LearningNotice, LearningPrimaryAction, LearningProgress, LearningQuestionCard, LearningScreen } from '../src/learning/LearningUI';

type Feedback = { kind: 'practice' | 'review'; questionId: string; selected: number; retried?: boolean } | null;
const validDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

function formatSeconds(value: number) {
  const sec = Math.max(0, Math.ceil(value));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export default function DailyPlanScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string | string[] }>();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const { currentTier } = useSubscription();
  const requestedDay = Array.isArray(params.day) ? params.day[0] : params.day;
  const [sessionDay] = useState(learning.today);
  const activeDay = validDay(requestedDay) ? requestedDay : sessionDay;
  const plan = learning.state.plans[activeDay] ?? (activeDay === learning.today ? learning.plan : null);
  const clip = plan ? CLIP_BY_ID.get(plan.clipId) ?? null : null;
  const progress = useMemo(() => plan ? planProgress(learning.state, plan) : null, [learning.state, plan]);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const nextKind: 'practice' | 'review' | null = progress?.practiceDone
    ? progress.reviewDone ? null : 'review'
    : 'practice';
  const currentKind = nextKind;
  const currentIds = currentKind === 'review' ? plan?.reviewIds ?? [] : plan?.practiceIds ?? [];
  const answeredIds = new Set(learning.state.attempts
    .filter(attempt => attempt.planDay === activeDay && attempt.kind === currentKind)
    .map(attempt => attempt.questionId));
  const currentQuestionId = currentIds.find(id => !answeredIds.has(id));
  const currentQuestion = currentQuestionId ? QUESTION_BY_ID.get(currentQuestionId) ?? null : null;
  const currentIndex = currentQuestionId ? currentIds.indexOf(currentQuestionId) : 0;
  const sessionAttempts = learning.state.attempts.filter(attempt => attempt.planDay === activeDay && (attempt.kind === 'practice' || attempt.kind === 'review'));
  const sessionCorrect = sessionAttempts.filter(attempt => attempt.correct).length;
  const sessionAccuracy = sessionAttempts.length ? Math.round(sessionCorrect / sessionAttempts.length * 100) : null;

  const markLessonDone = async () => {
    const saved = await learning.markClipWatched(clip!.id, activeDay);
    setSaveFailed(!saved);
    return saved;
  };

  const submitAnswer = async () => {
    if (!currentQuestion || selected === null || !currentKind || saving) return;
    setSaving(true);
    setSaveFailed(false);
    const saved = await learning.answerDaily(currentKind, currentQuestion.id, selected, activeDay);
    setSaving(false);
    if (saved) {
      setFeedback({ kind: currentKind, questionId: currentQuestion.id, selected });
      setSelected(null);
    } else setSaveFailed(true);
  };

  const retryWrongAnswer = async () => {
    if (!feedback || saving) return;
    const question = QUESTION_BY_ID.get(feedback.questionId);
    if (!question || selected === null) return;
    setSaving(true);
    setSaveFailed(false);
    const saved = await learning.retryAnswer(question.id, selected, `retry:${activeDay}:${question.id}:${Date.now()}`, activeDay);
    setSaving(false);
    if (saved) {
      setFeedback({ ...feedback, selected, retried: true });
      setSelected(null);
    } else setSaveFailed(true);
  };

  if (learning.loading) {
    return <LearningScreen><LearningHeader title={isAr ? 'خطة اليوم' : 'Today’s plan'} onBack={() => router.back()} /><View style={[styles.skeleton, { backgroundColor: theme.surface }]} /><View style={[styles.skeleton, { backgroundColor: theme.surface }]} /></LearningScreen>;
  }

  if (learning.error === 'load') {
    return (
      <LearningScreen>
        <LearningHeader title={isAr ? 'خطة اليوم' : 'Today’s plan'} onBack={() => router.back()} />
        <LearningCard>
          <LearningNotice tone="danger">{isAr ? 'تعذر فتح تقدمك المحفوظ. أعد المحاولة.' : 'Saved progress could not be loaded. Try again.'}</LearningNotice>
          <LearningPrimaryAction label={isAr ? 'إعادة المحاولة' : 'Retry'} onPress={learning.retryLoad} icon="refresh-outline" />
        </LearningCard>
      </LearningScreen>
    );
  }

  if (!learning.state.placement?.completedAt) {
    return (
      <LearningScreen>
        <LearningHeader title={isAr ? 'خطة اليوم' : 'Today’s plan'} onBack={() => router.back()} />
        <LearningCard>
          <LearningNotice>{isAr ? 'ابدأ بتقييم المستوى القصير لبناء خطتك اليومية.' : 'Start the short level check to build your daily plan.'}</LearningNotice>
          <LearningPrimaryAction label={isAr ? 'ابدأ التقييم' : 'Start level check'} onPress={() => router.push('/placement')} icon="arrow-forward" />
        </LearningCard>
      </LearningScreen>
    );
  }

  if (!plan || !clip || !progress) {
    return (
      <LearningScreen>
        <LearningHeader title={isAr ? 'خطة اليوم' : 'Today’s plan'} onBack={() => router.back()} />
        <LearningCard>
          <LearningNotice>{isAr ? 'يجري إعداد خطة هذا اليوم. أعد المحاولة بعد لحظة.' : 'This day’s plan is being prepared. Try again in a moment.'}</LearningNotice>
          <LearningPrimaryAction label={isAr ? 'إعادة التحميل' : 'Reload'} onPress={learning.retryLoad} icon="refresh-outline" />
        </LearningCard>
      </LearningScreen>
    );
  }

  if (!canOpenUnit(currentTier, clip.unitId)) return <PremiumAccessScreen feature="grade12Path" />;

  const totalSeconds = clip.endSec - clip.startSec;
  const title = isAr ? clip.titleAr : clip.titleEn;
  const question = feedback ? QUESTION_BY_ID.get(feedback.questionId) : currentQuestion;
  const feedbackCorrect = !!feedback && feedback.selected === question?.correct;
  const explanation = isAr ? question?.explanationAr : question?.explanationEn;
  const saveNotice = saveFailed || learning.error === 'save';
  const stageLabel = !progress.lessonDone
    ? (isAr ? 'الدرس' : 'LESSON')
    : progress.practiceDone
      ? (isAr ? 'المراجعة' : 'REVIEW')
      : (isAr ? 'التدريب' : 'PRACTICE');

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'خطة اليوم' : 'Today’s plan'} onBack={() => router.back()} />
      <View style={[styles.planMeta, isAr && styles.rowRtl]}>
        <TurnlyText variant="kicker" style={{ color: theme.accent }}>{stageLabel}</TurnlyText>
        <TurnlyText style={{ color: theme.muted, fontSize: 12 }}>{isAr ? '10–15 دقيقة تقريباً' : 'About 10–15 minutes'}</TurnlyText>
      </View>
      <LearningProgress value={(progress.completedSteps / 3) * 100} label={isAr
        ? `${progress.completedSteps} من 3 خطوات مكتملة`
        : `${progress.completedSteps} of 3 steps complete`} />

      {!progress.lessonDone ? (
        <>
          <ConceptVideoCard key={`${activeDay}:${clip.id}`} clip={clip} day={activeDay} savedPosition={plan.clipPositionSec}
            onComplete={markLessonDone} onPosition={position => learning.saveClipPosition(clip.id, position, activeDay)} />
          <LearningCard style={styles.chapterCard}>
            <View style={[styles.chapterHeader, isAr && styles.rowRtl]}>
              <Ionicons name="bookmark-outline" size={18} color={theme.accent} />
              <TurnlyText style={[styles.chapterTitle, { color: theme.text }, isAr && styles.rtl]}>{isAr ? 'فكرة هذا المقطع' : 'In this clip'}</TurnlyText>
            </View>
            <TurnlyText style={[styles.chapterBody, { color: theme.muted }, isAr && styles.rtl]}>{title}</TurnlyText>
            <TurnlyText style={[styles.chapterBody, { color: theme.muted }, isAr && styles.rtl]}>
              {isAr ? 'شاهد فكرة واحدة، ثم طبّقها فورًا.' : 'Watch one idea, then try it straight away.'}
            </TurnlyText>
            {CONCEPT_CLIPS.filter(item => item.lessonId === clip.lessonId).length > 1 ? CONCEPT_CLIPS.filter(item => item.lessonId === clip.lessonId).map((item, index) => (
              <TurnlyText key={item.id} style={{ color: item.id === clip.id ? theme.accent : theme.muted, fontSize: 13, textAlign: isAr ? 'right' : 'left' }}>
                {index + 1}. {isAr ? item.titleAr : item.titleEn} · {formatSeconds(item.startSec)}
              </TurnlyText>
            )) : null}
          </LearningCard>
          {saveNotice ? <LearningNotice tone="danger">{isAr ? 'تعذر حفظ تقدم الدرس. أعد المحاولة.' : 'Lesson progress could not be saved. Try again.'}</LearningNotice> : null}
          <TurnlyText style={[styles.smallNote, { color: theme.muted }, isAr && styles.rtl]}>
            {isAr ? 'سيبدأ التدريب تلقائياً بعد نهاية المقطع.' : 'Practice opens as soon as the clip ends.'}
          </TurnlyText>
        </>
      ) : progress.complete && !feedback ? (
        <LearningCard style={styles.doneCard}>
          <View style={[styles.doneIcon, { backgroundColor: theme.accentSurface }]}><Ionicons name="checkmark" size={25} color={theme.accent} /></View>
          <TurnlyText variant="heading" style={[styles.chapterTitle, { color: theme.text }, isAr && styles.rtl]}>{isAr ? 'أنجزت خطة اليوم' : 'Today’s plan is complete'}</TurnlyText>
          <TurnlyText style={[styles.chapterBody, { color: theme.muted }, isAr && styles.rtl]}>{isAr ? 'تقدم صغير، محفوظ ليومك التالي.' : 'A focused session, saved for your next visit.'}</TurnlyText>
          {sessionAccuracy !== null ? (
            <View style={[styles.sessionScore, { backgroundColor: theme.surfaceSoft }]}>
              <TurnlyText style={[styles.sessionScoreValue, { color: theme.text }]}>{sessionCorrect}/{sessionAttempts.length}</TurnlyText>
              <TurnlyText style={{ color: theme.muted, fontSize: 12 }}>{isAr ? `إجابات صحيحة · دقة ${sessionAccuracy}%` : `correct · ${sessionAccuracy}% accuracy`}</TurnlyText>
            </View>
          ) : null}
          <LearningPrimaryAction
            testID="daily-plan-results"
            label={isAr ? 'عرض نتيجة الدرس' : 'View lesson results'}
            icon="arrow-forward"
            onPress={() => router.push({ pathname: '/journey-results' as any, params: { day: activeDay } })}
          />
        </LearningCard>
      ) : feedback && question ? (
        <LearningCard>
          <TurnlyText variant="kicker" style={{ color: theme.accent }}>
            {feedback.kind === 'review'
              ? (plan.reviewKind === 'scheduled' ? (isAr ? 'مراجعة مجدولة' : 'SCHEDULED REVIEW') : (isAr ? 'استدعاء من الذاكرة' : 'RECALL PRACTICE'))
              : (isAr ? 'تدريب اليوم' : 'TODAY’S PRACTICE')}
          </TurnlyText>
          <TurnlyText variant="heading" style={[styles.chapterTitle, { color: theme.text }, isAr && styles.rtl]}>
            {feedbackCorrect ? (isAr ? 'إجابة صحيحة' : 'That’s right') : (isAr ? 'لنراجع الفكرة' : 'Let’s work through it')}
          </TurnlyText>
          <TurnlyText style={[styles.chapterBody, { color: theme.muted }, isAr && styles.rtl]}>{isAr ? question.qAr : question.qEn}</TurnlyText>
          <View style={[styles.answerLine, { backgroundColor: withAlpha(feedbackCorrect ? theme.success : theme.danger, 0.12), borderColor: feedbackCorrect ? theme.success : theme.danger }]}>
            <TurnlyText style={{ color: theme.text }}>
              {isAr ? 'اختيارك: ' : 'Your choice: '}{question.options[feedback.selected]}
            </TurnlyText>
          </View>
          {!feedbackCorrect ? (
            <LearningNotice>{isAr
              ? `تلميح: ${explanation || 'راجع العمليات خطوة خطوة، ثم تحقق من الاختيار مرة أخرى.'}`
              : `Hint: ${explanation || 'Check the operations one step at a time, then reconsider your choice.'}`}</LearningNotice>
          ) : null}
          {feedback.retried ? (
            <LearningNotice>{isAr ? 'محاولة مفيدة. سنعيد الفكرة في المراجعة لتثبيتها.' : 'A useful retry. We’ll bring this idea back in review.'}</LearningNotice>
          ) : !feedbackCorrect ? (
            <>
              <LearningQuestionCard
                questionNumber={isAr ? 'جرّب مرة أخرى' : 'Try again'}
                prompt={isAr ? question.qAr : question.qEn}
                options={question.options}
                selected={selected}
                onSelect={setSelected}
                disabled={saving}
              />
            </>
          ) : null}
          {saveNotice ? <LearningNotice tone="danger">{isAr ? 'تعذر حفظ الإجابة. أعد المحاولة.' : 'Your answer could not be saved. Retry.'}</LearningNotice> : null}
          {!feedbackCorrect && !feedback.retried ? (
            <LearningPrimaryAction label={saving ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'حفظ المحاولة' : 'Save retry')} icon="refresh-outline" onPress={retryWrongAnswer} disabled={selected === null || saving} />
          ) : null}
          <LearningPrimaryAction
            label={isAr ? 'التالي' : 'Continue'}
            testID="daily-feedback-continue"
            secondary={!feedbackCorrect && !feedback.retried}
            icon="arrow-forward"
            onPress={() => { setFeedback(null); setSelected(null); setSaveFailed(false); }}
            disabled={saving}
          />
        </LearningCard>
      ) : currentQuestion && currentKind ? (
        <>
          <LearningCard>
            <TurnlyText variant="kicker" style={{ color: theme.accent }}>
              {currentKind === 'review'
                ? (plan.reviewKind === 'scheduled' ? (isAr ? 'مراجعة مجدولة' : 'SCHEDULED REVIEW') : (isAr ? 'استدعاء من الذاكرة' : 'RECALL PRACTICE'))
                : (isAr ? 'تدريب اليوم' : 'TODAY’S PRACTICE')}
            </TurnlyText>
            <LearningProgress value={((currentIndex + 1) / Math.max(currentIds.length, 1)) * 100} label={isAr
              ? `السؤال ${currentIndex + 1} من ${currentIds.length}`
              : `Question ${currentIndex + 1} of ${currentIds.length}`} />
          </LearningCard>
          <LearningQuestionCard
            questionNumber={isAr ? `السؤال ${currentIndex + 1}` : `Question ${currentIndex + 1}`}
            prompt={isAr ? currentQuestion.qAr : currentQuestion.qEn}
            options={currentQuestion.options}
            selected={selected}
            onSelect={setSelected}
            disabled={saving}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'تحقق من خطوات الحل' : 'Check my working'}
            onPress={() => router.push({ pathname: '/check-work', params: { questionId: currentQuestion.id } })}
            style={[styles.workCheckLink, { borderColor: theme.border, backgroundColor: theme.surface }]}
            activeOpacity={0.82}>
            <Ionicons name="create-outline" size={17} color={theme.accent} />
            <TurnlyText style={{ color: theme.accent }}>{isAr ? 'تحقق من خطوات الحل' : 'Check my working'}</TurnlyText>
          </TouchableOpacity>
          {saveNotice ? <LearningNotice tone="danger">{isAr ? 'تعذر حفظ الإجابة. أعد المحاولة.' : 'Your answer could not be saved. Retry.'}</LearningNotice> : null}
          <LearningPrimaryAction
            label={saving ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'تحقق من الإجابة' : 'Check answer')}
            testID="daily-save-answer"
            icon="arrow-forward"
            onPress={submitAnswer}
            disabled={selected === null || saving}
          />
        </>
      ) : (
        <LearningCard>
          <LearningNotice>{isAr ? 'يجري تحديث خطوات اليوم.' : 'Today’s steps are being updated.'}</LearningNotice>
          <LearningPrimaryAction label={isAr ? 'إعادة المحاولة' : 'Retry'} onPress={learning.retryLoad} icon="refresh-outline" />
        </LearningCard>
      )}
    </LearningScreen>
  );
}

const styles = StyleSheet.create({
  skeleton: { height: 240, borderRadius: 24, opacity: 0.6 },
  planMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowRtl: { flexDirection: 'row-reverse' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  poster: { width: '100%', aspectRatio: 16 / 9, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  posterScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,10,24,0.22)' },
  posterTop: { position: 'absolute', top: 12, left: 12, right: 12, zIndex: 3, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  durationPill: { minHeight: 30, paddingHorizontal: 9, borderRadius: 99, flexDirection: 'row', alignItems: 'center', gap: 5 },
  playButton: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  pauseHit: { ...StyleSheet.absoluteFillObject, zIndex: 4, alignItems: 'center', justifyContent: 'center' },
  pauseButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  posterCaption: { position: 'absolute', bottom: 12, left: 15, right: 15, zIndex: 2 },
  videoTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, zIndex: 5 },
  videoTrackFill: { height: '100%' },
  posterTitle: { color: '#F3EEE2', fontSize: 17 },
  chapterTime: { color: 'rgba(243,238,226,0.78)', fontSize: 12, marginTop: 3 },
  chapterCard: { gap: 8 },
  chapterHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chapterTitle: { fontSize: 20, lineHeight: 29 },
  chapterBody: { fontSize: 15, lineHeight: 24 },
  smallNote: { fontSize: 12, textAlign: 'center' },
  answerLine: { borderWidth: 1, borderRadius: 13, padding: 12 },
  workCheckLink: { minHeight: 46, borderWidth: 1, borderRadius: 15, paddingHorizontal: 13, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  doneCard: { alignItems: 'flex-start', paddingVertical: 23 },
  sessionScore: { alignSelf: 'stretch', borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sessionScoreValue: { fontSize: 19, fontFamily: 'Amiri_700Bold' },
  doneIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
