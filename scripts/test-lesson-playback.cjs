const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const statePath = path.join(__dirname, '../src/media/lessonPlaybackState.ts');
const stateSource = fs.readFileSync(statePath, 'utf8');
const compiledState = ts.transpileModule(stateSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const stateModule = { exports: {} };
new Function('exports', 'require', 'module', compiledState)(
  stateModule.exports,
  require,
  stateModule,
);
const {
  applyLessonPlaybackSignal,
  createLessonPlaybackTracker,
} = stateModule.exports;

test('ignores the initial paused event but accepts a real pause after playback', () => {
  const initial = createLessonPlaybackTracker();
  const initialPaused = applyLessonPlaybackSignal(initial, {
    type: 'playingChange',
    isPlaying: false,
  });

  assert.equal(initialPaused, initial);

  const playing = applyLessonPlaybackSignal(initialPaused, {
    type: 'playingChange',
    isPlaying: true,
  });
  assert.equal(playing.hasStarted, true);
  assert.equal(playing.isPlaying, true);

  const paused = applyLessonPlaybackSignal(playing, {
    type: 'playingChange',
    isPlaying: false,
  });
  assert.equal(paused.hasStarted, true);
  assert.equal(paused.isPlaying, false);
});

test('confirms playback only after the playhead advances beyond its saved position', () => {
  const startingPosition = 18.5;
  const playing = applyLessonPlaybackSignal(
    createLessonPlaybackTracker(startingPosition),
    { type: 'playingChange', isPlaying: true },
  );

  const unchanged = applyLessonPlaybackSignal(playing, {
    type: 'timeUpdate',
    currentTime: startingPosition,
  });
  assert.equal(unchanged.hasAdvanced, false);

  const advanced = applyLessonPlaybackSignal(unchanged, {
    type: 'timeUpdate',
    currentTime: startingPosition + 0.25,
  });
  assert.equal(advanced.playheadSec, startingPosition + 0.25);
  assert.equal(advanced.hasAdvanced, true);
});

test('does not count paused time changes as playback progression', () => {
  const paused = applyLessonPlaybackSignal(
    createLessonPlaybackTracker(10),
    { type: 'timeUpdate', currentTime: 10.5 },
  );

  assert.equal(paused.playheadSec, 10.5);
  assert.equal(paused.hasAdvanced, false);
});

test('keeps all 24 bundled lesson video and poster details intact', () => {
  const overridesPath = path.join(
    __dirname,
    '../src/media/lessonMediaOverrides.generated.ts',
  );
  const overridesSource = fs.readFileSync(overridesPath, 'utf8');
  const lessons = [
    ...overridesSource.matchAll(/'([^']+)': \{([\s\S]*?)\n  \},/g),
  ];

  assert.equal(lessons.length, 24);
  for (const [, lessonId, override] of lessons) {
    const videoAsset = override.match(/heroVideoSource:\s*require\('([^']+)'\)/);
    const posterAsset = override.match(/posterSource:\s*require\('([^']+)'\)/);
    assert.ok(videoAsset, `${lessonId} has a bundled video source`);
    assert.ok(posterAsset, `${lessonId} has a bundled poster source`);
    assert.equal(
      fs.existsSync(path.resolve(path.dirname(overridesPath), videoAsset[1])),
      true,
      `${lessonId} video asset exists`,
    );
    assert.equal(
      fs.existsSync(path.resolve(path.dirname(overridesPath), posterAsset[1])),
      true,
      `${lessonId} poster asset exists`,
    );
    assert.match(override, /videoDurationSec:\s*\d+(?:\.\d+)?/, lessonId);
    assert.match(override, /captionAvailability:\s*'embedded-arabic'/, lessonId);
    assert.match(override, /narrationAvailable:\s*false/, lessonId);
  }
});
