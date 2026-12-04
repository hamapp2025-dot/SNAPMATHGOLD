import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TurnlyText as Text } from '../../components/TurnlyText';
import LessonVideoStage from '../../media/LessonVideoStage';
import { safePlayer } from '../../media/safePlayer';
import { formatClock } from './KhanUI';

const GOLD = '#EFBC45';
const RATES = [1, 1.5, 2] as const;

export type KhanVideoHandle = { seekTo: (relativeSec: number) => void };

type Props = {
  source: VideoSource;
  startSec: number;
  endSec: number;
  initialSec: number;
  isAr: boolean;
  /** Source video id, used for framing and the app-drawn captions. */
  mediaId?: string;
  /** True until owner-recorded narration exists. */
  silent?: boolean;
  /** Relative position and newly watched seconds, sent about every 10 s and on pause/end. */
  onProgress: (positionSec: number, watchedDeltaSec: number) => void;
  onTime?: (positionSec: number) => void;
  onEnded: () => void;
};

/**
 * Full-width lesson player: ±10 s, play/pause, scrubber, 1×/1.5×/2×,
 * picture-in-picture and fullscreen. Plays only its part of the source video.
 */
const KhanVideoPlayer = forwardRef<KhanVideoHandle, Props>(function KhanVideoPlayer(
  { source, startSec, endSec, initialSec, isAr, mediaId, silent = false, onProgress, onTime, onEnded }, ref,
) {
  const player = useVideoPlayer(source, p => { p.loop = false; p.timeUpdateEventInterval = 0.25; });
  const viewRef = useRef<VideoView>(null);
  const length = Math.max(1, endSec - startSec);
  const [position, setPosition] = useState(Math.min(initialSec, length - 1));
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rate, setRate] = useState<(typeof RATES)[number]>(1);
  const [controls, setControls] = useState(true);
  const [scrubbing, setScrubbing] = useState<number | null>(null);
  const [barWidth, setBarWidth] = useState(1);
  // Covered until playback moves forward from the first seek, so a part that
  // starts mid-video never shows time 0 or a frozen frame first.
  const [frameReady, setFrameReady] = useState(false);
  const firstInRange = useRef<number | null>(null);
  const { height: windowHeight } = useWindowDimensions();
  const seeded = useRef(false);
  const lastTime = useRef<number | null>(null);
  const pending = useRef(0);
  const lastFlush = useRef(Date.now());
  const ended = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const flush = useCallback((relative: number) => {
    const delta = pending.current;
    pending.current = 0;
    lastFlush.current = Date.now();
    onProgressRef.current(relative, delta);
  }, []);

  const seekTo = useCallback((relative: number) => {
    const clamped = Math.max(0, Math.min(relative, length - 0.3));
    lastTime.current = null;
    ended.current = false;
    safePlayer(() => { player.currentTime = startSec + clamped; });
    setPosition(clamped);
  }, [length, player, startSec]);
  useImperativeHandle(ref, () => ({ seekTo }), [seekTo]);

  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') { setFailed(true); return; }
    if (status !== 'readyToPlay') return;
    setReady(true);
    if (!seeded.current) {
      seeded.current = true;
      safePlayer(() => { player.currentTime = startSec + Math.min(initialSec, length - 1); });
      safePlayer(() => player.play());
    }
  });
  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    setPlaying(isPlaying);
    if (!isPlaying) flush(Math.max(0, player.currentTime - startSec));
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (!seeded.current) return;
    const relative = currentTime - startSec;
    if (!frameReady && relative >= -0.3) {
      if (firstInRange.current === null) firstInRange.current = currentTime;
      else if (currentTime > firstInRange.current + 0.1) setFrameReady(true);
    }
    if (relative < -0.5) { safePlayer(() => { player.currentTime = startSec; }); return; }
    if (lastTime.current !== null) {
      const step = currentTime - lastTime.current;
      if (step > 0 && step < 2) pending.current += step / Math.max(1, player.playbackRate || 1);
    }
    lastTime.current = currentTime;
    if (relative >= length - 0.15) {
      safePlayer(() => player.pause());
      if (!ended.current) {
        ended.current = true;
        setPosition(length);
        flush(length);
        onEnded();
      }
      return;
    }
    setPosition(Math.max(0, relative));
    onTime?.(Math.max(0, relative));
    if (Date.now() - lastFlush.current > 10000) flush(relative);
  });
  useEventListener(player, 'playToEnd', () => {
    if (ended.current) return;
    ended.current = true;
    flush(length);
    onEnded();
  });

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (pending.current > 0) onProgressRef.current(Math.max(0, position), pending.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showControls = useCallback(() => {
    setControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), 3500);
  }, []);

  const toggle = () => {
    showControls();
    if (playing) { safePlayer(() => player.pause()); return; }
    if (ended.current || position >= length - 0.3) seekTo(0);
    safePlayer(() => player.play());
  };
  const skip = (delta: number) => { showControls(); seekTo(position + delta); };
  const cycleRate = () => {
    showControls();
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(next);
    safePlayer(() => { player.playbackRate = next; });
  };
  const pip = () => { void viewRef.current?.startPictureInPicture().catch(() => {}); };
  const fullscreen = () => { void viewRef.current?.enterFullscreen().catch(() => {}); };

  const ratioAt = (x: number) => Math.max(0, Math.min(1, x / barWidth));
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: event => setScrubbing(event.nativeEvent.locationX),
    onPanResponderMove: event => setScrubbing(event.nativeEvent.locationX),
    onPanResponderRelease: event => { scrubEnd.current(event.nativeEvent.locationX); },
    onPanResponderTerminate: () => setScrubbing(null),
  })).current;
  const scrubEnd = useRef((x: number) => {});
  scrubEnd.current = (x: number) => { setScrubbing(null); seekTo(ratioAt(x) * length); showControls(); };

  const shown = scrubbing !== null ? ratioAt(scrubbing) * length : position;
  const progress = Math.max(0, Math.min(1, shown / length));

  return (
    <View style={[s.frame, { maxHeight: Math.round(windowHeight * 0.74) }]} testID="khan-video">
      <LessonVideoStage
        mediaId={mediaId}
        positionSec={startSec + position}
        isAr={isAr}
        silent={silent}
        covered={!frameReady && !failed}
        captionBottom={controls ? 74 : 14}
        noteTop={12}
        reservedTop={44}>
        <VideoView
          ref={viewRef}
          player={player}
          style={s.video}
          contentFit="contain"
          nativeControls={false}
          allowsPictureInPicture
          allowsFullscreen
        />
      </LessonVideoStage>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => (controls ? setControls(false) : showControls())} accessibilityLabel={isAr ? 'إظهار عناصر التحكم' : 'Show controls'} />
      {(!ready || !frameReady) && !failed ? <ActivityIndicator style={s.spinner} color={GOLD} /> : null}
      {failed ? (
        <View style={s.failed}><Text style={s.failedText}>{isAr ? 'ما قدرنا نشغّل الفيديو.' : 'This video couldn’t play.'}</Text></View>
      ) : null}
      {controls && !failed ? (
        <View style={[s.overlay, { direction: 'ltr' }]} pointerEvents="box-none">
          <View style={s.centerRow} pointerEvents="box-none">
            <Pressable testID="video-back10" onPress={() => skip(-10)} style={s.skip} accessibilityLabel={isAr ? 'رجوع 10 ثواني' : 'Back 10 seconds'}>
              <Ionicons name="play-back" size={22} color="#fff" /><Text style={s.skipText}>10</Text>
            </Pressable>
            <Pressable testID="video-toggle" onPress={toggle} style={s.play} accessibilityLabel={playing ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}>
              <Ionicons name={playing ? 'pause' : 'play'} size={34} color="#0B1020" style={!playing && { marginLeft: 4 }} />
            </Pressable>
            <Pressable testID="video-fwd10" onPress={() => skip(10)} style={s.skip} accessibilityLabel={isAr ? 'تقديم 10 ثواني' : 'Forward 10 seconds'}>
              <Text style={s.skipText}>10</Text><Ionicons name="play-forward" size={22} color="#fff" />
            </Pressable>
          </View>
          <View style={s.bottom}>
            <View style={s.bottomRow}>
              <Text style={[s.time, { writingDirection: 'ltr' }]}>{`\u2066${formatClock(shown)} / ${formatClock(length)}\u2069`}</Text>
              <View style={{ flex: 1 }} />
              <Pressable testID="video-rate" onPress={cycleRate} style={s.chip} accessibilityLabel={isAr ? 'سرعة التشغيل' : 'Playback speed'}>
                <Text style={s.chipText}>{rate}×</Text>
              </Pressable>
              {Platform.OS !== 'android' ? (
                <Pressable testID="video-pip" onPress={pip} style={s.icon} accessibilityLabel={isAr ? 'صورة داخل صورة' : 'Picture in picture'}>
                  <Ionicons name="albums-outline" size={20} color="#fff" />
                </Pressable>
              ) : null}
              <Pressable testID="video-fullscreen" onPress={fullscreen} style={s.icon} accessibilityLabel={isAr ? 'ملء الشاشة' : 'Fullscreen'}>
                <Ionicons name="expand" size={20} color="#fff" />
              </Pressable>
            </View>
            <View testID="video-scrubber" style={s.scrubArea} onLayout={event => setBarWidth(event.nativeEvent.layout.width || 1)} {...pan.panHandlers}>
              <View style={s.scrubTrack} pointerEvents="none">
                <View style={[s.scrubFill, { width: `${progress * 100}%` }]} />
              </View>
              <View pointerEvents="none" style={[s.thumb, { left: `${progress * 100}%` }]} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
});

export default KhanVideoPlayer;

const s = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 9 / 16, backgroundColor: '#000', overflow: 'hidden' },
  // Web <video> keeps its intrinsic size unless width and height are explicit.
  video: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  spinner: { position: 'absolute', top: '45%', alignSelf: 'center' },
  failed: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 24 },
  failedText: { color: '#fff', fontSize: 15, textAlign: 'center' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.28)', justifyContent: 'flex-end' },
  centerRow: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36 },
  skip: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 10, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.35)' },
  skipText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  play: { width: 66, height: 66, borderRadius: 33, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  bottom: { paddingHorizontal: 12, paddingBottom: 6 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  time: { color: '#fff', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' },
  chipText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  icon: { padding: 8 },
  scrubArea: { height: 28, justifyContent: 'center' },
  scrubTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  scrubFill: { height: 4, backgroundColor: GOLD },
  thumb: { position: 'absolute', width: 14, height: 14, borderRadius: 7, marginLeft: -7, backgroundColor: GOLD },
});
