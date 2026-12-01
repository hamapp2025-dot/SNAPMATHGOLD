/* Bilingual screenshots of the teacher-clip + BoldVoice screen-by-screen pass (web preview, guest profile). */
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./learning-fixtures.cjs');
const { waitForPreviewReady } = require('./preview-readiness.cjs');
const { chromium } = require('/mnt/pid2/node_modules/playwright');

const catalog = load('src/learning/catalog.ts');
const engine = load('src/learning/engine.ts');
const storageKey = engine.learningStorageKey(null);
const output = path.resolve('generated-artifacts/snapmath-teacher-pass');
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const captures = [];
const failures = [];
const errors = [];

async function scrollBy(page, amount) {
  await page.evaluate(delta => {
    document.querySelectorAll('div').forEach(node => {
      const style = getComputedStyle(node);
      if (node.scrollHeight > node.clientHeight + 40 && /(auto|scroll)/.test(style.overflowY) && node.offsetParent !== null) node.scrollTop += delta;
    });
  }, amount);
  await page.waitForTimeout(500);
}

async function main() {
  fs.mkdirSync(path.join(output, 'screenshots'), { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    for (const lang of ['en', 'ar']) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        locale: lang,
        timezoneId: 'Asia/Amman',
        colorScheme: 'dark',
      });
      await context.addInitScript(language => {
        localStorage.setItem('@snapmathacademy_language', language);
        localStorage.setItem('@snapmath_theme_id', 'dark');
        localStorage.setItem('@snapmath_seen_welcome', '1');
      }, lang);
      const page = await context.newPage();
      page.on('pageerror', error => errors.push({ lang, url: page.url(), message: error.message }));
      const go = async route => {
        await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
        await waitForPreviewReady(page);
        await page.waitForTimeout(900);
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
        }
      };
      const L = lang === 'en'
        ? { cont: 'Continue', goal: 'Improve my exam score', level: 'I know some of the basics', weak: 'Polynomials and factors', time: '10 min / day', start: 'Start assessment' }
        : { cont: 'متابعة', goal: 'أرفع علامتي في الامتحان', level: 'أعرف بعض الأساسيات', weak: 'كثيرات الحدود والتحليل', time: '١٠ دقائق / يوم', start: 'ابدأ التقييم' };

      await step('intro', async () => { await go('/intro'); await shot('01-intro-welcome-teacher'); });
      await step('onboarding', async () => {
        await go('/onboarding');
        const picks = [L.goal, null, L.level, L.weak, L.time];
        for (let i = 0; i < 5; i++) {
          if (picks[i]) await page.getByText(picks[i], { exact: true }).click();
          await page.waitForTimeout(500);
          await shot(`02-onboarding-${i + 1}`);
          await page.getByText(i === 4 ? L.start : L.cont, { exact: true }).last().click();
          await page.waitForTimeout(600);
        }
        await page.waitForURL(/right-place/, { timeout: 15000 });
        await page.waitForTimeout(700);
        await shot('03-right-place-hook');
        await page.getByTestId('right-place-great').click();
        await page.waitForURL(/auth/, { timeout: 15000 });
        await page.waitForTimeout(700);
        await shot('04-create-account');
      });
      await step('placement', async () => {
        await go('/placement');
        await shot('05-placement-intro-teacher');
        await page.getByTestId('placement-begin').click();
        const ids = catalog.placementQuestionIds();
        for (let index = 0; index < ids.length; index++) {
          const question = catalog.QUESTION_BY_ID.get(ids[index]);
          if (index === 0) await shot('06-placement-question');
          await page.getByTestId(`learning-option-${question.correct === 0 ? 1 : 0}`).click();
          if (index % 3 !== 0) await page.getByTestId(`learning-option-${question.correct}`).click();
          await page.getByTestId('placement-save-answer').click();
          await page.waitForFunction(
            ({ key, count }) => Object.keys(JSON.parse(localStorage.getItem(key))?.placement?.answers || {}).length === count,
            { key: storageKey, count: index + 1 }, { timeout: 15000 });
        }
        await page.waitForURL(/placement-analyzing/);
        await page.waitForTimeout(900);
        await shot('07-analyzing-teacher');
        await page.waitForURL(/placement-result/, { timeout: 20000 });
        await page.waitForTimeout(800);
        await shot('08-results-breakdown');
        await page.getByTestId('placement-results-plan').click();
        await page.waitForURL(/personalized-plan/);
        await page.waitForTimeout(800);
        await shot('09-plan-reveal-teacher');
        await page.getByTestId('personalized-plan-start').click();
        await page.waitForURL(/subscription/);
        await page.waitForTimeout(800);
        await shot('10-paywall');
        await page.getByTestId('paywall-continue-free').click();
        await page.waitForURL(/notifications-prompt/);
        await shot('11-notifications-prompt');
        if (await page.getByTestId('notifications-not-now').count()) await page.getByTestId('notifications-not-now').click();
        else await page.getByTestId('notifications-continue').click();
      });
      await step('home', async () => {
        await page.locator('[data-testid="home-today-plan"]:visible').first().waitFor({ state: 'visible', timeout: 20000 });
        await page.waitForTimeout(900);
        await shot('12-todays-plan');
        await page.locator('[data-testid="home-today-plan"]:visible').first().evaluate(el => el.scrollIntoView({ block: 'start' }));
        await page.waitForTimeout(500);
        await shot('13-todays-plan-timeline');
      });
      await step('journey', async () => {
        await go('/your-journey');
        await shot('14-your-journey');
      });
      await step('chapter', async () => {
        await go('/chapter?unitId=u1');
        await shot('15-chapter');
        await scrollBy(page, 620);
        await shot('16-chapter-lessons-practice-sets');
      });
      await step('lesson', async () => {
        await go('/lesson-player?unitId=u1&lessonId=u1-l1');
        await shot('17-lesson-player');
        await page.getByText(lang === 'en' ? 'Skip video and go to practice' : 'تخطي الفيديو والانتقال للتدريب', { exact: true }).last().click();
        await page.waitForTimeout(700);
        await shot('18-ready-to-practice');
      });
      await step('summary', async () => {
        await go('/lesson-summary?lessonId=u1-l1&unitId=u1&lessonTitle=Remainder%20Theorem&xpEarned=40');
        await shot('19-lesson-summary');
      });
      await step('practice-hub', async () => { await go('/practice'); await shot('20-practice-hub'); });
      await step('formula-library', async () => { await go('/formula-library'); await shot('21-formula-library'); });
      await step('ai-chat', async () => { await go('/ai-chat'); await shot('22-ai-chat-tab'); });
      await step('progress', async () => { await go('/progress'); await shot('23-progress'); });
      await step('profile', async () => { await go('/profile'); await shot('24-profile'); });
      await context.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(output, 'capture-evidence.json'), JSON.stringify({ viewport: '390x844', captures, failures, errors }, null, 2));
  console.log(JSON.stringify({ captured: captures.length, failures, errors: errors.slice(0, 10) }, null, 2));
}

main().catch(error => { console.error(error); process.exit(1); });
