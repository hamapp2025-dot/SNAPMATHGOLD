---
name: Design-token compatibility
description: Non-obvious constraints when integrating donor tokens and font readiness into SnapMath.
---

Preserve the meaning of existing theme aliases while exposing donor tokens
separately. In particular, existing screens use muted colors as text foregrounds,
whereas the Turnly specification names a background surface "muted".

**Why:** Applying the donor surface meaning to the existing text alias made
secondary labels nearly invisible during the Turnly integration.

**How to apply:** When changing the design system, review existing alias usages
and keep foreground/surface roles distinct. Check both dark and light modes,
including small shared components rather than only Home.

Treat icon-font readiness as part of typography readiness, not an independent
late-loading cosmetic enhancement.

**Why:** Cold Expo web captures showed missing icon glyphs even while the custom
body and heading fonts rendered successfully. Waiting for body fonts alone did
not establish a complete usable screen.

**How to apply:** Keep icon and text font readiness coordinated when modifying
bootstrap or adding fonts; verify a cold screen with actual glyphs visible.

Check rendered dimensions and content layout of shared controls, not just whether
their click handlers work.

**Why:** Animated pressable callback styles were dropped in the Expo web path
while navigation and practice tests still passed, collapsing primary buttons
and misaligning thumbnail cards.

**How to apply:** Keep mobile geometry assertions for minimum-height pill buttons
and vertical thumbnail cards alongside interaction tests when changing animation
wrappers or press-state styles.
