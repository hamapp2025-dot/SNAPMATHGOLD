import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../theme/ThemeContext';
import { withAlpha } from '../../theme/colorUtils';
import { TurnlyText as Text, TurnlyTextInput as TextInput } from '../../components/TurnlyText';
import { TEACHER_AVATAR } from '../../media/teacherMediaConfig';
import { ALL_UNITS } from '../../data/grade12';
import { LEARNING_QUESTIONS } from '../../learning/catalog';
import { PAYWALL_REVIEWS } from '../../config/paywallReviews';
import { ReviewsRow } from '../PaywallParts';
import { ChecklistRow, RiseIn } from '../motion';
import type { OnboardingAnswers } from './answers';
import {
  CONFIDENCE, DAILY_GOALS, FREQUENCIES, GOALS, GRADES, IMPACTS, LEVELS, MOTIVATIONS,
  REMINDER_TIMES, SKILLS, STUDY_LANGUAGES, TARGETS, TIMELINES, TUTORING, optionLabel,
} from './steps';

const LESSON_COUNT = ALL_UNITS.reduce((sum, unit) => sum + unit.lessons.length, 0);

function Row({ icon, text, isAr, delay }: { icon: keyof typeof Ionicons.glyphMap; text: string; isAr: boolean; delay: number }) {
  const { theme } = useAppTheme();
  return (
    <RiseIn delay={delay} distance={12}>
      <View style={[s.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[s.rowIcon, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
          <Ionicons name={icon} size={20} color={theme.accent} />
        </View>
        <Text style={[s.rowText, { color: theme.text }, isAr && s.rtl]}>{text}</Text>
      </View>
    </RiseIn>
  );
}

export function InfoView({ icon, isAr }: { icon?: keyof typeof Ionicons.glyphMap; isAr: boolean }) {
  const { theme } = useAppTheme();
  if (!icon) return null;
  return (
    <RiseIn delay={120} style={s.infoIconWrap}>
      <View style={[s.infoIcon, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
        <Ionicons name={icon} size={38} color={theme.accent} />
      </View>
    </RiseIn>
  );
}

export function NameView({ value, onChange, onSubmit, isAr }: { value: string; onChange: (v: string) => void; onSubmit: () => void; isAr: boolean }) {
  const { theme } = useAppTheme();
  return (
    <RiseIn delay={120}>
      <TextInput
        testID="onboarding-name"
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        placeholder={isAr ? 'اسمك' : 'Your name'}
        placeholderTextColor={theme.muted}
        autoFocus
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="next"
        maxLength={40}
        style={[s.nameInput, { color: theme.text, borderColor: theme.accent, backgroundColor: theme.surface }, isAr && s.rtl]}
      />
    </RiseIn>
  );
}

/** Step 9: facts about SnapMath, plus real reviews once there are any. */
export function SocialProofView({ isAr }: { isAr: boolean }) {
  const items: Array<{ icon: keyof typeof Ionicons.glyphMap; text: string }> = [
    { icon: 'library-outline', text: isAr ? `${ALL_UNITS.length} وحدات تغطي منهاج رياضيات التوجيهي` : `${ALL_UNITS.length} units covering the Tawjihi math curriculum` },
    { icon: 'play-circle-outline', text: isAr ? `${LESSON_COUNT} درس مع أستاذك بالفيديو` : `${LESSON_COUNT} video lessons with your teacher` },
    { icon: 'checkmark-done-outline', text: isAr ? `${LEARNING_QUESTIONS.length} سؤال تدريبي مع تصحيح فوري` : `${LEARNING_QUESTIONS.length} practice questions with instant marking` },
    { icon: 'language-outline', text: isAr ? 'بالعربي والإنجليزي، على مقاس المنهاج الأردني' : 'In Arabic and English, matched to the Jordanian syllabus' },
  ];
  return (
    <View style={s.list}>
      {items.map((item, index) => <Row key={item.text} icon={item.icon} text={item.text} isAr={isAr} delay={160 + index * 120} />)}
      <ReviewsRow reviews={PAYWALL_REVIEWS} isAr={isAr} />
    </View>
  );
}

/** Step 16: how the method works. */
export function MethodologyView({ isAr }: { isAr: boolean }) {
  const items: Array<{ icon: keyof typeof Ionicons.glyphMap; text: string }> = [
    { icon: 'videocam-outline', text: isAr ? 'أستاذك يشرح كل فكرة بفيديو قصير' : 'Your teacher explains each idea in a short video' },
    { icon: 'create-outline', text: isAr ? 'بتحلّ بنفسك مباشرة بعد الشرح' : 'You solve it yourself straight after' },
    { icon: 'sparkles-outline', text: isAr ? 'الذكاء الاصطناعي بيصحّح كل خطوة فوراً وبيقلّك وين الغلط' : 'AI checks every step instantly and shows where it went wrong' },
    { icon: 'refresh-circle-outline', text: isAr ? 'بنرجعلك على اللي بحتاج تثبيت لحتى يثبت' : 'We bring back what needs work until it sticks' },
  ];
  return (
    <View style={s.list}>
      {items.map((item, index) => <Row key={item.text} icon={item.icon} text={item.text} isAr={isAr} delay={160 + index * 140} />)}
    </View>
  );
}

/** Step 20: real reviews when they exist, otherwise a short message from the teacher. */
export function TeacherNoteView({ name, isAr }: { name: string; isAr: boolean }) {
  const { theme } = useAppTheme();
  if (PAYWALL_REVIEWS.length > 0) return <ReviewsRow reviews={PAYWALL_REVIEWS} isAr={isAr} />;
  const who = name.trim();
  return (
    <RiseIn delay={160}>
      <View style={s.chatRow}>
        <Image source={TEACHER_AVATAR} style={s.avatar} accessibilityIgnoresInvertColors />
        <View style={[s.bubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[s.bubbleText, { color: theme.text }, isAr && s.rtl]}>
            {isAr
              ? `${who ? `${who}، ` : ''}الرياضيات مش موهبة، هي تمرين. عشر دقايق كل يوم معي بتعمل فرق أكبر من ليلة دراسة قبل الامتحان. أنا معك خطوة بخطوة.`
              : `${who ? `${who}, ` : ''}math isn’t a talent, it’s practice. Ten minutes a day with me does more than a late night before the exam. I’ll be with you step by step.`}
          </Text>
        </View>
      </View>
    </RiseIn>
  );
}

/** Step 24: an illustrative comparison, clearly labelled as such. */
export function FirstStepView({ isAr }: { isAr: boolean }) {
  const { theme } = useAppTheme();
  const [width, setWidth] = useState(0);
  const height = 190;
  const pad = 18;
  const curve = useMemo(() => {
    if (!width) return { ours: '', theirs: '', end: { x: 0, y: 0 } };
    // Time runs in reading direction: right-to-left in Arabic.
    const x = (t: number) => (isAr ? width - pad - t * (width - pad * 2) : pad + t * (width - pad * 2));
    const y = (v: number) => height - 34 - v * (height - 70);
    // Our rise is a smooth S-curve; "other methods" barely move.
    const pts = Array.from({ length: 25 }, (_, i) => i / 24);
    const ours = pts.map((t, i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(0.12 + 0.8 * (t * t * (3 - 2 * t))).toFixed(1)}`).join(' ');
    const theirs = pts.map((t, i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(0.12 + 0.12 * t).toFixed(1)}`).join(' ');
    return { ours, theirs, end: { x: x(1), y: y(0.92) } };
  }, [width, isAr]);
  const labels = isAr ? ['اليوم', 'الأسبوع ٦', 'الأسبوع ١٢'] : ['Today', 'Week 6', 'Week 12'];
  return (
    <RiseIn delay={160}>
      <View
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        style={[s.chartCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        {width ? (
          <View style={{ direction: 'ltr' }}>
            <Svg width={width} height={height}>
              <Line x1={pad} x2={width - pad} y1={height - 34} y2={height - 34} stroke={theme.border} strokeWidth={1} />
              <Path d={curve.theirs} stroke={theme.muted} strokeWidth={3} fill="none" strokeDasharray="6 6" strokeLinecap="round" />
              <Path d={curve.ours} stroke={theme.accent} strokeWidth={4} fill="none" strokeLinecap="round" />
              <Circle cx={curve.end.x} cy={curve.end.y} r={7} fill={theme.accent} />
              {labels.map((label, index) => (
                <SvgText
                  key={label}
                  x={isAr ? width - pad - index * ((width - pad * 2) / 2) : pad + index * ((width - pad * 2) / 2)}
                  y={height - 12}
                  fill={theme.muted}
                  fontSize={12}
                  textAnchor={index === 0 ? (isAr ? 'end' : 'start') : index === 2 ? (isAr ? 'start' : 'end') : 'middle'}
                >
                  {label}
                </SvgText>
              ))}
            </Svg>
          </View>
        ) : <View style={{ height }} />}
        <View style={s.legend}>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: theme.accent }]} /><Text style={[s.legendText, { color: theme.text }]}>SnapMath</Text></View>
          <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: theme.muted }]} /><Text style={[s.legendText, { color: theme.muted }]}>{isAr ? 'طرق ثانية' : 'Other methods'}</Text></View>
        </View>
        <Text style={[s.note, { color: theme.muted }]}>
          {isAr ? 'رسم توضيحي لفكرة التدريب اليومي المنتظم، وليس نتيجة مضمونة.' : 'Illustration of steady daily practice, not a guaranteed result.'}
        </Text>
      </View>
    </RiseIn>
  );
}

/** Step 28: every answer, ticked off one by one. */
export function SummaryView({ answers, isAr, topicLabel }: { answers: OnboardingAnswers; isAr: boolean; topicLabel: (id: string) => string }) {
  const many = (ids: string[] | undefined, options: { id: string; en: string; ar: string }[]) =>
    (ids ?? []).map(id => optionLabel(options, id, isAr)).filter(Boolean).join(isAr ? '، ' : ', ');
  const lines = [
    [isAr ? 'الهدف' : 'Goal', optionLabel(GOALS, answers.goal, isAr)],
    [isAr ? 'السبب' : 'Why', optionLabel(MOTIVATIONS, answers.motivation, isAr)],
    [isAr ? 'لغة الدراسة' : 'Study language', optionLabel(STUDY_LANGUAGES, answers.studyLanguage, isAr)],
    [isAr ? 'المستوى' : 'Level', optionLabel(LEVELS, answers.level, isAr)],
    [isAr ? 'الصف' : 'Year', optionLabel(GRADES, answers.grade, isAr)],
    [isAr ? 'الدراسة الحالية' : 'Study now', optionLabel(FREQUENCIES, answers.frequency, isAr)],
    [isAr ? 'الثقة' : 'Confidence', optionLabel(CONFIDENCE, answers.confidence, isAr)],
    [isAr ? 'التأثير' : 'Impact', optionLabel(IMPACTS, answers.impact, isAr)],
    [isAr ? 'جرّبت' : 'Tried', many(answers.tutoring, TUTORING)],
    [isAr ? 'العلامة المستهدفة' : 'Target mark', optionLabel(TARGETS, answers.target, isAr)],
    [isAr ? 'الامتحان' : 'Exam', optionLabel(TIMELINES, answers.timeline, isAr)],
    [isAr ? 'الهدف اليومي' : 'Daily goal', optionLabel(DAILY_GOALS, answers.dailyGoal, isAr)],
    [isAr ? 'التذكير' : 'Reminder', optionLabel(REMINDER_TIMES, answers.reminder, isAr)],
    [isAr ? 'مهارات إضافية' : 'Extra skills', many(answers.skills, SKILLS)],
    [isAr ? 'الوحدات' : 'Chapters', (answers.topics ?? []).map(topicLabel).join(isAr ? '، ' : ', ')],
  ].filter((line): line is [string, string] => !!line[1]);
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (done >= lines.length) return;
    const timer = setTimeout(() => setDone(count => count + 1), done === 0 ? 400 : 170);
    return () => clearTimeout(timer);
  }, [done, lines.length]);
  return (
    <View style={s.summary}>
      {lines.map(([label, value], index) => (
        <ChecklistRow key={label} label={`${label}: ${value}`} done={index < done} active={index === done} isAr={isAr} />
      ))}
    </View>
  );
}

