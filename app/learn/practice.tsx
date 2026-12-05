import React, { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PremiumAccessScreen from '../../components/PremiumAccessScreen';
import { TurnlyText as Text, TurnlyTextInput as TextInput } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { TurnlyButton } from '../../src/components/TurnlyUI';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { withAlpha } from '../../src/theme/colorUtils';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../../src/subscriptions/subscriptionAccess';
import { useLearning } from '../../src/learning/useLearning';
import type { LearningQuestion } from '../../src/learning/types';
import {
  ASSESSMENT_BY_ID, ITEM_BY_ID, SKILL_TITLE, UNIT_BY_ID, isTypedQuestion, lessonSource, pickQuestions, typedToOption,
} from '../../src/learning/khan/course';
import { LEVEL_LABEL, type AnswerResult, type SessionKind, type SessionRecord } from '../../src/learning/khan/mastery';
import { assessmentTitle } from '../../src/learning/khan/progress';
import { useKhan } from '../../src/learning/khan/useKhan';
import Scratchpad from '../../src/learning/khan/Scratchpad';
import { KindBadge, MathText, SkillMeter, styles as ui } from '../../src/learning/khan/KhanUI';
import { haptic } from '../../src/utils/haptics';

type Session = { kind: SessionKind; refId: string; unitId: string; skillIds: string[]; titleEn: string; titleAr: string; count: number };

function resolve(ref: string): Session | null {
  const item = ITEM_BY_ID.get(ref);
  if (item?.kind === 'exercise') {
    return { kind: 'exercise', refId: ref, unitId: item.unitId, skillIds: [item.skillId], titleEn: item.titleEn, titleAr: item.titleAr, count: 5 };
  }
  const assessment = ASSESSMENT_BY_ID.get(ref);
  if (!assessment) return null;
  const unit = UNIT_BY_ID.get(assessment.unitId);
  return {
    kind: assessment.kind, refId: ref, unitId: assessment.unitId, skillIds: assessment.skillIds, count: assessment.questionCount,
    titleEn: `${assessmentTitle(assessment, false)} · Unit ${unit?.number ?? ''}`, titleAr: `${assessmentTitle(assessment, true)} · الوحدة ${unit?.number ?? ''}`,
  };
}

export default function PracticeScreen() {
  const { ref } = useLocalSearchParams<{ ref?: string }>();
  const { currentTier } = useSubscription();
  const session = ref ? resolve(ref) : null;
  if (session && !canOpenUnit(currentTier, session.unitId)) return <PremiumAccessScreen feature="grade12Path" />;
  return <PracticeContent key={ref} session={session} />;
}

type Phase = 'intro' | 'question' | 'summary';
type Feedback = null | 'correct' | 'wrong';

function PracticeContent({ session }: { session: Session | null }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const learning = useLearning();
  const [seed] = useState(() => `${Date.now()}`);
  const questions = useMemo(() => (session ? pickQuestions(session.skillIds, session.count, `${session.refId}|${seed}`) : []), [session, seed]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [attempts, setAttempts] = useState(0);
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState(false);
  const [scratch, setScratch] = useState(false);
  const [clearKey, setClearKey] = useState(0);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [record, setRecord] = useState<SessionRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const started = useRef(Date.now());

  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  if (!session || !questions.length) {
    return (
      <View style={[s.root, { backgroundColor: theme.bg, paddingTop: insets.top + 60, padding: 24 }]}>
        <Text style={[s.introTitle, { color: theme.text, textAlign: 'center' }]}>{isAr ? 'ما في أسئلة هون بعد' : 'No questions here yet'}</Text>
        <TurnlyButton label="" onPress={close} style={s.cta}><Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{isAr ? 'رجوع' : 'Go back'}</Text></TurnlyButton>
      </View>
    );
  }
  const title = isAr ? session.titleAr : session.titleEn;

  if (phase === 'intro') {
    const minutes = session.kind === 'exercise' ? '3–5' : session.count <= 5 ? '5–10' : '10–20';
    const heading = session.kind === 'exercise' ? (isAr ? 'جاهز تتدرّب؟' : 'Ready to practice?')
      : session.kind === 'quiz' ? (isAr ? 'وقت اختبار قصير؟' : 'Time for a quiz?') : (isAr ? 'جاهز لاختبار الوحدة؟' : 'Ready for the unit test?');
    return (
      <View style={[s.root, { backgroundColor: theme.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <TopBar onClose={close} isAr={isAr} />
        <View style={s.introBody}>
          <KindBadge kind={session.kind} size={84} />
          <Text style={[s.introKicker, { color: theme.muted }]}>{title}</Text>
          <Text style={[s.introTitle, { color: theme.text, fontFamily: isAr ? 'Cairo_700Bold' : 'CormorantGaramond_700Bold' }]}>{heading}</Text>
          <Text style={[s.introMeta, { color: theme.muted }]}>
            {isAr ? `${questions.length} أسئلة • ${minutes} دقائق` : `${questions.length} questions • ${minutes} minutes`}
          </Text>
          <Text style={[s.introNote, { color: theme.muted }]}>
            {session.kind === 'exercise'
              ? (isAr ? 'جاوب صح من أول محاولة لترفع مستوى المهارة.' : 'Answer correctly on the first try to level up this skill.')
              : (isAr ? 'كل مهارة بتطلع أو بتنزل حسب إجاباتك.' : 'Each skill levels up or down based on your answers.')}
          </Text>
        </View>
        <View style={s.footer}>
          <TurnlyButton testID="practice-start" label="" onPress={() => { haptic.medium(); started.current = Date.now(); setPhase('question'); }} style={s.cta}>
            <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{isAr ? 'يلا نبدأ' : 'Let’s go'}</Text>
          </TurnlyButton>
        </View>
      </View>
    );
  }

  if (phase === 'summary') {
    const correct = results.filter(result => result.correct && result.firstTry && !result.usedHelp).length;
    const changes = record?.changes ?? [];
    const up = changes.filter(change => change.to > change.from).length;
    const down = changes.filter(change => change.to < change.from).length;
    const same = changes.length - up - down;
    return (
      <View style={[s.root, { backgroundColor: theme.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <ScrollView contentContainerStyle={s.summary} showsVerticalScrollIndicator={false}>
          <Text style={[s.introKicker, { color: theme.muted }]}>{title}</Text>
          <Text testID="summary-score" style={[s.score, { color: theme.text }]}>{correct}/{results.length}</Text>
          <Text style={[s.introMeta, { color: theme.muted }]}>{isAr ? 'صح من أول محاولة' : 'correct on the first try'}</Text>
          <View style={[s.energy, { backgroundColor: withAlpha(theme.accent, 0.12) }]}>
            <Ionicons name="flash" size={18} color={theme.accent} />
            <Text style={[s.energyText, { color: theme.accent }]}>{isAr ? `+${record?.energy ?? 0} نقطة طاقة` : `+${record?.energy ?? 0} energy points`}</Text>
          </View>
          <View style={s.tally}>
            <Tally label={isAr ? 'ارتفعت' : 'Leveled up'} value={up} color={theme.success} icon="arrow-up" />
            <Tally label={isAr ? 'نزلت' : 'Leveled down'} value={down} color={theme.coral} icon="arrow-down" />
            <Tally label={isAr ? 'بدون تغيير' : 'No change'} value={same} color={theme.muted} icon="remove" />
          </View>
          <View style={[s.skillList, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {changes.map(change => (
              <View key={change.skillId} style={s.skillRow}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text numberOfLines={2} style={[s.skillTitle, { color: theme.text }, isAr && ui.rtl]}>
                    {isAr ? SKILL_TITLE.get(change.skillId)?.ar : SKILL_TITLE.get(change.skillId)?.en}
                  </Text>
                  <SkillMeter level={change.to} isAr={isAr} />
                </View>
                <Text style={[s.change, { color: change.to > change.from ? theme.success : change.to < change.from ? theme.coral : theme.muted }]}>
                  {change.to === change.from ? (isAr ? 'بدون تغيير' : 'No change')
                    : `${isAr ? LEVEL_LABEL[change.from].ar : LEVEL_LABEL[change.from].en} → ${isAr ? LEVEL_LABEL[change.to].ar : LEVEL_LABEL[change.to].en}`}
                </Text>
              </View>
            ))}
          </View>
          {!record ? <Text style={[s.introNote, { color: theme.coral }]}>{isAr ? 'ما قدرنا نحفظ النتيجة. جرّب مرة ثانية.' : 'We couldn’t save this result. Please try again.'}</Text> : null}
        </ScrollView>
        <View style={s.footer}>
          <TurnlyButton testID="summary-continue" label="" onPress={close} style={s.cta}>
            <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{isAr ? 'متابعة' : 'Continue'}</Text>
          </TurnlyButton>
        </View>
      </View>
    );
  }

  const question: LearningQuestion = questions[index];
  const typedMode = isTypedQuestion(question);
  const choice = typedMode ? (typed.trim() ? typedToOption(question, typed) : null) : selected;
  const remaining = questions.length - index - 1;
  const lessonInfo = lessonSource(question.lessonId)?.lesson;
  const hintText = lessonInfo?.keyFormulas[0]
    ? (isAr ? lessonInfo.keyFormulas[0].formulaAr ?? lessonInfo.keyFormulas[0].formula : `${lessonInfo.keyFormulas[0].label}: ${lessonInfo.keyFormulas[0].formula}`)
    : (isAr ? 'ارجع للأمثلة المحلولة لهالدرس.' : 'Look back at this lesson’s worked examples.');
  const solutionText = (isAr ? question.explanationAr : question.explanationEn) ?? (isAr ? `الإجابة الصحيحة: ${question.options[question.correct]}` : `The correct answer is ${question.options[question.correct]}.`);

  const reset = () => { setSelected(null); setTyped(''); setFeedback(null); setClearKey(key => key + 1); };
  const check = () => {
    if (choice === null) return;
    const right = choice === question.correct;
    if (attempts === 0) void learning.recordPractice(question.id, choice, `khan:${session.refId}:${seed}:${question.id}`, hint);
    setAttempts(count => count + 1);
    if (right) {
      haptic.success();
      setFeedback('correct');
      setResults(list => [...list, { questionId: question.id, skillId: question.skillId, correct: true, firstTry: attempts === 0, usedHelp: hint || solution }]);
    } else {
      haptic.medium();
      setFeedback('wrong');
    }
  };
  const advance = async (list: AnswerResult[]) => {
    if (index + 1 < questions.length) {
      setIndex(index + 1); setSelected(null); setTyped(''); setFeedback(null); setAttempts(0); setHint(false); setSolution(false); setClearKey(key => key + 1);
      return;
    }
    setSaving(true);
    const saved = await khan.finishSession({
      id: `${session.refId}:${seed}`, kind: session.kind, refId: session.refId, unitId: session.unitId, results: list,
      seconds: (Date.now() - started.current) / 1000,
    });
    setRecord(saved);
    setSaving(false);
    setPhase('summary');
  };
  const moveOn = () => {
    const list = [...results, { questionId: question.id, skillId: question.skillId, correct: false, firstTry: false, usedHelp: hint || solution }];
    setResults(list);
    void advance(list);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.root, { backgroundColor: theme.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
      <TopBar onClose={close} isAr={isAr}>
        <View style={s.dots} testID="practice-dots">
          {questions.map((q, dot) => {
            const result = results[dot];
            const color = result ? (result.correct && result.firstTry && !result.usedHelp ? theme.success : theme.coral) : dot === index ? theme.accent : theme.surfaceSoft;
            return <View key={q.id} style={[s.dot, { backgroundColor: color, width: dot === index ? 22 : 10 }]} />;
          })}
        </View>
      </TopBar>

      <ScrollView contentContainerStyle={s.qContent} scrollEnabled={!scratch} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={[s.qKicker, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? SKILL_TITLE.get(question.skillId)?.ar : SKILL_TITLE.get(question.skillId)?.en}</Text>
          <MathText isAr={isAr} style={[s.question, { color: theme.text }]}>{isAr ? question.qAr : question.qEn}</MathText>
        </View>

        {typedMode ? (
          <View style={{ gap: 6 }}>
            <Text style={[s.qKicker, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? 'اكتب إجابتك (رقم أو كسر مثل 3/4)' : 'Type your answer (a number or a fraction like 3/4)'}</Text>
            <TextInput
              testID="typed-answer"
              value={typed}
              onChangeText={value => { setTyped(value); if (feedback === 'wrong') setFeedback(null); }}
              editable={feedback !== 'correct'}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
              placeholder={isAr ? 'إجابتك' : 'Your answer'}
              placeholderTextColor={theme.muted}
              style={[s.input, { color: theme.text, borderColor: feedback === 'correct' ? theme.success : feedback === 'wrong' ? theme.coral : theme.border, backgroundColor: theme.surface, textAlign: 'center' }]}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {question.options.map((option, optionIndex) => {
              const active = selected === optionIndex;
              const tone = active && feedback === 'correct' ? theme.success : active && feedback === 'wrong' ? theme.coral : active ? theme.accent : theme.border;
              return (
                <TouchableOpacity key={optionIndex} testID={`option-${optionIndex}`} disabled={feedback === 'correct'}
                  onPress={() => { haptic.select(); setSelected(optionIndex); if (feedback === 'wrong') setFeedback(null); }}
                  style={[s.option, { borderColor: tone, backgroundColor: active ? withAlpha(tone, 0.1) : theme.surface }]}>
                  <View style={[s.radio, { borderColor: tone, backgroundColor: active ? tone : 'transparent' }]}>
                    {active ? <Ionicons name={feedback === 'wrong' ? 'close' : 'checkmark'} size={14} color={theme.primaryInk} /> : null}
                  </View>
                  <MathText isAr={isAr} style={[s.optionText, { color: theme.text }]}>{option}</MathText>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {hint ? (
          <View testID="hint-box" style={[s.help, { backgroundColor: withAlpha(theme.accent, 0.1), borderColor: withAlpha(theme.accent, 0.35) }]}>
            <Text style={[s.helpTitle, { color: theme.accent }, isAr && ui.rtl]}>{isAr ? 'تلميح' : 'Hint'}</Text>
            <MathText isAr={isAr} style={[s.helpText, { color: theme.text }]}>{hintText}</MathText>
          </View>
        ) : null}
        {solution ? (
          <View testID="solution-box" style={[s.help, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.helpTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'الحل خطوة بخطوة' : 'Step-by-step solution'}</Text>
            {solutionText.split('\n').filter(Boolean).map((line, lineIndex) => (
              <MathText key={lineIndex} isAr={isAr} style={[s.helpText, { color: theme.text }]}>{line}</MathText>
            ))}
            <MathText isAr={isAr} style={[s.helpText, { color: theme.success, fontWeight: '700' }]}>{`${isAr ? 'الإجابة' : 'Answer'}: ${question.options[question.correct]}`}</MathText>
          </View>
        ) : null}

        {scratch ? (
          <View style={[s.pad, { borderColor: theme.accent, backgroundColor: withAlpha(theme.surface, 0.6) }]}>
            <Scratchpad color={theme.text} clearKey={clearKey} />
            <Text pointerEvents="none" style={[s.padHint, { color: theme.muted }]}>{isAr ? 'لوح المسودة — ارسم هون' : 'Scratchpad — draw here'}</Text>
          </View>
        ) : null}
      </ScrollView>

      {feedback === 'correct' ? (
        <View testID="toast-correct" style={[s.toast, { backgroundColor: withAlpha(theme.success, 0.14), borderColor: theme.success }]}>
          <Ionicons name="star" size={22} color={theme.gold} />
          <Text style={[s.toastText, { color: theme.text }]}>
            {isAr ? `شغل ممتاز! جاوبتها صح.${remaining ? ` باقي ${remaining}!` : ''}` : `Great work! You got it.${remaining ? ` ${remaining} more!` : ''}`}
          </Text>
        </View>
      ) : feedback === 'wrong' ? (
        <View testID="toast-wrong" style={[s.toastWrap, { backgroundColor: withAlpha(theme.coral, 0.12), borderColor: theme.coral }]}>
          <Text style={[s.toastText, { color: theme.text }]}>{isAr ? 'جرّب مرة ثانية! بتقدر عليها.' : 'Give it another shot! Try again.'}</Text>
          <View style={s.wrongRow}>
            {!hint ? <SmallBtn testID="get-help" icon="bulb-outline" label={isAr ? 'تلميح' : 'Get help'} onPress={() => { haptic.light(); setHint(true); }} /> : null}
            <SmallBtn testID="see-solution" icon="list-outline" label={isAr ? 'الحل خطوة بخطوة' : 'See a step-by-step solution'} onPress={() => { haptic.light(); setSolution(true); }} />
            <SmallBtn testID="move-on" icon={isAr ? 'arrow-back' : 'arrow-forward'} label={isAr ? 'تخطَّ' : 'Move on'} onPress={moveOn} />
          </View>
        </View>
      ) : null}

      <View style={s.bar}>
        <TouchableOpacity testID="scratchpad-toggle" onPress={() => setScratch(value => !value)} style={[s.tool, { backgroundColor: scratch ? withAlpha(theme.accent, 0.16) : theme.surface, borderColor: scratch ? theme.accent : theme.border }]}
          accessibilityLabel={isAr ? 'لوح المسودة' : 'Scratchpad'}>
          <Ionicons name="brush-outline" size={20} color={scratch ? theme.accent : theme.text} />
        </TouchableOpacity>
        <TouchableOpacity testID="practice-reset" onPress={reset} disabled={feedback === 'correct'} style={[s.tool, { backgroundColor: theme.surface, borderColor: theme.border }]} accessibilityLabel={isAr ? 'إعادة' : 'Reset'}>
          <Ionicons name="refresh" size={20} color={theme.text} />
        </TouchableOpacity>
        {feedback === 'correct' ? (
          <TurnlyButton testID="practice-next" label="" disabled={saving} onPress={() => { void advance(results); }} style={[s.cta, { flex: 1 }]}>
            <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{index + 1 < questions.length ? (isAr ? 'التالي' : 'Next question') : (isAr ? 'عرض النتيجة' : 'Show summary')}</Text>
          </TurnlyButton>
        ) : (
          <TurnlyButton testID="practice-check" label="" disabled={choice === null || feedback === 'wrong'} onPress={check} style={[s.cta, { flex: 1 }]}>
            <Text style={[s.ctaText, { color: theme.primaryButtonInk }]}>{isAr ? 'تحقّق' : 'Check'}</Text>
          </TurnlyButton>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function TopBar({ onClose, isAr, children }: { onClose: () => void; isAr: boolean; children?: React.ReactNode }) {
  const { theme } = useAppTheme();
  return (
    <View style={s.top}>
      <TouchableOpacity testID="practice-close" onPress={onClose} style={[s.tool, { backgroundColor: theme.surface, borderColor: theme.border }]} accessibilityLabel={isAr ? 'إغلاق' : 'Close'}>
        <Ionicons name="close" size={22} color={theme.text} />
      </TouchableOpacity>
      <View style={{ flex: 1, alignItems: 'center' }}>{children}</View>
      <View style={{ width: 44 }} />
    </View>
  );
}

function SmallBtn({ icon, label, onPress, testID }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; testID: string }) {
  const { theme } = useAppTheme();
  return (
    <TouchableOpacity testID={testID} onPress={onPress} style={[s.small, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Ionicons name={icon} size={15} color={theme.text} />
      <Text style={[s.smallText, { color: theme.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Tally({ label, value, color, icon }: { label: string; value: number; color: string; icon: keyof typeof Ionicons.glyphMap }) {
  const { theme } = useAppTheme();
  return (
    <View style={[s.tallyCell, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[s.tallyValue, { color: theme.text }]}>{value}</Text>
      <Text style={[s.tallyLabel, { color: theme.muted }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 10, borderRadius: 5 },
  introBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 12 },
  introKicker: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  introTitle: { fontSize: 30, lineHeight: 40, textAlign: 'center' },
  introMeta: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  introNote: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  footer: { paddingTop: 8 },
  cta: { width: '100%', minHeight: 54 },
  ctaText: { fontSize: 16, fontWeight: '800' },
  qContent: { gap: 18, paddingBottom: 24 },
  qKicker: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  question: { fontSize: 19, fontWeight: '700', lineHeight: 29 },
  input: { borderWidth: 2, borderRadius: 16, fontSize: 22, fontWeight: '700', paddingVertical: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 14 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, fontSize: 16, lineHeight: 24 },
  help: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  helpTitle: { fontSize: 13, fontWeight: '800' },
  helpText: { fontSize: 15, lineHeight: 23 },
  pad: { height: 300, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 18, overflow: 'hidden' },
  padHint: { position: 'absolute', top: 8, alignSelf: 'center', fontSize: 12 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 16, padding: 14, marginBottom: 10 },
  toastWrap: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 10, marginBottom: 10 },
  toastText: { flex: 1, fontSize: 15, fontWeight: '700' },
  wrongRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  small: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8 },
  smallText: { fontSize: 13, fontWeight: '700' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tool: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  summary: { alignItems: 'center', gap: 10, paddingTop: 24, paddingBottom: 24 },
  score: { fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'] },
  energy: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  energyText: { fontSize: 15, fontWeight: '800' },
  tally: { flexDirection: 'row', gap: 8, marginTop: 8, alignSelf: 'stretch' },
  tallyCell: { flex: 1, alignItems: 'center', gap: 2, borderWidth: 1, borderRadius: 16, paddingVertical: 10 },
  tallyValue: { fontSize: 20, fontWeight: '800' },
  tallyLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  skillList: { alignSelf: 'stretch', borderWidth: 1, borderRadius: 18, padding: 12, gap: 14, marginTop: 6 },
  skillRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  skillTitle: { fontSize: 14, fontWeight: '700' },
  change: { fontSize: 12, fontWeight: '700', maxWidth: 130, textAlign: 'center' },
});
