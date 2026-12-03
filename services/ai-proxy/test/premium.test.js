// Run: node --test services/ai-proxy/test
// express and firebase-admin are stubbed so this only exercises the Premium check.
const test = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');

const originalLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (request === 'express') {
    const fakeApp = { set() {}, use() {}, get() {}, post() {}, listen() {} };
    const express = () => fakeApp;
    express.json = () => () => {};
    return express;
  }
  if (request === 'firebase-admin') return { apps: [], auth() { return {}; } };
  return originalLoad.call(this, request, parent, isMain);
};

process.env.REVENUECAT_SECRET_API_KEY = 'sk_test_fake';
const { premiumInternals } = require('../index.js');
const { isEntitlementActive, requirePremium, premiumCache } = premiumInternals;

function run(uid, rcResponse, extra = {}) {
  premiumCache.clear();
  const calls = [];
  global.fetch = async (url, init) => {
    calls.push({ url, auth: init.headers.Authorization });
    if (rcResponse instanceof Error) throw rcResponse;
    return { ok: rcResponse.status === 200, status: rcResponse.status, json: async () => rcResponse.body };
  };
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(body) { resolve({ status: this.statusCode, body, calls }); },
    };
    requirePremium({ aiUser: { uid, ...extra } }, res, () => resolve({ status: 'next', calls }));
  });
}

const future = new Date(Date.now() + 86_400_000).toISOString();
const past = new Date(Date.now() - 86_400_000).toISOString();

test('entitlement dates', () => {
  assert.equal(isEntitlementActive({ expires_date: null }, Date.now()), true);
  assert.equal(isEntitlementActive({ expires_date: future }, Date.now()), true);
  assert.equal(isEntitlementActive({ expires_date: past }, Date.now()), false);
  assert.equal(isEntitlementActive({ expires_date: past, grace_period_expires_date: future }, Date.now()), true);
  assert.equal(isEntitlementActive(undefined, Date.now()), false);
});

test('active premium passes and uses the server key', async () => {
  const r = await run('user1', { status: 200, body: { subscriber: { entitlements: { premium: { expires_date: future } } } } });
  assert.equal(r.status, 'next');
  assert.match(r.calls[0].url, /subscribers\/user1$/);
  assert.equal(r.calls[0].auth, 'Bearer sk_test_fake');
});

test('expired or refunded premium is refused with 402', async () => {
  const r = await run('user2', { status: 200, body: { subscriber: { entitlements: { premium: { expires_date: past } } } } });
  assert.deepEqual([r.status, r.body.error], [402, 'premium_required']);
});

test('no entitlement is refused with 402', async () => {
  const r = await run('user3', { status: 200, body: { subscriber: { entitlements: {} } } });
  assert.equal(r.status, 402);
});

test('RevenueCat outage fails closed with 503', async () => {
  const r = await run('user4', new Error('network'));
  assert.deepEqual([r.status, r.body.error], [503, 'entitlement_check_unavailable']);
  const r2 = await run('user5', { status: 500, body: {} });
  assert.equal(r2.status, 503);
});

test('anonymous requester is refused', async () => {
  const r = await run('anon:1.2.3.4', { status: 200, body: {} });
  assert.equal(r.status, 401);
});

test('allow-listed tester account passes without a RevenueCat lookup', async () => {
  const result = await run('kbuhWrzCsiVC9Si1QCx7RQN7dEv2', { status: 200, body: { subscriber: { entitlements: {} } } });
  assert.strictEqual(result.status, 'next');
  assert.strictEqual(result.calls.length, 0);
});

test('a non-allow-listed account without Premium is still refused', async () => {
  const result = await run('someone-else', { status: 200, body: { subscriber: { entitlements: {} } } });
  assert.strictEqual(result.status, 402);
});

test('verified tester email passes without a RevenueCat lookup', async () => {
  const result = await run('owner-google-uid', { status: 200, body: { subscriber: { entitlements: {} } } }, { email: 'Halfasatleh@gmail.com', emailVerified: true });
  assert.strictEqual(result.status, 'next');
  assert.strictEqual(result.calls.length, 0);
  const second = await run('owner-uid-2', { status: 200, body: {} }, { email: 'hamapp2025@gmail.com', emailVerified: true });
  assert.strictEqual(second.status, 'next');
});

test('an unverified tester email is treated like any other account', async () => {
  const result = await run('impostor', { status: 200, body: { subscriber: { entitlements: {} } } }, { email: 'hamapp2025@gmail.com', emailVerified: false });
  assert.strictEqual(result.status, 402);
});
