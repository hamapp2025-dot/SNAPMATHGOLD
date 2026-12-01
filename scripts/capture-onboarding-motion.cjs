/* Bilingual "after" screenshots of the BoldVoice-style onboarding motion pass (web preview, fresh guest). */
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./learning-fixtures.cjs');
const { waitForPreviewReady } = require('./preview-readiness.cjs');
const { chromium } = require('/mnt/pid2/node_modules/playwright');

const catalog = load('src/learning/catalog.ts');
const engine = load('src/learning/engine.ts');
const storageKey = engine.learningStorageKey(null);
const output = path.resolve('generated-artifacts/snapmath-onboarding-motion');
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const captures = [];
const failures = [];
const errors = [];
const checks = [];

async function main() {
  fs.mkdirSync(path.join(output, 'screenshots'), { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    for (const lang of (process.env.LANGS || 'en,ar').split(',')) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: lang, timezoneId: 'Asia/Amman', colorScheme: 'dark' });
      await context.addInitScript(language => {
        if (window.top !== window) return;
        localStorage.setItem('@snapmathacademy_language', language);
        localStorage.setItem('@snapmath_theme_id', 'dark');
      }, lang);
      const page = await context.newPage();
      page.on('pageerror', error => errors.push({ lang, url: page.url(), message: error.message, stack: error.stack?.split('\n').slice(0, 3).join(' | ') }));
      const go = async route => {
        await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
        await waitForPreviewReady(page);
      };
      const shot = async (name, opts = {}) => {
        await page.evaluate(() => document.fonts.ready);
        const filename = `${lang}-${name}.jpg`;
        await page.screenshot({ path: path.join(output, 'screenshots', filename), type: 'jpeg', quality: 80, fullPage: !!opts.fullPage });
        captures.push({ lang, name, file: `screenshots/${filename}`, url: page.url() });
        console.log('CAPTURE', filename);
      };
      const step = async (name, fn) => {
        try { await fn(); } catch (error) {
          failures.push({ lang, name, message: error.message.split('\n')[0] });
          console.log('FAIL', lang, name, error.message.split('\n')[0]);
          await shot(`FAIL-${name}`).catch(() => {});
        }
      };
      const ids = { goal: 'exam-score', level: 'developing', weak: 'polynomials', time: '20' };

      await step('intro', async () => {
        await page.goto(`${origin}/intro?next=/auth`, { waitUntil: 'domcontentloaded', timeout: 90000 });
        await page.waitForTimeout(1500);
        await shot('01-intro-mid');
      });
      await step('welcome', async () => {
        await go('/welcome?next=/auth');
        await page.waitForTimeout(700);
        await shot('02a-welcome-line1');
        await page.getByTestId('welcome-start').waitFor({ state: 'visible', timeout: 15000 });
        await page.waitForTimeout(900);
        await shot('02b-welcome-all-lines');
        await page.getByTestId('welcome-start').click();
        await page.waitForURL(/onboarding/, { timeout: 15000 });
      });
      await step('onboarding', async () => {
        await page.waitForTimeout(900);
        const picks = [ids.goal, null, ids.level, ids.weak, ids.time];
        for (let i = 0; i < 5; i++) {
          if (picks[i]) {
            await page.getByTestId(`onboarding-option-${picks[i]}`).click();
            await page.waitForTimeout(180);
            await shot(`03-onboarding-${i + 1}-picked`);
            if (i < 4) {
              await page.waitForFunction(n => document.body.innerText.includes(`${n}/5`), i + 2, { timeout: 5000 });
              checks.push({ lang, check: `auto-advance from step ${i + 1}`, ok: true });
              await page.waitForTimeout(700);
            }
          } else {
            await page.waitForTimeout(900);
            await shot(`03-onboarding-${i + 1}`);
            await page.getByTestId('onboarding-continue').click();
            await page.waitForTimeout(800);
          }
        }
        await page.waitForURL(/right-place/, { timeout: 15000 });
        await page.waitForTimeout(1400);
        await shot('04-right-place');
        await page.getByTestId('right-place-great').click();
        await page.waitForURL(/placement/, { timeout: 15000 });
        checks.push({ lang, check: 'right-place goes straight to placement (no sign-up)', ok: /\/placement/.test(page.url()) });
      });
      await step('placement', async () => {
        await page.waitForTimeout(900);
        await shot('05-placement-intro');
        await page.getByTestId('placement-begin').click();
        const questionIds = catalog.placementQuestionIds();
        for (let index = 0; index < questionIds.length; index++) {
          const question = catalog.QUESTION_BY_ID.get(questionIds[index]);
          await page.getByTestId(`learning-option-${question.correct}`).first().waitFor({ state: 'visible', timeout: 15000 });
          await page.waitForTimeout(450);
          const choice = index % 3 === 0 ? (question.correct === 0 ? 1 : 0) : question.correct;
          await page.getByTestId(`learning-option-${choice}`).first().click();
          if (index === 1) { await page.waitForTimeout(160); await shot('06-placement-picked'); }
          await page.waitForFunction(
            ({ key, count }) => Object.keys(JSON.parse(localStorage.getItem(key))?.placement?.answers || {}).length === count,
            { key: storageKey, count: index + 1 }, { timeout: 15000 });
        }
        checks.push({ lang, check: 'placement auto-submits each pick', ok: true });
        await page.waitForURL(/placement-analyzing/, { timeout: 15000 });
        await page.waitForTimeout(2600);
        await shot('07a-analyzing-mid');
        await page.waitForTimeout(3000);
        await shot('07b-analyzing-late');
        await page.waitForURL(/placement-result/, { timeout: 20000 });
        await page.waitForTimeout(1600);
        await shot('08-results');
        await page.getByTestId('placement-results-plan').click();
        await page.waitForURL(/personalized-plan/);
        await page.waitForTimeout(700);
        await shot('09a-plan-ready-pop');
        await page.waitForTimeout(2600);
        await shot('09b-plan-ready-full', { fullPage: true });
        await page.getByTestId('personalized-plan-start').click();
        await page.waitForURL(/auth/, { timeout: 15000 });
        await page.waitForTimeout(900);
        await shot('10-signup-after-plan');
        checks.push({ lang, check: 'sign-up appears after the plan', ok: /mode=signup/.test(page.url()) && /subscription/.test(decodeURIComponent(page.url())) });
        await page.getByText(lang === 'en' ? 'Continue without an account' : 'المتابعة بدون حساب', { exact: true }).click();
        await page.waitForURL(/subscription/, { timeout: 15000 });
        await page.waitForTimeout(300);
        await shot('11a-paywall-easing-in');
        await page.waitForTimeout(2200);
        await shot('11b-paywall', { fullPage: true });
        await page.getByTestId('plan-monthly').click();
        await page.waitForTimeout(120);
        await shot('11c-paywall-plan-pop');
      });
      await context.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(output, 'capture-evidence.json'), JSON.stringify({ viewport: '390x844', captures, checks, failures, errors }, null, 2));
  console.log(JSON.stringify({ captured: captures.length, checks, failures, errors: errors.slice(0, 10) }, null, 2));
}

main().catch(error => { console.error(error); process.exit(1); });
