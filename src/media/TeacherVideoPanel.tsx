import React, { useEffect, useMemo, useRef, useState } from 'react';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Image, Pressable, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';

type TeacherClipPoster = ImageSourcePropType | null;
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { captionIndexAt, splitCaption } from './captionChunks';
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
    <RecoverableBoundary name={`teacher-video-${props.clipId}`} fallback={<TeacherStill {...props} />}>
      <TeacherVideoPanelInner {...props} />
    </RecoverableBoundary>
  );
}

type LayoutProps = {
  /** Horizontal padding of the parent that the full-bleed video cancels out. */
  bleed?: number;
  /**
   * Top padding of the parent to cancel so the video starts at the very top of
   * the screen, under the status bar (BoldVoice style). 0 keeps it in flow.
   */
  topBleed?: number;
  /** The video starts at the top edge of the screen, behind the status bar. */
  underStatusBar?: boolean;
  /** Extra space above the Sound pill, for screens that overlay a top bar. */
  controlsTop?: number;
  compact?: boolean;
};

function usePanelLayout({ bleed = 20, topBleed = 0, underStatusBar = false, controlsTop = 0, compact = false }: LayoutProps) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const height = Math.round(Math.min(560, Math.max(compact ? 280 : 320, screenHeight * (compact ? 0.46 : 0.55))));
  const statusInset = underStatusBar || topBleed > 0 ? insets.top : 0;
  return {
    height,
    statusInset,
    pillTop: statusInset + 10 + controlsTop,
    frameStyle: { height, marginHorizontal: -bleed, marginTop: -topBleed },
  };
}

function TeacherStill(props: TeacherVideoPanelProps) {
  const { theme } = useAppTheme();
  const clip = TEACHER_CLIPS[props.clipId];
  const layout = usePanelLayout(props);
  const caption = splitCaption(props.isAr ? clip.captionAr : clip.captionEn)[0] ?? '';
  return (
    <View testID={`teacher-video-${props.clipId}`} style={[styles.frame, layout.frameStyle, { backgroundColor: theme.midnight[0] }]}>
      <Backdrop poster={clip.poster} />
      {clip.poster ? <Image source={clip.poster} resizeMode="contain" style={StyleSheet.absoluteFill} /> : null}
      <BottomFade color={theme.bg} />
      <View pointerEvents="none" style={styles.captionDock}>
        <View style={[styles.captionPill, { backgroundColor: 'rgba(8,11,22,0.62)' }]}>
          <TurnlyText numberOfLines={1} style={[styles.captionText, { color: '#FFFFFF' }]}>{caption}</TurnlyText>
        </View>
      </View>
    </View>
  );
}

function BottomFade({ color }: { color: string }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[withAlpha(color, 0), withAlpha(color, 0.35), withAlpha(color, 0.92)]}
      locations={[0, 0.55, 1]}
      style={styles.bottomFade}
    />
  );
}

