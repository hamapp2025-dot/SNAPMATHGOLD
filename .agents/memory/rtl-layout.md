---
name: App-wide RTL layout
description: How Arabic right-to-left works across web and iOS, and the traps that make rows or text flip back.
---
Arabic RTL comes from `direction: 'rtl'` on the app root (not I18nManager.forceRTL, which needs a restart). Screens must NOT also add `row-reverse` / `flex-end` keyed on Arabic — that double-flips rows back to LTR on every platform. Build 74 shipped with that double flip, which is why the owner saw left-to-right Arabic screens.

- **Why:** a root direction flips rows, alignItems and tab order instantly when the language changes.
- **How to apply:**
  - New rows: plain `flexDirection: 'row'` and `flex-start`; never branch on isAr for flex.
  - `textAlign` stays physical (`isAr ? 'right' : 'left'`). iOS Fabric swaps left/right for RTL text, so the shared Text component pre-swaps on iOS. Use that component, not raw RN Text.
  - RN `Modal` content renders outside the root, so each Modal sets its own `direction`.
  - Media (video/poster) wrappers set `direction: 'ltr'`. Web `<video>` ignores absolute left/right stretching, so give it `width/height: '100%'` or it renders at its intrinsic 1080x1920 size.
  - Icons inside an RTL row on web keep their glyph. Choose the arrow glyph explicitly per language; don't rely on transforms.
