/* Runs without Expo, a native build, credentials or network access. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

function loadTypeScript(relative, mocks = {}) {
  const filename = path.resolve(__dirname, '..', relative);
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  }).outputText;
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = id => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (id.startsWith('.')) {
      const candidate = path.resolve(path.dirname(filename), `${id}.ts`);
      if (fs.existsSync(candidate)) return loadTypeScript(candidate, mocks);
    }
    return originalRequire(id);
  };
  loaded._compile(compiled, filename);
  return loaded.exports;
}

async function main() {
  const { THEMES, DEFAULT_THEME_ID } = loadTypeScript('src/theme/themes.ts');
  assert.equal(DEFAULT_THEME_ID, 'midnight');
  assert.deepEqual(Object.keys(THEMES).sort(), ['light', 'midnight']);
  const expected = {
    midnight: {
      bg:'#070B17',surface:'#0D1424',surfaceSoft:'#151C2E',border:'#1D263A',
      text:'#F1EDE2',muted:'#969CAE',accent:'#EFBC45',danger:'#E35D4B',
    },
    light: {
      bg:'#F2F4F8',surface:'#FDFCFA',surfaceSoft:'#E6E9EF',border:'#D5DAE3',
      text:'#101B32',muted:'#5A6378',accent:'#8A5A12',danger:'#D0342A',
    },
  };
  for (const [mode, tokens] of Object.entries(expected)) {
    assert.equal(THEMES[mode].tier, 'free', `${mode} must not require a subscription`);
    for (const [token, value] of Object.entries(tokens)) {
      assert.equal(THEMES[mode][token], value, `${mode}.${token} must match the owner specification`);
    }
  }
  console.log('PASS exact dark/light base tokens, default mode, and free theme access');
  const { TURNLY_TOKENS, TURNLY_PRIMARY_BUTTON_GRADIENT } = loadTypeScript('src/theme/turnlyTokens.ts');
  assert.deepEqual(TURNLY_PRIMARY_BUTTON_GRADIENT, ['#F6D27A','#DE9F21','#B57423']);
  for (const [mode, values] of Object.entries({
    dark:{cardBorder:'#1B2438',primary:'#EBB948',onPrimary:'#070B17',secondary:'#19223A',secondaryForeground:'#F0D99E',accentSurface:'#3F3217',accentForeground:'#F5CE73',input:'#283149',goldDeep:'#BF7D22',goldLight:'#F8DB92',goldText:'#EFBC45',coral:'#F07A5E',success:'#40BF8D',glass:'rgba(13,20,36,0.78)',glassBorder:'rgba(239,188,69,0.22)'},
    light:{cardBorder:'#DADFE8',primary:'#152451',onPrimary:'#FBF7EE',secondary:'#E0E5F0',accentSurface:'#FAEDCC',accentForeground:'#71480F',input:'#CBD1DC',goldDeep:'#A3661F',goldLight:'#F6D27A',goldText:'#8A5A12',success:'#277C60',glass:'rgba(253,252,250,0.78)',glassBorder:'rgba(222,159,33,0.26)'},
  })) {
    for (const [token,value] of Object.entries(values)) assert.equal(TURNLY_TOKENS[mode][token],value,`${mode}.${token}`);
    assert.deepEqual(TURNLY_TOKENS[mode].midnight,['#0B1530','#142049','#213059']);
    assert.equal(TURNLY_TOKENS[mode].onMidnight,'#F3EEE2');
  }
  console.log('PASS complete component palette and exact three-stop primary gradient');

  const { TURNLY_FONTS, fontForWeight } = loadTypeScript('src/theme/typography.ts');
  for (const weight of [400, 500, 600, 700]) {
    assert.match(fontForWeight(weight), new RegExp(`IBMPlexSansArabic_${weight}`));
  }
  assert.match(TURNLY_FONTS.latinHeadingMedium, /CormorantGaramond_500/);
  assert.match(TURNLY_FONTS.latinHeadingSemibold, /CormorantGaramond_600/);
  assert.match(TURNLY_FONTS.latinHeadingBold, /CormorantGaramond_700/);
  assert.match(TURNLY_FONTS.arabicHeading, /Cairo_700/);
  assert.match(TURNLY_FONTS.arabicHeadingHeavy, /Cairo_800/);
  console.log('PASS requested heading and body font weights');

  const store = new Map();
  const asyncStorage = {
    getItem: async key => store.get(key) ?? null,
    setItem: async (key, value) => { store.set(key, value); },
  };
  const content = {
    'u1-l1': { unit:{id:'u1'}, lesson:{id:'u1-l1'} },
    'u1-l2': { unit:{id:'u1'}, lesson:{id:'u1-l2'} },
    'u2-l1': { unit:{id:'u2'}, lesson:{id:'u2-l1'} },
  };
  const resume = loadTypeScript('src/utils/lessonResume.ts', {
    '@react-native-async-storage/async-storage': { default: asyncStorage },
    '../data/grade12': { findLessonById: id => content[id] ?? null },
  });
  assert.equal(await resume.readLastLessonVisit(), null);
  await resume.rememberLessonVisit({ unitId:'u1', lessonId:'u1-l2' });
  assert.deepEqual(await resume.readLastLessonVisit(), { unitId:'u1', lessonId:'u1-l2' });
  await resume.rememberLessonVisit({ unitId:'u2', lessonId:'u1-l2' });
  assert.deepEqual(await resume.readLastLessonVisit(), { unitId:'u1', lessonId:'u1-l2' });
  await resume.rememberLessonVisit({ unitId:'u1', lessonId:'does-not-exist' });
  assert.deepEqual(await resume.readLastLessonVisit(), { unitId:'u1', lessonId:'u1-l2' });
  const key = [...store.keys()][0];
  for (const corrupt of ['not json', '{}', '{"lessonId":"u1-l1","unitId":"u2"}', 'null']) {
    store.set(key, corrupt);
    assert.equal(await resume.readLastLessonVisit(), null);
  }
  console.log('PASS real resume-point persistence and rejection of invalid/corrupt lesson references');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
