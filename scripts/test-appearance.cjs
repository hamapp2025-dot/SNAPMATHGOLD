const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const path = require('node:path');
const filename = path.resolve(__dirname, '../src/theme/appearance.ts');
const loaded = new Module(filename, module);
loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, filename);
const { migrateAppearance, resolveAppearance } = loaded.exports;
test('keeps existing light, maps legacy choices safely, and preserves System', () => {
  assert.equal(migrateAppearance('light'), 'light');
  assert.equal(migrateAppearance('system'), 'system');
  for (const saved of [null, 'midnight', 'gold', 'espresso', 'bronze', 'corrupt']) assert.equal(migrateAppearance(saved), 'dark');
});
test('explicit appearance ignores device changes', () => {
  for (const phone of ['light', 'dark', null]) {
    assert.equal(resolveAppearance('light', phone), 'light');
    assert.equal(resolveAppearance('dark', phone), 'midnight');
  }
});
test('System tracks light/dark changes with a safe unspecified fallback', () => {
  assert.equal(resolveAppearance('system', 'light'), 'light');
  assert.equal(resolveAppearance('system', 'dark'), 'midnight');
  assert.equal(resolveAppearance('system', null), 'midnight');
});
test('first run ignores the legacy appearance key and defaults to the premium dark theme', () => {
  const { APPEARANCE_STORAGE_KEY, LEGACY_APPEARANCE_STORAGE_KEY } = loaded.exports;
  assert.notEqual(APPEARANCE_STORAGE_KEY, LEGACY_APPEARANCE_STORAGE_KEY);
  assert.equal(resolveAppearance(migrateAppearance(null), 'light'), 'midnight');
});
