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

## External build registry portability

External EAS workers cannot use Replit-internal tarball URLs from a lockfile.
Preserve the approved dependency versions and integrity hashes; normalize only
the external worker's disposable lockfile to the corresponding public npm
distribution URLs. Leave local Replit firewall behavior unchanged.
The same restriction applies to GitHub Actions. A generic local CI flag does
not establish that a process is outside Replit.

**Why:** A cloud dependency installation failed with npm's "Exit handler never
called" error, but the worker marked installation successful and only then
reported missing Expo and expo-router. The missing modules were a consequence
of unreachable internal registry URLs, not missing dependency declarations.

**How to apply:** Inspect lockfile registry hosts and the installation phase
before changing package versions to address a cloud "plugin not found" error.
Test URL-only normalization, unchanged integrity metadata and local no-op
behavior before retrying a native build.

Release validation must use the installed, locked local tools, not implicitly
download missing tools with npx.

**Why:** After the same install failure in GitHub Actions, npx attempted to
install an unrelated newer Expo major during what should have been a read-only
preflight check.

**How to apply:** Fail clearly if local tools are missing. Restore temporary
download-URL changes in disposable CI checkouts before strict source-cleanliness
validation; do not weaken the release cleanliness gate.
