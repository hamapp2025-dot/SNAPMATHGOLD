import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { TurnlyText } from '../src/components/TurnlyText';
import { TurnlySkeleton } from '../src/components/TurnlyUI';
import { LearningCard, LearningHeader, LearningNotice, LearningPrimaryAction, LearningProgress, LearningQuestionCard, LearningScreen } from '../src/learning/LearningUI';
import { QUESTION_BY_ID } from '../src/learning/catalog';
import { useLearning } from '../src/learning/useLearning';
import { saveJourneyStage } from '../src/learning/journeyFlow';
import TeacherVideoPanel from '../src/media/TeacherVideoPanel';

export default function PlacementScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const learning = useLearning();
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const placement = learning.state.placement;
  const questionId = placement?.questionIds.find(id => !Object.hasOwn(placement.answers, id));
  const question = questionId ? QUESTION_BY_ID.get(questionId) : null;
  const index = placement && questionId ? placement.questionIds.indexOf(questionId) : 0;
  const resultCount = useMemo(() => {
    if (!placement) return 0;
    return placement.questionIds.filter(id => {
      const answer = placement.answers[id];
      return Number.isInteger(answer) && QUESTION_BY_ID.get(id)?.correct === answer;
    }).length;
  }, [placement]);

  const begin = async () => {
    setStarting(true);
    const saved = await learning.beginPlacement();
    setStarting(false);
    setSaveFailed(!saved);
  };

  const submit = async () => {
    if (!question || selected === null || saving) return;
    const isFinalQuestion = !!placement
      && Object.keys(placement.answers).length + 1 >= placement.questionIds.length;
    setSaving(true);
    setSaveFailed(false);
    const saved = await learning.answerPlacement(question.id, selected);
    setSaving(false);
    if (!saved) {
      setSaveFailed(true);
      return;
    }
    setSelected(null);
    if (isFinalQuestion) {
      await saveJourneyStage('placement-analyzing');
      router.replace('/placement-analyzing');
    }
  };

  if (learning.loading) {
    return <LearningScreen><LearningHeader title={isAr ? 'تحديد المستوى' : 'Level check'} onBack={() => router.back()} /><View style={[styles.loading, { backgroundColor: theme.surface }]}><TurnlySkeleton style={{ height: 12, width: '72%' }} /><TurnlySkeleton style={{ height: 12, width: '48%' }} /></View></LearningScreen>;
  }

  return (
    <LearningScreen>
      <LearningHeader title={isAr ? 'تحديد المستوى' : 'Level check'} onBack={() => router.back()} />
      {learning.error === 'load' ? (
        <LearningCard>
          <LearningNotice tone="danger">{isAr ? 'تعذر قراءة تقدمك المحفوظ. أعد المحاولة.' : 'Saved progress could not be read. Try again.'}</LearningNotice>
          <LearningPrimaryAction label={isAr ? 'إعادة المحاولة' : 'Retry'} onPress={learning.retryLoad} icon="refresh-outline" />
        </LearningCard>
      ) : placement?.completedAt ? (
        <>
          <LearningCard style={styles.resultCard}>
            <View style={[styles.resultIcon, { backgroundColor: theme.accentSurface }]}>
              <Ionicons name="sparkles-outline" color={theme.accent} size={26} />
            </View>
            <TurnlyText variant="kicker" style={{ color: theme.accent }}>{isAr ? 'اكتمل التقييم' : 'ASSESSMENT COMPLETE'}</TurnlyText>
            <TurnlyText variant="heading" style={[styles.resultTitle, { color: theme.text }, isAr && styles.rtl]}>
              {isAr
                ? placement.level === 'foundation' ? 'أساس قوي يبدأ الآن' : placement.level === 'building' ? 'أنت تبني ثباتك' : 'مستواك متقدم'
                : placement.level === 'foundation' ? 'A strong foundation starts here' : placement.level === 'building' ? 'You’re building consistency' : 'You’re ready to advance'}
            </TurnlyText>
            <TurnlyText style={[styles.resultSub, { color: theme.muted }, isAr && styles.rtl]}>
              {isAr
                ? `${resultCount} من ${placement.questionIds.length} إجابات صحيحة · دقة ${placement.accuracy ?? 0}%`
                : `${resultCount} of ${placement.questionIds.length} correct · ${placement.accuracy ?? 0}% accuracy`}
            </TurnlyText>
          </LearningCard>
          <LearningPrimaryAction
            testID="placement-open-results"
            label={isAr ? 'اعرض تفاصيل النتيجة' : 'See my results breakdown'}
            icon={isAr ? 'arrow-back' : 'arrow-forward'}
            onPress={() => router.replace('/placement-result')}
          />
        </>
      ) : !placement ? (
        <>
          <TeacherVideoPanel clipId="placementIntro" isAr={isAr} compact />
          <LearningCard>
            <View style={[styles.resultIcon, { backgroundColor: theme.accentSurface }]}>
              <Ionicons name="compass-outline" color={theme.accent} size={26} />
            </View>
            <TurnlyText variant="heading" style={[styles.resultTitle, { color: theme.text }, isAr && styles.rtl]}>{isAr ? 'ابدأ من المكان المناسب' : 'Start at the right place'}</TurnlyText>
            <TurnlyText style={[styles.resultSub, { color: theme.muted }, isAr && styles.rtl]}>
              {isAr ? '10 أسئلة قصيرة تساعدنا على ترتيب تدريبك. لن نعرض صحة الإجابات أثناء التقييم.' : 'Ten quick questions shape your practice. Answers stay unrevealed until the check is complete.'}
            </TurnlyText>
            {saveFailed || learning.error ? <LearningNotice tone="danger">{isAr ? 'تعذر حفظ التقييم. أعد المحاولة.' : 'The assessment could not be saved. Try again.'}</LearningNotice> : null}
            <LearningPrimaryAction testID="placement-begin" label={starting ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'ابدأ التقييم' : 'Begin 10-question check')} onPress={begin} disabled={starting} icon="arrow-forward" />
          </LearningCard>
        </>
      ) : question ? (
        <>
          <LearningProgress value={(Object.keys(placement.answers).length / placement.questionIds.length) * 100} label={isAr
            ? `السؤال ${index + 1} من ${placement.questionIds.length}`
            : `Question ${index + 1} of ${placement.questionIds.length}`} />
          <LearningQuestionCard
            questionNumber={isAr ? `السؤال ${index + 1}` : `Question ${index + 1}`}
            prompt={isAr ? question.qAr : question.qEn}
            options={question.options}
            selected={selected}
            onSelect={setSelected}
            disabled={saving}
          />
          {saveFailed || learning.error === 'save' ? <LearningNotice tone="danger">{isAr ? 'تعذر حفظ إجابتك. حاول مرة أخرى.' : 'Your answer could not be saved. Please try again.'}</LearningNotice> : null}
          <LearningPrimaryAction
            testID="placement-save-answer"
            label={saving ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'تأكيد الإجابة' : 'Save answer')}
            onPress={submit}
            disabled={selected === null || saving}
            icon="arrow-forward"
          />
          <TurnlyText style={[styles.quietNote, { color: theme.muted }, isAr && styles.rtl]}>
            {isAr ? 'تُحفظ كل إجابة تلقائياً، ويمكنك المتابعة لاحقاً.' : 'Each answer saves as you go. You can return later.'}
          </TurnlyText>
        </>
      ) : (
        <LearningNotice tone="danger">{isAr ? 'تعذر فتح السؤال. أعد تحميل تقدمك.' : 'This question is unavailable. Reload your saved progress.'}</LearningNotice>
      )}
    </LearningScreen>
  );
}

const styles = StyleSheet.create({
  loading: { minHeight: 150, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  resultCard: { alignItems: 'flex-start', paddingVertical: 24 },
  resultIcon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  resultTitle: { fontSize: 24, lineHeight: 34 },
  resultSub: { fontSize: 15, lineHeight: 24 },
  quietNote: { fontSize: 12, textAlign: 'center' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
