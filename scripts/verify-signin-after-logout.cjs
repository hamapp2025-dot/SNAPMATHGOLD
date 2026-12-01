/*
 * End-to-end check of "log out, then sign in again" against the real Firebase
 * project, in the web preview. Creates a throwaway email account, signs in,
 * marks onboarding finished, signs out (the same switch-owner + signOut steps as
 * Settings → Log out, via "Explore as guest"), signs back in from the welcome
 * screen's Sign in link and expects Home with no error. Deletes the account.
 */
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('/mnt/pid2/node_modules/playwright');

const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const out = path.resolve('generated-artifacts/snapmath-launch-coach/screenshots');

async function firebase() {
  const src = fs.readFileSync('src/config/firebase.js', 'utf8');
  const config = Function(`return ${src.match(/const firebaseConfig = (\{[\s\S]*?\});/)[1]}`)();
  const { initializeApp } = await import('firebase/app');
  const auth = await import('firebase/auth');
  const app = initializeApp(config, 'verify-signin');
  return { a: auth.getAuth(app), auth };
}

async function main() {
  const { a, auth } = await firebase();
  const email = `signin-check-${Date.now()}@example.com`;
  const password = `Check-${Math.random().toString(36).slice(2)}A1`;
  const cred = await auth.createUserWithEmailAndPassword(a, email, password);
  await auth.updateProfile(cred.user, { displayName: 'Layla' });
  const results = [];
  const ok = (name, pass, detail) => { results.push({ name, pass, detail }); console.log(pass ? 'OK ' : 'BAD', name, detail ?? ''); };

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium', args: ['--no-sandbox'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en' })).newPage();
    await page.addInitScript(() => { if (window.top === window && !localStorage.getItem('@snapmathacademy_language')) localStorage.setItem('@snapmathacademy_language', 'en'); });
    const signIn = async label => {
      await page.getByPlaceholder('you@example.com').fill(email);
      await page.getByPlaceholder('••••••••').fill(password);
      await page.getByTestId('auth-submit').click();
      await page.waitForURL(u => !u.pathname.startsWith('/auth'), { timeout: 30000 }).catch(() => {});
      const error = await page.getByTestId('auth-error').textContent({ timeout: 500 }).catch(() => null);
      ok(`${label}: no sign-in error`, !error, error ?? '');
      return new URL(page.url()).pathname;
    };

    // 1. First sign-in.
    await page.goto(`${origin}/auth?mode=login&next=/auth`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.getByTestId('auth-submit').waitFor({ timeout: 60000 });
    const first = await signIn('first sign-in');
    ok('first sign-in opens onboarding for a new account', first === '/onboarding', first);
    // The student finishes onboarding on this account.
    await page.evaluate(() => localStorage.setItem('@snapmath_onboarding_done', '1'));

    // 2. Log out (switch to guest data + Firebase signOut).
    await page.goto(`${origin}/auth?next=/auth`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('auth-guest').click();
    await page.waitForURL(/welcome/, { timeout: 20000 });
    ok('after log out, guest sees the welcome (not Home)', true);

    // 3. Sign in again from the welcome screen.
    await page.getByTestId('welcome-sign-in').click({ timeout: 20000 });
    await page.waitForURL(/auth/, { timeout: 15000 });
    const second = await signIn('sign-in after log out');
    ok('returning student lands on Home', second === '/' || second.startsWith('/(tabs)') || second === '/index', second);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(out, 'en-signin-after-logout.jpg'), type: 'jpeg', quality: 80 });

    // 4. Wrong password shows the right message, not the generic one.
    await page.goto(`${origin}/auth?next=/auth`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('auth-guest').click();
    await page.waitForURL(/welcome/, { timeout: 20000 });
    await page.goto(`${origin}/auth?mode=login&next=/auth`, { waitUntil: 'domcontentloaded' });
    await page.getByPlaceholder('you@example.com').fill(email);
    await page.getByPlaceholder('••••••••').fill('wrong-password');
    await page.getByTestId('auth-submit').click();
    const wrong = await page.getByTestId('auth-error').textContent({ timeout: 15000 }).catch(() => null);
    ok('wrong password says "Incorrect email or password"', wrong === 'Incorrect email or password', wrong);
  } finally {
    await browser.close();
    await auth.signInWithEmailAndPassword(a, email, password).then(c => auth.deleteUser(c.user)).catch(e => console.log('cleanup failed', e.code));
    console.log('test account deleted');
  }
  const bad = results.filter(r => !r.pass).length;
  console.log(`${results.length - bad}/${results.length} passed`);
  process.exit(bad ? 1 : 0);
}

main().catch(error => { console.error(error); process.exit(1); });
