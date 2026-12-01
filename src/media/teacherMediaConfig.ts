/**
 * Replace these owner-approved placeholder clips and portraits in one place
 * when final teacher footage is ready.
 */
const founderWelcomeClip = require('../../assets/media/founder/founder-welcome.mp4');

export const TEACHER_AVATAR = require('../../assets/media/founder/founder-portrait.jpg');
export const TEACHER_POSTER = require('../../assets/media/founder/founder-welcome-poster-v3.jpg');

export const ONBOARDING_TEACHER_CLIPS = {
  goal: {
    source: founderWelcomeClip,
    poster: TEACHER_POSTER,
    captionEn: 'Let’s start with what you want to achieve in math.',
    captionAr: 'لنبدأ بما تريد تحقيقه في الرياضيات.',
  },
  motivation: {
    source: founderWelcomeClip,
    poster: TEACHER_POSTER,
    captionEn: 'A clear path makes the next step easier.',
    captionAr: 'المسار الواضح يجعل الخطوة التالية أسهل.',
  },
  level: {
    source: founderWelcomeClip,
    poster: TEACHER_POSTER,
    captionEn: 'Choose the level that feels right today.',
    captionAr: 'اختر المستوى الأقرب إلى شعورك اليوم.',
  },
  founder: {
    source: founderWelcomeClip,
    poster: TEACHER_POSTER,
    captionEn: 'We’ll build your study plan around your answers.',
    captionAr: 'سنرتب خطتك الدراسية بناءً على إجاباتك.',
  },
  dailyTime: {
    source: founderWelcomeClip,
    poster: TEACHER_POSTER,
    captionEn: 'Small daily sessions can add up over time.',
    captionAr: 'الجلسات اليومية القصيرة تصنع فرقاً مع الوقت.',
  },
} as const;

export type OnboardingTeacherClipId = keyof typeof ONBOARDING_TEACHER_CLIPS;
