import { TRANSCRIPTS } from '../learning/khan/transcripts.generated';

/**
 * How each bundled lesson video is framed on a phone.
 *
 * All lesson videos are 9:16 on a black background with Arabic captions burned
 * in. Two early renders (u1-l1, u1-l2) draw their content in a small box in the
 * middle of the frame, so they are zoomed until the content fills the width.
 * The burned-in caption line is covered with black (invisible on the black
 * background) and replaced by a large caption drawn by the app, from the same
 * caption text (see transcripts.generated.ts).
 *
 * Boxes are fractions of the video frame, measured from the rendered files.
 */
export type LessonFraming = {
  /** Area that holds the lesson drawing: [left, top, right, bottom]. */
  content: [number, number, number, number];
  /** Rows of the burned-in caption line: [top, bottom]. */
  captionBand: [number, number];
};

const FULL_FRAME: LessonFraming = { content: [0, 0.05, 1, 0.87], captionBand: [0.876, 0.965] };
const SMALL_BOX: LessonFraming = { content: [0.325, 0.355, 0.67, 0.6], captionBand: [0.603, 0.64] };

const FRAMING: Record<string, LessonFraming> = {
  'u1-l1': SMALL_BOX,
  'u1-l2': SMALL_BOX,
};

export function lessonFraming(mediaId: string | undefined): LessonFraming {
  return (mediaId && FRAMING[mediaId]) || FULL_FRAME;
}

/** True when the app has caption text for this video and can draw large captions. */
export function hasLessonCaptions(mediaId: string | undefined): boolean {
  return !!mediaId && (TRANSCRIPTS[mediaId]?.length ?? 0) > 0;
}

/** Caption shown at an absolute position (seconds) in the source video. */
export function lessonCaptionAt(mediaId: string | undefined, positionSec: number, isAr: boolean): string | null {
  if (!mediaId) return null;
  const cues = TRANSCRIPTS[mediaId];
  if (!cues) return null;
  for (const [start, end, ar, en] of cues) {
    if (positionSec >= start - 0.05 && positionSec < end) return isAr ? ar : en;
  }
  return null;
}

type Size = { width: number; height: number };

/**
 * Geometry for a 9:16 video shown with contain-fit inside `container`:
 * the zoom transform that makes the content fill the width, and the rectangle
 * (in container coordinates, before the transform) that hides the burned caption.
 */
export function lessonStageGeometry(container: Size, framing: LessonFraming, reservedBottom = 0, reservedTop = 0) {
  const { width: W, height: H } = container;
  const vw = Math.min(W, (H * 9) / 16);
  const vh = (vw * 16) / 9;
  const ox = (W - vw) / 2;
  const oy = (H - vh) / 2;
  const [l, t, r, b] = framing.content;
  const availableH = Math.max(1, H - reservedBottom - reservedTop);
  const fit = Math.min(W / ((r - l) * vw), availableH / ((b - t) * vh));
  const scale = fit > 1.15 ? Math.min(fit, 3.2) : 1;
  let translateX = 0;
  let translateY = 0;
  if (scale > 1) {
    const px = ox + ((l + r) / 2) * vw;
    const py = oy + ((t + b) / 2) * vh;
    // RN applies the list right to left: scale about the centre, then translate.
    translateX = W / 2 - (W / 2 + (px - W / 2) * scale);
    translateY = reservedTop + availableH / 2 - (H / 2 + (py - H / 2) * scale);
  }
  const [bandTop, bandBottom] = framing.captionBand;
  const mask = { left: ox, width: vw, top: oy + bandTop * vh, height: (bandBottom - bandTop) * vh };
  return { scale, translateX, translateY, mask };
}
