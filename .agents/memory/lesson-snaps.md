---
name: Lesson snaps and parts
description: Owner rule on lesson length and how long videos are split without re-encoding.
---
Owner rule: "each lesson is maxed at 5 mins, however the same 5 mins segment will be dividing for small snaps 1 min each".

- Long videos are not re-encoded. Later parts are new lesson ids (`<id>-pN`) that point at the parent video. Part 1 keeps the original id, so saved progress and bookmarks survive.
- Cut points come from ffmpeg `freezedetect` scene changes near each target. The lesson videos are silent with burned-in captions, so audio can't be used to find cuts.
- **Why:** re-encoding or re-cutting would break the burned-in caption sync. Range playback reuses one asset.
- **How to apply:** when a new long lesson video is added, add its ranges to the snaps table and keep each part ≤300s and each snap ≤80s. The learning tests enforce this.
