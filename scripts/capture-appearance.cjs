/* Preview-only visual audit. Does not build, sign in, purchase, or seed access. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('/mnt/pid2/node_modules/playwright')); }
const { waitForPreviewReady } = require('./preview-readiness.cjs');
const out = path.resolve('generated-artifacts/snapmath-appearance');
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const browserPath = process.argv[2] || chromium.executablePath();
const only = process.argv.find(arg => arg.startsWith('--only='))?.slice(7).split(',');
const routes = fs.readdirSync('app').filter(f => f.endsWith('.tsx') && !['_layout.tsx', 'ErrorBoundary.tsx'].includes(f))
  .map(f => ({ name: f.slice(0, -4), route: f === 'index.tsx' ? '/' : `/${f.slice(0, -4)}` }))
  .concat(fs.readdirSync('app/(tabs)').filter(f => f.endsWith('.tsx') && f !== '_layout.tsx').map(f => ({
    name: `tab-${f.slice(0, -4)}`, route: f === 'index.tsx' ? '/(tabs)' : `/(tabs)/${f.slice(0, -4)}`,
  })));
for (const item of routes) {
  if (['chapter', 'practice-session', 'exam'].includes(item.name)) item.route += '?unitId=u1';
  if (['lesson-player', 'lesson-feedback', 'lesson-summary'].includes(item.name)) item.route += '?unitId=u1&lessonId=u1-l1';
  if (item.name === 'legal') item.route += '?document=terms';
  if (item.name === 'sound-detail') item.route += '?unitId=u1';
}
routes.push({ name: 'legal-privacy', route: '/legal?document=privacy' });
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--no-sandbox'] });
  const previous = only ? JSON.parse(fs.readFileSync(path.join(out, 'audit.json'), 'utf8')) : null;
  const evidence = previous ? previous.evidence.filter(row => !only.includes(row.name)) : [];
  const assertions = previous ? previous.assertions : [];
  try {
    if (!only) {
    const control = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const settings = await control.newPage();
    await settings.goto(`${origin}/settings`, { waitUntil: 'domcontentloaded' });
    await waitForPreviewReady(settings);
    for (const preference of ['light', 'dark', 'system']) {
      const card = settings.getByTestId(`appearance-${preference}`);
      await card.click();
      await assert.doesNotReject(() => settings.waitForFunction(p => localStorage.getItem('@snapmath_theme_id') === p, preference));
      await settings.waitForFunction(p => document.querySelector(`[data-testid="appearance-${p}"]`)?.getAttribute('aria-checked') === 'true', preference);
      await settings.reload({ waitUntil: 'domcontentloaded' });
      await waitForPreviewReady(settings);
      assert.equal(await settings.getByTestId(`appearance-${preference}`).getAttribute('aria-checked'), 'true');
      for (const os of ['light', 'dark']) {
        await settings.emulateMedia({ colorScheme: os });
        const expected = preference === 'system' ? os : preference;
        await settings.waitForFunction(mode => document.documentElement.style.colorScheme === mode, expected);
        assertions.push({ preference, os, expected, persisted: true, selectedAccessible: true });
      }
    }
    await control.close();
    }
    await Promise.all(['light', 'dark'].flatMap(theme => ['en', 'ar'].map(async lang => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: lang, colorScheme: theme });
      await context.addInitScript(({ theme, lang }) => {
        if (window !== window.top) return;
        localStorage.setItem('@snapmath_theme_id', theme);
        localStorage.setItem('@snapmathacademy_language', lang);
        localStorage.setItem('@snapmath_seen_welcome', '1');
        localStorage.setItem('@snapmath_onboarding_done', '1');
      }, { theme, lang });
      const page = await context.newPage();
      let errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const route of routes) {
        if (only && !only.includes(route.name)) continue;
        errors = [];
        const result = { theme, lang, ...route };
        try {
          await page.goto(`${origin}${route.route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
          result.readiness = await waitForPreviewReady(page);
          const state = await page.evaluate(() => ({
            language: localStorage.getItem('@snapmathacademy_language'),
            appearance: localStorage.getItem('@snapmath_theme_id'),
            colorScheme: document.documentElement.style.colorScheme,
            text: document.body.innerText.slice(0, 1200),
            url: location.pathname,
            horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          }));
          assert.equal(state.language, lang, 'Language changed during capture');
          assert.equal(state.colorScheme, theme);
          Object.assign(result, state);
          const gated = /Unlock the Grade 12 path|is part of Premium|افتح مسار الصف الثاني عشر|ضمن الخطة المميزة/.test(state.text);
          const invalid = /Unmatched Route|Page Not Found/.test(state.text);
          result.status = invalid ? 'invalid-route' : gated ? 'premium-gate-only' : 'rendered';
          result.file = `${theme}-${lang}-${route.name}.jpg`;
          await page.screenshot({ path: path.join(out, result.file), type: 'jpeg', quality: 77 });
          // A second viewport documents lower content, not only initial headers.
          const moved = await page.evaluate(() => {
            const scrolling = [...document.querySelectorAll('*')].filter(e => e.clientHeight > 150 && e.scrollHeight > e.clientHeight + 160 && /auto|scroll/.test(getComputedStyle(e).overflowY));
            const target = scrolling.sort((a, b) => b.clientHeight - a.clientHeight)[0] || document.scrollingElement;
            if (!target || target.scrollHeight <= target.clientHeight + 160) return false;
            target.scrollTop = target.scrollHeight;
            return true;
          });
          if (moved) {
            await page.waitForTimeout(100);
            result.bottomFile = `${theme}-${lang}-${route.name}-bottom.jpg`;
            await page.screenshot({ path: path.join(out, result.bottomFile), type: 'jpeg', quality: 77 });
          }
        } catch (error) { result.status = 'capture-error'; result.error = error.message; }
        result.errors = [...errors];
        evidence.push(result);
        fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify({ assertions, evidence, limits: 'Web preview only. Premium/auth gates are not verification of protected content. No native camera, billing, Apple/Google auth, haptics or device keyboards tested.' }, null, 2));
        console.log(theme, lang, route.name, result.status, result.errors.join(';'));
      }
      await context.close();
    })));
  } finally { await browser.close(); }
  const sections = evidence.sort((a, b) => `${a.name}-${a.theme}-${a.lang}`.localeCompare(`${b.name}-${b.theme}-${b.lang}`)).map(row => {
    const image = file => `<a href="data:image/jpeg;base64,${fs.readFileSync(path.join(out, file)).toString('base64')}" target="_blank"><img loading="lazy" src="data:image/jpeg;base64,${fs.readFileSync(path.join(out, file)).toString('base64')}" alt="${escape(row.name)}"></a>`;
    return `<article><h2>${escape(row.name)}</h2><p>${row.lang.toUpperCase()} · ${row.theme} · ${escape(row.status)}</p>${row.file ? image(row.file) : `<pre>${escape(row.error)}</pre>`}${row.bottomFile ? `<details><summary>Lower content</summary>${image(row.bottomFile)}</details>` : ''}${row.errors.length ? `<pre>${escape(row.errors.join('\n'))}</pre>` : ''}</article>`;
  }).join('');
  fs.writeFileSync(path.join(out, 'gallery.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SnapMath appearance audit</title><style>body{background:#070B17;color:#F1EDE2;font:15px system-ui;margin:24px}header{max-width:1000px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}article{background:#0D1424;border:1px solid #1B2438;border-radius:20px;padding:12px}h1,h2{color:#F8DB92}h2{font-size:18px}img{width:100%;border-radius:12px}pre{white-space:pre-wrap;color:#F07A5E}p,summary{line-height:1.6}</style><header><h1>SnapMath · Light / Dark · EN / AR</h1><p>${evidence.length} route/theme/language captures. Settings were clicked and reloaded; System was checked using real browser color-scheme emulation. Protected screens show their actual gate, not a bypass. Web-only evidence; native purchases, camera, sign-in, haptics and device keyboards remain unverified. Lower content views are expandable.</p></header><main>${sections}</main></html>`);
  const failures = evidence.filter(r => r.status === 'capture-error' || r.status === 'invalid-route' || r.errors.length);
  console.log(JSON.stringify({ captures: evidence.length, settingsAssertions: assertions.length, failures: failures.map(r => ({ name: r.name, theme: r.theme, lang: r.lang, status: r.status, error: r.error, errors: r.errors })), gallery: path.join(out, 'gallery.html') }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
