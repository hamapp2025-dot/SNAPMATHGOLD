import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, Image, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { TurnlyText as Text } from '../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../src/components/TurnlyTouchable';
import { TurnlyButton } from '../src/components/TurnlyUI';
import { rememberLessonVisit } from '../src/utils/lessonResume';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRouter, useLocalSearchParams } from 'expo-router';
import YoutubePlayer from 'react-native-youtube-iframe';
import PremiumAccessScreen from '../components/PremiumAccessScreen';
import SampleManimLesson from '../components/SampleManimLesson';
import { useAppTheme } from '../src/theme/ThemeContext';
import { useT } from '../src/config/LanguageContext';
import { SUPPORT_EMAIL } from '../src/config/contact';
import { findUnitById, findLessonById, ALL_UNITS, getLocalizedFormula, getLocalizedFormulaLabel } from '../src/data/grade12';
import { useXP, XP_LESSON_COMPLETE, XP_PERFECT_QUIZ } from '../src/hooks/useXP';
import { useScoreHistory } from '../src/hooks/useScoreHistory';
import { useBookmarks } from '../src/hooks/useBookmarks';
import { getMasteryLevelForLessonCompletion, setMasteryLevel } from '../src/hooks/useMastery';
import { formatMediaDuration, getLessonMediaBlueprint, getLessonMediaStatusLabel, getLessonSnaps } from '../src/media/lessonMedia';
import { useSubscription } from '../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../src/subscriptions/subscriptionAccess';
import { stabilizeMixedMathText } from '../src/utils/bidi';
import { getLocalizedQuestionOption } from '../src/utils/questionOptions';
import { withAlpha } from '../src/theme/colorUtils';
import LessonVideoPlayer, { type LessonVideoControls } from '../src/media/LessonVideoPlayer';
import SnapPlayer from '../src/media/SnapPlayer';

const { width: SW } = Dimensions.get('window');
const WHITE = '#FFFFFF';
const MUTED = '#B8BED6';

const STAGES = [
  { key: 'overview', labelEn: 'Overview', labelAr: 'الدرس', icon: 'book-outline' },
  { key: 'examples', labelEn: 'Examples', labelAr: 'أمثلة', icon: 'school-outline' },
  { key: 'practice', labelEn: 'Practice', labelAr: 'تمرين', icon: 'checkmark-circle-outline' },
  { key: 'master',   labelEn: 'Master',   labelAr: 'إتقان', icon: 'ribbon-outline' },
];

function getMediaStatusIcon(hasVideo: boolean) {
  return hasVideo ? 'play-circle-outline' : 'document-text-outline';
}

export default function LessonPlayerScreen() {
  const { currentTier } = useSubscription();
  const params = useLocalSearchParams<{ unitId?: string; lessonId?: string }>();
  const unitId = params.unitId ?? (params.lessonId ? findLessonById(params.lessonId)?.unit.id : undefined);

  if (!canOpenUnit(currentTier, unitId)) {
    return <PremiumAccessScreen feature="grade12Path" />;
  }

  return <LessonPlayerContent />;
}

