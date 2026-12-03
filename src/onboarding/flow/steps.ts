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

export const FREQUENCIES: Option[] = [
  { id: 'daily', en: 'Every day', ar: 'كل يوم', icon: 'flame-outline' },
  { id: 'few', en: 'A few times a week', ar: 'كم مرة بالأسبوع', icon: 'calendar-outline' },
  { id: 'exams', en: 'Only before exams', ar: 'بس قبل الامتحانات', icon: 'alarm-outline' },
  { id: 'rarely', en: 'Rarely', ar: 'نادراً', icon: 'moon-outline' },
];

export const CONFIDENCE: Option[] = [
  { id: '1', en: 'Not confident at all', ar: 'مش واثق أبداً', icon: 'cloud-outline' },
  { id: '2', en: 'A little confident', ar: 'واثق شوي', icon: 'partly-sunny-outline' },
  { id: '3', en: 'Somewhat confident', ar: 'واثق لحدّ ما', icon: 'sunny-outline' },
  { id: '4', en: 'Confident', ar: 'واثق', icon: 'star-half-outline' },
  { id: '5', en: 'Very confident', ar: 'واثق جداً', icon: 'star-outline' },
];

export const IMPACTS: Option[] = [
  { id: 'marks', en: 'It’s pulling my average down', ar: 'منزّلة معدّلي', icon: 'trending-down-outline' },
  { id: 'stress', en: 'Exams stress me out', ar: 'الامتحانات بتوترني', icon: 'pulse-outline' },
  { id: 'time', en: 'It takes too much of my time', ar: 'بتاخد من وقتي كثير', icon: 'hourglass-outline' },
  { id: 'fine', en: 'I’m doing OK, I want more', ar: 'وضعي منيح وبدّي أحسن', icon: 'rocket-outline' },
];

export const TUTORING: Option[] = [
  { id: 'tutor', en: 'Private tutor', ar: 'أستاذ خصوصي', icon: 'person-outline' },
  { id: 'centre', en: 'Tutoring centre', ar: 'مركز ثقافي', icon: 'business-outline' },
  { id: 'youtube', en: 'YouTube videos', ar: 'فيديوهات يوتيوب', icon: 'logo-youtube' },
  { id: 'apps', en: 'Other apps or platforms', ar: 'تطبيقات أو منصّات ثانية', icon: 'phone-portrait-outline' },
  { id: 'school', en: 'Only school', ar: 'المدرسة بس', icon: 'school-outline' },
];

export const TARGETS: Option[] = [
  { id: '95', en: '95 or more', ar: '٩٥ أو أكثر', icon: 'trophy-outline' },
  { id: '90', en: '90 – 94', ar: '٩٠ – ٩٤', icon: 'medal-outline' },
  { id: '80', en: '80 – 89', ar: '٨٠ – ٨٩', icon: 'ribbon-outline' },
  { id: '70', en: '70 – 79', ar: '٧٠ – ٧٩', icon: 'trending-up-outline' },
  { id: 'pass', en: 'I just want to pass', ar: 'بدّي أنجح وبس', icon: 'checkmark-circle-outline' },
];

export const TIMELINES: Option[] = [
  { id: 'lt1', en: 'In less than a month', ar: 'بأقل من شهر', icon: 'alarm-outline' },
  { id: '1-3', en: 'In 1 – 3 months', ar: 'خلال ١ – ٣ أشهر', icon: 'calendar-outline' },
  { id: '3-6', en: 'In 3 – 6 months', ar: 'خلال ٣ – ٦ أشهر', icon: 'calendar-outline' },
  { id: '6+', en: 'More than 6 months away', ar: 'بعد أكثر من ٦ أشهر', icon: 'calendar-outline' },
  { id: 'unsure', en: 'I’m not sure yet', ar: 'مش متأكد لسّا', icon: 'help-circle-outline' },
];

export const DAILY_GOALS: Option[] = [
  { id: '5', en: '5 min / day · Casual', ar: '٥ دقائق / يوم · خفيف', icon: 'cafe-outline' },
  { id: '10', en: '10 min / day · Regular', ar: '١٠ دقائق / يوم · منتظم', icon: 'flash-outline' },
  { id: '15', en: '15 min / day · Serious', ar: '١٥ دقيقة / يوم · جدّي', icon: 'flame-outline' },
  { id: '20', en: '20 min / day · Intense', ar: '٢٠ دقيقة / يوم · مكثّف', icon: 'rocket-outline' },
];

export const REMINDER_TIMES: Option[] = [
  { id: '07:00', en: 'Morning · 7:00 AM', ar: 'الصبح · ٧:٠٠ ص', icon: 'sunny-outline' },
  { id: '16:00', en: 'After school · 4:00 PM', ar: 'بعد المدرسة · ٤:٠٠ م', icon: 'school-outline' },
  { id: '19:00', en: 'Evening · 7:00 PM', ar: 'المسا · ٧:٠٠ م', icon: 'partly-sunny-outline' },
  { id: '21:00', en: 'Night · 9:00 PM', ar: 'بالليل · ٩:٠٠ م', icon: 'moon-outline' },
];

