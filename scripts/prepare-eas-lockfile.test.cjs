const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { normalizeResolvedUrls, isExternalBuild } = require('./prepare-eas-lockfile.cjs');

test('only EAS and GitHub Actions enable mutation, not local CI mode', () => {
  assert.equal(isExternalBuild({}), false);
  assert.equal(isExternalBuild({ CI: 'true' }), false);
  assert.equal(isExternalBuild({ EAS_BUILD: 'false', GITHUB_ACTIONS: 'false' }), false);
  assert.equal(isExternalBuild({ EAS_BUILD: 'true' }), true);
  assert.equal(isExternalBuild({ GITHUB_ACTIONS: 'true' }), true);
});

test('normalizes scoped and unscoped URLs without changing package metadata or input', () => {
  const input = {
    lockfileVersion: 3,
    packages: {
      '': { name: 'app', dependencies: { expo: '54.0.38' } },
      'node_modules/expo': {
        version: '54.0.38',
        resolved: 'https://package-firewall.replit.internal/npm/expo/-/expo-54.0.38.tgz',
        integrity: 'sha512-example',
      },
      'node_modules/@expo/config': {
        version: '12.0.14',
        resolved: 'http://package-firewall.replit.internal/npm/@expo/config/-/config-12.0.14.tgz',
        integrity: 'sha512-scoped-example',
      },
      'node_modules/other': {
        version: '1.0.0',
        resolved: 'https://registry.npmjs.org/other/-/other-1.0.0.tgz',
        integrity: 'sha512-other-example',
      },
    },
  };
  const snapshot = JSON.stringify(input);
  const result = normalizeResolvedUrls(input);
  assert.equal(result.rewritten, 2);
  assert.equal(result.lockfile.packages['node_modules/expo'].resolved,
    'https://registry.npmjs.org/expo/-/expo-54.0.38.tgz');
  assert.equal(result.lockfile.packages['node_modules/@expo/config'].resolved,
    'https://registry.npmjs.org/@expo/config/-/config-12.0.14.tgz');
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(normalizeResolvedUrls(result.lockfile).rewritten, 0);
  for (const [name, original] of Object.entries(input.packages)) {
    const { resolved: before, ...metadataBefore } = original;
    const { resolved: after, ...metadataAfter } = result.lockfile.packages[name];
    assert.deepEqual(metadataAfter, metadataBefore);
  }
});

test('rejects unexpected private URL shapes and packages without integrity hashes', () => {
  for (const resolved of [
    'https://package-firewall.replit.internal/other/expo.tgz',
    'ftp://package-firewall.replit.internal/npm/expo.tgz',
    'https://package-firewall.replit.internal/npm/expo.tgz?unexpected=true',
  ]) {
    assert.throws(() => normalizeResolvedUrls({
      packages: { expo: { resolved, integrity: 'sha512-example' } },
    }), /Unexpected internal registry URL/);
  }
  assert.throws(() => normalizeResolvedUrls({
    packages: { expo: { resolved: 'https://package-firewall.replit.internal/npm/expo.tgz' } },
  }), /missing package integrity/);
});

test('the real lockfile preserves every field except internal tarball URLs', () => {
  const input = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'package-lock.json'), 'utf8'));
  const snapshot = JSON.stringify(input);
  const result = normalizeResolvedUrls(input);
  for (const [name, original] of Object.entries(input.packages)) {
    const restored = { ...result.lockfile.packages[name] };
    if (original.resolved) restored.resolved = original.resolved;
    assert.deepEqual(restored, original);
  }
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(normalizeResolvedUrls(result.lockfile).rewritten, 0);
});
