// tests/e2e/smoke.mjs — end-to-end smoke test in a real browser (Chromium via Playwright).
//
//   node tests/e2e/smoke.mjs            # the standard run (about three minutes)
//   node tests/e2e/smoke.mjs --full     # also steps through every step of every lesson at both screen sizes
//   node tests/e2e/smoke.mjs --exercise=l2-08:6        # play one lesson exercise (lesson id : step number)
//   node tests/e2e/smoke.mjs --song=pop-paper-boats:tempo   # play one song (id : tempo|wait : correct|wrong|silent|late|noisy)
//   node tests/e2e/smoke.mjs --only=sweep|lessons|play|listen|leave|offline   # one phase (comma-separate for several)
//
// What it does:
//   1. starts its own static server on a free port (nothing else needs to be running);
//   2. sweep   — opens every route, every tool, every chord page, every handbook article, every song and every
//                lesson at 390x844 and 1280x800 and fails on console errors/warnings, uncaught exceptions,
//                failed requests, an empty page or sideways scrolling;
//   3. lessons — steps through lessons with the Next button (first lesson of each level; all with --full);
//   4. play    — plays songs through a fake microphone fed with a generated performance: a melody in Play
//                mode and in Wait-for-me mode, a strummed song in Play mode, and Listen mode. Correct playing
//                must score high, and a deliberately wrong performance must score low;
//   5. leave   — leaves a view in the middle of playing and checks the microphone, sound and animation stop;
//   6. offline — loads the app, cuts the network and checks it still starts and navigates.
//
// Exit code 0 when everything passes, 1 when anything fails, 2 when Playwright is not installed.
// Playwright is the only thing needed beyond Node: `npm i -D playwright && npx playwright install chromium`,
// or point PLAYWRIGHT_PATH at an existing installation.

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const FULL = args.includes('--full');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const EXERCISES = args.filter((a) => a.startsWith('--exercise=')).map((a) => a.slice(11));
const SONG_RUNS = args.filter((a) => a.startsWith('--song=')).map((a) => a.slice(7));
const CUSTOM = EXERCISES.length + SONG_RUNS.length > 0;
const wants = (phase) => !CUSTOM && (!ONLY || ONLY.split(',').includes(phase));

// ---------------------------------------------------------------------------------------------
// Playwright
// ---------------------------------------------------------------------------------------------

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = [process.env.PLAYWRIGHT_PATH, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean);
  for (const name of candidates) {
    try {
      return require(name);
    } catch {
      // try the next place
    }
  }
  return null;
}

const playwright = loadPlaywright();
if (!playwright) {
  console.error('Playwright is not installed. Run `npm i -D playwright && npx playwright install chromium`, or set PLAYWRIGHT_PATH.');
  process.exit(2);
}
const { chromium } = playwright;

// ---------------------------------------------------------------------------------------------
// Static server
// ---------------------------------------------------------------------------------------------

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };

