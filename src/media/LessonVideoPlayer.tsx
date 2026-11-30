import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import React, { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  applyLessonPlaybackSignal,
  createLessonPlaybackTracker,
} from './lessonPlaybackState';

type LessonVideoPlayerProps = {
  testID: string;
  source: VideoSource;
  style: StyleProp<ViewStyle>;
  shouldPlay: boolean;
  initialPositionSec: number;
  onPlayingChange: (isPlaying: boolean) => void;
  onPlaybackEnd: () => void;
  onPlaybackError: () => void;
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

  requestedPlayingRef.current = shouldPlay;

  useEffect(() => {
    if (!shouldPlay) {
      player.pause();
      return;
    }

    if (initialPositionSec > 0 && !initialSeekAppliedRef.current) {
      if (player.status !== 'readyToPlay') return;
      player.currentTime = initialPositionSec;
      initialSeekAppliedRef.current = true;
    } else if (initialPositionSec === 0) {
      initialSeekAppliedRef.current = true;
    }

    player.play();
  }, [initialPositionSec, player, shouldPlay]);

  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') {
      onPlaybackError();
      return;
    }

    if (status !== 'readyToPlay') return;

    if (initialPositionSec > 0 && !initialSeekAppliedRef.current) {
      player.currentTime = initialPositionSec;
      initialSeekAppliedRef.current = true;
    } else if (initialPositionSec === 0) {
      initialSeekAppliedRef.current = true;
    }

    if (requestedPlayingRef.current) player.play();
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
    onPlaybackEnd();
  });

  return (
    <VideoView
      testID={testID}
      player={player}
      style={style}
      contentFit="contain"
      nativeControls
    />
  );
}
