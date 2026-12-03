---
name: Coach video and launch animation
description: Owner-required BoldVoice treatment for teacher clips and how the animated launch must hand off from the native splash.
---
Teacher/coach clips are full-bleed (edge to edge, ~55% height, no card/border/radius). All used teacher clips are owner-supplied medium shots (waist-up, same man) shown with cover-fit, face in the upper third; the avatar is cropped from the welcome poster. Clips are trimmed to ~0.3s before speech / ~0.6s after with untouched audio. planReveal is an unused fallback still on an old take. Controls: one Sound pill with a speaker icon ("الصوت يعمل / الصوت مغلق"; "مفعّل" was misread as "مقفل") at top-right (top-right in both languages), tap the video to replay, captions follow app language (no EN toggle on the video). Caption is a single-line semi-transparent pill at the video's bottom edge, advancing with playback. Content below is big bold title + pill rows.
**Why:** owner compared side by side with BoldVoice's "native language" screen (Dec 2026) and asked for an exact match on onboarding, home and lessons.
**How to apply:** new screens with a teacher clip reuse the shared panel; first-on-screen videos go under the status bar (parent drops its top padding).

The native iOS launch screen is plain navy with NO logo; the JS overlay's first frame is the same navy, and the gold mark animation starts only after the native splash hide resolves.
**Why:** with the logo in the native splash, the JS animation ran hidden behind it and the owner never saw a launch animation.
**How to apply:** don't re-add a splash image (app.json plugin or storyboard) without moving the animation start accordingly.

Launch sequence: owner wants a ~2.5–3s cinematic open (rays, particles, math strokes, coin turn + shine, wordmark reveal), tap-to-skip after 1s, cold start only. It must be SILENT (the synthetic chime was heard as a buzz); the first sound is the teacher's voice, on by default. The overlay keeps breathing/shimmering until the first screen is ready (route resolved + teacher video first frame), then crossfades; teacher videos and timed copy wait for the overlay to dissolve. The separate /intro sting is no longer routed to.
**Why:** the 1.5s version was "too fast, not impressive"; build 80 had a buzz and a frozen-looking gap before the welcome video.
A launch-time audio-session change (expo-audio ambient) can silence expo-video playback on iOS; expo-video always uses the .playback category, so teacher audio plays even with the silent switch on.
**How to apply:** verify on web with a CDP screencast (Playwright video recording needs an ffmpeg it can't install here).
