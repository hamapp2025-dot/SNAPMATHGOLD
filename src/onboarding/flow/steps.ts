import type { Ionicons } from '@expo/vector-icons';
import type { TeacherClipId } from '../../media/teacherMediaConfig';
import type { OnboardingAnswers } from './answers';

export type Option = { id: string; en: string; ar: string; icon?: keyof typeof Ionicons.glyphMap };

type Text2 = { en: string; ar: string };

export type StepKind =
  | 'single'
  | 'multi'
  | 'info'
  | 'name'
  | 'socialProof'
  | 'methodology'
  | 'teacherNote'
  | 'notifications'
  | 'firstStep'
  | 'summary'
  | 'planContains';

export type StepDef = {
  id: string;
  /** Part A runs before account creation, part B after it. */
  part: 'a' | 'b';
  kind: StepKind;
  title: Text2;
  sub?: Text2;
  clip?: TeacherClipId;
  /** Answer field for single / multi questions. */
  field?: keyof OnboardingAnswers;
  options?: Option[];
  icon?: keyof typeof Ionicons.glyphMap;
};

export const GOALS: Option[] = [
  { id: 'exam-score', en: 'Raise my Tawjihi math mark', ar: 'أرفع علامتي في رياضيات التوجيهي', icon: 'trending-up-outline' },
  { id: 'understand', en: 'Really understand the ideas', ar: 'أفهم الأفكار فعلاً', icon: 'bulb-outline' },
  { id: 'consistency', en: 'Build a steady study habit', ar: 'أبني عادة دراسة منتظمة', icon: 'calendar-outline' },
  { id: 'pass', en: 'Pass math with confidence', ar: 'أنجح بالرياضيات بثقة', icon: 'shield-checkmark-outline' },
];

export const MOTIVATIONS: Option[] = [
  { id: 'major', en: 'Get into the major I want', ar: 'أدخل التخصص اللي بدّي إياه', icon: 'school-outline' },
  { id: 'scholarship', en: 'Win a scholarship', ar: 'أحصل على منحة', icon: 'ribbon-outline' },
  { id: 'family', en: 'Make my family proud', ar: 'أفرّح أهلي', icon: 'heart-outline' },
  { id: 'self', en: 'Prove to myself I can do it', ar: 'أثبت لنفسي إني بقدر', icon: 'flash-outline' },
  { id: 'stress', en: 'Feel less stressed about exams', ar: 'أخفّف توتر الامتحانات', icon: 'leaf-outline' },
];

export const STUDY_LANGUAGES: Option[] = [
  { id: 'ar', en: 'Arabic', ar: 'العربية', icon: 'language-outline' },
  { id: 'en', en: 'English', ar: 'الإنجليزية', icon: 'language-outline' },
  { id: 'both', en: 'Both', ar: 'الاثنتين', icon: 'swap-horizontal-outline' },
];

export const APP_LANGUAGES: Option[] = [
  { id: 'ar', en: 'العربية', ar: 'العربية', icon: 'globe-outline' },
  { id: 'en', en: 'English', ar: 'English', icon: 'globe-outline' },
];

export const LEVELS: Option[] = [
  { id: 'struggling', en: 'I find math really hard', ar: 'الرياضيات صعبة عليّ كثير', icon: 'help-buoy-outline' },
  { id: 'new', en: 'I’m missing some basics', ar: 'ناقصني شوية أساسيات', icon: 'leaf-outline' },
  { id: 'developing', en: 'I’m OK, but not consistent', ar: 'منيح بس مش ثابت', icon: 'trending-up-outline' },
  { id: 'confident', en: 'I’m strong and want top marks', ar: 'قوي وبدّي العلامة الكاملة', icon: 'trophy-outline' },
];

export const GRADES: Option[] = [
  { id: 'g12', en: 'Grade 12 (Tawjihi)', ar: 'توجيهي (الصف الثاني عشر)', icon: 'school-outline' },
  { id: 'g12-repeat', en: 'Retaking Tawjihi', ar: 'بعيد التوجيهي', icon: 'refresh-outline' },
  { id: 'g11', en: 'Grade 11', ar: 'الصف الحادي عشر', icon: 'book-outline' },
  { id: 'adult', en: 'Parent or teacher', ar: 'وليّ أمر أو معلّم', icon: 'people-outline' },
];