function startServer() {
  const server = http.createServer((req, res) => {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// ---------------------------------------------------------------------------------------------
// App data (imported straight from the repo) and the generated performances
// ---------------------------------------------------------------------------------------------

const { expandChart } = await import(path.join(ROOT, 'js/core/chart.js'));
const { SONGS, getSong } = await import(path.join(ROOT, 'js/data/songs.js'));
const { LEVELS } = await import(path.join(ROOT, 'js/data/curriculum.js'));
const { CHORDS, chordNotes } = await import(path.join(ROOT, 'js/core/music.js'));
const { default: REFERENCE } = await import(path.join(ROOT, 'js/data/reference.js'));
const sig = await import(path.join(ROOT, 'tests/helpers/signal.js'));

const SR = 48000;
const BLIP = 0.5; // a short high note at the start of each recording, used to line the browser up with it
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'guitar-e2e-'));

/**
 * A recording of `songId` being played. variant: 'correct' | 'wrong' (every pitch off) | 'silent' |
 * 'late' (everything exactly 150 ms late, as through Bluetooth headphones) | 'noisy' (correct, in a room
 * with broadband noise about 20 dB below the strums).
 */
function performanceWav(source, variant = 'correct') {
  const chart = expandChart(source);
  const songId = chart.id;
  const spb = 60 / chart.bpm;
  const countIn = chart.beatsPerBar * spb;
  const startAt = BLIP + countIn + 2.0;
  const perfLen = chart.totalBeats * spb;
  const total = startAt + perfLen + 20;
  const buf = new Float32Array(Math.round(total * SR));
  sig.mixInto(buf, sig.pluckedString(76, 0.12, SR, { gain: 0.6 }), Math.round(BLIP * SR));
  const fade = (x, n) => {
    const f = Math.min(n, Math.round(0.02 * SR));
    for (let i = 0; i < f; i++) x[n - 1 - i] *= i / f;
    return x.subarray(0, n);
  };
  if (variant !== 'silent') {
    chart.events.forEach((e, idx) => {
      const at = Math.round((startAt + e.t * spb + (variant === 'late' ? 0.15 : 0)) * SR);
      const next = chart.events[idx + 1];
      const gap = next ? (next.t - e.t) * spb : 2;
      if (e.type === 'note') {
        const len = Math.min(2.0, Math.max(0.25, e.dur * spb + 0.3));
        sig.mixInto(buf, sig.pluckedString(e.midi + (variant === 'wrong' ? 3 : 0), len, SR, { gain: 0.45 }), at);
        return;
      }
      if (e.muted) return; // a muted "chuck" is left out: it is the least reliable thing to synthesise
      const len = Math.min(2.0, Math.max(0.12, gap + 0.01));
      const n = Math.round(len * SR);
      const notes = [...chordNotes(e.chord, chart.capo)].sort((a, b) => (e.dir === 'U' ? a.string - b.string : b.string - a.string));
      (e.dir === 'U' ? notes.slice(0, 4) : notes).forEach((nt, k) => {
        const midi = nt.midi + (variant === 'wrong' ? 1 : 0);
        const tone = sig.pluckedString(midi, len, SR, { gain: e.dir === 'U' ? 0.2 : 0.28, seed: 500 + nt.string * 31 + midi });
        sig.mixInto(buf, fade(tone, n), at + Math.round(k * 0.012 * SR));
      });
    });
  }
  sig.mixInto(buf, sig.noise(total, SR, variant === 'noisy' ? 0.014 : 0.002, 99), 0); // room noise: a little, or a lot
  for (let i = 0; i < buf.length; i++) buf[i] = Math.max(-1, Math.min(1, buf[i]));
  const file = path.join(TMP, `${songId}-${variant}.wav`);
  fs.writeFileSync(file, sig.toWav(buf, SR));
  return { file, chart, spb, countIn, startAt, perfLen };
}

// ---------------------------------------------------------------------------------------------
// Browser helpers
// ---------------------------------------------------------------------------------------------

const failures = [];
const fail = (where, message) => {
  failures.push(`${where}: ${message}`);
  console.error(`  FAIL ${where}: ${message}`);
};
const note = (message) => console.log(message);

const SIZES = [{ name: 'phone', width: 390, height: 844 }, { name: 'desktop', width: 1280, height: 800 }];
const RETURNING = {
  'kg.v1': JSON.stringify({ settings: { unlockAll: true } }),
  'kg.ui.v1': JSON.stringify({ onboarded: true }),
};

async function launch(wavFile) {
  const flags = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
  if (wavFile) flags.push(`--use-file-for-fake-audio-capture=${wavFile}%noloop`);
  return chromium.launch({ args: flags });
}

/** A page that records everything that should never happen. `storage` seeds localStorage before first load. */
async function openPage(browser, base, size, storage = RETURNING, label = '') {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, serviceWorkers: 'block' });
  return instrument(await context.newPage(), context, base, size, storage, label);
}

