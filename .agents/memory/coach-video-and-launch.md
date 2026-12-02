---
name: Coach video and launch animation
description: Owner-required BoldVoice treatment for teacher clips and how the animated launch must hand off from the native splash.
---
Teacher/coach clips are full-bleed (edge to edge, ~55% height, no card/border/radius, no pillarbox side bars), aspect-fill centred on the face. Controls: one "Sound: On / الصوت: مفعّل" pill at top-right (top-right in both languages), tap the video to replay, captions follow app language (no EN toggle on the video). Caption is a single-line semi-transparent pill at the video's bottom edge, advancing with playback. Content below is big bold title + pill rows.
**Why:** owner compared side by side with BoldVoice's "native language" screen (Dec 2026) and asked for an exact match on onboarding, home and lessons.
**How to apply:** new screens with a teacher clip reuse the shared panel; first-on-screen videos go under the status bar (parent drops its top padding).

The native iOS launch screen is plain navy with NO logo; the JS overlay's first frame is the same navy, and the gold mark animation starts only after the native splash hide resolves.
**Why:** with the logo in the native splash, the JS animation ran hidden behind it and the owner never saw a launch animation.
**How to apply:** don't re-add a splash image (app.json plugin or storyboard) without moving the animation start accordingly.
