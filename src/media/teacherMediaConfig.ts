/**
 * Owner-recorded clips are compressed, captioned, and mapped here by slot.
 * Alternate takes are kept in the assets folder but are intentionally not
 * required, so they are not included in the app bundle.
 */
export const TEACHER_AVATAR = require('../../assets/media/teacher-videos/teacher-avatar.jpg');

export const TEACHER_CLIPS = {
  welcome: {
    source: require('../../assets/media/teacher-videos/clip-welcome-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-welcome-medium.jpg'),
    captionAr: 'أهلاً، أنا أستاذك في سناب ماث، خلّينا نبني خطتك للتوجيهي سوا.',
    captionEn: 'Hi, I’m your teacher at SnapMath. Let’s build your Tawjihi plan together.',
    labelAr: 'ترحيب المعلم',
    labelEn: 'Teacher welcome',
  },
  goal: {
    source: require('../../assets/media/teacher-videos/clip-goal-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-goal-medium.jpg'),
    captionAr: 'شو هدفك هالسنة؟ اختار وأنا بساعدك إن شاء الله.',
    captionEn: 'What’s your goal this year? Pick one and I’ll help you, God willing.',
    labelAr: 'هدفك هذا العام',
    labelEn: 'Your goal this year',
  },
  dailyTime: {
    source: require('../../assets/media/teacher-videos/clip-dailyTime-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-dailyTime-medium.jpg'),
    captionAr: 'قديش وقت بتقدر تدرس كل يوم؟ حتى عشر دقايق بتفرق.',
    captionEn: 'How much time can you study each day? Even ten minutes makes a difference.',
    labelAr: 'وقت الدراسة اليومي',
    labelEn: 'Daily study time',
  },
  weakAreas: {
    source: require('../../assets/media/teacher-videos/clip-weakAreas-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-weakAreas-medium.jpg'),
    captionAr: 'وين بتحس حالك أضعف بالرياضيات؟ خبّرني وما تقلق.',
    captionEn: 'Where do you feel weakest in math? Tell me—no pressure.',
    labelAr: 'نقاط تحتاج دعماً',
    labelEn: 'Where you want support',
  },
  hook: {
    source: require('../../assets/media/teacher-videos/clip-hook-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-hook-medium.jpg'),
    // Trimmed to the first sentence: the recorded second sentence made an unproven claim about grades.
    captionAr: 'إنت بالمكان الصح.',
    captionEn: 'You’re in the right place.',
    labelAr: 'أنت في المكان الصحيح',
    labelEn: 'You’re in the right place',
  },
  placementIntro: {
    source: require('../../assets/media/teacher-videos/clip-placementIntro-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-placementIntro-medium.jpg'),
    captionAr: 'هلّق بدنا نعمل اختبار قصير عشان نعرف مستواك.',
    captionEn: 'Now we’ll do a short assessment to find your level.',
    labelAr: 'اختبار تحديد المستوى',
    labelEn: 'Placement check',
  },
  analyzing: {
    source: require('../../assets/media/teacher-videos/clip-analyzing-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-analyzing-medium.jpg'),
    captionAr: 'عملنا تحليل لإجاباتك... خلّيني أوريك النتيجة.',
    captionEn: 'We’ve analyzed your answers… let me show you the result.',
    labelAr: 'نتائج تقييمك',
    labelEn: 'Your results',
  },
  planReveal: {
    source: require('../../assets/media/teacher-videos/clip-10-fede36c9-6ca3-4d84-91c9-b53880d17df9.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-10-fede36c9-6ca3-4d84-91c9-b53880d17df9.jpg'),
    captionAr: 'هاي خطتك الشخصية، يلا نبلّش!',
    captionEn: 'Here’s your personal plan—let’s get started!',
    labelAr: 'خطتك الشخصية',
    labelEn: 'Your personal plan',
  },
  todayPlan: {
    source: require('../../assets/media/teacher-videos/clip-todayPlan-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-todayPlan-medium.jpg'),
    // "صباح الخير" was trimmed from the recording; Home shows a greeting for the time of day instead.
    captionAr: 'هاي مهمات اليوم اللي اخترتلك إياها.',
    captionEn: 'These are the tasks I picked for you today.',
    labelAr: 'خطة اليوم',
    labelEn: 'Today’s plan',
  },
  remainderTheorem: {
    source: require('../../assets/media/teacher-videos/clip-remainderTheorem-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-remainderTheorem-medium.jpg'),
    captionAr: 'بهاد الدرس رح نتعلم نظرية الباقي، ورح تشوف إنها أسهل مما بتتخيل.',
    captionEn: 'In this lesson we’ll learn the remainder theorem, and you’ll see it’s easier than you think.',
    labelAr: 'نظرية الباقي',
    labelEn: 'Remainder theorem',
  },
  factorTheorem: {
    source: require('../../assets/media/teacher-videos/clip-factorTheorem-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-factorTheorem-medium.jpg'),
    captionAr: 'نظرية العامل، خلّيني أورّيك كيف تحلل أي كثير حدود بسرعة.',
    captionEn: 'The factor theorem: let me show you how to factor any polynomial quickly.',
    labelAr: 'نظرية العامل',
    labelEn: 'Factor theorem',
  },
  polynomialDivision: {
    source: require('../../assets/media/teacher-videos/clip-polynomialDivision-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-polynomialDivision-medium.jpg'),
    captionAr: 'القسمة الطويلة لكثيرات الحدود، خطوة خطوة مع بعض.',
    captionEn: 'Polynomial long division, step by step together.',
    labelAr: 'القسمة المطولة',
    labelEn: 'Long division',
  },
  syntheticDivision: {
    source: require('../../assets/media/teacher-videos/clip-syntheticDivision-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-syntheticDivision-medium.jpg'),
    captionAr: 'القسمة التركيبية، طريقة مختصرة رح توفّر عليك وقت بالامتحان.',
    captionEn: 'Synthetic division: a shortcut that saves you time in the exam.',
    labelAr: 'القسمة التركيبية',
    labelEn: 'Synthetic division',
  },
  tawjihiPractice: {
    source: require('../../assets/media/teacher-videos/clip-tawjihiPractice-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-tawjihiPractice-medium.jpg'),
    captionAr: 'يلا نحل أسئلة توجيهي حقيقية ونشوف قدّيش صرت قوي.',
    captionEn: 'Let’s solve real Tawjihi questions and see how strong you’ve become.',
    labelAr: 'تدريب التوجيهي',
    labelEn: 'Tawjihi practice',
  },
  /*
   * A slot may have source/poster null until its clip is recorded; a screen with an
   * empty slot shows no teacher video. New clips: portrait face close-up, trimmed
   * to the spoken words, captions matching the audio exactly.
   */
  howItWorks: {
    source: require('../../assets/media/teacher-videos/clip-howItWorks-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-howItWorks-medium.jpg'),
    captionAr: 'كل يوم بعطيك مهمات قصيرة، وأنا معك خطوة بخطوة.',
    captionEn: 'Every day I’ll give you short tasks, and I’m with you step by step.',
    labelAr: 'كيف نتعلم معاً',
    labelEn: 'How it works',
  },
  yourLevel: {
    source: require('../../assets/media/teacher-videos/clip-yourLevel-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-yourLevel-medium.jpg'),
    captionAr: 'قلّي وين وصلت بالرياضيات، عشان أبدأ معك من المكان الصح.',
    captionEn: 'Tell me where you are in math, so I can start with you from the right place.',
    labelAr: 'مستواك',
    labelEn: 'Your level',
  },
  planRevealPersonal: {
    source: require('../../assets/media/teacher-videos/clip-planRevealPersonal-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-planRevealPersonal-medium.jpg'),
    captionAr: 'بناءً على هدفك ونقاط ضعفك، هاي خطتك لأربع أسابيع.',
    captionEn: 'Based on your goal and weak areas, here’s your four-week plan.',
    labelAr: 'خطتك الشخصية',
    labelEn: 'Your personal plan',
  },
  paywall: {
    source: require('../../assets/media/teacher-videos/clip-paywall-medium.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-paywall-medium.jpg'),
    captionAr: 'إذا بدك توصل لعلامتك، أنا معك كل يوم. جرّب الخطة كاملة.',
    captionEn: 'If you want to reach your grade, I’m with you every day. Try the full plan.',
    labelAr: 'بريميوم',
    labelEn: 'Premium',
  },
} as const;

