// Inject storage faults only in a new, isolated guest browser profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { waitForPreviewReady } = require('./preview-readiness.cjs');
const { load } = require('./learning-fixtures.cjs');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('/mnt/pid2/node_modules/playwright')); }
const key = load('src/learning/engine.ts').learningStorageKey(null);
async function main() {
  const browser = await chromium.launch({ executablePath: process.argv[2] || chromium.executablePath(), headless: true, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => { if (window === top) localStorage.setItem('@snapmathacademy_language', 'en'); });
    const page = await context.newPage();
    await page.goto(`https://${process.env.REPLIT_DEV_DOMAIN}/placement`, { waitUntil: 'domcontentloaded' });
    await waitForPreviewReady(page);
    await page.getByTestId('placement-begin').click();
    await page.getByTestId('learning-option-0').click();
    const before = await page.evaluate(k => localStorage.getItem(k), key);
    await page.evaluate(k => {
      const set = Storage.prototype.setItem;
      window.__qaRestoreWrite = () => { Storage.prototype.setItem = set; };
      Storage.prototype.setItem = function (name, value) {
        if (name === k) throw new DOMException('QA injected quota fault', 'QuotaExceededError');
        return set.call(this, name, value);
      };
    }, key);
    await page.getByTestId('placement-save-answer').click();
    await page.getByText('Your answer could not be saved. Please try again.').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), before);
    await page.evaluate(() => window.__qaRestoreWrite());
    await page.getByTestId('placement-save-answer').click();
    await page.waitForFunction(k => Object.keys(JSON.parse(localStorage.getItem(k)).placement.answers).length === 1, key);
    const saved = await page.evaluate(k => localStorage.getItem(k), key);
    await page.addInitScript(k => {
      const get = Storage.prototype.getItem;
      window.__qaRestoreRead = () => { Storage.prototype.getItem = get; };
      Storage.prototype.getItem = function (name) {
        if (name === k) throw new DOMException('QA injected read fault', 'SecurityError');
        return get.call(this, name);
      };
    }, key);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForPreviewReady(page);
    await page.getByText('Saved progress could not be read. Try again.').waitFor({ state: 'visible' });
    await page.evaluate(() => window.__qaRestoreRead());
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), saved);
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await page.getByTestId('placement-save-answer').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), saved);
    const result = {
      writeFailurePreservedOriginal: true, failedAnswerDidNotAdvance: true,
      successfulRetryRecordedOnce: true, readFailureDidNotResetData: true,
      successfulReloadRecoveredSavedAssessment: true,
      limits: 'Storage faults were deliberately injected in an isolated guest QA profile; no real account data changed.',
    };
    const directory = path.resolve('generated-artifacts/snapmath-learning');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'storage-check.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
    await context.close();
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