export const TARGETS: Option[] = [
  { id: '95', en: '95 or more', ar: '95 أو أكثر', icon: 'trophy-outline' },
  { id: '90', en: '90 – 94', ar: '90 – 94', icon: 'medal-outline' },
  { id: '80', en: '80 – 89', ar: '80 – 89', icon: 'ribbon-outline' },
  { id: '70', en: '70 – 79', ar: '70 – 79', icon: 'trending-up-outline' },
  { id: 'pass', en: 'I just want to pass', ar: 'بدّي أنجح وبس', icon: 'checkmark-circle-outline' },
];

export const DAILY_GOALS: Option[] = [
  { id: '5', en: '5 min / day · Casual', ar: '5 دقائق / يوم · خفيف', icon: 'cafe-outline' },
  { id: '10', en: '10 min / day · Regular', ar: '10 دقائق / يوم · منتظم', icon: 'flash-outline' },
  { id: '15', en: '15 min / day · Serious', ar: '15 دقيقة / يوم · جدّي', icon: 'flame-outline' },
  { id: '20', en: '20 min / day · Intense', ar: '20 دقيقة / يوم · مكثّف', icon: 'rocket-outline' },
];

export const REMINDER_TIMES: Option[] = [
  { id: '07:00', en: 'Morning · 7:00 AM', ar: 'الصبح · 7:00 ص', icon: 'sunny-outline' },
  { id: '16:00', en: 'After school · 4:00 PM', ar: 'بعد المدرسة · 4:00 م', icon: 'school-outline' },
  { id: '19:00', en: 'Evening · 7:00 PM', ar: 'المسا · 7:00 م', icon: 'partly-sunny-outline' },
  { id: '21:00', en: 'Night · 9:00 PM', ar: 'بالليل · 9:00 م', icon: 'moon-outline' },
];

export const SKILLS: Option[] = [
  { id: 'mental', en: 'Faster mental math', ar: 'حساب ذهني أسرع', icon: 'flash-outline' },
  { id: 'calculator', en: 'Using the calculator well', ar: 'استخدام الآلة الحاسبة صح', icon: 'calculator-outline' },
  { id: 'time', en: 'Managing exam time', ar: 'إدارة وقت الامتحان', icon: 'timer-outline' },
  { id: 'word', en: 'Word problems', ar: 'المسائل الكلامية', icon: 'reader-outline' },
  { id: 'graphs', en: 'Sketching graphs', ar: 'رسم المنحنيات', icon: 'analytics-outline' },
  { id: 'proof', en: 'Showing full working', ar: 'كتابة الحل كامل', icon: 'create-outline' },
];