function TeacherVideoPanelInner({
  clipId,
  isAr,
  compact = false,
  voice = false,
  coach = false,
  active = true,
  onEnded,
  bleed,
  topBleed,
  underStatusBar,
  controlsTop,
}: {
  clipId: TeacherClipId;
  isAr: boolean;
  compact?: boolean;
  /**
   * Home "coach" mode: plays the teacher once with sound the first time Home is
   * shown in a session, then rests on the poster (tap the video to replay).
   * Pauses while Home is not visible.
   */
  coach?: boolean;
  /** Whether the screen hosting the panel is focused; coach mode pauses otherwise. */
  active?: boolean;
  /** Onboarding mode: play once with the teacher's voice (subject to the session sound preference). */
  voice?: boolean;
  onEnded?: () => void;
} & LayoutProps) {
  const { theme } = useAppTheme();
  const layout = usePanelLayout({ bleed, topBleed, underStatusBar, controlsTop, compact });
  const clip = TEACHER_CLIPS[clipId];
  const speaks = voice || coach;
  const [sessionMuted, setSessionMuted] = useTeacherMuted();
  const [localMuted, setLocalMuted] = useState(true);
  const muted = speaks ? sessionMuted : localMuted;
  const setMuted = (value: boolean) => {
    if (speaks) setSessionMuted(value);
    else setLocalMuted(value);
  };
  const [ended, setEnded] = useState(coach && coachPlayedThisSession.has(clipId));
  const [videoFailed, setVideoFailed] = useState(false);
  const [frameWidth, setFrameWidth] = useState(0);
  // Captions follow the app language (switch language in Settings).
  const chunks = useMemo(() => splitCaption(isAr ? clip.captionAr : clip.captionEn), [clip, isAr]);
  const [chunkIndex, setChunkIndex] = useState(0);

  const player = useVideoPlayer(clip.source, instance => {
    instance.loop = !speaks;
    instance.muted = speaks ? sessionMuted : true;
    instance.audioMixingMode = speaks ? 'duckOthers' : 'mixWithOthers';
    instance.timeUpdateEventInterval = 0.2;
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

  // Captions advance with playback: each short line is shown for its share of the clip.
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    const next = captionIndexAt(chunks, currentTime, player.duration);
    setChunkIndex(current => (current === next ? current : next));
  });

  const replay = () => {
    setEnded(false);
    setChunkIndex(0);
    if (muted) setMuted(false);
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
    // Coach: speak once per session; later visits rest on the poster with tap-to-replay.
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

  // Until wider clips arrive, the 9:16 clips are shown whole (contain-fit) so
  // the teacher's face is not oversized. The sides show a soft, dimmed blur of
  // the same frame instead of black bars.
  // Web <video> needs an explicit size, so the frame is measured.
  const mediaStyle = frameWidth > 0
    ? { position: 'absolute' as const, top: 0, left: 0, width: frameWidth, height: layout.height }
    : StyleSheet.absoluteFillObject;

  const caption = chunks[Math.min(chunkIndex, chunks.length - 1)] ?? '';

  return (
    <View
      testID={`teacher-video-${clipId}`}
      onLayout={event => setFrameWidth(event.nativeEvent.layout.width)}
      style={[styles.frame, layout.frameStyle, { backgroundColor: theme.midnight[0] }]}
    >
      <Pressable
        testID="teacher-video-replay"
        accessibilityRole="button"
        accessibilityLabel={isAr ? 'إعادة تشغيل رسالة المعلم' : 'Replay teacher message'}
        onPress={replay}
        style={StyleSheet.absoluteFill}
      >
        <Backdrop poster={clip.poster} />
        {clip.poster ? <Image source={clip.poster} resizeMode="contain" style={mediaStyle} /> : null}
        {!videoFailed ? (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, videoFadeStyle]}>
            <VideoView
              testID="teacher-video-player"
              player={player}
              contentFit="contain"
              nativeControls={false}
              style={mediaStyle}
              onFirstFrameRender={showVideo}
            />
          </Animated.View>
        ) : null}
        {layout.statusInset > 0 ? (
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(0,0,0,0.38)', 'rgba(0,0,0,0)']}
            style={[styles.topShade, { height: layout.statusInset + 70 }]}
          />
        ) : null}
        <BottomFade color={theme.bg} />
      </Pressable>

      <Pressable
        testID="teacher-video-mute"
        accessibilityRole="button"
        accessibilityLabel={muted ? (isAr ? 'تشغيل الصوت' : 'Turn sound on') : (isAr ? 'إيقاف الصوت' : 'Turn sound off')}
        onPress={() => setMuted(!muted)}
        hitSlop={8}
        style={[styles.soundPill, { top: layout.pillTop }]}
      >
        <TurnlyText style={styles.soundText}>
          {isAr ? `الصوت: ${muted ? 'متوقف' : 'مفعّل'}` : `Sound: ${muted ? 'Off' : 'On'}`}
        </TurnlyText>
      </Pressable>

      <View pointerEvents="none" style={styles.captionDock}>
        <Animated.View
          key={ended ? 'replay' : `c-${chunkIndex}`}
          entering={FadeIn.duration(220)}
          exiting={FadeOut.duration(120)}
          style={styles.captionPill}
        >
          {speaks && ended ? (
            <>
              <Ionicons name="refresh" size={14} color="#FFFFFF" />
              <TurnlyText numberOfLines={1} style={styles.captionText}>
                {isAr ? 'اضغط على الفيديو للإعادة' : 'Tap the video to replay'}
              </TurnlyText>
            </>
          ) : (
            <TurnlyText testID="teacher-video-caption" numberOfLines={1} style={styles.captionText}>{caption}</TurnlyText>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

/** Blurred, dimmed copy of the teacher frame that fills the sides of a contain-fit clip. */
function Backdrop({ poster }: { poster?: TeacherClipPoster }) {
  if (!poster) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={poster} resizeMode="cover" blurRadius={28} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,11,23,0.55)' }]} />
    </View>
  );
}

/** Coach clips speak once per app session; afterwards they wait for a replay tap. */
const coachPlayedThisSession = new Set<TeacherClipId>();

const styles = StyleSheet.create({
  frame: {
    position: 'relative',
    overflow: 'hidden',
    // Media keeps physical left/right regardless of the app's writing direction.
    direction: 'ltr',
    marginBottom: 8,
  },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%' },
  soundPill: {
    position: 'absolute',
    right: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(8,11,22,0.55)',
  },
  soundText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  captionDock: { position: 'absolute', left: 16, right: 16, bottom: 14, alignItems: 'center' },
  captionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(8,11,22,0.62)',
  },
  captionText: { color: '#FFFFFF', fontSize: 15, lineHeight: 21, fontWeight: '500', textAlign: 'center', flexShrink: 1 },
});