async function instrument(page, context, base, size, storage, label) {
  const problems = [];
  page.on('console', (m) => {
    if (/Service Worker registration blocked by Playwright/.test(m.text())) return; // this script blocks it on purpose
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`uncaught: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} (${r.failure()?.errorText || 'unknown'})`));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  await page.addInitScript((seed) => {
    window.addEventListener('unhandledrejection', (e) => console.error(`unhandled rejection: ${e.reason && (e.reason.stack || e.reason.message || e.reason)}`));
    if (seed && !sessionStorage.getItem('__seeded')) {
      sessionStorage.setItem('__seeded', '1');
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }
    // Bookkeeping for the "leave mid-play" checks: live sound sources and animation frames.
    window.__probe = { sources: new Set(), started: 0, frames: 0 };
    const Src = window.AudioScheduledSourceNode;
    if (Src) {
      const start = Src.prototype.start;
      Src.prototype.start = function patchedStart(...a) {
        window.__probe.sources.add(this);
        window.__probe.started += 1;
        this.addEventListener('ended', () => window.__probe.sources.delete(this));
        return start.apply(this, a);
      };
    }
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => raf((t) => {
      window.__probe.frames += 1;
      fn(t);
    });
  }, storage);
  const visit = async (hash, { settle = 120 } = {}) => {
    const where = `${label || size.name} ${hash}`;
    const before = problems.length;
    if (page.url() === 'about:blank') await page.goto(`${base}/${hash}`);
    else await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForFunction((h) => document.documentElement.dataset.route !== undefined && location.hash.startsWith(h.split('/').slice(0, 2).join('/')), hash, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(settle);
    const state = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body;
      return {
        text: main.innerText.trim().length,
        notFound: /Page not found/.test(main.innerText),
        broke: /Something went wrong|could not be shown|could not start/.test(main.innerText),
        junk: /\b(undefined|NaN)\b|\[object Object\]/.test(main.innerText),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    if (state.text < 20) fail(where, 'the page is empty');
    if (state.broke) fail(where, 'the page shows an error message');
    if (state.junk) fail(where, 'the page shows "undefined", "NaN" or "[object Object]"');
    if (state.overflow > 1) fail(where, `the page scrolls sideways by ${state.overflow}px`);
    for (const p of problems.slice(before)) fail(where, p);
    return state;
  };
  const drain = (where) => {
    for (const p of problems.splice(0)) fail(where, p);
  };
  return { page, context, visit, problems, drain, close: () => context.close() };
}

// ---------------------------------------------------------------------------------------------
// Phases
// ---------------------------------------------------------------------------------------------

const lessons = LEVELS.flatMap((lv) => lv.lessons.map((l) => ({ ...l, level: lv.level })));

async function sweep(base) {
  const browser = await launch();
  const tools = ['metronome', 'changes', 'strum', 'ear', 'scales', 'fretboard', 'capo', 'backing'];
  const routes = [
    '#/home', '#/learn', '#/songs', '#/tuner', '#/chords', '#/tools', '#/mysongs', '#/mysongs/new', '#/progress', '#/reference', '#/settings',
    ...tools.map((t) => `#/tools/${t}`), '#/tools/changes/G-C',
    ...Object.keys(CHORDS).map((c) => `#/chords/${encodeURIComponent(c)}`),
    ...REFERENCE.map((r) => `#/reference/${r.id}`),
    ...SONGS.map((s) => `#/song/${s.id}`), '#/song/trad-happy-birthday/wait',
    ...lessons.map((l) => `#/lesson/${l.id}`),
  ];
  for (const size of SIZES) {
    // A brand-new learner: the welcome screen, and a locked lesson.
    const fresh = await openPage(browser, base, size, null, `${size.name} (first run)`);
    await fresh.visit('#/home');
    await fresh.visit('#/learn');
    await fresh.visit('#/lesson/l3-01');
    await fresh.visit('#/songs');
    await fresh.close();

    const p = await openPage(browser, base, size);
    const links = new Set();
    for (const route of routes) {
      await p.visit(route, { settle: 60 });
      for (const href of await p.page.evaluate(() => [...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href')))) links.add(href);
    }
    // Every in-app link found on those pages must lead somewhere real.
    const known = new Set(routes);
    const extra = [...links].filter((href) => !known.has(href));
    for (const href of extra) {
      const state = await p.visit(href, { settle: 60 });
      const dead = await p.page.evaluate(() => /Page not found|Lesson not found|No such tool|does not exist|not found/i.test((document.querySelector('main h1, main .empty-state-title, main .callout--warn') || {}).innerText || ''));
      if (state.notFound || dead) fail(`${size.name} ${href}`, 'a link in the app leads to a page that does not exist');
    }
    // The same screens for a left-handed player with animations reduced.
    await p.page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('kg.v1'));
      s.settings.leftHanded = true;
      s.settings.reducedMotion = true;
      localStorage.setItem('kg.v1', JSON.stringify(s));
    });
    await p.page.reload();
    for (const route of ['#/home', '#/lesson/l0-02/2', '#/lesson/l1-05/3', '#/lesson/l3-03/9', '#/lesson/l5-03/3', '#/song/trad-happy-birthday', '#/song/pop-paper-boats', '#/chords/F_barre', '#/tools/scales', '#/tools/fretboard', '#/tuner']) await p.visit(route);
    const unknown = await p.visit('#/no-such-page');
    if (!unknown.notFound) fail(`${size.name} #/no-such-page`, 'an unknown address should show "Page not found"');
    await p.close();
    note(`  ${size.name}: ${routes.length + extra.length + 5} pages opened, ${links.size} distinct links checked`);
  }
  await browser.close();
}

/** Click Next through a whole lesson; → number of steps shown. */
async function walkLesson(p, lesson, sizeName) {
  const where = `${sizeName} lesson ${lesson.id}`;
  await p.visit(`#/lesson/${lesson.id}`, { settle: 60 });
  const next = p.page.locator('.action-bar .btn--lg');
  let shown = 0;
  // On an exercise nobody has tried yet the big button is "Start playing" (it starts the player); moving on
  // without playing is the quiet "Skip this exercise for now" link under the player.
  const forward = async () => {
    const skip = p.page.locator('[data-action="skip-exercise"]:not(.hidden)');
    if (await skip.count()) {
      const label = (await next.innerText()).trim();
      if (label !== 'Start playing') fail(where, `an untried exercise should offer "Start playing", not "${label}"`);
      await skip.click();
    } else await next.click();
  };
  for (let i = 0; i < lesson.steps.length; i++) {
    await forward();
    await p.page.waitForFunction((want) => location.hash === want, `#/lesson/${lesson.id}/${i + 1}`, { timeout: 5000 })
      .catch(() => fail(where, `Next did not reach step ${i + 1} (${lesson.steps[i].type})`));
    await p.page.waitForTimeout(40);
    const state = await p.page.evaluate(() => {
      const body = document.querySelector('.lesson-step');
      return {
        text: body ? body.innerText.trim().length : 0,
        broke: /could not be shown|could not start|not available in this version/.test(body ? body.innerText : ''),
        junk: /\b(undefined|NaN)\b|\[object Object\]/.test(body ? body.innerText : ''),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        hasPlayer: Boolean(document.querySelector('.lesson-step .kgp')),
      };
    });
    const step = lesson.steps[i];
    if (state.text < 10) fail(`${where} step ${i + 1} (${step.type})`, 'the step is empty');
    if (state.broke) fail(`${where} step ${i + 1} (${step.type})`, 'the step shows an error message');
    if (state.junk) fail(`${where} step ${i + 1} (${step.type})`, 'the step shows "undefined", "NaN" or "[object Object]"');
    if (state.overflow > 1) fail(`${where} step ${i + 1} (${step.type})`, `scrolls sideways by ${state.overflow}px`);
    if (step.type === 'exercise' && !state.hasPlayer) fail(`${where} step ${i + 1}`, 'an exercise step did not mount the player');
    p.drain(`${where} step ${i + 1} (${step.type})`);
    shown += 1;
  }
  await forward(); // finish
  await p.page.waitForFunction((id) => location.hash === `#/lesson/${id}`, lesson.id, { timeout: 5000 })
    .catch(() => fail(where, 'the completion screen did not appear'));
  await p.page.waitForTimeout(60);
  const done = await p.page.evaluate((id) => Boolean(JSON.parse(localStorage.getItem('kg.v1') || '{}').lessons?.[id]?.done), lesson.id);
  if (!done) fail(where, 'the lesson was not saved as finished');
  // Tapping through a lesson with exercises without playing any is "read", not "completed": no XP for it yet.
  if (lesson.steps.some((st) => st.type === 'exercise')) {
    const read = await p.page.evaluate((id) => JSON.parse(localStorage.getItem('kg.v1') || '{}').lessons?.[id]?.read === true, lesson.id);
    const says = await p.page.evaluate(() => Boolean(document.querySelector('[data-role="lesson-read"]')));
    if (!read || !says) fail(where, 'a lesson walked through without playing should be saved as "read" and say "Now play it"');
  }
  p.drain(`${where} completion`);
  return shown;
}

async function lessonWalk(base) {
  const browser = await launch();
  const sizes = FULL ? SIZES : [SIZES[0]];
  for (const size of sizes) {
    const p = await openPage(browser, base, size);
    const chosen = FULL ? lessons : LEVELS.map((lv) => ({ ...lv.lessons[0], level: lv.level }));
    let steps = 0;
    for (const lesson of chosen) steps += await walkLesson(p, lesson, size.name);
    // With lessons finished, XP earned and badges awarded, the summary screens have real data to draw.
    for (const route of ['#/home', '#/learn', '#/progress', '#/songs']) await p.visit(route);
    await p.close();
    note(`  ${size.name}: ${chosen.length} lessons, ${steps} steps`);
  }
  await browser.close();
}

/** Press Start so that beat 0 of the chart lands where the performance starts in the recording. */
async function startInSync(page, perf, speed = 1) {
  return page.evaluate(async ({ startAt, BLIP, countIn }) => {
    const { createListener } = await import('/js/audio/listener.js');
    const { getAudioContext, resumeAudio, outputLatency } = await import('/js/audio/context.js');
    await resumeAudio();
    const listener = createListener();
    window.__end = null;
    document.addEventListener('kg:player-end', (e) => { window.__end = e.detail; });
    const blip = new Promise((resolve) => {
      const off = listener.on('onset', (o) => {
        off();
        resolve(o.time);
      });
    });
    await listener.start(); // the recording starts when the microphone opens
    const heardAt = await blip;
    const ctx = getAudioContext();
    const clickAt = heardAt + (startAt - BLIP) - countIn - 0.15 - outputLatency();
    await new Promise((r) => setTimeout(r, Math.max(0, (clickAt - ctx.currentTime) * 1000)));
    document.querySelector('.kgp [data-action="start"]').click();
    window.__syncListener = listener;
    return { late: ctx.currentTime - clickAt };
  }, { startAt: perf.startAt, BLIP, countIn: perf.countIn / speed });
}

async function playSong(base, { songId, mode, variant, expect }) {
  const where = `play ${songId} (${mode}, ${variant})`;
  const perf = performanceWav(getSong(songId), variant);
  const browser = await launch(perf.file);
  const p = await openPage(browser, base, SIZES[0]);
  await p.visit(`#/song/${songId}`);
  await p.page.waitForSelector('.kgp [data-action="start"]');
  await p.page.click(`.kgp [data-mode="${mode}"]`);
  await startInSync(p.page, perf);
  const budget = (perf.countIn + perf.perfLen) * 1000 + (mode === 'wait' ? 90000 : 30000);
  const ended = await p.page.waitForFunction(() => window.__end !== null, null, { timeout: budget }).then(() => true).catch(() => false);
  if (!ended) {
    fail(where, 'the song never finished');
  } else {
    await p.page.waitForTimeout(300);
    const end = await p.page.evaluate(() => window.__end);
    const saved = await p.page.evaluate((id) => JSON.parse(localStorage.getItem('kg.v1') || '{}').songs?.[id], songId);
    const results = await p.page.evaluate(() => Boolean(document.querySelector('.kgp-results:not([hidden])')));
    note(`  ${where}: ${end.hits}/${end.total} hits, accuracy ${(end.accuracy * 100).toFixed(0)}%, ${end.stars} stars`);
    if (expect.min !== undefined && end.accuracy < expect.min) fail(where, `accuracy ${(end.accuracy * 100).toFixed(0)}% is below ${expect.min * 100}%`);
    if (expect.max !== undefined && end.accuracy > expect.max) fail(where, `accuracy ${(end.accuracy * 100).toFixed(0)}% is above ${expect.max * 100}% for a wrong performance`);
    if (!results) fail(where, 'the results screen is not showing');
    if (!saved || !saved.plays) fail(where, 'the play was not saved');
    if (expect.deviceDelay) {
      // Everything late by the same amount is the device, not the player: the results say so and fix it in one tap.
      const text = await p.page.evaluate(() => (document.querySelector('.kgp-results [data-role="device-delay"]') || {}).innerText || '');
      if (!/late by nearly the same amount/.test(text)) fail(where, `the results do not point at device delay: "${text.slice(0, 120)}"`);
      const tips = await p.page.evaluate(() => [...document.querySelectorAll('.kgp-results .tip-list li')].map((li) => li.textContent).join(' '));
      if (/strumming hand|You tend to land a little late/.test(tips)) fail(where, 'the tips still blame the player for a steady device delay');
      const button = await p.page.$('.kgp-results [data-action="fix-delay"]');
      if (!button) fail(where, 'there is no "Adjust for this delay" button');
      else {
        await button.click();
        const ms = await p.page.evaluate(() => JSON.parse(localStorage.getItem('kg.v1') || '{}').settings?.latencyMs);
        if (!(ms >= 110 && ms <= 190)) fail(where, `"Adjust for this delay" set the timing delay to ${ms} ms, expected about 150`);
        else note(`    device delay recognised; one tap set the timing delay to ${ms} ms`);
      }
    }
    await p.page.evaluate(() => window.__syncListener.stop());
    for (const route of ['#/progress', '#/songs', '#/home']) await p.visit(route);
  }
  await p.page.evaluate(() => window.__syncListener && window.__syncListener.stop());
  p.drain(where);
  await p.close();
  await browser.close();
}

/** An exercise inside a lesson, played through the real player: it must pass and the lesson must finish. */
async function lessonExercise(base, lessonId = 'l0-08', stepNumber = 0, { finish = true, min = 0 } = {}) {
  const lesson = lessons.find((l) => l.id === lessonId);
  const index = stepNumber ? stepNumber - 1 : lesson.steps.findIndex((s) => s.type === 'exercise' && s.startMode === 'tempo');
  const step = lesson.steps[index];
  if (!step || step.type !== 'exercise') {
    fail(`lesson ${lessonId} step ${stepNumber}`, 'this step is not an exercise');
    return;
  }
  const where = `lesson exercise ${step.chart.id}`;
  const perf = performanceWav(step.chart, 'correct');
  const browser = await launch(perf.file);
  const p = await openPage(browser, base, SIZES[0]);
  await p.visit(`#/lesson/${lesson.id}/${index + 1}`);
  await p.page.waitForSelector('.lesson-step .kgp [data-action="start"]');
  await p.page.click('.kgp [data-mode="tempo"]');
  await startInSync(p.page, perf);
  const ended = await p.page.waitForFunction(() => window.__end !== null, null, { timeout: (perf.countIn + perf.perfLen) * 1000 + 30000 }).then(() => true).catch(() => false);
  if (!ended) {
    fail(where, 'the exercise never finished');
  } else {
    await p.page.waitForTimeout(300);
    const end = await p.page.evaluate(() => window.__end);
    const passed = await p.page.evaluate(() => /Passed with/.test(document.querySelector('.lesson-step').innerText));
    note(`  ${where}: ${end.hits}/${end.total} hits, accuracy ${(end.accuracy * 100).toFixed(0)}% (pass mark ${step.passAccuracy * 100}%)${passed ? ', lesson step passed' : ''} ${JSON.stringify(end.counts)}`);
    if (!passed) fail(where, 'the lesson did not mark the exercise as passed');
    if (end.accuracy < min) fail(where, `accuracy ${(end.accuracy * 100).toFixed(0)}% is below ${min * 100}%`);
    await p.page.evaluate(() => window.__syncListener.stop());
    if (finish) {
      const next = p.page.locator('.action-bar .btn--lg');
      for (let i = index; i < lesson.steps.length; i++) await next.click();
      await p.page.waitForTimeout(200);
      const saved = await p.page.evaluate((id) => JSON.parse(localStorage.getItem('kg.v1') || '{}').lessons?.[id], lesson.id);
      if (!saved || !saved.done) fail(where, 'the lesson was not saved as finished');
      else if (!(saved.best > 0)) fail(where, 'the lesson score does not include the passed exercise');
    }
  }
  p.drain(where);
  await p.close();
  await browser.close();
}

async function listenMode(base) {
  const where = 'play trad-happy-birthday (listen)';
  const browser = await launch();
  const p = await openPage(browser, base, SIZES[1]);
  await p.visit('#/song/trad-happy-birthday/listen');
  await p.page.waitForSelector('.kgp [data-action="start"]');
  await p.page.evaluate(() => {
    window.__end = null;
    document.addEventListener('kg:player-end', (e) => { window.__end = e.detail; });
  });
  await p.page.click('.kgp [data-action="start"]');
  await p.page.waitForTimeout(4000);
  const mid = await p.page.evaluate(() => ({ phase: document.querySelector('.kgp')?.dataset.phase, sources: window.__probe.started }));
  if (mid.phase !== 'play') fail(where, `expected the player to be playing, it is "${mid.phase}"`);
  if (mid.sources < 5) fail(where, `Listen mode started only ${mid.sources} sounds in four seconds`);
  const ended = await p.page.waitForFunction(() => window.__end !== null, null, { timeout: 60000 }).then(() => true).catch(() => false);
  if (!ended) fail(where, 'Listen mode never reached the end of the song');
  else note(`  ${where}: played to the end`);
  p.drain(where);
  await p.close();
  await browser.close();
}

/** After leaving a view: no microphone, no sound, no animation loop, no play-mode chrome. */
async function expectQuiet(p, where) {
  await p.page.evaluate(() => { location.hash = '#/reference'; });
  await p.page.waitForTimeout(700);
  const a = await p.page.evaluate(async () => {
    const { mic } = await import('/js/audio/mic.js');
    const frames = window.__probe.frames;
    const started = window.__probe.started;
    await new Promise((r) => setTimeout(r, 600));
    return { mic: mic.active, sources: window.__probe.sources.size + (window.__probe.started - started), frames: window.__probe.frames - frames,
      playMode: document.body.classList.contains('play-mode'), canvases: document.querySelectorAll('canvas').length };
  });
  if (a.mic) fail(where, 'the microphone is still on after leaving');
  if (a.sources > 0) fail(where, `${a.sources} sound(s) still playing or newly started after leaving`);
  if (a.frames > 2) fail(where, `an animation loop is still running after leaving (${a.frames} frames in 0.6 s)`);
  if (a.playMode) fail(where, 'the page is still in play mode after leaving');
  p.drain(where);
}

async function leaveMidPlay(base) {
  const browser = await launch();
  const p = await openPage(browser, base, SIZES[0]);
  const press = async (name) => {
    const button = p.page.getByRole('button', { name }).first();
    await button.click({ timeout: 5000 });
  };
  const scenarios = [
    ['song in Play mode', '#/song/pop-paper-boats', async () => {
      await p.page.click('.kgp [data-mode="tempo"]');
      await p.page.click('.kgp [data-action="start"]');
      await p.page.waitForFunction(() => document.querySelector('.kgp')?.dataset.phase === 'play', null, { timeout: 15000 });
    }],
    ['song in Listen mode', '#/song/pop-paper-boats/listen', async () => {
      await p.page.click('.kgp [data-action="start"]');
    }],
    ['lesson exercise', `#/lesson/l1-02/${lessons.find((l) => l.id === 'l1-02').steps.findIndex((s) => s.type === 'exercise') + 1}`, async () => {
      await p.page.click('.kgp [data-action="start"]');
    }],
    ['tuner', '#/tuner', async () => press(/start|listen|microphone/i)],
    ['metronome', '#/tools/metronome', async () => press(/^start/i)],
    ['backing band', '#/tools/backing', async () => press(/^(start|play)/i)],
    ['one-minute changes', '#/tools/changes', async () => press(/^start/i)],
    ['strumming trainer', '#/tools/strum', async () => press(/^start/i)],
  ];
  for (const [name, route, begin] of scenarios) {
    const where = `leave ${name}`;
    await p.visit(route);
    const startedBefore = await p.page.evaluate(() => window.__probe.started);
    try {
      await begin();
    } catch (err) {
      fail(where, `could not start it: ${String(err.message).split('\n')[0]}`);
      continue;
    }
    await p.page.waitForTimeout(2500);
    const busy = await p.page.evaluate(async () => {
      const { mic } = await import('/js/audio/mic.js');
      return { mic: mic.active, sources: window.__probe.started };
    });
    if (!busy.mic && busy.sources === startedBefore) fail(where, 'nothing was running before leaving, so the check proves nothing');
    await expectQuiet(p, where);
  }
  note(`  ${scenarios.length} views left mid-play`);
  await p.close();
  await browser.close();
}

async function offline(base) {
  const where = 'offline';
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } }); // service workers allowed here
  const p = await instrument(await context.newPage(), context, base, SIZES[0], RETURNING, 'offline');
  await p.visit('#/home');
  const ready = await p.page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'no service worker support';
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 20000))]);
    if (!reg) return 'the service worker never became ready';
    for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
    return navigator.serviceWorker.controller ? 'ok' : 'the service worker never took control of the page';
  });
  if (ready !== 'ok') {
    fail(where, ready);
  } else {
    const cached = await p.page.evaluate(async () => {
      const names = await caches.keys();
      let count = 0;
      for (const n of names) count += (await (await caches.open(n)).keys()).length;
      return count;
    });
    p.drain(`${where} (online visit)`);
    await context.setOffline(true);
    await p.page.reload();
    await p.page.waitForSelector('main', { timeout: 10000 }).catch(() => fail(where, 'the app did not start with the network off'));
    await p.page.waitForTimeout(300);
    p.problems.splice(0); // the browser itself logs failed background refreshes while offline
    for (const route of ['#/home', '#/learn', '#/lesson/l0-01/1', '#/lesson/l5-03/2', '#/songs', '#/song/trad-happy-birthday', '#/tuner', '#/chords/G', '#/tools/metronome', '#/reference', '#/progress', '#/settings']) {
      const state = await p.visit(route).catch((err) => ({ text: 0, error: err.message }));
      if (state.error) fail(`${where} ${route}`, state.error);
    }
    await context.setOffline(false);
    note(`  ${cached} files cached; app restarted and 12 pages opened with the network off`);
  }
  await p.close();
  await browser.close();
}