export const STEPS: StepDef[] = [
  // Owner cut (build 86/87): 18 question screens. Removed warm-up, frequency, confidence,
  // impact, tutoring, timeline, first-step chart, extra skills and source. "Right place"
  // appears here only; the journey's right-place stage goes straight to placement.
  // ── Part A: before the account ───────────────────────────────────────────
  {
    id: 'name', part: 'a', kind: 'name',
    title: { en: 'What should your teacher call you?', ar: 'شو بتحب أستاذك يناديك؟' },
    sub: { en: 'Your first name is enough.', ar: 'اسمك الأول بكفّي.' },
  },
  {
    id: 'goal', part: 'a', kind: 'single', field: 'goal', options: GOALS, clip: 'goal',
    title: { en: 'What’s your math goal this year?', ar: 'شو هدفك بالرياضيات هالسنة؟' },
  },
  {
    id: 'motivation', part: 'a', kind: 'single', field: 'motivation', options: MOTIVATIONS,
    title: { en: 'Why does this goal matter to you?', ar: 'ليش هالهدف مهم إلك؟' },
    sub: { en: 'Knowing your “why” keeps you going on hard days.', ar: 'لما تعرف “ليش”، بتكمّل حتى بالأيام الصعبة.' },
  },
  {
    id: 'value', part: 'a', kind: 'info', clip: 'hook', icon: 'sparkles-outline',
    title: { en: 'You’re in the right place', ar: 'إنت بالمكان الصح' },
    sub: {
      en: 'Little and often beats cramming. SnapMath gives you short lessons with your teacher and practice that checks every step, so each day builds on the last.',
      ar: 'شوي كل يوم أحسن من الدرس الطويل قبل الامتحان. سناب ماث بتعطيك دروس قصيرة مع أستاذك وتدريب بيفحص كل خطوة، فكل يوم بيبني على اللي قبله.',
    },
  },
  {
    id: 'studyLanguage', part: 'a', kind: 'single', field: 'studyLanguage', options: STUDY_LANGUAGES,
    title: { en: 'Which language do you study math in?', ar: 'بأي لغة بتدرس الرياضيات؟' },
    sub: { en: 'We’ll match the terms you see in class.', ar: 'رح نستخدم نفس المصطلحات اللي بتشوفها بالصف.' },
  },
  {
    id: 'appLanguage', part: 'a', kind: 'single', field: 'appLanguage', options: APP_LANGUAGES,
    title: { en: 'Which language should the app use?', ar: 'بأي لغة بدّك التطبيق؟' },
    sub: { en: 'You can change this any time in Settings.', ar: 'بتقدر تغيّرها بأي وقت من الإعدادات.' },
  },
  {
    id: 'socialProof', part: 'a', kind: 'socialProof',
    title: { en: 'Built for Jordanian Tawjihi', ar: 'مصمّمة للتوجيهي الأردني' },
    sub: { en: 'Everything you need for Grade 12 math, in one place.', ar: 'كل اللي بتحتاجه لرياضيات التوجيهي، بمكان واحد.' },
  },
  // ── Part B: after the account ────────────────────────────────────────────
  {
    id: 'level', part: 'b', kind: 'single', field: 'level', options: LEVELS, clip: 'yourLevel',
    title: { en: 'How would you describe your level now?', ar: 'كيف بتوصف مستواك هلّق؟' },
  },
  {
    id: 'grade', part: 'b', kind: 'single', field: 'grade', options: GRADES,
    title: { en: 'Which year are you in?', ar: 'بأي صف إنت؟' },
  },
  {
    id: 'methodology', part: 'b', kind: 'methodology', clip: 'howItWorks',
    title: { en: 'How SnapMath teaches', ar: 'كيف بتعلّمك سناب ماث' },
  },
  {
    id: 'target', part: 'b', kind: 'single', field: 'target', options: TARGETS,
    title: { en: 'What mark are you aiming for?', ar: 'شو العلامة اللي بتطمح إلها؟' },
  },
  {
    id: 'teacherNote', part: 'b', kind: 'teacherNote',
    title: { en: 'A note from your teacher', ar: 'كلمة من أستاذك' },
  },
  {
    id: 'dailyGoal', part: 'b', kind: 'single', field: 'dailyGoal', options: DAILY_GOALS, clip: 'dailyTime',
    title: { en: 'Pick your daily practice goal', ar: 'اختار هدفك اليومي' },
  },
  {
    id: 'reminder', part: 'b', kind: 'single', field: 'reminder', options: REMINDER_TIMES,
    title: { en: 'When should we remind you to practise?', ar: 'إمتى نذكّرك تتدرّب؟' },
  },
  {
    id: 'notifications', part: 'b', kind: 'notifications', icon: 'notifications-outline',
    title: { en: 'Turn on your daily reminder', ar: 'شغّل تذكيرك اليومي' },
    sub: {
      en: 'One short nudge a day at the time you picked. Students who practise daily keep their streak going.',
      ar: 'تذكير قصير واحد باليوم بالوقت اللي اخترته، عشان تحافظ على سلسلة أيامك.',
    },
  },
  {
    id: 'topics', part: 'b', kind: 'multi', field: 'topics', clip: 'weakAreas',
    title: { en: 'Which chapters do you want to focus on?', ar: 'على أي وحدات بدّك تركّز؟' },
    sub: { en: 'Pick all that apply.', ar: 'اختار كل اللي بينطبق.' },
  },
  {
    id: 'summary', part: 'b', kind: 'summary',
    title: { en: 'Excellent! Here’s how we’ll personalise your plan', ar: 'ممتاز! هيك رح نخصّص خطتك' },
  },
  {
    id: 'planContains', part: 'b', kind: 'planContains',
    title: { en: 'Your plan contains', ar: 'خطتك فيها' },
  },
];

export const PART_A = STEPS.filter(step => step.part === 'a');
export const PART_B = STEPS.filter(step => step.part === 'b');

/** Welcome (1) and sign-up (after part A) are separate screens; the bar counts them too. */
export function overallIndex(stepId: string): number {
  const index = STEPS.findIndex(step => step.id === stepId);
  if (index < 0) return 0;
  // Welcome is position 1; then part A; then sign-up; then part B.
  return index < PART_A.length ? index + 2 : index + 3;
}

export const OVERALL_TOTAL = STEPS.length + 2;

export function optionLabel(options: Option[] | undefined, id: string | undefined, isAr: boolean): string | null {
  const option = options?.find(item => item.id === id);
  return option ? (isAr ? option.ar : option.en) : null;
}
