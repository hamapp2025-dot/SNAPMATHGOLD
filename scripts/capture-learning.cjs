/* Isolated guest QA only: genuine UI answers/playback, no paid API or purchases. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { load } = require('./learning-fixtures.cjs');
const { waitForPreviewReady } = require('./preview-readiness.cjs');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('/mnt/pid2/node_modules/playwright')); }
const catalog = load('src/learning/catalog.ts');
const engine = load('src/learning/engine.ts');
const key = engine.learningStorageKey(null);
const out = path.resolve('generated-artifacts/snapmath-learning');
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const mediaOnly = process.argv.includes('--media-only');
const homeOnly = process.argv.includes('--home-only');
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.argv[2] || chromium.executablePath(), headless: true, args: ['--no-sandbox'] });
  const results = mediaOnly || homeOnly ? JSON.parse(fs.readFileSync(path.join(out, 'audit.json'), 'utf8')) : [];
  try {
    await Promise.all(['light', 'dark'].flatMap(theme => ['en', 'ar'].map(async lang => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: lang, timezoneId: 'Asia/Amman', colorScheme: theme });
      await context.addInitScript(({ lang, theme }) => {
        if (window !== window.top) return;
        localStorage.setItem('@snapmathacademy_language', lang);
        localStorage.setItem('@snapmath_theme_id', theme);
        localStorage.setItem('@snapmath_seen_welcome', '1');
        localStorage.setItem('@snapmath_onboarding_done', '1');
      }, { lang, theme });
      const page = await context.newPage();
      const existing = results.find(row => row.theme === theme && row.lang === lang);
      const row = existing || { theme, lang, captures: [], assertions: [], errors: [], limits: ['Synthetic isolated guest, not a real student.', 'No live AI, sign-in, photo uploads, purchases or native device testing.'] };
      if (!existing) results.push(row);
      page.on('pageerror', error => row.errors.push(error.message));
      const saveResults = () => fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify(results, null, 2));
      const state = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);
      const go = async route => {
        await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await waitForPreviewReady(page);
      };
      const shot = async (name, note = '') => {
        if (mediaOnly && !['clip-playing', 'clip-formula-expanded'].includes(name)) return;
        if (homeOnly && name !== 'home-todays-plan') return;
        await page.evaluate(() => document.fonts.ready);
        const file = `${lang}-${theme}-${name}.jpg`;
        await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 80 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        const previous = row.captures.findIndex(image => image.name === name);
        const capture = { name, file, note, overflow };
        if (previous === -1) row.captures.push(capture);
        else row.captures[previous] = capture;
        saveResults();
        console.log('CAPTURE', lang, theme, name);
      };
      const waitAnswers = count => page.waitForFunction(({ key, count }) => Object.keys(JSON.parse(localStorage.getItem(key))?.placement?.answers || {}).length === count, { key, count });
      try {
        await go('/placement');
        await shot('placement-intro');
        await page.getByTestId('placement-begin').click();
        const placementIds = catalog.placementQuestionIds();
        for (let index = 0; index < placementIds.length; index++) {
          const question = catalog.QUESTION_BY_ID.get(placementIds[index]);
          const selected = (question.correct + 1) % question.options.length;
          await page.getByTestId(`learning-option-${selected}`).click();
          assert.equal(await page.getByTestId(`learning-option-${selected}`).getAttribute('aria-checked'), 'true');
          if (index === 0) await shot('placement-question');
          await page.getByTestId('placement-save-answer').click();
          await waitAnswers(index + 1);
          if (index === 2) {
            await page.reload({ waitUntil: 'domcontentloaded' });
            await waitForPreviewReady(page);
            assert.equal(Object.keys((await state()).placement.answers).length, 3);
            row.assertions.push('Assessment resumed after reload with exactly three saved answers.');
          }
        }
        assert((await state()).placement.completedAt);
        assert.equal((await state()).placement.accuracy, 0);
        await shot('placement-result', 'Deliberately incorrect synthetic assessment; not real student results.');
        await go('/(tabs)');
        await page.waitForFunction(k => Object.keys(JSON.parse(localStorage.getItem(k))?.plans || {}).length > 0, key);
        await shot('home-todays-plan');
        let stored = await state();
        let day = Object.keys(stored.plans).sort().at(-1);
        if (homeOnly) {
          await page.getByRole('button', { name: lang === 'ar' ? 'ابدأ خطة اليوم' : 'Start today’s plan', exact: true }).waitFor({ state: 'visible' });
          row.assertions = [...new Set(row.assertions)];
          return;
        }
        if (mediaOnly) {
          await go(`/daily-plan?day=${day}`);
          const clip = catalog.CLIP_BY_ID.get(stored.plans[day].clipId);
          const geometry = () => page.evaluate(() => {
            const video = document.querySelector('video');
            const frame = document.querySelector('[data-testid="daily-concept-frame"]');
            if (!video || !frame) return null;
            const v = video.getBoundingClientRect();
            const f = frame.getBoundingClientRect();
            return { videoWidth: v.width, videoHeight: v.height, frameWidth: f.width, frameHeight: f.height, fit: getComputedStyle(video).objectFit };
          });
          const assertFits = bounds => {
            assert(bounds);
            assert(Math.abs(bounds.videoWidth - bounds.frameWidth) < 1, 'Video width must fit its frame, not retain intrinsic pixels.');
            assert(Math.abs(bounds.videoHeight - bounds.frameHeight) < 1, 'Video height must fit its frame.');
            assert.equal(bounds.fit, 'contain');
          };
          await page.getByTestId('daily-plan-play').click();
          await page.waitForFunction(start => [...document.querySelectorAll('video')].some(video => !video.paused && video.currentTime > start + 1), clip.startSec, { timeout: 45000 });
          const collapsed = await geometry();
          assertFits(collapsed);
          await shot('clip-playing', 'Actual advancing video; explicit fitted 16:9 canvas, not intrinsic-size cropping.');
          await page.waitForFunction(start => [...document.querySelectorAll('video')].some(video => !video.paused && video.currentTime > start + 65), clip.startSec, { timeout: 95000 });
          await page.getByTestId('daily-plan-expand').click();
          await page.locator('video').scrollIntoViewIfNeeded();
          const expanded = await geometry();
          assertFits(expanded);
          assert(expanded.frameHeight > collapsed.frameHeight);
          await shot('clip-formula-expanded', 'Actual formula frame after 65 seconds; complete original artwork fitted without cropping or font changes.');
          row.mediaLayout = { collapsed, expanded };
          row.assertions = [...new Set([...row.assertions, 'Verified fitted video bounds in both 16:9 and expanded modes; no intrinsic-size formula cropping.'])];
          return;
        }
        const runPlan = async (day, prefix, capturePlayback) => {
          await go(`/daily-plan?day=${day}`);
          let stored = await state();
          const plan = stored.plans[day];
          const clip = catalog.CLIP_BY_ID.get(plan.clipId);
          await shot(`${prefix}-poster`, prefix === 'next-day' ? 'Next-day QA clock simulation.' : '');
          await page.getByTestId('daily-plan-play').click();
          await page.waitForFunction(start => [...document.querySelectorAll('video')].some(video => !video.paused && video.currentTime > start + 1), clip.startSec, { timeout: 45000 });
          if (capturePlayback) {
            await shot('clip-playing', 'Actual advancing video, not a mocked player.');
            await page.waitForFunction(({ key, day, start }) => JSON.parse(localStorage.getItem(key))?.plans?.[day]?.clipPositionSec > start + 5, { key, day, start: clip.startSec }, { timeout: 25000 });
            await page.getByTestId('daily-plan-pause').click();
            const savedPosition = (await state()).plans[day].clipPositionSec;
            await page.reload({ waitUntil: 'domcontentloaded' });
            await waitForPreviewReady(page);
            assert.equal((await state()).plans[day].lessonDone, false);
            await page.getByTestId('daily-plan-play').click();
            await page.waitForFunction(position => [...document.querySelectorAll('video')].some(video => !video.paused && video.currentTime >= position - 0.5), savedPosition, { timeout: 45000 });
            row.assertions.push(`Actual clip playback resumed after reload at saved ${savedPosition.toFixed(1)}s.`);
            await page.waitForFunction(start => [...document.querySelectorAll('video')].some(video => !video.paused && video.currentTime > start + 65), clip.startSec, { timeout: 95000 });
            await page.getByTestId('daily-plan-expand').click();
            await page.locator('video').scrollIntoViewIfNeeded();
            await shot('clip-formula-expanded', 'Actual formula frame after 65 seconds; original math artwork and fonts preserved.');
          }
          await page.waitForFunction(({ key, day }) => JSON.parse(localStorage.getItem(key))?.plans?.[day]?.lessonDone === true, { key, day }, { timeout: 150000 });
          row.assertions.push(`${prefix}: bounded clip completed naturally and opened practice.`);
          await shot(`${prefix}-practice`);
          for (const kind of ['practice', 'review']) {
            const ids = kind === 'practice' ? plan.practiceIds : plan.reviewIds;
            for (let i = 0; i < ids.length; i++) {
              const question = catalog.QUESTION_BY_ID.get(ids[i]);
              if (kind === 'review' && i === 0) await shot(`${prefix}-review`, plan.reviewKind === 'scheduled' ? 'Genuinely due questions under the labelled next-day QA clock.' : 'Quick recall, correctly not called a scheduled review.');
              await page.getByTestId(`learning-option-${question.correct}`).click();
              await page.getByTestId('daily-save-answer').click();
              await page.waitForFunction(({ key, day, kind, id }) => JSON.parse(localStorage.getItem(key))?.attempts?.some(a => a.planDay === day && a.kind === kind && a.questionId === id), { key, day, kind, id: question.id });
              if (i === 0 && kind === 'practice') await shot(`${prefix}-feedback`);
              await page.getByTestId('daily-feedback-continue').click();
            }
          }
          stored = await state();
          assert.equal(engine.planProgress(stored, stored.plans[day]).complete, true);
          await shot(`${prefix}-complete`, 'Synthetic QA answers; displayed results are calculated, not seeded.');
          await page.reload({ waitUntil: 'domcontentloaded' });
          await waitForPreviewReady(page);
          assert.equal(engine.planProgress(await state(), (await state()).plans[day]).complete, true);
          row.assertions.push(`${prefix}: all three plan steps persisted after reload.`);
          return stored;
        };
        stored = await runPlan(day, 'today', true);
        await go('/progress');
        await shot('progress');
        const summary = engine.learningSummary(stored, catalog.LEARNING_SKILLS, day);
        assert(summary.improvement >= 0);
        row.summary = summary;
        await go('/practice-session?unitId=u1');
        const prompt = page.locator('[data-testid^="practice-question-"]');
        await prompt.waitFor({ state: 'visible' });
        const question = catalog.QUESTION_BY_ID.get((await prompt.getAttribute('data-testid')).slice('practice-question-'.length));
        assert(question, 'The normal practice question must map to learning evidence.');
        await page.getByTestId(`practice-option-${(question.correct + 1) % question.options.length}`).click();
        await page.getByTestId('practice-submit').click();
        await page.waitForFunction(({ key, id }) => JSON.parse(localStorage.getItem(key))?.attempts?.some(attempt => attempt.id.startsWith('practice:') && attempt.questionId === id && !attempt.correct), { key, id: question.id });
        await shot('normal-practice-feedback');
        row.assertions.push('A genuine miss in normal practice persisted into the shared spaced-review queue.');
        if (page.clock?.setFixedTime) {
          await page.clock.setFixedTime(new Date(Date.now() + 86400000));
          await go('/(tabs)');
          const tomorrow = engine.addDays(day, 1);
          await page.waitForFunction(({ key, day }) => !!JSON.parse(localStorage.getItem(key))?.plans?.[day], { key, day: tomorrow });
          assert.equal((await state()).plans[tomorrow].reviewKind, 'scheduled');
          await runPlan(tomorrow, 'next-day', false);
          row.assertions.push('Missed questions returned on their scheduled next day; clock simulation labelled.');
        }
        await go('/check-work');
        await shot('own-work-premium-gate', 'Actual Premium gate; signed-in paid feedback not exercised.');
        assert.equal(row.errors.length, 0, row.errors.join('\n'));
      } catch (error) {
        row.failure = error.stack || error.message;
        await shot('failure').catch(() => {});
        console.error('FAIL', lang, theme, row.failure);
      } finally {
        saveResults();
        await context.close();
      }
    })));
  } finally { await browser.close(); }
  const sections = results.map(row => `<section><h2>${row.lang.toUpperCase()} · ${row.theme}</h2><ul>${row.assertions.map(value => `<li>${escape(value)}</li>`).join('')}</ul>${row.failure ? `<pre>${escape(row.failure)}</pre>` : ''}<main>${row.captures.map(image => `<article><h3>${escape(image.name)}</h3><p>${escape(image.note)}</p><img loading="lazy" src="data:image/jpeg;base64,${fs.readFileSync(path.join(out, image.file)).toString('base64')}" alt="${escape(image.name)}"></article>`).join('')}</main></section>`).join('');
  fs.writeFileSync(path.join(out, 'gallery.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SnapMath learning flow</title><style>body{background:#070B17;color:#F1EDE2;font:15px system-ui;padding:18px}h1,h2,h3{color:#F8DB92}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}article{background:#0D1424;border:1px solid #1B2438;border-radius:20px;padding:12px}img{width:100%;border-radius:12px}p,li{line-height:1.5}pre{white-space:pre-wrap;color:#F07A5E}</style><h1>SnapMath · connected learning flow</h1><p>EN/AR × Light/Dark. Isolated synthetic guest accounts, real UI answers and actual video playback. Assessment misses are deliberate QA fixtures. Next-day review uses a labelled test clock, not invented student history. No live AI requests, uploads, sign-in or purchases. Premium feedback screens remain gated.</p>${sections}</html>`);
  console.log(JSON.stringify({ cases: results.length, captures: results.reduce((n, row) => n + row.captures.length, 0), failures: results.filter(row => row.failure).map(row => ({ lang: row.lang, theme: row.theme, failure: row.failure })), gallery: path.join(out, 'gallery.html') }, null, 2));
  if (results.some(row => row.failure)) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
