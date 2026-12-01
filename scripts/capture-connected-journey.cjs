/* Bilingual, isolated guest screenshots of the real student learning journey. */
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./learning-fixtures.cjs');
const { waitForPreviewReady } = require('./preview-readiness.cjs');
const { chromium } = require('/mnt/pid2/node_modules/playwright');

const catalog = load('src/learning/catalog.ts');
const engine = load('src/learning/engine.ts');
const storageKey = engine.learningStorageKey(null);
const output = path.resolve('generated-artifacts/snapmath-boldvoice-flow');
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const captures = [];
const errors = [];
const safe = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

async function main() {
  fs.mkdirSync(path.join(output, 'screenshots'), { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium',
    headless: true,
    args: ['--no-sandbox'],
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
      page.on('pageerror', error => errors.push({ lang, message: error.message }));
      const go = async route => {
        await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
        await waitForPreviewReady(page);
      };
      const shot = async (name, note = '', fullPage = false) => {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1600); // let entrance animations finish
        const filename = `${lang}-${name}.jpg`;
        await page.screenshot({
          path: path.join(output, 'screenshots', filename),
          type: 'jpeg',
          quality: 78,
          fullPage,
        });
        captures.push({ lang, name, note, file: `screenshots/${filename}`, url: page.url() });
        console.log('CAPTURE', filename);
      };

      const labels = lang === 'en'
        ? {
            continue: 'Continue',
            welcomeContinue: 'Continue learning',
            start: 'Start assessment',
            studyGoal: 'Improve my exam score',
            goal: '10 min / day',
            level: 'I know some of the basics',
            analyzing: 'Finding your starting point',
          }
        : {
            continue: 'متابعة',
            welcomeContinue: 'متابعة التعلّم',
            start: 'ابدأ التقييم',
            studyGoal: 'أرفع علامتي في الامتحان',
            goal: '١٠ دقائق / يوم',
            level: 'أعرف بعض الأساسيات',
            analyzing: 'نرتّب نقطة بدايتك',
          };

      try {
        await go('/welcome?next=%2Fonboarding');
        await shot('welcome', 'Existing SnapMath welcome screen in the current theme.');
        await page.getByText(labels.welcomeContinue, { exact: true }).last().click();
        await page.waitForURL(/onboarding/);
        // Onboarding auto-advances after a single choice; step 2 has a Continue button.
        const picks = ['exam-score', null, 'developing', 'not-sure', '10'];
        for (let step = 1; step <= 5; step++) {
          await page.waitForTimeout(700);
          await shot(`onboarding-${step}`, 'Onboarding step with its teacher clip slot.');
          if (picks[step - 1]) await page.getByTestId(`onboarding-option-${picks[step - 1]}`).click();
          else await page.getByTestId('onboarding-continue').click();
          await page.waitForTimeout(900);
        }
        await page.waitForURL(/right-place/, { timeout: 15000 });
        await page.waitForTimeout(900);
        await shot('right-place', 'Softened claim; trimmed hook clip.', true);
        await page.getByTestId('right-place-great').click();
        await page.waitForURL(/placement/);
        await shot('placement-intro');
        await page.getByTestId('placement-begin').click();
        const placementIds = catalog.placementQuestionIds();
        for (let index = 0; index < placementIds.length; index++) {
          const question = catalog.QUESTION_BY_ID.get(placementIds[index]);
          if (index === 0) await shot('placement-question');
          await page.getByTestId(`learning-option-${question.correct}`).click();
          await page.waitForFunction(
            ({ key, count }) => Object.keys(JSON.parse(localStorage.getItem(key))?.placement?.answers || {}).length === count,
            { key: storageKey, count: index + 1 },
            { timeout: 15000 },
          );
        }
        await page.waitForURL(/placement-analyzing/);
        await page.waitForTimeout(600);
        if (/placement-analyzing/.test(page.url())) await shot('placement-analyzing', 'Analyzing screen with its teacher clip.');
        await page.waitForURL(/placement-result/, { timeout: 15000 });
        await shot('placement-result', 'Topic breakdown is derived from the saved assessment answers.');
        await page.getByTestId('placement-results-plan').click();
        await page.waitForURL(/personalized-plan/);
        await shot('personalized-plan');
        await page.getByTestId('personalized-plan-start').click();
        await page.waitForURL(/auth/);
        await page.waitForTimeout(700);
        await shot('signup-after-plan', 'Sign-up after the plan reveal, with the guest option.', true);
        await page.getByTestId('auth-guest').click();
        await page.waitForURL(/subscription/);
        await shot('onboarding-paywall', 'Onboarding paywall follows the plan reveal; billing is not purchased in screenshot QA.', true);
        if (await page.getByTestId('paywall-continue-free').count()) {
          await page.getByTestId('paywall-continue-free').scrollIntoViewIfNeeded();
          await shot('onboarding-paywall-details', 'Scrolled paywall footer with continue-free, renewal terms, restore and legal links.');
          await page.getByTestId('paywall-terms').scrollIntoViewIfNeeded();
          await shot('onboarding-paywall-legal', 'Renewal disclosure and restore, Terms and Privacy links.');
        }
        await page.getByTestId('paywall-continue-free').click();
        await page.waitForURL(/notifications-prompt/);
        await shot('notifications-prompt', 'Web preview reports reminders as unsupported; no permission is claimed.');
        if (await page.getByTestId('notifications-not-now').count()) {
          await page.getByTestId('notifications-not-now').click();
        } else {
          await page.getByTestId('notifications-continue').click();
        }
        await page.getByText(lang === 'en' ? 'Your learning path' : 'مسارك القادم', { exact: true })
          .last().waitFor({ state: 'visible', timeout: 15000 });
        await page.waitForTimeout(900);
        await shot('home-daily-plan');
        await page.mouse.wheel(0, 560);
        await page.waitForTimeout(400);
        await page.getByText(lang === 'en' ? 'Your learning path' : 'مسارك القادم', { exact: true }).last()
          .evaluate(element => element.scrollIntoView({ behavior: 'instant', block: 'start' }));
        await page.waitForTimeout(400);
        await shot('home-learning-path');
        await go('/lesson-player?unitId=u1&lessonId=u1-l1');
        await shot('main-lesson-player', 'Existing full lesson player, with its formula rendering left unchanged.');

        const state = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
        const day = Object.keys(state.plans).sort().at(-1);
        const plan = state.plans[day];
        const clip = catalog.CLIP_BY_ID.get(plan.clipId);
        await go(`/daily-plan?day=${day}`);
        await shot('lesson-poster', 'Selected curriculum clip poster, before playback.');
        await page.getByTestId('daily-plan-play').click();
        const video = page.locator('video:not([src*="teacher-videos"])').first();
        await video.waitFor({ state: 'visible', timeout: 20000 });
        await page.waitForFunction(
          () => {
            const item = document.querySelector('video:not([src*="teacher-videos"])');
            return !!item && item.readyState >= 2 && !item.paused && item.currentTime > 0;
          },
          null,
          { timeout: 30000 },
        );
        await page.waitForTimeout(1200);
        await shot('lesson-playing', 'Actual bundled media; screenshot QA seeks near the clip boundary to reach later states promptly.');
        const duration = await video.evaluate(item => item.duration);
        if (duration < clip.endSec) {
          throw new Error(`Video duration ${duration} is shorter than the selected clip boundary ${clip.endSec}.`);
        }
        await video.evaluate((item, end) => { item.currentTime = Math.max(0, end - 0.45); }, clip.endSec);
        await page.waitForFunction(
          ({ key, day }) => JSON.parse(localStorage.getItem(key))?.plans?.[day]?.lessonDone === true,
          { key: storageKey, day },
          { timeout: 20000 },
        );
        await shot('guided-practice', 'The selected clip boundary opened its aligned daily practice.');

        let firstMiss = true;
        for (const [kind, questionIds] of [['practice', plan.practiceIds], ['review', plan.reviewIds]]) {
          for (const questionId of questionIds) {
            const question = catalog.QUESTION_BY_ID.get(questionId);
            if (firstMiss && kind === 'practice') {
              const wrong = (question.correct + 1) % question.options.length;
              await page.getByTestId(`learning-option-${wrong}`).click();
              await page.getByTestId('daily-save-answer').click();
              await page.getByText(lang === 'en' ? 'Let’s work through it' : 'لنراجع الفكرة', { exact: true })
                .waitFor({ state: 'visible', timeout: 12000 });
              await shot('instant-feedback-and-retry', 'A synthetic incorrect attempt shows the real hint and retry interface.');
              await page.getByTestId(`learning-option-${question.correct}`).click();
              await page.getByText(lang === 'en' ? 'Save retry' : 'حفظ المحاولة', { exact: true }).last().click();
              await page.waitForFunction(
                ({ key, id }) => JSON.parse(localStorage.getItem(key))?.attempts?.some(item => item.kind === 'retry' && item.questionId === id),
                { key: storageKey, id: question.id },
                { timeout: 15000 },
              );
              await shot('retry-feedback');
              firstMiss = false;
            } else {
              await page.getByTestId(`learning-option-${question.correct}`).click();
              await page.getByTestId('daily-save-answer').click();
            }
            await page.getByTestId('daily-feedback-continue').click();
            await page.waitForTimeout(120);
          }
        }

        const completed = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
        if (!engine.planProgress(completed, completed.plans[day]).complete) {
          throw new Error('The daily plan did not reach its completed state.');
        }
        await shot('daily-session-complete');
        await page.getByTestId('daily-plan-results').click();
        await page.waitForURL(/journey-results/);
        await page.getByTestId('journey-results-continue').waitFor({ state: 'visible', timeout: 15000 });
        await shot('journey-results');
        const xpBeforeReload = await page.evaluate(() => localStorage.getItem('@snapmath_xp_total'));
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForPreviewReady(page);
        await page.getByTestId('journey-results-continue').waitFor({ state: 'visible', timeout: 15000 });
        const xpAfterReload = await page.evaluate(() => localStorage.getItem('@snapmath_xp_total'));
        if (xpBeforeReload !== xpAfterReload) throw new Error('Reopening results changed the saved XP total.');
        await go('/(tabs)/progress');
        await shot('progress-weekly');
        await page.getByText(lang === 'en' ? 'This week' : 'هذا الأسبوع', { exact: true }).scrollIntoViewIfNeeded();
        await shot('progress-weekly-detail');
        await page.getByText(lang === 'en' ? 'Skill mastery' : 'إتقان المهارات', { exact: true }).scrollIntoViewIfNeeded();
        await shot('progress-skill-mastery');
        await go('/settings');
        await shot('settings-theme-language');
        await page.getByText(lang === 'en' ? 'DAILY GOAL' : 'هدفك اليومي', { exact: true }).last()
          .evaluate(element => element.scrollIntoView({ behavior: 'instant', block: 'start' }));
        await page.waitForTimeout(400);
        await shot('daily-reminder-settings');
        await go('/check-work');
        await shot('student-work-feedback-access');
      } catch (error) {
        errors.push({ lang, message: error.stack || error.message, currentUrl: page.url() });
        console.error('FLOW ERROR', lang, error.message);
        await page.screenshot({
          path: path.join(output, 'screenshots', `${lang}-capture-failure.jpg`),
          type: 'jpeg',
          quality: 78,
        }).catch(() => {});
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  const titles = {
    welcome: 'Welcome / أهلاً بك',
    'onboarding-1': 'Learning goal / هدف التعلّم',
    'onboarding-2': 'Motivation / التحفيز',
    'onboarding-3': 'Starting level / المستوى الأولي',
    'onboarding-4': 'Founder note / رسالة المؤسس',
    'onboarding-5': 'Daily time / الوقت اليومي',
    'placement-intro': 'Placement intro / مقدمة تحديد المستوى',
    'placement-question': 'Placement question / سؤال تحديد المستوى',
    'placement-analyzing': 'Analyzing answers / تحليل الإجابات',
    'placement-result': 'Placement result / نتيجة التقييم',
    'personalized-plan': 'Personal plan reveal / الخطة الشخصية',
    'onboarding-paywall': 'Premium trial paywall / اشتراك بريميوم',
    'onboarding-paywall-details': 'Paywall details / تفاصيل الاشتراك',
    'onboarding-paywall-legal': 'Renewal and legal links / التجديد والروابط القانونية',
    'notifications-prompt': 'Reminder opt-in / تفعيل التذكير',
    'home-daily-plan': 'Home / الرئيسية',
    'home-learning-path': 'Upcoming lesson path / مسار الدروس',
    'main-lesson-player': 'Full lesson player / مشغل الدرس',
    'lesson-poster': 'Lesson poster / ملصق الدرس',
    'lesson-playing': 'Lesson playing / الدرس قيد التشغيل',
    'guided-practice': 'Guided practice / التدريب الموجّه',
    'instant-feedback-and-retry': 'Feedback and retry / الملاحظات وإعادة المحاولة',
    'retry-feedback': 'After retry / بعد إعادة المحاولة',
    'daily-session-complete': 'Session complete / إتمام جلسة اليوم',
    'journey-results': 'Journey results / نتيجة المسار',
    'progress-weekly': 'Progress and weekly activity / التقدم والنشاط الأسبوعي',
    'progress-weekly-detail': 'Weekly report / التقرير الأسبوعي',
    'progress-skill-mastery': 'Skill mastery / إتقان المهارات',
    'daily-reminder-settings': 'Daily goal reminder / تذكير الهدف اليومي',
    'settings-theme-language': 'Theme and language settings / إعدادات المظهر واللغة',
    'student-work-feedback-access': 'Student work feedback access / الوصول إلى ملاحظات الحل',
  };
  const cards = captures.map(capture => {
    const source = fs.readFileSync(path.join(output, capture.file)).toString('base64');
    return `<article><h2>${safe(titles[capture.name] || capture.name)} · ${capture.lang.toUpperCase()}</h2><p>${safe(capture.note)}</p><img alt="${safe(capture.name)} ${capture.lang}" src="data:image/jpeg;base64,${source}"></article>`;
  }).join('');
  const gallery = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SnapMath · BoldVoice connected journey</title><style>:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#070B17;color:#F1EDE2;font:15px/1.55 system-ui,sans-serif}header{padding:28px;max-width:1100px;margin:auto}h1{font-size:30px;color:#F8DB92}main{padding:0 20px 36px;max-width:1100px;margin:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}article{background:#0D1424;border:1px solid #1B2438;border-radius:20px;padding:14px}h2{font-size:16px;color:#EFBC45;margin:3px 0 8px}p{color:#969CAE;font-size:13px;min-height:38px}img{display:block;width:100%;border-radius:12px;border:1px solid #1D263A}aside{padding:14px;border:1px solid #1B2438;border-radius:16px;color:#969CAE;background:#0D1424}</style><header><h1>SnapMath · connected BoldVoice flow</h1><aside>Dark-theme EN/AR captures at 390 × 844. These use isolated synthetic guest accounts and synthetic assessment answers. Playback is real bundled media; screenshot QA seeks near the clip boundary to capture later screens promptly. The gallery does not represent a paid AI response, authenticated account, purchase, or native-device behavior. Math rendering was not changed.</aside><p>${captures.length} screenshots · ${errors.length} capture/runtime issues.</p></header><main>${cards}</main></html>`;
  fs.writeFileSync(path.join(output, 'gallery.html'), gallery);
  fs.writeFileSync(path.join(output, 'capture-evidence.json'), JSON.stringify({
    viewport: '390x844',
    screenshots: captures,
    errors,
  }, null, 2));
  console.log(JSON.stringify({
    screenshots: captures.length,
    errors,
    gallery: path.join(output, 'gallery.html'),
  }, null, 2));
  if (errors.length) process.exitCode = 1;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
