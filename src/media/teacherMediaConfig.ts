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
    captionAr: 'أهلاً! أنا أستاذك في سناب ماث...',
    captionEn: 'Hi! I’m your teacher at SnapMath…',
    labelAr: 'ترحيب المعلم',
    labelEn: 'Teacher welcome',
  },
  goal: {
    source: require('../../assets/media/teacher-videos/clip-05-0abdbe64-fcbf-449d-a8df-2d291881295e.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-05-0abdbe64-fcbf-449d-a8df-2d291881295e.jpg'),
    captionAr: 'شو هدفك هالسنة؟ اختار وأنا بساعدك توصله.',
    captionEn: 'What’s your goal this year? Choose one, and I’ll help you reach it.',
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
    captionAr: 'إنت بالمكان الصح، طلابنا رفعوا علاماتهم بشكل واضح.',
    captionEn: 'You’re in the right place. Our students have improved their scores.',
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
    captionAr: 'صباح الخير! هاي مهمات اليوم اللي اخترتلك إياها.',
    captionEn: 'Good morning! These are the tasks I picked for you today.',
    labelAr: 'خطة اليوم',
    labelEn: 'Today’s plan',
  },
  remainderTheorem: {
    source: require('../../assets/media/teacher-videos/clip-12-44f5f24b-82cc-4efe-a20d-b7ed643d58cc.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-12-44f5f24b-82cc-4efe-a20d-b7ed643d58cc.jpg'),
    captionAr: 'نظرية الباقي',
    captionEn: 'Remainder theorem',
    labelAr: 'نظرية الباقي',
    labelEn: 'Remainder theorem',
  },
  factorTheorem: {
    source: require('../../assets/media/teacher-videos/clip-13-f485e1c5-e784-4937-93b3-32ced3b37509.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-13-f485e1c5-e784-4937-93b3-32ced3b37509.jpg'),
    captionAr: 'نظرية العامل',
    captionEn: 'Factor theorem',
    labelAr: 'نظرية العامل',
    labelEn: 'Factor theorem',
  },
  polynomialDivision: {
    source: require('../../assets/media/teacher-videos/clip-14-92981270-ecce-458c-bc9f-e45de941c9f3.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-14-92981270-ecce-458c-bc9f-e45de941c9f3.jpg'),
    captionAr: 'القسمة المطولة لكثيرات الحدود',
    captionEn: 'Polynomial long division',
    labelAr: 'القسمة المطولة',
    labelEn: 'Long division',
  },
  syntheticDivision: {
    source: require('../../assets/media/teacher-videos/clip-15-258de35c-61c2-41ee-9faf-c882485ab954.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-15-258de35c-61c2-41ee-9faf-c882485ab954.jpg'),
    captionAr: 'القسمة التركيبية',
    captionEn: 'Synthetic division',
    labelAr: 'القسمة التركيبية',
    labelEn: 'Synthetic division',
  },
  tawjihiPractice: {
    source: require('../../assets/media/teacher-videos/clip-16-3284aa1b-8f3b-4658-b0a2-9bf33e2e30d5.mp4'),
    poster: require('../../assets/media/teacher-videos/poster-16-3284aa1b-8f3b-4658-b0a2-9bf33e2e30d5.jpg'),
    captionAr: 'أسئلة تدريبية على نمط التوجيهي',
    captionEn: 'Tawjihi-style practice questions',
    labelAr: 'تدريب التوجيهي',
    labelEn: 'Tawjihi practice',
  },
} as const;

export const TEACHER_POSTER = TEACHER_CLIPS.welcome.poster;

export const ONBOARDING_TEACHER_CLIPS = {
  goal: TEACHER_CLIPS.goal,
  motivation: TEACHER_CLIPS.welcome,
  level: TEACHER_CLIPS.placementIntro,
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