function LessonPlayerContent() {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ unitId?: string; lessonId?: string; lessonTitle?: string; startAtSec?: string }>();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const [activeStage, setActiveStage] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoStarted, setVideoStarted] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [revealedAnswers, setRevealedAnswers] = useState<Set<number>>(new Set());
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showModal, setShowModal] = useState(false);
  const [captionInfoVisible, setCaptionInfoVisible] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const videoControlsRef = useRef<LessonVideoControls | null>(null);
  const [completed, setCompleted] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);
  const celebrateAnim = useRef(new Animated.Value(0)).current;
  const { addXP } = useXP();
  const { addEntry } = useScoreHistory();
  const { addBookmark, removeBookmark, isBookmarked } = useBookmarks();

  // Resolve lesson from params — by lessonId or by unitId (first lesson)
  const resolved = useMemo(() => {
    if (params.lessonId) return findLessonById(params.lessonId);
    const unit = findUnitById(params.unitId);
    if (unit) return { unit, lesson: unit.lessons[0] };
    return { unit: ALL_UNITS[0], lesson: ALL_UNITS[0].lessons[0] };
  }, [params.lessonId, params.unitId]);

  const unit = resolved?.unit ?? ALL_UNITS[0];
  const lesson = resolved?.lesson ?? ALL_UNITS[0].lessons[0];

  useEffect(() => {
    if (!params.lessonId && !params.unitId) return;
    const requestedLesson = params.lessonId ? findLessonById(params.lessonId) : null;
    const requestedUnit = params.unitId ? findUnitById(params.unitId) : null;
    const validUnitId = requestedLesson?.unit.id ?? requestedUnit?.id;
    const validLessonId = requestedLesson?.lesson.id ?? requestedUnit?.lessons[0]?.id;
    if (validUnitId && validLessonId && validUnitId === unit.id && validLessonId === lesson.id) {
      void rememberLessonVisit({ unitId: validUnitId, lessonId: validLessonId });
    }
  }, [lesson.id, params.lessonId, params.unitId, unit.id]);

  const lessonTitle = isAr ? lesson.titleAr : lesson.titleEn;
  const unitLabel = isAr ? unit.titleAr : unit.titleEn;
  const lessonMedia = useMemo(() => getLessonMediaBlueprint(lesson, unit), [lesson, unit]);
  const hasLocalVideo = !!(lessonMedia.heroVideoSource || lessonMedia.heroVideoUrl);
  const lessonMediaStatus = useMemo(
    () => getLessonMediaStatusLabel(lessonMedia, isAr),
    [isAr, lessonMedia],
  );
  const totalMediaDuration = lessonMedia.videoDurationSec;
  const activeStageLabel = isAr ? STAGES[activeStage].labelAr : STAGES[activeStage].labelEn;
  const lessonVideoSource = lessonMedia.heroVideoSource ?? (lessonMedia.heroVideoUrl ? { uri: lessonMedia.heroVideoUrl } : null);
  const lessonPosterSource = lessonMedia.posterSource ?? (lessonMedia.posterUrl ? { uri: lessonMedia.posterUrl } : undefined);
  const requestedStartSec = useMemo(() => {
    const raw = Array.isArray(params.startAtSec) ? params.startAtSec[0] : params.startAtSec;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return Math.min(parsed, 295);
  }, [params.startAtSec]);
  const showSampleManimPreview = !lessonVideoSource && !lesson.videoId;
  const snaps = useMemo(() => getLessonSnaps(lesson, lessonMedia), [lesson, lessonMedia]);
  const initialSnap = useMemo(() => {
    if (!requestedStartSec) return 0;
    const found = snaps.findIndex(snap => requestedStartSec >= snap.startSec && requestedStartSec < snap.endSec);
    return found < 0 ? 0 : found;
  }, [requestedStartSec, snaps]);
  // Like BoldVoice, opening a lesson goes straight into the full-screen coach player.
  const [snapPlayerOpen, setSnapPlayerOpen] = useState(!!lessonVideoSource);
  useEffect(() => { setSnapPlayerOpen(!!lessonVideoSource); }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const finishSnaps = useCallback(() => {
    setSnapPlayerOpen(false);
    setActiveStage(1);
  }, []);

  const bookmarked = isBookmarked(lesson.id);
  const setVideoControls = useCallback((controls: LessonVideoControls | null) => {
    videoControlsRef.current = controls;
  }, []);
  const playbackRates = [1, 1.25, 1.5, 0.75];

  useEffect(() => {
    setVideoPlaying(false);
    setVideoStarted(false);
    setVideoError(null);
  }, [lesson.id]);

  const toggleBookmark = async () => {
    if (bookmarked) {
      await removeBookmark(lesson.id);
      return;
    }
    await addBookmark({
      id: lesson.id,
      titleEn: lesson.titleEn,
      titleAr: lesson.titleAr,
      topicEn: unit.titleEn,
      topicAr: unit.titleAr,
      attempts: 0,
    });
  };

  const toggleReveal = (i: number) => setRevealedAnswers((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const selectAnswer = (qi: number, ai: number) => setSelectedAnswers((s) => ({ ...s, [qi]: ai }));
  const openVideo = async () => {
    if (!lesson.videoId) return;
    await Linking.openURL(`https://www.youtube.com/watch?v=${lesson.videoId}`);
  };
  const startOrResumeVideo = () => {
    setVideoError(null);
    setShowModal(false);
    setVideoStarted(true);
    setVideoPlaying(true);
  };

  const score = useMemo(() => {
    let correct = 0;
    lesson.practiceQ.forEach((q, i) => { if (selectedAnswers[i] === q.correct) correct++; });
    return { correct, total: lesson.practiceQ.length };
  }, [selectedAnswers, lesson]);
  const hasPracticeQuestions = lesson.practiceQ.length > 0;
  const answeredPracticeCount = Object.keys(selectedAnswers).length;
  const allPracticeAnswered = !hasPracticeQuestions || answeredPracticeCount === lesson.practiceQ.length;
  const handleBack = () => {
    if (navigation.canGoBack()) {
      router.back();
      return;
    }

    router.replace({
      pathname: '/chapter',
      params: { unitId: unit.id },
    });
  };

  const totalSnapSec = snaps.reduce((sum, snap) => sum + (snap.endSec - snap.startSec), 0);
  const renderSnapCover = () => (
    <TouchableOpacity
      testID="lesson-play"
      accessibilityRole="button"
      accessibilityLabel={isAr ? 'ابدأ الدرس' : 'Start lesson'}
      activeOpacity={0.9}
      onPress={() => setSnapPlayerOpen(true)}
      style={[s.snapCover, { borderColor: withAlpha(theme.accent, 0.3), backgroundColor: theme.surface }]}>
      <View style={s.snapThumb}>
        {lessonPosterSource ? (
          <Image testID="lesson-poster" source={lessonPosterSource} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
        ) : null}
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFillObject} />
        <View style={[s.snapThumbPlay, { backgroundColor: theme.accent }]}>
          <Ionicons name="play" size={20} color={theme.primaryInk} />
        </View>
      </View>
      <View style={s.snapInfo}>
        <Text style={[s.snapKicker, { color: theme.accent, textAlign: isAr ? 'right' : 'left' }]}>
          {lesson.part
            ? (isAr ? `الجزء ${lesson.part.index} من ${lesson.part.total}` : `Part ${lesson.part.index} of ${lesson.part.total}`)
            : (isAr ? 'درس قصير' : 'Short lesson')}
        </Text>
        <Text style={[s.snapTitle, { color: theme.text, textAlign: isAr ? 'right' : 'left' }]} numberOfLines={3}>{lessonTitle}</Text>
        <View style={s.snapBars}>
          {snaps.map(snap => <View key={snap.index} style={[s.snapBar, { backgroundColor: withAlpha(theme.accent, 0.35) }]} />)}
        </View>
        <Text testID="lesson-media-duration" style={[s.snapMeta, { color: theme.muted, textAlign: isAr ? 'right' : 'left' }]}>
          {snaps.length > 1
            ? (isAr ? `${snaps.length} مقاطع قصيرة · ${formatMediaDuration(totalSnapSec, isAr)}` : `${snaps.length} snaps · ${formatMediaDuration(totalSnapSec, isAr)}`)
            : formatMediaDuration(totalSnapSec, isAr)}
        </Text>
        <View style={[s.snapStart, { backgroundColor: theme.accent }]}>
          <Ionicons name="play" size={15} color={theme.primaryInk} />
          <Text style={[s.snapStartText, { color: theme.primaryInk }]}>{isAr ? 'شاهد الدرس' : 'Watch lesson'}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderVideoSection = () => lessonVideoSource ? (
    <View>
      {renderSnapCover()}
      <TouchableOpacity onPress={() => setShowModal(true)} style={s.skipVideoLink}>
        <Text style={{ color: theme.muted, fontSize: 13 }}>
          {isAr ? 'تخطي الفيديو والانتقال للتدريب' : 'Skip video and go to practice'}
        </Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View style={[s.videoWrap, { borderColor: withAlpha(theme.accent, 0.3) }]}>
      <View style={[s.videoHeader, { backgroundColor: withAlpha(theme.accent, 0.08) }, null]}>
        <Ionicons name="play-circle" size={18} color={theme.accent} />
        <Text style={[s.videoHeaderText, { color: theme.accent }]}>
          {lessonVideoSource
            ? (isAr ? 'أنت تشاهد الآن' : 'You’re watching…')
            : lesson.videoId
              ? (isAr ? 'أنت تشاهد الآن' : 'You’re watching…')
              : (isAr ? 'لوحة الدرس البصرية' : 'Lesson Visual Board')}
        </Text>
      </View>
      <View style={s.videoPlayer}>
        {(lessonVideoSource && videoStarted && !videoError) ? (
          <LessonVideoPlayer
            key={`${lesson.id}-${requestedStartSec}`}
            testID="lesson-video"
            source={lessonVideoSource}
            style={s.hostedVideo}
            shouldPlay={videoPlaying}
            initialPositionSec={requestedStartSec}
            onPlayingChange={setVideoPlaying}
            onPlaybackEnd={() => {
              setVideoPlaying(false);
              setVideoStarted(false);
              setShowModal(true);
            }}
            onPlaybackError={() => {
              setVideoPlaying(false);
              setVideoError('media');
            }}
            nativeControls={false}
            onControlsReady={setVideoControls}
          />
        ) : (lesson.videoId && videoStarted && !videoError) ? (
          <YoutubePlayer
            testID="lesson-video"
            height={Math.round((SW - 40) * 9 / 16)}
            width={SW - 40}
            videoId={lesson.videoId}
            play={videoPlaying}
            initialPlayerParams={{ start: requestedStartSec || 0 }}
            onChangeState={(state) => {
              if (state === 'ended') {
                setVideoPlaying(false);
                setVideoStarted(false);
                setShowModal(true);
              } else if (state === 'paused') setVideoPlaying(false);
              if (state === 'playing') setVideoPlaying(true);
            }}
            onError={(error) => {
              setVideoPlaying(false);
              setVideoError(String(error));
            }}
            webViewStyle={{ opacity: 0.99 }}
          />
        ) : (
          <View style={s.posterFrame}>
            {lessonPosterSource ? (
              <Image testID="lesson-poster" source={lessonPosterSource} resizeMode="cover" style={[StyleSheet.absoluteFillObject, { width: '100%', height: '100%' }]} />
            ) : (
              <View testID="lesson-poster" style={[s.posterFallback, { backgroundColor: theme.midnight[0] }]}>
                <View style={[s.posterGridX, { backgroundColor: withAlpha(theme.accent, 0.22) }]} />
                <View style={[s.posterGridY, { backgroundColor: withAlpha(theme.accent, 0.22) }]} />
                <View style={[s.posterGraph, { borderColor: theme.accent }]} />
                <Text style={[s.posterFormula, { color: theme.onMidnight }]}>{lesson.keyFormulas[0]?.formula ?? 'f(x)'}</Text>
              </View>
            )}
            <LinearGradient colors={['transparent', 'rgba(5,10,24,0.68)']} style={StyleSheet.absoluteFillObject} />
            <View style={s.posterCaption}>
              <Text style={s.posterCaptionTitle} numberOfLines={2}>{lessonTitle}</Text>
              {totalMediaDuration ? (
                <Text testID="lesson-media-duration" style={s.posterDuration}>{formatMediaDuration(totalMediaDuration, isAr)}</Text>
              ) : null}
            </View>
            {lessonVideoSource || lesson.videoId ? (
              <TouchableOpacity
                testID="lesson-play"
                accessibilityRole="button"
                accessibilityLabel={videoError ? (isAr ? 'إعادة تشغيل الفيديو' : 'Replay lesson video') : (isAr ? 'تشغيل الدرس' : 'Play lesson')}
                onPress={startOrResumeVideo}
                style={[s.posterPlayButton, { backgroundColor: theme.accent }]}
              >
                <Ionicons name={videoError ? 'refresh' : 'play'} size={25} color={theme.primaryInk} />
              </TouchableOpacity>
            ) : null}
            {videoError && lesson.videoId ? (
              <TouchableOpacity onPress={openVideo} style={[s.youtubeRetry, { backgroundColor: theme.surface }]}>
                <Ionicons name="logo-youtube" size={15} color={theme.accent} />
                <Text style={[s.videoSecondaryBtnText, { color: theme.accent }]}>{isAr ? 'فتح في YouTube' : 'Open in YouTube'}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
        {videoStarted && videoPlaying && (lessonVideoSource || lesson.videoId) ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'إيقاف مؤقت' : 'Pause'}
            onPress={() => setVideoPlaying(false)}
            style={[s.pauseOverlay, { backgroundColor: withAlpha(theme.bg, 0.84) }]}
          >
            <Ionicons name="pause" size={24} color="#F1EDE2" />
          </TouchableOpacity>
        ) : null}
        {videoStarted && !videoPlaying && !videoError && (lessonVideoSource || lesson.videoId) ? (
          <TouchableOpacity
            testID="lesson-play"
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'متابعة الفيديو' : 'Resume lesson'}
            onPress={() => setVideoPlaying(true)}
            style={[s.posterPlayButton, { backgroundColor: theme.accent }]}
          >
            <Ionicons name="play" size={25} color={theme.primaryInk} />
          </TouchableOpacity>
        ) : null}
      </View>
      {lessonVideoSource ? (
        <>
          <View style={[s.videoControlRow, isAr && s.rowRtl]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'ارجع 10 ثوانٍ' : 'Back 10 seconds'}
              onPress={() => videoControlsRef.current?.seekBySeconds(-10)}
              style={[s.videoControl, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="play-back-outline" size={18} color={theme.text} />
              <Text style={[s.videoControlSmall, { color: theme.text }]}>10</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'تقدم 10 ثوانٍ' : 'Forward 10 seconds'}
              onPress={() => videoControlsRef.current?.seekBySeconds(10)}
              style={[s.videoControl, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="play-forward-outline" size={18} color={theme.text} />
              <Text style={[s.videoControlSmall, { color: theme.text }]}>10</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'سرعة التشغيل' : 'Playback speed'}
              onPress={() => {
                const nextRate = playbackRates[(playbackRates.indexOf(playbackRate) + 1) % playbackRates.length];
                setPlaybackRate(nextRate);
                videoControlsRef.current?.setPlaybackRate(nextRate);
              }}
              style={[s.videoControl, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.speedLabel, { color: theme.text }]}>{playbackRate}×</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'معلومات الترجمة' : 'Caption availability'}
              onPress={() => setCaptionInfoVisible(value => !value)}
              style={[s.videoControl, { backgroundColor: captionInfoVisible ? theme.accentSurface : theme.surface, borderColor: captionInfoVisible ? theme.accent : theme.border }]}>
              <Ionicons name="document-text-outline" size={19} color={captionInfoVisible ? theme.accent : theme.text} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'الإبلاغ عن مشكلة في الفيديو' : 'Report a video issue'}
              onPress={() => {
                const subject = isAr ? `مشكلة في فيديو ${lesson.titleAr}` : `Video issue: ${lesson.titleEn}`;
                const body = isAr
                  ? `الوحدة: ${unit.titleAr}\nالدرس: ${lesson.titleAr}\n\nاكتب ما حدث:`
                  : `Unit: ${unit.titleEn}\nLesson: ${lesson.titleEn}\n\nDescribe what happened:`;
                void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`)
                  .catch(() => router.push('/support'));
              }}
              style={[s.videoControl, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="flag-outline" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>
          {captionInfoVisible ? (
            <View style={[s.captionInfo, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.captionInfoText, { color: theme.muted }, isAr && { textAlign: 'right' }]}>
                {lessonMedia.captionAvailability === 'embedded-arabic'
                  ? (isAr ? 'الترجمة العربية مدمجة داخل الفيديو ولا يمكن إخفاؤها.' : 'Arabic captions are embedded in this video and cannot be hidden.')
                  : (isAr ? 'لا يتوفر تعليق صوتي أو ترجمة لهذا الدرس بعد.' : 'Narration and subtitles are not available for this lesson yet.')}
              </Text>
            </View>
          ) : null}
          {!videoStarted ? (
            <TouchableOpacity onPress={() => setShowModal(true)} style={s.skipVideoLink}>
              <Text style={{ color: theme.muted, fontSize: 13 }}>
                {isAr ? 'تخطي الفيديو والانتقال للتدريب' : 'Skip video and go to practice'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </>
      ) : null}
      {showSampleManimPreview ? (
        <View style={s.sampleBoardSummary}>
          <SampleManimLesson theme={theme} isAr={isAr} lessonId={lesson.id} lessonTitle={lessonTitle} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      {lessonVideoSource ? (
        <SnapPlayer
          visible={snapPlayerOpen}
          isAr={isAr}
          title={lessonTitle}
          source={lessonVideoSource}
          posterSource={lessonPosterSource}
          snaps={snaps}
          questions={lesson.practiceQ}
          initialSnap={initialSnap}
          mediaId={lesson.mediaLessonId ?? lesson.id}
          silent={!lessonMedia.narrationAvailable}
          onClose={() => setSnapPlayerOpen(false)}
          onFinish={finishSnaps}
        />
      ) : null}
      {/* ── Accent header bar ── */}
      <View style={[s.headerBar, { backgroundColor: theme.midnight[0], borderBottomColor: theme.border }]}>
        <View style={[s.headerRow, isAr && s.headerRowRtl]}>
          <TouchableOpacity onPress={handleBack} style={s.backBtn}>
            <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={24} color={theme.onMidnight} />
          </TouchableOpacity>
          <View style={s.headerCenter}>
            <Text style={[s.headerSymbol, { color: theme.onMidnight }]} numberOfLines={2}>{lessonTitle}</Text>
            <Text style={[s.headerSub, { color: withAlpha(theme.onMidnight, 0.72) }]} numberOfLines={1}>{isAr ? unit.titleAr : unit.titleEn}</Text>
          </View>
          <TouchableOpacity style={s.backBtn} onPress={toggleBookmark}>
            <Ionicons name={bookmarked ? "bookmark" : "bookmark-outline"} size={22} color={theme.onMidnight} />
          </TouchableOpacity>
        </View>

        {/* Stage pills */}
        <View style={s.stagesWrap}>
          <View style={[s.stagesRow, isAr && s.stagesRowRtl]}>
            {STAGES.map((st, i) => (
              <TouchableOpacity
                key={st.key}
                testID={`lesson-stage-${st.key}`}
                accessibilityRole="button"
                accessibilityLabel={isAr ? st.labelAr : st.labelEn}
                style={[
                  s.stagePill,
                  { backgroundColor: theme.secondary, borderColor: theme.glassBorder },
                  i === activeStage && [s.stagePillActive, { backgroundColor: theme.accentSurface }],
                ]}
                onPress={() => setActiveStage(i)}
                accessibilityState={{ selected: i === activeStage }}
                activeOpacity={0.8}>
                <Text style={[s.stagePillText, i === activeStage && s.stagePillTextActive, { color: i === activeStage ? theme.accentForeground : theme.mutedForeground }]}>
                  {isAr ? st.labelAr : st.labelEn}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {activeStage === 0 ? renderVideoSection() : null}

        <View style={[s.snapshotCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[s.snapshotTop, isAr && s.rowRtl]}>
            <View style={[s.snapshotBadge, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.22) }, isAr && s.rowRtl]}>
              <Ionicons name="compass-outline" size={14} color={theme.accent} />
              <Text style={[s.snapshotBadgeText, { color: theme.accent }]}>{isAr ? 'خطة الدرس' : 'Lesson Plan'}</Text>
            </View>
            <Text style={[s.snapshotStage, { color: theme.accent }]}>
              {isAr ? `المرحلة ${activeStage + 1}/${STAGES.length}` : `Stage ${activeStage + 1}/${STAGES.length}`}
            </Text>
          </View>
          <Text style={[s.snapshotTitle, { color: theme.text }, isAr && { textAlign: 'right' }]}>
            {activeStageLabel}
          </Text>
          <View style={[s.snapshotMetaRow, isAr && s.rowRtl]}>
            {[
              ...(totalMediaDuration
                ? [{ icon: 'time-outline', label: formatMediaDuration(totalMediaDuration, isAr) }]
                : []),
              { icon: 'document-text-outline', label: isAr ? `${lesson.keyFormulas.length} صيغ` : `${lesson.keyFormulas.length} formulas` },
              { icon: 'help-circle-outline', label: isAr ? `${lesson.practiceQ.length} أسئلة` : `${lesson.practiceQ.length} questions` },
            ].map((item) => (
              <View key={item.label} style={[s.snapshotMetaPill, { backgroundColor: withAlpha(theme.text, 0.04), borderColor: theme.border }, isAr && s.snapshotMetaPillRtl]}>
                <Ionicons name={item.icon as any} size={14} color={theme.muted} />
                <Text style={[s.snapshotMetaText, { color: theme.muted }]}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── OVERVIEW tab ── */}
        {activeStage === 0 && (
          <>
            <View style={[s.mediaBlueprintCard, { backgroundColor: theme.surface, borderColor: withAlpha(theme.accent, 0.22) }]}>
              <LinearGradient
                colors={[withAlpha(theme.accent, 0.16), withAlpha(theme.accent, 0.02)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.mediaBlueprintGlow}
              />
              <View testID="lesson-media-chip-row" style={[s.mediaBlueprintTop, isAr && s.rowRtl]}>
                <View testID="lesson-media-status" style={[s.mediaStatusPill, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.22) }, isAr && s.rowRtl]}>
                  <Ionicons name={getMediaStatusIcon(hasLocalVideo) as any} size={14} color={theme.accent} />
                  <Text style={[s.mediaStatusText, { color: theme.accent }]}>{lessonMediaStatus}</Text>
                </View>
                {totalMediaDuration ? (
                  <View testID="lesson-media-chip-duration" style={[s.mediaMetaPill, { backgroundColor: withAlpha(theme.bg, 0.45), borderColor: theme.border }, isAr && s.rowRtl]}>
                    <Ionicons name="time-outline" size={13} color={theme.muted} />
                    <Text style={[s.mediaMetaText, { color: theme.muted }]}>
                      {formatMediaDuration(totalMediaDuration, isAr)}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={[s.mediaTitle, { color: theme.text }, isAr && { textAlign: 'right' }]}>
                {lessonTitle}
              </Text>
              <Text style={[s.mediaIntro, { color: theme.text }, isAr && { textAlign: 'right' }]}>
                {isAr
                  ? lessonMedia.captionAvailability === 'embedded-arabic'
                    ? 'فيديو تعليمي صامت مع ترجمة عربية مضمّنة.'
                    : 'لا يتوفر تعليق صوتي لهذا الدرس حالياً.'
                  : lessonMedia.captionAvailability === 'embedded-arabic'
                    ? 'A silent lesson video with embedded Arabic captions.'
                    : 'Narration is not available for this lesson yet.'}
              </Text>

            </View>

            <Text style={[s.sectionLabel, { color: theme.text }]}>{isAr ? 'الصيغ الأساسية' : 'Key Formulas'}</Text>
            <View style={s.formulasWrap}>
              {lesson.keyFormulas.map((f, i) => (
                <View key={i} style={[s.formulaCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={[s.formulaRow, isAr && s.formulaRowRtl]}>
                    <View style={[s.formulaNumWrap, { backgroundColor: theme.accent }]}>
                      <Text style={[s.formulaNum, { color: theme.primaryInk }]}>{i + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.formulaLabel, { color: MUTED, textAlign: isAr ? 'right' : 'left' }]}>
                        {getLocalizedFormulaLabel(f.label, isAr, i)}
                      </Text>
                      <Text style={[s.formulaText, { color: theme.text, textAlign: isAr ? 'right' : 'left' }]}>
                        {stabilizeMixedMathText(getLocalizedFormula(f, isAr), isAr)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {/* Lesson list for this unit */}
            <Text style={[s.sectionLabel, { color: theme.text, marginTop: 8 }]}>{isAr ? 'دروس هذه الوحدة' : 'Lessons in This Unit'}</Text>
            <View style={s.lessonList}>
              {unit.lessons.map((l, i) => (
                <TouchableOpacity
                  key={l.id}
                  style={[s.lessonRow, { backgroundColor: theme.surface, borderColor: l.id === lesson.id ? theme.accent : theme.border }, isAr && s.lessonRowRtl]}
                  activeOpacity={0.85}
                  onPress={() => router.replace({ pathname: '/lesson-player', params: { unitId: unit.id, lessonId: l.id } })}>
                  <View style={[s.lessonNum, { backgroundColor: l.id === lesson.id ? theme.accent : theme.surfaceSoft }]}>
                    <Text style={[s.lessonNumText, { color: l.id === lesson.id ? theme.primaryInk : MUTED }]}>{i + 1}</Text>
                  </View>
                  <Text style={[s.lessonRowTitle, { color: l.id === lesson.id ? theme.accent : theme.text, flex: 1, textAlign: isAr ? 'right' : 'left' }]} numberOfLines={2}>
                    {isAr ? l.titleAr : l.titleEn}
                  </Text>
                  {l.id === lesson.id && <Ionicons name="play-circle" size={20} color={theme.accent} />}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── EXAMPLES tab ── */}
        {activeStage === 1 && (
          <>
            <Text style={[s.sectionLabel, { color: theme.text }]}>{isAr ? 'أمثلة محلولة' : 'Worked Examples'}</Text>
            <View style={s.examplesWrap}>
              {lesson.examples.map((ex, i) => (
                <View key={i} style={[s.exampleCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={[s.exHeader, isAr && s.exHeaderRtl]}>
                    <View style={[s.exNum, { backgroundColor: theme.accent }]}><Text style={[s.exNumText, { color: theme.primaryInk }]}>{i + 1}</Text></View>
                    <Text
                      style={[
                        s.exQ,
                        { color: theme.text, textAlign: isAr ? 'right' : 'left' },
                        isAr ? s.textRtlFlow : s.textLtrFlow,
                      ]}>
                      {stabilizeMixedMathText(isAr ? ex.qAr : ex.qEn, isAr)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[s.exRevealBtn, revealedAnswers.has(i) && { borderTopColor: theme.accent }]}
                    onPress={() => toggleReveal(i)}>
                    {revealedAnswers.has(i) ? (
                      <Text style={[s.exAnswerText, { color: theme.accent }]}>
                        {stabilizeMixedMathText((isAr ? ex.answerAr : ex.answerEn) ?? ex.answer ?? '', isAr)}
                      </Text>
                    ) : (
                      <View style={[s.exRevealRow, null]}>
                        <Ionicons name="eye-outline" size={16} color={MUTED} />
                        <Text style={s.exRevealLabel}>{isAr ? 'اضغط لعرض الجواب' : 'Tap to reveal answer'}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}

        {/* ── PRACTICE tab ── */}
        {activeStage === 2 && (
          <>
            <Text style={[s.sectionLabel, { color: theme.text }]}>{isAr ? 'تمارين تفاعلية' : 'Practice Questions'}</Text>
            <View style={s.examplesWrap}>
              {lesson.practiceQ.map((q, qi) => (
                <View key={qi} style={[s.practiceCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={[s.exHeader, isAr && s.exHeaderRtl]}>
                    <View style={s.exNum}><Text style={s.exNumText}>{isAr ? `س${qi + 1}` : `Q${qi + 1}`}</Text></View>
                    <Text
                      style={[
                        s.exQ,
                        { color: theme.text, textAlign: isAr ? 'right' : 'left' },
                        isAr ? s.textRtlFlow : s.textLtrFlow,
                      ]}>
                      {stabilizeMixedMathText(isAr ? q.qAr : q.qEn, isAr)}
                    </Text>
                  </View>
                  <View style={s.optionsWrap}>
                    {q.options.map((opt, ai) => {
                      const selected = selectedAnswers[qi] === ai;
                      const revealed = selectedAnswers[qi] !== undefined;
                      const isCorrect = ai === q.correct;
                      const localizedOption = getLocalizedQuestionOption(opt, isAr);
                      let bg = theme.surfaceSoft;
                      let border = theme.border;
                      let textColor = theme.text;
                      if (revealed && selected && isCorrect) { bg = 'rgba(46,213,115,0.15)'; border = '#2ED573'; textColor = '#2ED573'; }
                      else if (revealed && selected && !isCorrect) { bg = 'rgba(255,59,48,0.12)'; border = '#FF3B30'; textColor = '#FF3B30'; }
                      else if (revealed && isCorrect) { bg = 'rgba(46,213,115,0.10)'; border = '#2ED573'; textColor = '#2ED573'; }
                      return (
                        <TouchableOpacity
                          key={ai}
                          style={[
                            s.optionBtn,
                            isAr && s.optionBtnRtl,
                            { backgroundColor: bg, borderColor: border },
                          ]}
                          onPress={() => selectAnswer(qi, ai)}
                          disabled={revealed}
                          activeOpacity={0.8}>
                          <Text
                            style={[
                              s.optionText,
                              { color: textColor, textAlign: isAr ? 'right' : 'left' },
                              isAr ? s.textRtlFlow : s.textLtrFlow,
                            ]}>
                            {stabilizeMixedMathText(localizedOption, isAr)}
                          </Text>
                          {revealed && isCorrect && <Ionicons name="checkmark-circle" size={18} color="#2ED573" />}
                          {revealed && selected && !isCorrect && <Ionicons name="close-circle" size={18} color="#FF3B30" />}
                        </TouchableOpacity>
                      );
                    })}
                    {selectedAnswers[qi] !== undefined && ((isAr ? q.explanationAr : q.explanationEn) ?? null) ? (
                      <View
                        style={[
                          s.practiceExplainCard,
                          { backgroundColor: withAlpha(theme.accent, 0.08), borderColor: withAlpha(theme.accent, 0.2) },
                          isAr && s.practiceExplainCardRtl,
                        ]}>
                        <Ionicons name="bulb-outline" size={16} color={theme.accent} />
                        <Text
                          style={[
                            s.practiceExplainText,
                            { color: theme.text, textAlign: isAr ? 'right' : 'left' },
                            isAr ? s.textRtlFlow : s.textLtrFlow,
                          ]}>
                          {stabilizeMixedMathText((isAr ? q.explanationAr : q.explanationEn) ?? '', isAr)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>

            {/* Score pill */}
            {Object.keys(selectedAnswers).length === lesson.practiceQ.length && lesson.practiceQ.length > 0 && (
              <View style={[s.scorePill, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.33) }]}>
                <Text style={[s.scoreText, { color: theme.accent }]}>
                  {isAr ? `نتيجتك: ${score.correct}/${score.total}` : `Score: ${score.correct}/${score.total}`}
                </Text>
              </View>
            )}
          </>
        )}

        {/* ── MASTER tab ── */}
        {activeStage === 3 && (
          <>
            <Text style={[s.sectionLabel, { color: theme.text }]}>{isAr ? 'ملخص الدرس' : 'Lesson Summary'}</Text>
            <View style={[s.summaryCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.summaryTitle, { color: theme.text, textAlign: isAr ? 'right' : 'left' }]}>
                {isAr ? lesson.titleAr : lesson.titleEn}
              </Text>
              {lesson.keyFormulas.map((f, i) => (
                <View key={i} style={[s.summaryRow, isAr && s.summaryRowRtl]}>
                  <View style={[s.summaryDot, { backgroundColor: theme.accent }]} />
                  <Text style={[s.summaryFormula, { color: MUTED, textAlign: isAr ? 'right' : 'left' }]}>
                      <Text style={{ color: theme.accent, fontFamily: 'Amiri_700Bold' }}>
                        {`${getLocalizedFormulaLabel(f.label, isAr, i)}: `}
                    </Text>
                    {stabilizeMixedMathText(getLocalizedFormula(f, isAr), isAr)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={[s.masteryCard, { backgroundColor: theme.surface, borderColor: withAlpha(theme.accent, 0.33) }]}>
              <Ionicons name="ribbon" size={40} color={theme.accent} style={{ alignSelf: 'center', marginBottom: 12 }} />
              <Text style={[s.masteryTitle, { color: theme.text }]}>{isAr ? 'جاهز للاختبار؟' : 'Ready for the test?'}</Text>
              <Text style={[s.masterySub, { color: MUTED }]}>
                {isAr ? 'أكملت جميع مراحل هذا الدرس. تحقق من تقدمك!' : 'You\'ve completed all stages. Check your progress!'}
              </Text>
              {!allPracticeAnswered ? (
                <Text style={[s.practiceRequiredNote, { color: theme.accent }]}>
                  {isAr
                    ? 'أجب عن جميع أسئلة التمرين أولاً قبل إنهاء الدرس والحصول على XP.'
                    : 'Answer all practice questions first before completing the lesson and earning XP.'}
                </Text>
              ) : null}
            </View>
          </>
        )}

        {/* ── CTA ── */}
        <TurnlyButton
          label={activeStage < STAGES.length - 1
            ? (isAr ? 'التالي' : 'Next Stage')
            : !allPracticeAnswered
              ? (isAr ? 'أكمل التمارين أولاً' : 'Finish Practice First')
              : (isAr ? 'إنهاء الدرس' : 'Complete Lesson')}
          style={[s.practiceBtn, s.practiceBtnGrad, isAr && s.rowRtl]}
          disabled={completed}
          onPress={async () => {
            if (completed) return;
            if (activeStage < STAGES.length - 1) {
              setActiveStage(activeStage + 1);
            } else {
              if (!allPracticeAnswered) {
                Alert.alert(
                  isAr ? 'أكمل التمارين أولاً' : 'Finish practice first',
                  isAr
                    ? 'أجب عن جميع أسئلة التمرين قبل إنهاء الدرس.'
                    : 'Please answer all practice questions before completing the lesson.',
                );
                setActiveStage(2);
                return;
              }
              // Last stage — award XP and show completion overlay
              const perfect = score.correct === score.total && score.total > 0;
              const xp = XP_LESSON_COMPLETE + (perfect ? XP_PERFECT_QUIZ : 0);
              const pct = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 100;
              const masteryLevel = getMasteryLevelForLessonCompletion(score.correct, score.total);
              await addXP(xp);
              await setMasteryLevel(lesson.id, masteryLevel).catch(() => {});
              await addEntry({
                type: 'lesson',
                lessonId: lesson.id,
                unitId: unit.id,
                titleEn: lesson.titleEn,
                titleAr: lesson.titleAr,
                score: pct,
                correct: score.correct,
                total: score.total > 0 ? score.total : 1,
                xpEarned: xp,
              });
              setXpEarned(xp);
              setCompleted(true);
              Animated.spring(celebrateAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
            }
          }}>
            <Text style={[s.practiceBtnText, { color: theme.primaryButtonInk }]}>
              {activeStage < STAGES.length - 1
                ? (isAr ? 'التالي' : 'Next Stage')
                : !allPracticeAnswered
                  ? (isAr ? 'أكمل التمارين أولاً' : 'Finish Practice First')
                  : (isAr ? 'إنهاء الدرس' : 'Complete Lesson')}
            </Text>
            <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={20} color={theme.primaryButtonInk} />
        </TurnlyButton>

      </ScrollView>

      {/* Ready-to-practice interstitial */}
      {showModal && (
        <View style={s.modalBackdrop}>
          <View style={[s.modal, { backgroundColor: theme.surface }]}>
            <Ionicons name="checkmark-circle" size={48} color={theme.accent} style={{ alignSelf: 'center', marginBottom: 12 }} />
            <Text style={[s.modalTitle, { color: theme.text }, isAr && { textAlign: 'right' }]}>
              {isAr ? 'هل أنت جاهز للتدريب؟' : 'Ready to practice?'}
            </Text>
            <Text style={[s.modalSubtitle, { color: theme.muted }, isAr && { textAlign: 'right' }]}>
              {isAr ? 'طبّق الفكرة الآن في تدريب موجّه مع تغذية راجعة فورية.' : 'Use what you just watched in guided practice with instant feedback.'}
            </Text>
            <View style={[s.modalActions, isAr && s.rowRtl]}>
              <TouchableOpacity style={s.exitBtn} onPress={handleBack}>
                <Text style={s.exitText}>{isAr ? 'خروج' : 'Exit'}</Text>
              </TouchableOpacity>
              <TurnlyButton
                label={isAr ? 'ابدأ التدريب' : 'Start practice'}
                style={{ flex: 1, ...s.skipBtn }}
                onPress={() => { setShowModal(false); setActiveStage(2); }}>
                <Text style={[s.skipText, { color: theme.primaryButtonInk }]}>{isAr ? 'ابدأ التدريب' : 'Start practice'}</Text>
              </TurnlyButton>
            </View>
          </View>
        </View>
      )}

      {/* ── Completion celebration overlay ── */}
      {completed && (
        <View style={s.celebrateBackdrop}>
          <Animated.View style={[s.celebrateCard, {
            backgroundColor: theme.surface,
            borderColor: withAlpha(theme.accent, 0.35),
            transform: [{ scale: celebrateAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
            opacity: celebrateAnim,
          }]}>
            <Ionicons name="checkmark-circle" size={48} color={theme.accent} style={{ marginBottom: 12 }} />
            <Text style={[s.celebrateTitle, { color: theme.text }]}>
              {isAr ? 'أحسنت! أتممت الدرس' : 'Lesson Complete!'}
            </Text>
            <Text style={[s.celebrateSub, { color: MUTED }]}>
              {isAr ? `حصلت على ${xpEarned} نقطة XP` : `+${xpEarned} XP earned`}
            </Text>
            <LinearGradient colors={theme.primaryGradient} style={[s.celebrateXpBadge, isAr && s.rowRtl]}>
              <Ionicons name="star" size={16} color={theme.primaryInk} />
              <Text style={[s.celebrateXpText, { color: theme.primaryInk }]}>+{xpEarned} XP</Text>
            </LinearGradient>
            <TurnlyButton
              label={isAr ? 'عرض الملخص' : 'View Summary'}
              style={[s.celebrateBtn, s.celebrateBtnGrad, isAr && s.rowRtl]}
              onPress={() => router.push({
                pathname: '/lesson-summary',
                params: {
                  lessonId: lesson.id,
                  unitId: unit.id,
                  lessonTitle: lesson.titleEn,
                  lessonTitleAr: lesson.titleAr,
                  xpEarned: String(xpEarned),
                },
              })}>
                <Text style={[s.celebrateBtnText, { color: theme.primaryButtonInk }]}>{isAr ? 'عرض الملخص' : 'View Summary'}</Text>
                <Ionicons name={isAr ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.primaryButtonInk} />
            </TurnlyButton>
            <TouchableOpacity onPress={handleBack} style={{ marginTop: 10 }}>
              <Text style={[s.celebrateDismiss, { color: MUTED }]}>{isAr ? 'العودة للوحدة' : 'Back to Unit'}</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const PANEL_W = (SW - 20 * 2 - 10) / 2;

const s = StyleSheet.create({
  snapCover: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: 24, borderWidth: 1, marginBottom: 4 },
  snapThumb: { width: 112, aspectRatio: 9 / 16, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  snapThumbPlay: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  snapInfo: { flex: 1, justifyContent: 'center', gap: 8 },
  snapKicker: { fontSize: 12, fontWeight: '700' },
  snapTitle: { fontSize: 18, fontWeight: '800', lineHeight: 26 },
  snapBars: { flexDirection: 'row', gap: 4 },
  snapBar: { flex: 1, height: 3, borderRadius: 2 },
  snapMeta: { fontSize: 12 },
  snapStart: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: 21, marginTop: 2 },
  snapStartText: { fontSize: 14, fontWeight: '800' },
  root: { flex: 1 },

  headerBar: { paddingTop: 56, paddingBottom: 12, paddingHorizontal: 18, borderBottomWidth: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerRowRtl: {},
  backBtn: { width: 36, alignItems: 'center' },
  headerCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  headerSymbol: { color: WHITE, fontSize: 16, fontWeight: '700', fontFamily: 'Cairo_700Bold', textAlign: 'center', lineHeight: 22 },
  headerSub: { color: 'rgba(255,255,255,0.72)', fontSize: 11, marginTop: 2, fontFamily: 'Amiri_400Regular', textAlign: 'center' },

  stagesWrap: { width: '100%', marginTop: 2 },
  stagesRow: { width: '100%', flexDirection: 'row', gap: 4, paddingBottom: 4 },
  stagesRowRtl: {},
  stagePill: { flex: 1, minWidth: 0, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 1, borderRadius: 20, borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.15)' },
  stagePillActive: { backgroundColor: 'rgba(255,255,255,0.92)' },
  stagePillText: { width: '100%', flexShrink: 1, color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600', fontFamily: 'Amiri_700Bold', textAlign: 'center' },
  stagePillTextActive: { fontFamily: 'Amiri_700Bold' },

  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },
  snapshotCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  snapshotTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  snapshotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  snapshotBadgeText: {
    fontSize: 12,
    fontFamily: 'Amiri_700Bold',
  },
  snapshotStage: {
    fontSize: 13,
    fontFamily: 'Amiri_700Bold',
  },
  snapshotTitle: {
    fontSize: 18,
    fontFamily: 'Amiri_700Bold',
    marginBottom: 12,
  },
  snapshotMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  snapshotMetaPill: {
    flexDirection: 'row',
    maxWidth: '100%',
    flexShrink: 1,
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  snapshotMetaPillRtl: {
  },
  snapshotMetaText: {
    flexShrink: 1,
    fontSize: 12,
    fontFamily: 'Amiri_400Regular',
  },
  sectionLabel: { fontSize: 18, fontWeight: '700', fontFamily: 'Amiri_700Bold', marginBottom: 12, marginTop: 4 },

  // Formulas
  formulasWrap: { gap: 10, marginBottom: 24 },

  // Video
  mediaBlueprintCard: { position: 'relative', borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 20, overflow: 'hidden' },
  mediaBlueprintGlow: { ...StyleSheet.absoluteFillObject },
  mediaBlueprintTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 8, marginBottom: 12 },
  mediaStatusPill: { maxWidth: '100%', flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  mediaStatusText: { flexShrink: 1, fontSize: 12, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  mediaMetaPill: { maxWidth: '100%', flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  mediaMetaText: { fontSize: 12, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  mediaTitle: { fontSize: 20, fontWeight: '700', fontFamily: 'Amiri_700Bold', marginBottom: 8 },
  mediaIntro: { fontSize: 15, lineHeight: 24, fontFamily: 'Amiri_400Regular' },
  mediaCue: { fontSize: 13, lineHeight: 20, fontFamily: 'Amiri_400Regular', marginTop: 8, marginBottom: 12 },
  mediaPillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  mediaPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 8 },
  mediaPillText: { fontSize: 12, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  mediaDirection: { fontSize: 13, lineHeight: 21, fontFamily: 'Amiri_400Regular', marginBottom: 14 },
  samplePreviewCard: { marginBottom: 16 },
  samplePreviewTop: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  samplePreviewPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  samplePreviewPillText: { fontSize: 11, fontFamily: 'Amiri_700Bold' },
  samplePreviewDuration: { fontSize: 12, fontFamily: 'Amiri_700Bold' },
  samplePreviewPlayWrap: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  samplePreviewTitle: { fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold', textAlign: 'center' },
  samplePreviewSub: { fontSize: 13, lineHeight: 20, fontFamily: 'Amiri_400Regular', textAlign: 'center', marginTop: 6, marginBottom: 12 },
  samplePreviewChipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  samplePreviewChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  samplePreviewChipText: { fontSize: 11, fontFamily: 'Amiri_700Bold' },
  transcriptCard: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 16 },
  transcriptTitle: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold', marginBottom: 10, letterSpacing: 0.4 },
  highlightLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  highlightLineRtl: { flexDirection: 'row-reverse' },
  highlightIconWrap: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  highlightText: { flex: 1, fontSize: 13, lineHeight: 21, fontFamily: 'Amiri_400Regular' },
  mediaSectionTitle: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold', marginBottom: 10 },
  mediaSegmentList: { gap: 10 },
  mediaSegmentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  mediaSegmentRowRtl: { flexDirection: 'row-reverse' },
  mediaSegmentIndex: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  mediaSegmentIndexText: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  mediaSegmentBody: { flex: 1 },
  mediaSegmentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  mediaSegmentHeaderRtl: { flexDirection: 'row-reverse' },
  mediaSegmentTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  mediaSegmentTitle: { flex: 1, fontSize: 15, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  mediaSegmentDuration: { fontSize: 12, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  mediaSegmentObjective: { fontSize: 13, lineHeight: 20, fontFamily: 'Amiri_400Regular' },
  videoWrap: { marginBottom: 20, borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  videoHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10 },
  videoHeaderText: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold', letterSpacing: 0.3 },
  videoPlayer: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#111A30', borderRadius: 0, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  videoControlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 9 },
  videoControl: { width: 46, height: 42, borderRadius: 13, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  videoControlSmall: { fontSize: 9, fontWeight: '700' },
  speedLabel: { fontSize: 12, fontWeight: '700' },
  captionInfo: { borderWidth: 1, borderRadius: 13, marginHorizontal: 10, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 9 },
  captionInfoText: { fontSize: 12, lineHeight: 18 },
  skipVideoLink: { alignSelf: 'center', paddingVertical: 8 },
  hostedVideo: { width: '100%', height: Math.round((SW - 40) * 9 / 16), alignSelf: 'center' },
  posterFrame: { width: '100%', height: '100%', position: 'relative', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  posterFallback: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  posterGridX: { position: 'absolute', left: '15%', right: '15%', top: '55%', height: 1 },
  posterGridY: { position: 'absolute', top: '18%', bottom: '18%', left: '50%', width: 1 },
  posterGraph: { width: 72, height: 48, borderTopWidth: 3, borderRightWidth: 3, borderRadius: 36, transform: [{ rotate: '-30deg' }] },
  posterFormula: { position: 'absolute', top: '18%', fontSize: 18, fontFamily: 'IBM Plex Sans Arabic', fontWeight: '600' },
  posterCaption: { position: 'absolute', left: 16, right: 16, bottom: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  posterCaptionTitle: { flex: 1, color: '#F1EDE2', fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'left' },
  posterDuration: { color: '#F1EDE2', fontSize: 12, fontFamily: 'IBM Plex Sans Arabic', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(7,11,23,0.74)' },
  posterPlayButton: { position: 'absolute', width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', top: '50%', left: '50%', marginLeft: -29, marginTop: -29 },
  pauseOverlay: { position: 'absolute', top: 12, right: 12, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  youtubeRetry: { position: 'absolute', top: 12, right: 12, minHeight: 36, borderRadius: 18, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sampleBoardSummary: { marginBottom: 16 },
  videoFallback: { alignItems: 'center', paddingHorizontal: 16, paddingVertical: 20 },
  videoFallbackTitle: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold', textAlign: 'center', marginTop: 10 },
  videoFallbackSub: { fontSize: 13, lineHeight: 20, fontFamily: 'Amiri_400Regular', textAlign: 'center', marginTop: 8, maxWidth: 320 },
  videoFallbackActions: { flexDirection: 'row', gap: 10, marginTop: 16, width: '100%' },
  videoPrimaryBtn: { flex: 1, minWidth: 0 },
  videoPrimaryBtnGrad: { minHeight: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
  videoPrimaryBtnText: { fontSize: 14, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  videoSecondaryBtn: { flex: 1, minWidth: 0, borderRadius: 22, borderWidth: 1 },
  videoSecondaryBtnInner: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
  videoSecondaryBtnText: { fontSize: 14, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  formulaCard: { borderRadius: 14, borderWidth: 1, padding: 14 },
  formulaRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  formulaRowRtl: {},
  formulaNumWrap: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  formulaNum: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  formulaLabel: { fontSize: 12, fontFamily: 'Amiri_400Regular', marginBottom: 3 },
  formulaText: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold', lineHeight: 24 },

  // Lesson list
  lessonList: { gap: 8, marginBottom: 24 },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, borderWidth: 1, padding: 12 },
  lessonRowRtl: {},
  lessonNum: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  lessonNumText: { fontSize: 13, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  lessonRowTitle: { fontSize: 14, fontWeight: '600', fontFamily: 'Amiri_700Bold' },

  // Examples
  examplesWrap: { gap: 12, marginBottom: 24 },
  exampleCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  practiceCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  exHeader: { flexDirection: 'row', alignItems: 'flex-start', padding: 14, gap: 10 },
  exHeaderRtl: {},
  exNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  exNumText: { fontSize: 12, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  exQ: { flex: 1, fontSize: 14, fontWeight: '600', fontFamily: 'Amiri_700Bold', lineHeight: 22 },
  exRevealBtn: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 12 },
  exRevealRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  exRevealLabel: { color: MUTED, fontSize: 13, fontFamily: 'Amiri_400Regular' },
  exAnswerText: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold', letterSpacing: 0.3 },

  // Options
  optionsWrap: { paddingHorizontal: 14, paddingBottom: 14, gap: 8 },
  optionBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  optionBtnRtl: {},
  optionText: { fontSize: 14, fontFamily: 'Amiri_400Regular', flex: 1 },
  practiceExplainCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, marginTop: 4 },
  practiceExplainCardRtl: {},
  practiceExplainText: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: 'Amiri_400Regular' },

  // Score
  scorePill: { borderRadius: 14, borderWidth: 1, padding: 14, alignItems: 'center', marginBottom: 16 },
  scoreText: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold' },

  // Summary (Master tab)
  summaryCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 16 },
  summaryTitle: { fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold', marginBottom: 14 },
  summaryRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  summaryRowRtl: {},
  summaryDot: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  summaryFormula: { flex: 1, fontSize: 14, fontFamily: 'Amiri_400Regular', lineHeight: 22 },
  masteryCard: { borderRadius: 16, borderWidth: 2, padding: 20, marginBottom: 24, alignItems: 'center' },
  masteryTitle: { fontSize: 20, fontWeight: '700', fontFamily: 'Amiri_700Bold', textAlign: 'center', marginBottom: 8 },
  masterySub: { fontSize: 14, fontFamily: 'Amiri_400Regular', textAlign: 'center', lineHeight: 22 },
  practiceRequiredNote: { fontSize: 13, fontFamily: 'Amiri_400Regular', textAlign: 'center', lineHeight: 20, marginTop: 12 },

  // Practice CTA
  practiceBtn: { borderRadius: 28, overflow: 'hidden', marginTop: 4 },
  practiceBtnGrad: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 28 },
  practiceBtnText: { fontSize: 16, fontWeight: '700', fontFamily: 'Amiri_700Bold' },

  // Modal
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2,4,15,0.55)', justifyContent: 'flex-end', padding: 16, paddingBottom: 34 },
  modal: { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', padding: 16 },
  modalTitle: { color: WHITE, fontSize: 22, fontWeight: '700', textAlign: 'center', fontFamily: 'Amiri_700Bold', marginBottom: 16 },
  modalSubtitle: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: -8, marginBottom: 18 },
  modalActions: { flexDirection: 'row', gap: 10 },
  exitBtn: { flex: 1, height: 54, borderRadius: 27, backgroundColor: '#3B4262', alignItems: 'center', justifyContent: 'center' },
  exitText: { color: WHITE, fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  skipBtn: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  skipText: { color: WHITE, fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold' },

  // Completion overlay
  celebrateBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2,4,15,0.75)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  celebrateCard: { width: '100%', borderRadius: 28, borderWidth: 1, padding: 28, alignItems: 'center' },
  celebrateTitle: { fontSize: 24, fontWeight: '700', fontFamily: 'Amiri_700Bold', textAlign: 'center', marginBottom: 6 },
  celebrateSub: { fontSize: 15, fontFamily: 'Amiri_400Regular', textAlign: 'center', marginBottom: 20 },
  celebrateXpBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 10, marginBottom: 24 },
  celebrateXpText: { fontSize: 18, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  celebrateBtn: { width: '100%', borderRadius: 28, overflow: 'hidden', marginBottom: 4 },
  celebrateBtnGrad: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  celebrateBtnText: { fontSize: 17, fontWeight: '700', fontFamily: 'Amiri_700Bold' },
  celebrateDismiss: { fontSize: 14, fontFamily: 'Amiri_400Regular', textDecorationLine: 'underline' },
  rowRtl: {},
  textRtlFlow: { writingDirection: 'rtl' },
  textLtrFlow: { writingDirection: 'ltr' },
});
