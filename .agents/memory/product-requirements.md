---
name: SnapMath product requirements
description: Owner-stated product targets, distinct from what the imported branch currently implements.
---

SnapMath Academy is an Arabic math app for Jordanian Tawjihi Grade 12 students.
The owner specifies Expo/React Native, Supabase, Claude Haiku tutoring,
RevenueCat, and Manim lessons in a 3Blue1Brown style. Arabic is the main language;
English is also required.

Required Premium plans:
- Monthly: $9.99, product ID `premium_monthly`.
- Semester: $39.99, product ID `premium_semester`.
- Annual: $69.99, product ID `premium_annual`.
- Seven-day trial.

Required bundle identity: `com.zamza.zamza2`.

**Why:** The owner explicitly supplied these product requirements. They describe
the target, not proof that the checked-out branch already meets it.

**How to apply:** Evaluate current implementation against these targets and
report discrepancies honestly. Reconcile existing store records and provider
ownership before changing identity or migrating authentication/storage.
