// The App Hosting build runs `npm ci` with the npm of its own image, not ours.
// Two things broke every build from #794 to #807 and must not come back:
// - a dependency fetched from a URL (npm 12 refuses it: EALLOWREMOTE);
// - an override that forces a version outside a dependent's declared range,
//   so the lock file only works if that npm applies the override the same way
//   (Cloud Build answered EUSAGE "Missing: @grpc/grpc-js@1.9.x").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const root = new URL('../../', import.meta.url);
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('package-lock.json', root), 'utf8'));
const semver = createRequire(new URL('package.json', root))('semver');

test('dependencies come from the npm registry or from files in the repository', () => {
  for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    for (const [name, spec] of Object.entries(pkg[group] ?? {})) {
      assert.ok(!/^(https?:|git[+:]|github:)/.test(spec), `${name} is fetched from ${spec}`);
    }
  }
  for (const [path, entry] of Object.entries(lock.packages)) {
    if (!path || entry.link || !entry.resolved) continue;
    assert.ok(
      entry.resolved.startsWith('https://registry.npmjs.org/') || entry.resolved.startsWith('file:vendor/'),
      `${path} resolves to ${entry.resolved}`,
    );
  }
});

function resolveFrom(path, name) {
  let base = path;
  for (;;) {
    const candidate = (base ? base + '/' : '') + 'node_modules/' + name;
    if (lock.packages[candidate]) return lock.packages[candidate];
    if (!base) return null;
    const cut = base.lastIndexOf('/node_modules/');
    base = cut >= 0 ? base.slice(0, cut) : '';
  }
}

test('the lock file satisfies every declared range without relying on overrides', () => {
  const broken = [];
  for (const [path, entry] of Object.entries(lock.packages)) {
    for (const [name, range] of Object.entries(entry.dependencies ?? {})) {
      if (!semver.validRange(range)) continue;
      const found = resolveFrom(path, name);
      if (found?.version && !semver.satisfies(found.version, range, { includePrerelease: true })) {
        broken.push(`${path || 'root'} wants ${name}@${range}, lock has ${found.version}`);
      }
    }
  }
  assert.deepEqual(broken, []);
});
