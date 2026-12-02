/**
 * One-minute "snaps" for the long lesson videos. Cut points sit on scene
 * changes found with ffmpeg freezedetect, so no snap starts mid-sentence on
 * screen. Each part is at most 5 minutes; parts share the parent video.
 */
export type LessonSnapRange = { startSec: number; endSec: number };

export const LESSON_PART_SNAPS: Record<string, LessonSnapRange[][]> = {
  'u1-l1': [
    [{ startSec: 0, endSec: 70.0 }, { startSec: 70.0, endSec: 128.0 }, { startSec: 128.0, endSec: 200.5 }, { startSec: 200.5, endSec: 269.25 }],
    [{ startSec: 269.25, endSec: 333.0 }, { startSec: 333.0, endSec: 402.0 }, { startSec: 402.0, endSec: 465.75 }, { startSec: 465.75, endSec: 529.25 }],
    [{ startSec: 529.25, endSec: 593.0 }, { startSec: 593.0, endSec: 666.75 }, { startSec: 666.75, endSec: 736.5 }, { startSec: 736.5, endSec: 797.5 }],
    [{ startSec: 797.5, endSec: 864.0 }, { startSec: 864.0, endSec: 932.0 }, { startSec: 932.0, endSec: 1000.25 }, { startSec: 1000.25, endSec: 1064.35 }],
  ],
  'u1-l2': [
    [{ startSec: 0, endSec: 61.0 }, { startSec: 61.0, endSec: 118.0 }, { startSec: 118.0, endSec: 180.0 }, { startSec: 180.0, endSec: 236.0 }],
    [{ startSec: 236.0, endSec: 296.5 }, { startSec: 296.5, endSec: 354.0 }, { startSec: 354.0, endSec: 416.25 }, { startSec: 416.25, endSec: 472.0 }],
    [{ startSec: 472.0, endSec: 531.0 }, { startSec: 531.0, endSec: 590.0 }, { startSec: 590.0, endSec: 650.0 }, { startSec: 650.0, endSec: 708.19 }],
  ],
  'u2-l1': [
    [{ startSec: 0, endSec: 68.5 }, { startSec: 68.5, endSec: 132.5 }, { startSec: 132.5, endSec: 198.75 }, { startSec: 198.75, endSec: 265.03 }],
  ],
};
