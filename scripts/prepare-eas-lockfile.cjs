#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

// Replit validates local installs through its package firewall. Its internal
// tarball host is not reachable by external CI workers. Only rewrite the
// worker's disposable lockfile; preserve versions and integrity verification.
function isExternalBuild(environment) {
  return environment.EAS_BUILD === 'true' || environment.GITHUB_ACTIONS === 'true';
}

function normalizeResolvedUrls(lockfile) {
  const normalized = JSON.parse(JSON.stringify(lockfile));
  let rewritten = 0;

  for (const entry of Object.values(normalized.packages ?? {})) {
    if (typeof entry.resolved !== 'string') continue;
    const url = new URL(entry.resolved);
    if (url.hostname !== 'package-firewall.replit.internal') continue;
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !url.pathname.startsWith('/npm/') ||
      url.username || url.password || url.search || url.hash ||
      !entry.integrity
    ) {
      throw new Error('Unexpected internal registry URL or missing package integrity.');
    }
    entry.resolved = `https://registry.npmjs.org/${url.pathname.slice('/npm/'.length)}`;
    rewritten += 1;
  }

  return { lockfile: normalized, rewritten };
}

if (require.main === module) {
  const checkOnly = process.argv.includes('--check');
  if (!isExternalBuild(process.env) && !checkOnly) {
    console.log('Outside external CI: preserving the local package-firewall lockfile.');
  } else {
    const lockPath = path.resolve(__dirname, '..', 'package-lock.json');
    const result = normalizeResolvedUrls(JSON.parse(fs.readFileSync(lockPath, 'utf8')));
    if (!checkOnly && result.rewritten > 0) {
      fs.writeFileSync(lockPath, `${JSON.stringify(result.lockfile, null, 2)}\n`);
    }
    console.log(
      `${checkOnly ? 'Would normalize' : 'Normalized'} ${result.rewritten} internal registry URLs for external CI; locked versions and integrity hashes preserved.`,
    );
  }
}

module.exports = { normalizeResolvedUrls, isExternalBuild };
