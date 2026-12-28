// tests/precache.test.js — the offline file list in sw.js must name exactly the files the app serves.
// If this fails after adding or removing a file, run:  node scripts/gen-precache.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listAppFiles, listedFiles, render, versionOf } from '../scripts/gen-precache.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'sw.js'), 'utf8');

test('every file listed in sw.js exists (a missing file would stop the offline copy from installing)', () => {
  const listed = listedFiles(source);
  assert.ok(listed.length > 20, 'the precache list is filled in');
  assert.deepEqual(listed.filter((f) => !existsSync(join(ROOT, f))), []);
});

test('sw.js lists every app file — run `node scripts/gen-precache.mjs` after adding or removing files', () => {
  const listed = new Set(listedFiles(source));
  const actual = listAppFiles(ROOT);
  assert.deepEqual(actual.filter((f) => !listed.has(f)), [], 'files missing from the precache list');
  assert.equal(new Set(actual).size, actual.length);
  for (const must of ['index.html', 'manifest.webmanifest', 'css/styles.css', 'js/app.js', 'icons/icon-192.png']) assert.ok(listed.has(must), must);
  assert.ok(![...listed].some((f) => f.startsWith('tests/') || f.startsWith('docs/') || f.startsWith('scripts/') || f === 'sw.js'), 'only app files are listed');
});

test('the generator replaces only the marked block and stamps a version', () => {
  const out = render(source, ['index.html', 'js/app.js'], 'abc123');
  assert.match(out, /const VERSION = 'abc123';/);
  assert.deepEqual(listedFiles(out), ['index.html', 'js/app.js']);
  assert.equal(out.split('/* PRECACHE:END */')[1], source.split('/* PRECACHE:END */')[1], 'the worker code is untouched');
  assert.throws(() => render('no markers here', [], 'x'));
  assert.match(versionOf(['index.html'], ROOT), /^[0-9a-f]{12}$/);
});

test('the manifest icons exist', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.ok(manifest.icons.length >= 3);
  for (const icon of manifest.icons) assert.ok(existsSync(join(ROOT, icon.src)), icon.src);
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
});

test('sw.js carries the version of the files as they are now (npm test regenerates it first)', () => {
  // A changed file with an unchanged VERSION would never reach people who already have the app: the
  // worker serves strictly from its versioned cache and only a new version triggers a download.
  const version = /const VERSION = '([^']+)';/.exec(source)[1];
  assert.equal(version, versionOf(listAppFiles(ROOT), ROOT), 'run `node scripts/gen-precache.mjs` (or `npm test`, which does)');
});

test('the worker never rewrites a file of the running version (old and new files must not mix)', () => {
  const code = source.split('/* PRECACHE:END */')[1];
  const cacheFirst = /async function cacheFirst\(event, key\) \{([\s\S]*?)\n\}/.exec(code)[1];
  // Served from the cache → returned as it is: no background download into the same cache.
  assert.match(cacheFirst, /if \(cached\) return cached;/);
  assert.doesNotMatch(cacheFirst.split('if (cached) return cached;')[0], /refresh\(|fetch\(|cache\.put/);
  assert.doesNotMatch(code, /waitUntil\(refresh/);
  // The install is still all-or-nothing, and index.html offers a repair when the app cannot start.
  assert.match(code, /Promise\.all\(PRECACHE\.map/);
  const index = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.match(index, /getRegistrations\(\)/);
  assert.match(index, /caches\.delete/);
  assert.match(index, /Repair and reload/);
});
