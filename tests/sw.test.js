import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('offline cache lists every game file', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const files = ['index.html', 'manifest.webmanifest', ...walk('src'), ...walk('icons')];
  for (const f of files) assert.ok(sw.includes(`'./${f}'`), `sw.js is missing ${f}`);
});

test('manifest: portrait, standalone, icons, neutral name', () => {
  const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.orientation, 'portrait'); assert.equal(m.display, 'standalone');
  assert.equal(m.name, 'Family Games');
  assert.ok(m.icons.some((i) => i.sizes === '192x192') && m.icons.some((i) => i.sizes === '512x512'));
});
