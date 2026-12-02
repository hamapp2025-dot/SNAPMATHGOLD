/**
 * Splits a clip caption into short single-line pieces (BoldVoice-style subtitle
 * pill). Breaks prefer punctuation, then fall back to word wrapping.
 */
export const CAPTION_LINE_CHARS = 32;

export function splitCaption(text: string, maxChars = CAPTION_LINE_CHARS): string[] {
  const phrases = text
    .split(/(?<=[،,.؟?!…:—])\s+/u)
    .map(part => part.trim())
    .filter(Boolean);
  const lines: string[] = [];
  for (const phrase of phrases) {
    let line = '';
    for (const word of phrase.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (candidate.length > maxChars && line) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [text];
}

/**
 * Which caption line to show at `currentTime`. Lines get playback time in
 * proportion to their length, which tracks steady speech closely enough for
 * one-sentence clips.
 */
export function captionIndexAt(lines: string[], currentTime: number, duration: number): number {
  if (lines.length <= 1 || !(duration > 0)) return 0;
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  const progress = Math.min(1, Math.max(0, currentTime / duration)) * total;
  let cumulative = 0;
  for (let index = 0; index < lines.length; index += 1) {
    cumulative += lines[index].length;
    if (progress < cumulative) return index;
  }
  return lines.length - 1;
}