export const SKILLS: Option[] = [
  { id: 'mental', en: 'Faster mental math', ar: 'حساب ذهني أسرع', icon: 'flash-outline' },
  { id: 'calculator', en: 'Using the calculator well', ar: 'استخدام الآلة الحاسبة صح', icon: 'calculator-outline' },
  { id: 'time', en: 'Managing exam time', ar: 'إدارة وقت الامتحان', icon: 'timer-outline' },
  { id: 'word', en: 'Word problems', ar: 'المسائل الكلامية', icon: 'reader-outline' },
  { id: 'graphs', en: 'Sketching graphs', ar: 'رسم المنحنيات', icon: 'analytics-outline' },
  { id: 'proof', en: 'Showing full working', ar: 'كتابة الحل كامل', icon: 'create-outline' },
];

export const SOURCES: Option[] = [
  { id: 'instagram', en: 'Instagram', ar: 'إنستغرام', icon: 'logo-instagram' },
  { id: 'tiktok', en: 'TikTok', ar: 'تيك توك', icon: 'logo-tiktok' },
  { id: 'youtube', en: 'YouTube', ar: 'يوتيوب', icon: 'logo-youtube' },
  { id: 'friend', en: 'A friend', ar: 'صديق', icon: 'people-outline' },
  { id: 'school', en: 'My school or teacher', ar: 'مدرستي أو أستاذي', icon: 'school-outline' },
  { id: 'store', en: 'App Store search', ar: 'البحث في متجر التطبيقات', icon: 'search-outline' },
  { id: 'other', en: 'Somewhere else', ar: 'مكان ثاني', icon: 'ellipsis-horizontal-outline' },
];

export const STEPS: StepDef[] = [
  // ── Part A: before the account ───────────────────────────────────────────
  {
    id: 'warmup', part: 'a', kind: 'info', icon: 'shield-checkmark-outline',
    title: { en: 'Let’s make SnapMath yours', ar: 'خلّينا نجهّز سناب ماث إلك' },
    sub: {
      en: 'A few quick questions help your teacher build a plan around you. Your answers are only used to personalise your learning. SnapMath doesn’t track you across other apps.',
      ar: 'كم سؤال سريع بساعدوا أستاذك يبني خطة على مقاسك. إجاباتك بنستخدمها بس لتخصيص تعلّمك، وسناب ماث ما بتتبّعك على تطبيقات ثانية.',
    },
  },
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
    id: 'frequency', part: 'b', kind: 'single', field: 'frequency', options: FREQUENCIES,
    title: { en: 'How often do you study math now?', ar: 'قديش بتدرس رياضيات هالأيام؟' },
  },
  {
    id: 'confidence', part: 'b', kind: 'single', field: 'confidence', options: CONFIDENCE,
    title: { en: 'How confident do you feel in math?', ar: 'قديش واثق من حالك بالرياضيات؟' },
  },
  {
    id: 'impact', part: 'b', kind: 'single', field: 'impact', options: IMPACTS,
    title: { en: 'How is math affecting you right now?', ar: 'كيف الرياضيات مأثّرة عليك هلّق؟' },
  },
  {
    id: 'methodology', part: 'b', kind: 'methodology', clip: 'howItWorks',
    title: { en: 'How SnapMath teaches', ar: 'كيف بتعلّمك سناب ماث' },
  },
  {
    id: 'tutoring', part: 'b', kind: 'multi', field: 'tutoring', options: TUTORING,
    title: { en: 'What have you tried before?', ar: 'شو جرّبت قبل؟' },
    sub: { en: 'Pick all that apply.', ar: 'اختار كل اللي بينطبق.' },
  },
  {
    id: 'target', part: 'b', kind: 'single', field: 'target', options: TARGETS,
    title: { en: 'What mark are you aiming for?', ar: 'شو العلامة اللي بتطمح إلها؟' },
  },
  {
    id: 'timeline', part: 'b', kind: 'single', field: 'timeline', options: TIMELINES,
    title: { en: 'When is your math exam?', ar: 'إمتى امتحان الرياضيات؟' },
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
    id: 'firstStep', part: 'b', kind: 'firstStep',
    title: { en: 'You took the first step!', ar: 'أخذت أول خطوة!' },
  },
  {
    id: 'skills', part: 'b', kind: 'multi', field: 'skills', options: SKILLS,
    title: { en: 'Any extra skills you want to build?', ar: 'في مهارات إضافية بدّك تقوّيها؟' },
    sub: { en: 'Pick all that apply.', ar: 'اختار كل اللي بينطبق.' },
  },
  {
    id: 'topics', part: 'b', kind: 'multi', field: 'topics', clip: 'weakAreas',
    title: { en: 'Which chapters do you want to focus on?', ar: 'على أي وحدات بدّك تركّز؟' },
    sub: { en: 'Pick all that apply.', ar: 'اختار كل اللي بينطبق.' },
  },
  {
    id: 'source', part: 'b', kind: 'single', field: 'source', options: SOURCES,
    title: { en: 'How did you hear about SnapMath?', ar: 'كيف سمعت عن سناب ماث؟' },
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

/** Welcome (1) and sign-up (10) are separate screens; the bar counts them too. */
export function overallIndex(stepId: string): number {
  const index = STEPS.findIndex(step => step.id === stepId);
  if (index < 0) return 0;
  // Welcome is position 1; part A steps are 2–9; sign-up is 10; part B starts at 11.
  return index < PART_A.length ? index + 2 : index + 3;
}

export const OVERALL_TOTAL = STEPS.length + 2;

export function optionLabel(options: Option[] | undefined, id: string | undefined, isAr: boolean): string | null {
  const option = options?.find(item => item.id === id);
  return option ? (isAr ? option.ar : option.en) : null;
}
