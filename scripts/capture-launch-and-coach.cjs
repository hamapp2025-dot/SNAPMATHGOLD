/* Launch routing, intro → welcome handoff, default theme and Home coach captures (web preview). */
const fs = require('node:fs');
const path = require('node:path');
const { waitForPreviewReady } = require('./preview-readiness.cjs');
const { chromium } = require('/mnt/pid2/node_modules/playwright');

const output = path.resolve('generated-artifacts/snapmath-launch-coach');
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const checks = [];
const errors = [];

async function main() {
  fs.mkdirSync(path.join(output, 'screenshots'), { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  const scenario = async (name, lang, seed, colorScheme, fn) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: lang, colorScheme });
    await context.addInitScript(([language, values]) => {
      if (window.top !== window) return;
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('@snapmathacademy_language', language);
      for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v);
    }, [lang, seed]);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push({ name, message: error.message }));
    const shot = async label => {
      const file = `${lang}-${name}-${label}.jpg`;
      await page.screenshot({ path: path.join(output, 'screenshots', file), type: 'jpeg', quality: 80 });
      console.log('CAPTURE', file);
    };
    try { await fn(page, shot); } catch (error) {
      checks.push({ name, lang, ok: false, detail: error.message.split('\n')[0] });
      await shot('FAIL').catch(() => {});
    }
    await context.close();
  };
  const record = (name, lang, ok, detail) => { checks.push({ name, lang, ok, detail }); console.log(ok ? 'OK ' : 'BAD', lang, name, detail || ''); };

  for (const lang of (process.env.LANGS || 'en,ar').split(',')) {
    // 1. Fresh install, phone in LIGHT mode: must open dark and go to the intro.
    await scenario('fresh', lang, {}, 'light', async (page, shot) => {
      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.getByTestId('intro-screen').waitFor({ timeout: 60000 });
      await page.waitForTimeout(250);
      await shot('1-intro-start');
      await page.waitForTimeout(700);
      await shot('2-intro-wordmark');
      await page.waitForTimeout(1050);
      await shot('3-intro-into-teacher');
      await page.waitForURL(/welcome/, { timeout: 15000 });
      record('fresh install → intro → welcome', lang, true);
      const bg = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="welcome-screen"]')).backgroundColor);
      record('default theme is dark on a light-mode phone', lang, bg === 'rgb(7, 11, 23)', bg);
      await page.waitForTimeout(400);
      await shot('4-welcome');
    });

    // 2. The owner's situation: guest name + old onboarding flag, journey never finished.
    await scenario('stale-guest', lang, {
      '@snapmath_name': lang === 'ar' ? 'ضيف' : 'Guest',
      '@snapmath_onboarding_done': '1',
      '@snapmath_seen_intro': '1',
      '@snapmath_seen_welcome': '1',
      '@snapmath_theme_id': 'light',
    }, 'light', async (page, shot) => {
      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.getByTestId('intro-screen').waitFor({ timeout: 60000 });
      record('unfinished guest → full onboarding (not Home)', lang, true);
      await page.waitForURL(/welcome/, { timeout: 15000 });
      await page.waitForTimeout(500);
      await shot('welcome');
      const bg = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="welcome-screen"]')).backgroundColor);
      record('legacy Light value ignored', lang, bg === 'rgb(7, 11, 23)', bg);
    });

    // 3. Guest who finished the journey: Home with the big coach video.
    await scenario('home', lang, {
      '@snapmath_name': lang === 'ar' ? 'سارة' : 'Sara',
      '@snapmath_onboarding_done': '1',
      '@snapmath_seen_intro': '1',
      '@snapmath_seen_welcome': '1',
      '@snapmath_journey_stage:guest': 'complete',
    }, 'dark', async (page, shot) => {
      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await waitForPreviewReady(page);
      const panel = page.locator('[data-testid="teacher-video-todayPlan"]:visible').first();
      const count = await page.locator('[data-testid="teacher-video-todayPlan"]').count();
      console.log('panels in DOM', count, await page.evaluate(() => [...document.querySelectorAll('[data-testid="teacher-video-todayPlan"]')].map(e => e.getBoundingClientRect().height)));
      await panel.waitFor({ timeout: 60000 });
      await page.waitForTimeout(1500);
      const box = await panel.boundingBox();
      record('coach video is large', lang, !!box && box.height >= 360, box && `${Math.round(box.width)}x${Math.round(box.height)}`);
      const playing = await page.evaluate(() => {
        const v = [...document.querySelectorAll('[data-testid="teacher-video-todayPlan"] video')].find(x => x.getBoundingClientRect().height > 0);
        return v ? { paused: v.paused, t: v.currentTime, loop: v.loop } : null;
      });
      record('coach video autoplays once (not looping)', lang, !!playing && !playing.paused && !playing.loop, JSON.stringify(playing));
      await shot('home-coach');
    });
  }
  await browser.close();
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({ checks, errors }, null, 2));
  console.log(`checks ${checks.filter(c => c.ok).length}/${checks.length} ok, page errors ${errors.length}`);
  if (errors.length) console.log(JSON.stringify(errors.slice(0, 5), null, 1));
}

main().catch(error => { console.error(error); process.exit(1); });
