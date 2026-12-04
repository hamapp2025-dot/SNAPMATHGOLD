import React, { useEffect, useMemo, useRef, useState } from 'react';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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
import { holdLaunch, useLaunchDone } from '../onboarding/launchGate';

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
  /** Small rounded card inside the page padding (Home after onboarding). */
  card?: boolean;
};

function usePanelLayout({ bleed = 20, topBleed = 0, underStatusBar = false, controlsTop = 0, compact = false, card = false }: LayoutProps) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (card) {
    return {
      height: 190,
      statusInset: 0,
      pillTop: 10,
      frameStyle: { height: 190, borderRadius: 22 },
    };
  }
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
      {clip.poster ? <Image source={clip.poster} resizeMode="cover" style={StyleSheet.absoluteFill} /> : null}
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
  card,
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
  const layout = usePanelLayout({ bleed, topBleed, underStatusBar, controlsTop, compact, card });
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
  // Mounted behind the cold-start launch overlay: keep the overlay up until the
  // first frame is ready (preload), and only start once the overlay dissolves.
  const launchDone = useLaunchDone();
  const releaseLaunchRef = useRef<(() => void) | null>(null);
  if (!launchDone && releaseLaunchRef.current === null) releaseLaunchRef.current = holdLaunch();
  const releaseLaunch = () => releaseLaunchRef.current?.();
  useEffect(() => {
    // Never let a slow or failing video hold the launch for long.
    const cap = setTimeout(releaseLaunch, 3500);
    return () => {
      clearTimeout(cap);
      releaseLaunch();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    releaseLaunch();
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
    if (status === 'error') releaseLaunch();
    if (status === 'readyToPlay') showVideo();
  });

  useEffect(() => {
    safePlayer(() => { player.muted = muted; });
  }, [muted, player]);

  const startedRef = useRef(false);
  useEffect(() => {
    if (!launchDone) return undefined;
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
  }, [active, clipId, coach, player, launchDone]);

  // Medium-shot 9:16 clips fill the full width (cover, BoldVoice style). The
  // frame is shifted so the teacher's face sits in the upper third of the
  // visible area (below the status bar). Web <video> needs an explicit size.
  const mediaHeight = frameWidth > 0 ? Math.max(layout.height, frameWidth * (16 / 9)) : 0;
  const mediaWidth = mediaHeight > 0 ? Math.max(frameWidth, mediaHeight * (9 / 16)) : 0;
  const faceTarget = layout.statusInset + (layout.height - layout.statusInset) / 3;
  const mediaTop = Math.min(0, Math.max(layout.height - mediaHeight, faceTarget - mediaHeight * FACE_CENTER));
  const mediaStyle = mediaHeight > 0
    ? { position: 'absolute' as const, top: mediaTop, left: (frameWidth - mediaWidth) / 2, width: mediaWidth, height: mediaHeight }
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
        {clip.poster ? <Image source={clip.poster} resizeMode="cover" style={mediaStyle} /> : null}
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
        <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={15} color="#FFFFFF" />
        <TurnlyText style={styles.soundText}>
          {isAr ? (muted ? 'الصوت مغلق' : 'الصوت يعمل') : `Sound: ${muted ? 'Off' : 'On'}`}
        </TurnlyText>
      </Pressable>

      <View pointerEvents="none" style={styles.captionDock}>
        <Animated.View
          key={ended ? 'replay' : `c-${chunkIndex}`}
          // One line at a time: the old line is removed instantly (no exit
          // animation), so a caption and the replay chip can never stack.
          entering={FadeIn.duration(220)}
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

/** Vertical centre of the teacher's face in the medium-shot 9:16 clips (fraction of frame height). */
const FACE_CENTER = 0.28;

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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
