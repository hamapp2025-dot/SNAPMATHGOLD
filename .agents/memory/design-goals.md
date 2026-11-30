---
name: SnapMath design goals
description: Owner-stated references and desired visual direction for SnapMath.
---

The owner wants Turnly's look exactly: its dark premium UI, palette and gold
accents, typography, cards, spacing, buttons, sheets, tab bar and motion. The
owner explicitly replaced the earlier independently specified charcoal/gold
palette with Turnly's actual palette. Do not invent substitute Turnly tokens.

BoldVoice is the functionality and smoothness reference: a calm daily flow,
one clear resume-lesson card, a short daily plan, clean horizontal progress bars,
rounded lesson thumbnails, smooth transitions, haptics and fast uncluttered
screens. Remove extra banners, metric cards, decorative pills and student-facing
setup text. Use readable Arabic-first RTL typography with English secondary and
poster-first video areas.

The owner approved the English and Arabic Home look. Preserve that styling
except for requested fixes to bottom clearance and proper rounded subject
illustrations. Lesson media should show a poster, play action and duration
before playback in a 16:9 area; stage labels must remain fully readable.
All four lesson stages must fit simultaneously at 390pt in English and Arabic,
without horizontal scrolling. Media status and duration chips must wrap rather
than clipping a second chip at the edge.

No student-facing screen, error or unavailable state should show developer,
setup or configuration instructions. This includes API-key prompts, billing
connection diagnostics and preview-access explanations. Use neutral temporary
unavailability messages instead.

The owner confirmed Turnly's actual `lib/fonts.ts` definition: English headings
use Cormorant Garamond 600/700; body text in both English and Arabic uses IBM
Plex Sans Arabic 400/500/600/700. Its Latin glyphs are Turnly's English body
font; do not substitute a different Latin sans. Arabic headings use Cairo
700/800.
Math equations and formulas in both languages must remain exactly as they are:
preserve lesson-poster typography, formula cards, practice questions and
KaTeX/math rendering when changing prose fonts.

**Why:** The owner explicitly supplied these design goals and repeated the
student-copy rule after reviewing screenshots that still exposed setup text.
The owner separately specified that the English typography change must not
change Arabic typography or any math fonts or rendering.

**How to apply:** The owner supplied Turnly's detailed color, typography,
component and motion specification directly, clearing the reference blocker.
Apply that supplied specification instead of asking again for another project's
source. Keep dark mode as default and preserve light mode. Save EN/AR
before/after evidence when implementing the approved design.