// ---------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------

const server = await startServer();
const base = `http://127.0.0.1:${server.address().port}`;
const started = Date.now();
note(`Serving ${ROOT} at ${base}`);
try {
  if (wants('sweep')) {
    note('Sweep: every page at two screen sizes');
    await sweep(base);
  }
  if (wants('lessons')) {
    note(`Lessons: stepping through ${FULL ? 'every lesson' : 'the first lesson of each level'}`);
    await lessonWalk(base);
  }
  if (wants('play')) {
    note('Play: songs through a fake microphone');
    await playSong(base, { songId: 'trad-happy-birthday', mode: 'tempo', variant: 'correct', expect: { min: 0.85 } });
    await playSong(base, { songId: 'trad-happy-birthday', mode: 'tempo', variant: 'wrong', expect: { max: 0.2 } });
    await playSong(base, { songId: 'trad-happy-birthday', mode: 'wait', variant: 'correct', expect: { min: 0.85 } });
    await playSong(base, { songId: 'trad-amazing-grace-chords', mode: 'tempo', variant: 'correct', expect: { min: 0.8 } });
    await playSong(base, { songId: 'pop-postcard-summer', mode: 'tempo', variant: 'noisy', expect: { min: 0.8 } });
    await playSong(base, { songId: 'trad-happy-birthday', mode: 'tempo', variant: 'late', expect: { deviceDelay: true } });
    await lessonExercise(base);
    await listenMode(base);
  } else if (wants('listen')) {
    await lessonExercise(base);
    await listenMode(base);
  }
  if (wants('leave')) {
    note('Leave: stopping everything when a view is left mid-play');
    await leaveMidPlay(base);
  }
  // Ad-hoc runs: play one exercise or song with a note-perfect synthetic performance and report the score.
  for (const spec of EXERCISES) {
    const [lessonId, stepNumber] = spec.split(':');
    await lessonExercise(base, lessonId, Number(stepNumber) || 0, { finish: false });
  }
  for (const spec of SONG_RUNS) {
    const [songId, mode = 'tempo', variant = 'correct'] = spec.split(':');
    if (!getSong(songId)) fail(`song ${songId}`, 'no such song');
    else await playSong(base, { songId, mode, variant, expect: {} });
  }
  if (wants('offline')) {
    note('Offline: second visit with the network off');
    await offline(base);
  }
} catch (err) {
  fail('smoke test', `crashed: ${err.stack || err.message}`);
} finally {
  server.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}

const seconds = Math.round((Date.now() - started) / 1000);
if (failures.length) {
  console.error(`\n${failures.length} problem(s) in ${seconds} s:`);
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log(`\nAll end-to-end checks passed in ${seconds} s.`);
process.exit(0);
