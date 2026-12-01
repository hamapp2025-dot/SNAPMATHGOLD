#!/usr/bin/env node
// Writes tools/lesson_hero_catalog.json from src/data/grade12.ts.
// The lesson data is TypeScript with extensionless imports, which plain Node 20
// cannot import, so .ts files are compiled on the fly with the project's own
// `typescript` dev dependency.
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const PROJECT_ROOT = path.resolve(__dirname, '..');

require.extensions['.ts'] = function compileTs(module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const { ALL_UNITS } = require(path.join(PROJECT_ROOT, 'src/data/grade12.ts'));
const catalog = [];
for (const unit of ALL_UNITS) {
  for (const lesson of unit.lessons) {
    catalog.push({
      id: lesson.id,
      titleEn: lesson.titleEn,
      titleAr: lesson.titleAr,
      formula: lesson.keyFormulas[0]?.formula ?? lesson.titleEn,
      taglineEn: lesson.examples[0]?.answerEn ?? lesson.examples[0]?.answer ?? 'Jordan Grade 12 • Worked example • Practice',
      chips: ['Idea', 'Example', 'Practice'],
      videoId: lesson.videoId ?? null,
    });
  }
}
fs.writeFileSync(path.join(PROJECT_ROOT, 'tools/lesson_hero_catalog.json'), JSON.stringify(catalog, null, 2));
console.log('catalog lessons', catalog.length);
