#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { PROJECT_ROOT, printSection, run, parseArgs } = require('./release-utils');

function writeCatalog() {
  run('node', ['scripts/write-lesson-catalog.cjs'], { cwd: PROJECT_ROOT, stdio: 'inherit' });
}

function countHeroAssets() {
  const dir = path.join(PROJECT_ROOT, 'assets/media/lessons');
  return fs.readdirSync(dir).filter((name) => name.endsWith('-hero.mp4')).length;
}

async function runLessonsPipeline(flags = {}) {
  printSection('Lessons Pipeline');

  writeCatalog();
  console.log('Updated tools/lesson_hero_catalog.json');

  if (flags['skip-heroes'] !== true) {
    const heroArgs = ['tools/generate_launch_media.py', '--lessons-only'];
    if (flags['force-heroes'] === true) {
      heroArgs.push('--force');
    }
    run('python3', heroArgs, {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
    });
  } else {
    console.log('Skipping hero generation because --skip-heroes was provided.');
  }

  run('node', ['scripts/generate-lesson-media-overrides.js'], {
    cwd: PROJECT_ROOT,
    stdio: 'inherit',
  });

  const heroCount = countHeroAssets();
  console.log(`\nLessons pipeline complete. Hero MP4 files: ${heroCount}`);
}

if (require.main === module) {
  runLessonsPipeline(parseArgs(process.argv.slice(2))).catch((error) => {
    console.error(`\nLessons pipeline failed:\n${error.message}`);
    process.exit(1);
  });
}

module.exports = { runLessonsPipeline };
