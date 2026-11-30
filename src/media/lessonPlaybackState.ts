export type LessonPlaybackTracker = {
  hasStarted: boolean;
  isPlaying: boolean;
  playheadSec: number;
  hasAdvanced: boolean;
};

export type LessonPlaybackSignal =
  | { type: 'playingChange'; isPlaying: boolean }
  | { type: 'timeUpdate'; currentTime: number };

export function createLessonPlaybackTracker(
  initialPositionSec = 0,
): LessonPlaybackTracker {
  return {
    hasStarted: false,
    isPlaying: false,
    playheadSec: Math.max(0, initialPositionSec),
    hasAdvanced: false,
  };
}

export function applyLessonPlaybackSignal(
  tracker: LessonPlaybackTracker,
  signal: LessonPlaybackSignal,
): LessonPlaybackTracker {
  if (signal.type === 'playingChange') {
    // A newly-mounted native player may report paused before it accepts play().
    if (!signal.isPlaying && !tracker.hasStarted) return tracker;

    return {
      ...tracker,
      hasStarted: tracker.hasStarted || signal.isPlaying,
      isPlaying: signal.isPlaying,
    };
  }

  if (!Number.isFinite(signal.currentTime) || signal.currentTime < 0) {
    return tracker;
  }

  return {
    ...tracker,
    playheadSec: signal.currentTime,
    hasAdvanced:
      tracker.hasAdvanced ||
      (tracker.isPlaying && signal.currentTime > tracker.playheadSec + 0.05),
  };
}
