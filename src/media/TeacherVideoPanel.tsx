import React, { useEffect, useRef, useState } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { TurnlyText } from '../components/TurnlyText';
import { useAppTheme } from '../theme/ThemeContext';
import { withAlpha } from '../theme/colorUtils';
import {
  TEACHER_CLIPS,
  hasTeacherClip,
  type TeacherClipId,
} from './teacherMediaConfig';
import { useTeacherMuted } from './teacherSound';
import { safePlayer } from './safePlayer';
import RecoverableBoundary from '../components/RecoverableBoundary';

type TeacherVideoPanelProps = React.ComponentProps<typeof TeacherVideoPanelInner>;

/**
 * A teacher video must never stop a student. If the player fails while
 * rendering, the panel falls back to the teacher's still frame and caption.
 */
export default function TeacherVideoPanel(props: TeacherVideoPanelProps) {
  // Empty slot (clip not recorded yet): show nothing rather than a placeholder.
  if (!hasTeacherClip(props.clipId)) return null;
  return (
    <RecoverableBoundary name={`teacher-video-${props.clipId}`} fallback={<TeacherStill clipId={props.clipId} isAr={props.isAr} />}>
      <TeacherVideoPanelInner {...props} />
    </RecoverableBoundary>
  );
}

function TeacherStill({ clipId, isAr }: { clipId: TeacherClipId; isAr: boolean }) {
  const { theme } = useAppTheme();
  const clip = TEACHER_CLIPS[clipId];
  return (
    <View testID={`teacher-video-${clipId}`} style={[styles.frame, { height: 260, backgroundColor: theme.midnight[0], borderColor: withAlpha(theme.accent, 0.3) }]}>
      {clip.poster ? <Image source={clip.poster} resizeMode="cover" style={StyleSheet.absoluteFill} /> : null}
      <View style={[styles.captionBar, { backgroundColor: withAlpha(theme.bg, 0.86), borderColor: withAlpha(theme.accent, 0.25) }]}>
        <TurnlyText style={[styles.captionText, { color: theme.text, alignSelf: 'stretch' }, isAr ? styles.textRtl : styles.textLtr]}>
          {isAr ? clip.captionAr : clip.captionEn}
        </TurnlyText>
      </View>
    </View>
  );
}

