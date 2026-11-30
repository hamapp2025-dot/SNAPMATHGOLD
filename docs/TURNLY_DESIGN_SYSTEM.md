# Owner-supplied Turnly design system

This is the owner's design specification for SnapMath, supplied from Turnly.
It replaces the earlier independent Robinhood Gold palette. Implement this
specification in the existing Expo/React Native application, not a separate web
mockup. Default to dark mode and preserve a usable light mode.

## Colors

### Dark

| Token | Value |
| --- | --- |
| text / foreground | #F1EDE2 |
| background | #070B17 |
| card | #0D1424 |
| cardBorder | #1B2438 |
| primary / onPrimary | #EBB948 / #070B17 |
| secondary / foreground | #19223A / #F0D99E |
| muted / foreground | #151C2E / #969CAE |
| accent / foreground | #3F3217 / #F5CE73 |
| destructive | #E35D4B |
| border | #1D263A |
| input | #283149 |
| gold | #EFBC45 |
| goldDeep | #BF7D22 |
| goldLight | #F8DB92 |
| goldText | #EFBC45 |
| coral | #F07A5E |
| success | #40BF8D |
| midnight | #0B1530 / #142049 / #213059 |
| onMidnight | #F3EEE2 |
| glass | rgba(13,20,36,0.78) |
| glassBorder | rgba(239,188,69,0.22) |

### Light

| Token | Value |
| --- | --- |
| text | #101B32 |
| background | #F2F4F8 |
| card | #FDFCFA |
| cardBorder | #DADFE8 |
| primary / foreground | #152451 / #FBF7EE |
| secondary | #E0E5F0 |
| muted / foreground | #E6E9EF / #5A6378 |
| accent / foreground | #FAEDCC / #71480F |
| destructive | #D0342A |
| border | #D5DAE3 |
| input | #CBD1DC |
| gold | #DE9F21 |
| goldDeep | #A3661F |
| goldLight | #F6D27A |
| goldText | #8A5A12 |
| success | #277C60 |
| glass | rgba(253,252,250,0.78) |
| glassBorder | rgba(222,159,33,0.26) |

Base radius: 20.

## Typography

- Latin headings: Cormorant Garamond 600/700.
- Arabic headings: Cairo 700/800.
- Body and numbers: IBM Plex Sans Arabic 400/500/600/700, with tabular lining
  numerals.
- The owner confirmed this body family is also Turnly's English body font:
  use its Latin glyphs, not a separate English sans.
- Preserve all existing math typography and rendering in both languages,
  including lesson posters, formula cards, practice questions and KaTeX.
- Body minimum 13px, default 15px, line height 1.45.
- Kicker labels: 13px medium, uppercase, letter spacing 1.6; no tracking in Arabic.
- Arabic-first RTL; English remains fully supported.

## Components

- Gold primary button: pill radius 999; minimum height 52, small 44; gradient
  #F6D27A → #DE9F21 → #B57423; navy text #0B1530; gold glow; press scale 0.97
  and haptic tap. Provide outline, ghost, danger and glass variants.
- Glass card: radius 26, 1px glassBorder, iOS blur, faint gold top gradient,
  padding 18 and soft shadow.
- Midnight hero panel: radius 30, gradient #16244F → #0A1129, gold halo top-right
  rgba(222,159,33,0.20), blue halo bottom-left rgba(52,84,180,0.28), hairline gold
  top line. Use for the continue-lesson hero.
- Inputs: height 50, radius 16, 1px border; gold focus/red error border;
  appropriate Next/Done keys and a Done bar above number pads.
- Segmented control: muted track radius 16; selected pill on card color with
  shadow.
- Chips: pill radius 999; muted/gold/success/danger/navy tones.
- Bottom sheets: radius 30 at top, grabber, keyboard-aware rise, footer primary
  action pinned above the home indicator.
- Icon buttons: 44×44 bordered circles.
- Avatars: gold ring.
- Skeletons: pulsing loading state.
- Empty states: dashed gold icon circle.
- Floating tab bar: readable active tab and adequate bottom content spacer.
- Screen padding 18, section gap 18, horizontal-scroller edge fades, correct RTL.

## BoldVoice-style learning flow

Home: greeting, one Midnight continue-lesson hero with progress bar, today's
short plan, then units as rounded thumbnail cards with thin gold progress bars.
Keep the experience calm: no extra banners, metric-card clutter, decorative
pills or student-facing setup text.

Use actual lesson/progress/bookmark/session data; preserve existing navigation,
authentication, subscriptions and media behavior. Do not fake account access,
learning progress, lesson narration or billing.

## Delivery restrictions

Save matching Arabic/English before-and-after screenshots. Do not push, publish,
create builds, change store accounts or switch AI providers for this UI request.
