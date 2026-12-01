#!/usr/bin/env node
/**
 * Renders the SnapMath brand mark (the gold ∫ + "SM" disc drawn by
 * components/SnapMathLogo.tsx, Midnight theme colours) as a 1024x1024 app icon.
 *
 * Output is an opaque RGB PNG (no alpha channel), as required by App Store
 * Connect. It is written to assets/icon.png (Expo config) and to the committed
 * native iOS asset catalog, which is what EAS uses because ios/ is checked in.
 *
 * Usage: node scripts/generate-app-icon.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const { chromium } = require('/mnt/pid2/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..');
const SIZE = 1024;
const SPLASH_OUTPUT = path.join(ROOT, 'assets/splash-logo.png');
const OUTPUTS = [
  path.join(ROOT, 'assets/icon.png'),
  path.join(ROOT, 'ios/SnapMathAcademy/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png'),
];

const fontUrl = (rel) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(ROOT, 'node_modules/@expo-google-fonts', rel)).toString('base64');

// Midnight theme tokens (src/theme/turnlyTokens.ts)
const GOLD_LIGHT = '#F8DB92';
const GOLD = '#EFBC45';
const GOLD_DEEP = '#BF7D22';
const INK = '#070B17';

const html = `<!doctype html><html><head><style>
@font-face { font-family: Cormorant; src: url(${fontUrl('cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf')}); }
@font-face { font-family: Plex; src: url(${fontUrl('ibm-plex-sans-arabic/700Bold/IBMPlexSansArabic_700Bold.ttf')}); }
html, body { margin: 0; width: ${SIZE}px; height: ${SIZE}px; overflow: hidden; }
.bg { width: ${SIZE}px; height: ${SIZE}px; position: relative;
  background: linear-gradient(150deg, ${GOLD_LIGHT} 0%, ${GOLD} 55%, ${GOLD_DEEP} 100%); }
.sheen { position: absolute; inset: 0;
  background: radial-gradient(circle at 30% 18%, rgba(255,255,255,0.35), rgba(255,255,255,0) 55%); }
.inner { position: absolute; left: 50%; top: 50%; width: 700px; height: 700px; margin: -350px 0 0 -350px;
  border-radius: 50%; background: rgba(7,11,23,0.10); border: 10px solid rgba(7,11,23,0.30);
  box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.integral { font-family: Cormorant; font-size: 400px; line-height: 0.9; color: ${INK}; margin-top: -30px; }
.sm { font-family: Plex; font-size: 104px; letter-spacing: 14px; margin-left: 14px; line-height: 1; color: rgba(7,11,23,0.82); margin-top: 34px; }
</style></head><body><div class="bg"><div class="sheen"></div>
<div class="inner"><div class="integral">∫</div><div class="sm">SM</div></div></div></body></html>`;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const shot = await page.screenshot({ type: 'png', omitBackground: false });

  // Launch mark: the same disc, round and on a transparent background. Used by
  // the native launch screen and the in-app launch handoff so they line up.
  await page.setContent(
    html
      .replace('<div class="bg">', '<div class="bg disc">')
      .replace('</style>', '.disc { border-radius: 50%; overflow: hidden; } html, body { background: transparent; }</style>'),
  );
  await page.evaluate(() => document.fonts.ready);
  fs.writeFileSync(SPLASH_OUTPUT, await page.screenshot({ type: 'png', omitBackground: true }));
  console.log('wrote', path.relative(ROOT, SPLASH_OUTPUT));
  await browser.close();

  const src = PNG.sync.read(shot);
  if (src.width !== SIZE || src.height !== SIZE) throw new Error(`Unexpected size ${src.width}x${src.height}`);
  // Re-encode as colour type 2 (RGB, no alpha channel).
  const out = PNG.sync.write(src, { colorType: 2, inputHasAlpha: true, inputColorType: 6 });
  for (const file of OUTPUTS) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, out);
    console.log('wrote', path.relative(ROOT, file));
  }
})().catch((err) => { console.error(err); process.exit(1); });