export function hasTeacherClip(id: TeacherClipId): boolean {
  return TEACHER_CLIPS[id].source != null;
}

/** The first of the given clips that has a recording, or null when none does. */
export function firstRecordedClip(...ids: TeacherClipId[]): TeacherClipId | null {
  return ids.find(hasTeacherClip) ?? null;
}

export const TEACHER_POSTER = TEACHER_CLIPS.welcome.poster;

export const ONBOARDING_TEACHER_CLIPS = {
  goal: TEACHER_CLIPS.goal,
  motivation: TEACHER_CLIPS.howItWorks,
  level: TEACHER_CLIPS.yourLevel,
  weakAreas: TEACHER_CLIPS.weakAreas,
  founder: TEACHER_CLIPS.welcome,
  dailyTime: TEACHER_CLIPS.dailyTime,
} as const;

export const TEACHER_LESSON_INTROS = [
  { id: 'remainderTheorem', ...TEACHER_CLIPS.remainderTheorem },
  { id: 'factorTheorem', ...TEACHER_CLIPS.factorTheorem },
  { id: 'polynomialDivision', ...TEACHER_CLIPS.polynomialDivision },
  { id: 'syntheticDivision', ...TEACHER_CLIPS.syntheticDivision },
  { id: 'tawjihiPractice', ...TEACHER_CLIPS.tawjihiPractice },
] as const;

export type TeacherClipId = keyof typeof TEACHER_CLIPS;
export type OnboardingTeacherClipId = keyof typeof ONBOARDING_TEACHER_CLIPS;
