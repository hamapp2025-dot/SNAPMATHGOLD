const assert = require('node:assert/strict');

/** Observe real app state. Never hide, remove or bypass startup UI in tests. */
async function waitForPreviewReady(page, timeout = 60000) {
  await page.getByTestId('app-ready').waitFor({ state: 'visible', timeout });
  await page.getByTestId('app-launch-overlay').waitFor({ state: 'detached', timeout });
  await page.getByTestId('app-font-loading').waitFor({ state: 'detached', timeout });
  await page.evaluate(() => document.fonts.ready);
  if (await page.getByTestId('lesson-poster').count()) {
    await page.waitForFunction(() => {
      const poster = document.querySelector('[data-testid="lesson-poster"]');
      if (!poster) return true;
      const images = [...poster.querySelectorAll('img')];
      return images.length === 0 || images.some(image => image.complete && image.naturalWidth > 0);
    }, null, { timeout });
  }
  const readiness = await page.evaluate(() => ({
    ready: !!document.querySelector('[data-testid="app-ready"]'),
    launchOverlayCount: document.querySelectorAll('[data-testid="app-launch-overlay"]').length,
    fontLoaderCount: document.querySelectorAll('[data-testid="app-font-loading"]').length,
    fonts: document.fonts.status,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    posterLoaded: (() => {
      const poster = document.querySelector('[data-testid="lesson-poster"]');
      if (!poster) return null;
      const images = [...poster.querySelectorAll('img')];
      return images.length === 0 || images.some(image => image.complete && image.naturalWidth > 0);
    })(),
  }));
  assert.equal(readiness.ready, true);
  assert.equal(readiness.launchOverlayCount, 0, 'Launch overlay still mounted');
  assert.equal(readiness.fontLoaderCount, 0, 'Font loader still mounted');
  assert.equal(readiness.fonts, 'loaded');
  return readiness;
}
module.exports = { waitForPreviewReady };
