const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const path = require('node:path');
const filename = path.resolve('src/media/lessonClipBounds.ts');
const loaded = new Module(filename, module);
loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, filename);
const { clipBoundaryAction: action } = loaded.exports;
test('a concept is actually bounded, not merely labelled as short', () => {
  assert.equal(action(0, 100, 210), 'rewind');
  assert.equal(action(150, 100, 210), 'none');
  assert.equal(action(210, 100, 210), 'complete');
  assert.equal(action(240, 100, 210), 'complete');
});
test('invalid ranges fail instead of playing the whole lesson', () => {
  for (const [start, end] of [[100, 100], [100, 90], [-1, 100], [0, NaN]]) assert.equal(action(0, start, end), 'invalid');
});
test('unbounded full lessons retain their existing seek and playback behavior', () => {
  assert.equal(action(0, 100), 'none');
  assert.equal(action(10000, 0), 'none');
});