/** Step 29: the three parts of the plan. */
export function PlanContainsView({ isAr, name }: { isAr: boolean; name: string }) {
  const { theme } = useAppTheme();
  const items = isAr
    ? ['دروس فيديو مع أستاذك، فكرة وحدة بكل درس', 'تدريب مع تصحيح فوري بالذكاء الاصطناعي لكل خطوة', 'تدريب على أسئلة امتحانات التوجيهي السابقة']
    : ['Video lessons with your teacher, one idea at a time', 'Practice with instant AI marking of every step', 'Tawjihi past-paper practice'];
  return (
    <View style={s.list}>
      {items.map((text, index) => (
        <RiseIn key={text} delay={160 + index * 160} distance={12}>
          <View style={[s.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[s.number, { backgroundColor: theme.accent }]}>
              <Text style={[s.numberText, { color: theme.primaryInk }]}>{index + 1}</Text>
            </View>
            <Text style={[s.rowText, { color: theme.text }, isAr && s.rtl]}>{text}</Text>
          </View>
        </RiseIn>
      ))}
      <RiseIn delay={720}>
        <View style={[s.personal, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.3) }]}>
          <Ionicons name="sparkles" size={18} color={theme.accent} />
          <Text style={[s.personalText, { color: theme.text }, isAr && s.rtl]}>
            {isAr
              ? `مخصّصة إلك${name ? ` يا ${name}` : ''}: بناءً على هدفك ومستواك والوحدات اللي اخترتها.`
              : `Personalised to you${name ? `, ${name}` : ''}: built from your goal, level and chosen chapters.`}
          </Text>
        </View>
      </RiseIn>
    </View>
  );
}

const s = StyleSheet.create({
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14 },
  rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, fontSize: 15, lineHeight: 22 },
  infoIconWrap: { alignItems: 'center', marginBottom: 8 },
  infoIcon: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  nameInput: { borderWidth: 1.5, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, fontSize: 20, textAlign: 'center' },
  chatRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  bubble: { flex: 1, borderWidth: 1, borderRadius: 20, borderBottomStartRadius: 6, padding: 14 },
  bubbleText: { fontSize: 16, lineHeight: 25 },
  chartCard: { borderWidth: 1, borderRadius: 22, padding: 12, overflow: 'hidden' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 13, fontWeight: '600' },
  note: { fontSize: 11, textAlign: 'center', marginTop: 8 },
  summary: { gap: 8 },
  number: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 16, fontWeight: '800' },
  personal: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 18, padding: 14, marginTop: 4 },
  personalText: { flex: 1, fontSize: 14, lineHeight: 21 },
});
