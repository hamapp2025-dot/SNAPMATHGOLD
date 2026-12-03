import { TRANSCRIPTS } from './transcripts.generated';

export type TranscriptCue = { start: number; end: number; ar: string; en: string };

/**
 * Cues for the part of a video between startSec and endSec, re-timed so 0 is
 * the start of the part. The text is the on-screen Arabic caption of each
 * lesson video, with an English translation.
 */
export function transcriptFor(mediaId: string, startSec: number, endSec: number): TranscriptCue[] {
  const cues = TRANSCRIPTS[mediaId] ?? [];
  return cues
    .filter(([start, end]) => end > startSec + 0.2 && start < endSec - 0.2)
    .map(([start, end, ar, en]) => ({ start: Math.max(0, start - startSec), end: Math.min(endSec, end) - startSec, ar, en }));
}

export function activeCueIndex(cues: TranscriptCue[], position: number): number {
  for (let i = cues.length - 1; i >= 0; i--) if (position >= cues[i].start - 0.05) return i;
  return -1;
}
