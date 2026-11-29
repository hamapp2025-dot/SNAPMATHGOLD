---
name: Evaluation dependency safety
description: Distinguishing a diagnostic run from approved production dependency changes.
---

A successful diagnostic preview after transitive dependency overrides is not
evidence that the imported lockfile works unchanged or that the overrides are
safe for native releases. Explicitly pinning a newer override can resolve a
blocked locked version where an override using `latest` still leaves that locked
version selected.

**Why:** Repeated evaluation installation attempts hit security-firewall blocks;
explicit newer overrides allowed diagnostic installation but introduced a
runtime-engine warning. No firewall bypass was used.

**How to apply:** Preserve the original installation failure as a finding, label
diagnostic setup changes, and require compatibility checks before treating those
changes as release-ready. Do not bypass the package firewall.
