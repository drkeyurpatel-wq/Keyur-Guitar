#!/usr/bin/env node
// scripts/gen-icons.mjs — renders the PNG app icons from the SVG sources in icons/.
// Needs Playwright (a development tool only; the app itself has no dependencies):  node scripts/gen-icons.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ICONS = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');

const JOBS = [
  { src: 'icon.svg', out: 'icon-192.png', size: 192 },
  { src: 'icon.svg', out: 'icon-512.png', size: 512 },
  { src: 'icon-maskable.svg', out: 'icon-maskable-192.png', size: 192 },
  { src: 'icon-maskable.svg', out: 'icon-maskable-512.png', size: 512 },
];

const browser = await chromium.launch();
try {
  for (const job of JOBS) {
    const page = await browser.newPage({ viewport: { width: job.size, height: job.size }, deviceScaleFactor: 1 });
    const svg = readFileSync(join(ICONS, job.src), 'utf8');
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${job.size}px;height:${job.size}px}</style>${svg}`);
    await page.screenshot({ path: join(ICONS, job.out), omitBackground: true, clip: { x: 0, y: 0, width: job.size, height: job.size } });
    await page.close();
    console.log(`icons/${job.out}`);
  }
} finally {
  await browser.close();
}
