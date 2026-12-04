---
name: Lesson video framing and silent note
description: How bundled lesson videos are made to fill the phone screen, why burned captions are masked, and the owner's silent-lesson note.
---
Owner (Dec 2026): lesson videos must fill the screen, captions must be large, later parts must start without a frozen frame, and a small "🔇 الدرس بدون صوت – Silent lesson" note shows until narration exists. Narration approach is the owner's decision; don't add it.

- Lesson videos are 9:16 on pure black. Two early renders (u1-l1, u1-l2) draw in a small centred box and are zoomed by measured content boxes; all others are full-frame with the burned caption at ~0.885–0.945 of height.
- The burned caption band is covered with black (invisible on the black background) and the app draws the same caption text large from the transcript data.
- **Why:** burned captions can't be resized or re-rendered without breaking caption sync.
- **How to apply:** when new lesson videos are added, measure their content box/caption band (sample frames, threshold >40 on grey) and add a framing entry if they don't match the full-frame layout. Web `<video>` needs explicit width/height 100% or it renders at intrinsic size.
- Players stay covered until playback time advances past the new start; iOS seeks are exact but decode from keyframes ~5 s apart, which showed the old frame.
