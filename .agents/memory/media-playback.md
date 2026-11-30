---
name: Lesson playback verification
description: Separate playback intent from initial media status and verify real poster/video behavior.
---

Do not let a newly mounted player's initial paused status cancel the student's
explicit play request. Acknowledge actual playback before synchronizing later
pause reports; buffering is not the same as a user-requested pause.

**Why:** Expo AV reported paused while initializing, before honoring the play
request. Reflecting that report immediately into the controlled play state
stopped playback, although the video element existed and the play button worked.

**How to apply:** Check that playback time actually advances after a tap, not
only that a player mounts. Keep the poster visible before the first tap and
verify actual image loading and rendered 16:9 dimensions: bundled portrait
images can retain intrinsic dimensions despite absolute positioning.
