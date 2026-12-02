import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import React, { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  applyLessonPlaybackSignal,
  createLessonPlaybackTracker,
} from './lessonPlaybackState';
import { clipBoundaryAction } from './lessonClipBounds';
import { safePlayer } from './safePlayer';

type LessonVideoPlayerProps = {
  testID: string;
  source: VideoSource;
  style: StyleProp<ViewStyle>;
  shouldPlay: boolean;
  initialPositionSec: number;
  onPlayingChange: (isPlaying: boolean) => void;
  onPlaybackEnd: () => void;
  onPlaybackError: () => void;
  endPositionSec?: number;
  onProgress?: (currentTime: number) => void;
  nativeControls?: boolean;
  onControlsReady?: (controls: LessonVideoControls | null) => void;
};

export type LessonVideoControls = {
  seekBySeconds: (delta: number) => void;
  setPlaybackRate: (rate: number) => void;
};

export default function LessonVideoPlayer({
  testID,
  source,
  style,
  shouldPlay,
  initialPositionSec,
  onPlayingChange,
  onPlaybackEnd,
  onPlaybackError,
  endPositionSec,
  onProgress,
  nativeControls = true,
  onControlsReady,
}: LessonVideoPlayerProps) {
  const player = useVideoPlayer(source, (videoPlayer) => {
    videoPlayer.loop = false;
    videoPlayer.timeUpdateEventInterval = 0.25;
  });
  const requestedPlayingRef = useRef(shouldPlay);
  const initialSeekAppliedRef = useRef(false);
  const playbackTrackerRef = useRef(
    createLessonPlaybackTracker(initialPositionSec),
  );
  const playheadProgressReportedRef = useRef(false);
  const clipEndedRef = useRef(false);

  requestedPlayingRef.current = shouldPlay;

  useEffect(() => {
    onControlsReady?.({
      seekBySeconds: (delta) => {
        const duration = player.duration > 0 ? player.duration : Number.POSITIVE_INFINITY;
        // Seeking stays inside the active clip so a snap never skips into the next one.
        const end = endPositionSec !== undefined ? Math.min(duration, endPositionSec - 0.2) : duration;
        player.currentTime = Math.max(initialPositionSec, Math.min(player.currentTime + delta, end));
      },
      setPlaybackRate: (rate) => {
        player.playbackRate = rate;
      },
    });
    return () => onControlsReady?.(null);
  }, [endPositionSec, initialPositionSec, onControlsReady, player]);

  useEffect(() => {
    initialSeekAppliedRef.current = false;
    clipEndedRef.current = false;
    playbackTrackerRef.current = createLessonPlaybackTracker(initialPositionSec);
    playheadProgressReportedRef.current = false;
  }, [source, initialPositionSec, endPositionSec]);

  useEffect(() => {
    if (!shouldPlay) {
      safePlayer(() => player.pause());
      return;
    }
    if (clipBoundaryAction(initialPositionSec, initialPositionSec, endPositionSec) === 'invalid') {
      onPlaybackError();
      return;
    }
    if (clipEndedRef.current) {
      player.currentTime = initialPositionSec;
      clipEndedRef.current = false;
    }

    if (!initialSeekAppliedRef.current) {
      if (initialPositionSec > 0 && player.status !== 'readyToPlay') return;
      // Moving back to the first snap of a loaded video must also rewind to 0.
      if (initialPositionSec > 0 || player.currentTime > 0.5) player.currentTime = initialPositionSec;
      initialSeekAppliedRef.current = true;
    }

    safePlayer(() => player.play());
  }, [endPositionSec, initialPositionSec, player, shouldPlay]);

  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') {
      onPlaybackError();
      return;
    }

    if (status !== 'readyToPlay') return;
    if (endPositionSec !== undefined && (clipBoundaryAction(initialPositionSec, initialPositionSec, endPositionSec) === 'invalid'
      || (player.duration > 0 && endPositionSec > player.duration + 0.75))) {
      safePlayer(() => player.pause());
      onPlaybackError();
      return;
    }

    if (!initialSeekAppliedRef.current) {
      if (initialPositionSec > 0 || player.currentTime > 0.5) player.currentTime = initialPositionSec;
      initialSeekAppliedRef.current = true;
    }

    if (requestedPlayingRef.current) safePlayer(() => player.play());
  });

  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    const previous = playbackTrackerRef.current;
    const next = applyLessonPlaybackSignal(previous, {
      type: 'playingChange',
      isPlaying,
    });
    if (next === previous) return;

    playbackTrackerRef.current = next;
    onPlayingChange(next.isPlaying);
  });

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (initialSeekAppliedRef.current && player.status === 'readyToPlay') {
      const boundary = clipBoundaryAction(currentTime, initialPositionSec, endPositionSec);
      if (boundary === 'invalid') { safePlayer(() => player.pause()); onPlaybackError(); return; }
      if (boundary === 'rewind') { player.currentTime = initialPositionSec; return; }
      if (boundary === 'complete') {
        safePlayer(() => player.pause());
        if (!clipEndedRef.current) {
          clipEndedRef.current = true;
          onPlayingChange(false);
          onProgress?.(endPositionSec!);
          onPlaybackEnd();
        }
        return;
      }
    }
    onProgress?.(currentTime);
    const previous = playbackTrackerRef.current;
    const next = applyLessonPlaybackSignal(previous, {
      type: 'timeUpdate',
      currentTime,
    });
    playbackTrackerRef.current = next;
    if (next.hasAdvanced && !playheadProgressReportedRef.current) {
      playheadProgressReportedRef.current = true;
    }
  });

  useEventListener(player, 'playToEnd', () => {
    if (endPositionSec !== undefined) {
      if (player.currentTime < endPositionSec - 0.75) { onPlaybackError(); return; }
      if (clipEndedRef.current) return;
      clipEndedRef.current = true;
    }
    onPlaybackEnd();
  });

  return (
    <VideoView
      testID={testID}
      player={player}
      style={style}
      contentFit="contain"
      nativeControls={nativeControls}
    />
  );
}