function TeacherVideoPanelInner({
  clipId,
  isAr,
  compact = false,
  voice = false,
  coach = false,
  active = true,
  greeting,
  onEnded,
}: {
  clipId: TeacherClipId;
  isAr: boolean;
  compact?: boolean;
  /**
   * Home "coach" mode (BoldVoice style): a large card that plays the teacher once
   * with sound and captions the first time Home is shown in a session, then
   * rests on the poster with a replay button. Pauses while Home is not visible.
   */
  coach?: boolean;
  /** Whether the screen hosting the panel is focused; coach mode pauses otherwise. */
  active?: boolean;
  /** Optional headline shown above the caption in coach mode. */
  greeting?: string;
  /** Onboarding mode: play once with the teacher's voice (subject to the session mute preference). */
  voice?: boolean;
  onEnded?: () => void;
}) {
  const { theme } = useAppTheme();
  const { height: screenHeight } = useWindowDimensions();
  const clip = TEACHER_CLIPS[clipId];
  const speaks = voice || coach;
  const [sessionMuted, setSessionMuted] = useTeacherMuted();
  const [localMuted, setLocalMuted] = useState(true);
  const muted = speaks ? sessionMuted : localMuted;
  const setMuted = (update: (value: boolean) => boolean) => {
    if (speaks) setSessionMuted(update(sessionMuted));
    else setLocalMuted(update);
  };
  const [ended, setEnded] = useState(coach && coachPlayedThisSession.has(clipId));
  const [videoFailed, setVideoFailed] = useState(false);
  const [frameWidth, setFrameWidth] = useState(0);
  // Captions default to the app language; students can flip to the other language.
  const [captionArabic, setCaptionArabic] = useState(isAr);
  useEffect(() => { setCaptionArabic(isAr); }, [isAr]);
  const player = useVideoPlayer(clip.source, instance => {
    instance.loop = !speaks;
    instance.muted = speaks ? sessionMuted : true;
    instance.audioMixingMode = speaks ? 'duckOthers' : 'mixWithOthers';
  });

  // The video fades up over its poster once the first frame is ready, so it
  // never pops in or flashes black.
  const videoOpacity = useSharedValue(0);
  const videoFadeStyle = useAnimatedStyle(() => ({ opacity: videoOpacity.value }));
  const showVideo = () => {
    videoOpacity.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
  };

  useEventListener(player, 'playToEnd', () => {
    if (!speaks) return;
    if (coach) coachPlayedThisSession.add(clipId);
    setEnded(true);
    onEnded?.();
  });

  const replay = () => {
    setEnded(false);
    if (muted) setMuted(() => false);
    safePlayer(() => {
      player.currentTime = 0;
      player.play();
    });
  };

  useEventListener(player, 'statusChange', ({ status }) => {
    setVideoFailed(status === 'error');
    if (status === 'readyToPlay') showVideo();
  });

  useEffect(() => {
    safePlayer(() => { player.muted = muted; });
  }, [muted, player]);

  const startedRef = useRef(false);
  useEffect(() => {
    if (!coach) {
      safePlayer(() => player.play());
      return () => safePlayer(() => player.pause());
    }
    if (!active) {
      safePlayer(() => player.pause());
      return undefined;
    }
    // Coach: speak once per session; later visits rest on the poster with replay.
    if (!coachPlayedThisSession.has(clipId)) {
      if (startedRef.current) safePlayer(() => player.play());
      else {
        startedRef.current = true;
        safePlayer(() => {
          player.currentTime = 0;
          player.play();
        });
      }
    }
    return () => safePlayer(() => player.pause());
  }, [active, clipId, coach, player]);

  const panelHeight = coach
    ? Math.min(520, Math.max(340, screenHeight * 0.52))
    : compact
      ? Math.min(300, Math.max(230, screenHeight * 0.32))
      : Math.min(350, Math.max(235, screenHeight * 0.42));
  // Clips are vertical (9:16) face close-ups. Size the clip so the whole head,
  // from hair to chin, sits above the caption bar; when that makes the clip
  // narrower than the card, a blurred copy of the poster fills the sides.
  const captionReserve = coach ? 118 : 62;
  const coverHeight = frameWidth * (16 / 9);
  const fitHeight = (panelHeight - captionReserve) / FACE_SPAN;
  const mediaHeight = frameWidth > 0 ? Math.max(panelHeight, Math.min(coverHeight, fitHeight)) : 0;
  const mediaWidth = mediaHeight * (9 / 16);
  const letterboxed = frameWidth > 0 && mediaWidth < frameWidth - 1;
  const mediaStyle = mediaHeight > 0
    ? {
      position: 'absolute' as const,
      top: -Math.min(mediaHeight - panelHeight, mediaHeight * HEAD_TOP),
      left: letterboxed ? (frameWidth - mediaWidth) / 2 : 0,
      width: letterboxed ? mediaWidth : frameWidth,
      height: mediaHeight,
    }
    : StyleSheet.absoluteFillObject;
  return (
    <View
      testID={`teacher-video-${clipId}`}
      onLayout={event => setFrameWidth(event.nativeEvent.layout.width)}
      style={[
        styles.frame,
        {
          height: panelHeight,
          backgroundColor: theme.midnight[0],
          borderColor: withAlpha(theme.accent, 0.3),
        },
      ]}
    >
      {clip.poster && letterboxed ? (
        <>
          <Image source={clip.poster} resizeMode="cover" blurRadius={28} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(theme.midnight[0], 0.45) }]} />
        </>
      ) : null}
      {clip.poster ? (
        <Image
          source={clip.poster}
          resizeMode="cover"
          style={mediaStyle}
        />
      ) : null}
      {!videoFailed ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, videoFadeStyle]}>
          <VideoView
            testID="teacher-video-player"
            player={player}
            contentFit="cover"
            nativeControls={false}
            style={mediaStyle}
            onFirstFrameRender={showVideo}
          />
        </Animated.View>
      ) : null}
      <View pointerEvents="none" style={styles.imageScrim} />
      {coach ? (
        <LinearGradient
          pointerEvents="none"
          colors={[withAlpha(theme.bg, 0), withAlpha(theme.bg, 0.55), withAlpha(theme.bg, 0.85)]}
          locations={[0, 0.55, 1]}
          style={styles.coachShade}
        />
      ) : null}
      {coach && ended ? (
        <Pressable
          testID="teacher-video-replay-center"
          accessibilityRole="button"
          accessibilityLabel={isAr ? 'تشغيل رسالة المعلم' : 'Play teacher message'}
          onPress={replay}
          style={[styles.bigPlay, { backgroundColor: withAlpha(theme.gold, 0.92), shadowColor: theme.gold }]}
        >
          <Ionicons name="play" size={30} color={theme.onPrimary} style={{ marginLeft: 4 }} />
        </Pressable>
      ) : null}

      <View style={[styles.topControls, isAr && styles.rowRtl]}>
        <View style={[styles.placeholderBadge, { backgroundColor: withAlpha(theme.bg, 0.76), borderColor: withAlpha(theme.accent, 0.42) }]}>
          <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
          <TurnlyText style={[styles.badgeText, { color: theme.text }]}>
            {isAr ? clip.labelAr : clip.labelEn}
          </TurnlyText>
        </View>
        <View style={[styles.controlGroup, isAr && styles.rowRtl]}>
        <Pressable
          testID="teacher-video-captions"
          accessibilityRole="button"
          accessibilityLabel={captionArabic
            ? (isAr ? 'عرض الترجمة الإنجليزية' : 'Show English subtitles')
            : (isAr ? 'عرض الترجمة العربية' : 'Show Arabic captions')}
          onPress={() => setCaptionArabic(value => !value)}
          style={[styles.iconButton, { backgroundColor: withAlpha(theme.bg, 0.72), borderColor: withAlpha(theme.text, 0.2) }]}
        >
          <TurnlyText style={[styles.captionToggleText, { color: theme.text }]}>{captionArabic ? 'EN' : 'ع'}</TurnlyText>
        </Pressable>
        <Pressable
          testID="teacher-video-mute"
          accessibilityRole="button"
          accessibilityLabel={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute coach video') : (isAr ? 'كتم الصوت' : 'Mute coach video')}
          onPress={() => setMuted(value => !value)}
          style={[styles.iconButton, { backgroundColor: withAlpha(theme.bg, 0.72), borderColor: withAlpha(theme.text, 0.2) }]}
        >
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={17} color={theme.text} />
        </Pressable>
        {speaks && ended ? (
          <Pressable
            testID="teacher-video-replay"
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'إعادة تشغيل رسالة المعلم' : 'Replay teacher message'}
            onPress={replay}
            style={[styles.iconButton, { backgroundColor: withAlpha(theme.bg, 0.72), borderColor: withAlpha(theme.text, 0.2) }]}
          >
            <Ionicons name="refresh" size={17} color={theme.text} />
          </Pressable>
        ) : null}
        </View>
      </View>

      <View style={[styles.captionBar, coach && styles.captionBarCoach, { backgroundColor: withAlpha(theme.bg, 0.86), borderColor: withAlpha(theme.accent, 0.25) }]}>
        {coach && greeting ? (
          <TurnlyText style={[styles.coachGreeting, { color: theme.text }, isAr ? styles.textRtl : styles.textLtr]}>{greeting}</TurnlyText>
        ) : null}
        <View style={[styles.captionRow, isAr && styles.rowRtl]}>
          <Ionicons name="chatbubble-ellipses-outline" size={16} color={theme.goldLight} />
          <TurnlyText style={[styles.captionText, coach && styles.captionTextCoach, { color: theme.text }, captionArabic ? styles.textRtl : styles.textLtr]}>
            {captionArabic ? clip.captionAr : clip.captionEn}
          </TurnlyText>
        </View>
      </View>
    </View>
  );
}

/** Just above the top of the teacher's hair in the cropped clips (fraction of frame height). */
const HEAD_TOP = 0.05;
/** Share of the frame height from HEAD_TOP to just below the chin. */
const FACE_SPAN = 0.62;

/** Coach clips speak once per app session; afterwards they wait for a replay tap. */
const coachPlayedThisSession = new Set<TeacherClipId>();

const styles = StyleSheet.create({
  coachShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '48%' },
  bigPlay: {
    position: 'absolute',
    alignSelf: 'center',
    top: '38%',
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  captionBarCoach: { left: 12, right: 12, bottom: 12, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14, gap: 6 },
  captionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  coachGreeting: { fontSize: 18, lineHeight: 26, fontWeight: '700', alignSelf: 'stretch' },
  captionTextCoach: { fontSize: 15, lineHeight: 22 },
  controlGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  captionToggleText: { fontSize: 13, fontWeight: '700' },
  textLtr: { textAlign: 'left', writingDirection: 'ltr' },
  frame: {
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 12,
  },
  imageScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5,9,20,0.12)',
  },
  topControls: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowRtl: { flexDirection: 'row-reverse' },
  placeholderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionBar: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 8,
  },
  captionText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  textRtl: { textAlign: 'right' },
});
