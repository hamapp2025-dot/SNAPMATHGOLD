#!/usr/bin/env node
// Keeps the website's policy text identical to the app's (src/legal/documents.ts).
// `node scripts/sync-legal-website.cjs` copies it; `--check` fails if they differ.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src/legal/documents.ts');
const target = path.join(root, 'landing-page/lib/legal-documents.ts');
const header = '// GENERATED from src/legal/documents.ts by scripts/sync-legal-website.cjs. Do not edit.\n';
const expected = header + fs.readFileSync(source, 'utf8');

if (process.argv.includes('--check')) {
  const actual = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (actual !== expected) {
    console.error('Website legal text is out of sync. Run: node scripts/sync-legal-website.cjs');
    process.exit(1);
  }
  console.log('Website legal text matches the app.');
} else {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, expected);
  console.log(`Wrote ${path.relative(root, target)}`);
}
