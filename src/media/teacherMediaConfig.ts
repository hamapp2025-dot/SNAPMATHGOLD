/**
 * Owner-recorded clips are compressed, captioned, and mapped here by slot.
 * Alternate takes are kept in the assets folder but are intentionally not
 * required, so they are not included in the app bundle.
 */
export const TEACHER_AVATAR = require('../../assets/media/teacher-videos/teacher-avatar.jpg');

export const TEACHER_CLIPS = {
  welcome: {
    source: require('../../assets/media/teacher-videos/clip-01-e2953788-aa1e-46f0-877e-9ca9c7bcb029.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-01-e2953788-aa1e-46f0-877e-9ca9c7bcb029.jpg'),
    captionAr: 'أهلاً، أنا أستاذك في سناب ماث، خلّينا نبني خطتك للتوجيهي سوا.',
    captionEn: 'Hi, I’m your teacher at SnapMath. Let’s build your Tawjihi plan together.',
    labelAr: 'ترحيب المعلم',
    labelEn: 'Teacher welcome',
  },
  goal: {
    source: require('../../assets/media/teacher-videos/clip-05-0abdbe64-fcbf-449d-a8df-2d291881295e.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-05-0abdbe64-fcbf-449d-a8df-2d291881295e.jpg'),
    captionAr: 'شو هدفك هالسنة؟ اختار وأنا بساعدك إن شاء الله.',
    captionEn: 'What’s your goal this year? Pick one and I’ll help you, God willing.',
    labelAr: 'هدفك هذا العام',
    labelEn: 'Your goal this year',
  },
  dailyTime: {
    source: require('../../assets/media/teacher-videos/clip-03-34467c3c-1efd-41cf-a12d-566215bcac45.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-03-34467c3c-1efd-41cf-a12d-566215bcac45.jpg'),
    captionAr: 'قديش وقت بتقدر تدرس كل يوم؟ حتى عشر دقايق بتفرق.',
    captionEn: 'How much time can you study each day? Even ten minutes makes a difference.',
    labelAr: 'وقت الدراسة اليومي',
    labelEn: 'Daily study time',
  },
  weakAreas: {
    source: require('../../assets/media/teacher-videos/clip-06-59a095dc-998c-43be-9108-9b06765ad82b.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-06-59a095dc-998c-43be-9108-9b06765ad82b.jpg'),
    captionAr: 'وين بتحس حالك أضعف بالرياضيات؟ خبّرني وما تقلق.',
    captionEn: 'Where do you feel weakest in math? Tell me—no pressure.',
    labelAr: 'نقاط تحتاج دعماً',
    labelEn: 'Where you want support',
  },
  hook: {
    source: require('../../assets/media/teacher-videos/clip-07-f4a21855-33c5-42fe-8da4-4befa2b34a24.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-07-f4a21855-33c5-42fe-8da4-4befa2b34a24.jpg'),
    // Trimmed to the first sentence: the recorded second sentence made an unproven claim about grades.
    captionAr: 'إنت بالمكان الصح.',
    captionEn: 'You’re in the right place.',
    labelAr: 'أنت في المكان الصحيح',
    labelEn: 'You’re in the right place',
  },
  placementIntro: {
    source: require('../../assets/media/teacher-videos/clip-08-8f3e91ef-a475-418f-9b33-eb2c61c8527d.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-08-8f3e91ef-a475-418f-9b33-eb2c61c8527d.jpg'),
    captionAr: 'هلّق بدنا نعمل اختبار قصير عشان نعرف مستواك.',
    captionEn: 'Now we’ll do a short assessment to find your level.',
    labelAr: 'اختبار تحديد المستوى',
    labelEn: 'Placement check',
  },
  analyzing: {
    source: require('../../assets/media/teacher-videos/clip-09-3b5309c6-12c6-45e7-9d70-cbfe841bb135.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-09-3b5309c6-12c6-45e7-9d70-cbfe841bb135.jpg'),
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
    source: require('../../assets/media/teacher-videos/clip-11-533b4cc1-848c-4033-a066-8f335c3a5a7a.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-11-533b4cc1-848c-4033-a066-8f335c3a5a7a.jpg'),
    // "صباح الخير" was trimmed from the recording; Home shows a greeting for the time of day instead.
    captionAr: 'هاي مهمات اليوم اللي اخترتلك إياها.',
    captionEn: 'These are the tasks I picked for you today.',
    labelAr: 'خطة اليوم',
    labelEn: 'Today’s plan',
  },
  remainderTheorem: {
    source: require('../../assets/media/teacher-videos/clip-12-44f5f24b-82cc-4efe-a20d-b7ed643d58cc.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-12-44f5f24b-82cc-4efe-a20d-b7ed643d58cc.jpg'),
    captionAr: 'بهاد الدرس رح نتعلم نظرية الباقي، ورح تشوف إنها أسهل مما بتتخيل.',
    captionEn: 'In this lesson we’ll learn the remainder theorem, and you’ll see it’s easier than you think.',
    labelAr: 'نظرية الباقي',
    labelEn: 'Remainder theorem',
  },
  factorTheorem: {
    source: require('../../assets/media/teacher-videos/clip-13-f485e1c5-e784-4937-93b3-32ced3b37509.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-13-f485e1c5-e784-4937-93b3-32ced3b37509.jpg'),
    captionAr: 'نظرية العامل، خلّيني أورّيك كيف تحلل أي كثير حدود بسرعة.',
    captionEn: 'The factor theorem: let me show you how to factor any polynomial quickly.',
    labelAr: 'نظرية العامل',
    labelEn: 'Factor theorem',
  },
  polynomialDivision: {
    source: require('../../assets/media/teacher-videos/clip-14-92981270-ecce-458c-bc9f-e45de941c9f3.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-14-92981270-ecce-458c-bc9f-e45de941c9f3.jpg'),
    captionAr: 'القسمة الطويلة لكثيرات الحدود، خطوة خطوة مع بعض.',
    captionEn: 'Polynomial long division, step by step together.',
    labelAr: 'القسمة المطولة',
    labelEn: 'Long division',
  },
  syntheticDivision: {
    source: require('../../assets/media/teacher-videos/clip-15-258de35c-61c2-41ee-9faf-c882485ab954.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-15-258de35c-61c2-41ee-9faf-c882485ab954.jpg'),
    captionAr: 'القسمة التركيبية، طريقة مختصرة رح توفّر عليك وقت بالامتحان.',
    captionEn: 'Synthetic division: a shortcut that saves you time in the exam.',
    labelAr: 'القسمة التركيبية',
    labelEn: 'Synthetic division',
  },
  tawjihiPractice: {
    source: require('../../assets/media/teacher-videos/clip-16-3284aa1b-8f3b-4658-b0a2-9bf33e2e30d5.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-16-3284aa1b-8f3b-4658-b0a2-9bf33e2e30d5.jpg'),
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
    source: require('../../assets/media/teacher-videos/clip-howItWorks.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-howItWorks.jpg'),
    captionAr: 'كل يوم بعطيك مهمات قصيرة، وأنا معك خطوة بخطوة.',
    captionEn: 'Every day I’ll give you short tasks, and I’m with you step by step.',
    labelAr: 'كيف نتعلم معاً',
    labelEn: 'How it works',
  },
  yourLevel: {
    source: require('../../assets/media/teacher-videos/clip-yourLevel.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-yourLevel.jpg'),
    captionAr: 'قلّي وين وصلت بالرياضيات، عشان أبدأ معك من المكان الصح.',
    captionEn: 'Tell me where you are in math, so I can start with you from the right place.',
    labelAr: 'مستواك',
    labelEn: 'Your level',
  },
  planRevealPersonal: {
    source: require('../../assets/media/teacher-videos/clip-planRevealPersonal.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-planRevealPersonal.jpg'),
    captionAr: 'بناءً على هدفك ونقاط ضعفك، هاي خطتك لأربع أسابيع.',
    captionEn: 'Based on your goal and weak areas, here’s your four-week plan.',
    labelAr: 'خطتك الشخصية',
    labelEn: 'Your personal plan',
  },
  paywall: {
    source: require('../../assets/media/teacher-videos/clip-paywall.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-paywall.jpg'),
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
