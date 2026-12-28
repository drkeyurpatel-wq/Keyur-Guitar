// ui/highway.js — the guitar-hero style note highway (canvas 2D).
//
// Everything travels down a perspective track towards a glowing strike line; play it when it lands.
//   Note charts   six colour-coded string lanes (string 6 on the left, like a chord box), gems carry the
//                 fret number, long notes drag a sustain tail.
//   Strum charts  a chord lane (a card with the chord name + mini chord box arrives exactly on the change),
//                 a count lane ("1 & 2 &"), and a DOWN lane and an UP lane with big arrows (muted = ✕).
// The owner of the clock calls render(beatNow) every frame. setResult() / flash() start short effects;
// if nobody is rendering (paused, wait mode) the highway repaints itself until they have finished.

import { expandChart } from '../core/chart.js';
import { getChord, STRING_NAMES } from '../core/music.js';
import { cssVar } from '../core/dom.js';
import { chordLayout, chordLabel } from './diagrams.js';

const TAU = Math.PI * 2;
const HIT = new Set(['perfect', 'good', 'early', 'late']);
const STRING_FALLBACK = ['#e5484d', '#f5a524', '#f2d94e', '#3dd68c', '#4cc2ff', '#b18cff']; // string 6 → 1
const STRING_WIDTH = [3.4, 2.9, 2.4, 1.9, 1.5, 1.2];
const INK = [13, 11, 9];
const SUB_LABELS = { 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'] };

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function parseColor(str, fallback = [255, 255, 255]) {
  const s = String(str || '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16));
  m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return fallback;
}
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WHITE = [255, 255, 255];

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function readColors() {
  const get = (name, fb) => parseColor(cssVar(name, fb), parseColor(fb));
  return {
    strings: STRING_FALLBACK.map((fb, idx) => get(`--string-${6 - idx}`, fb)),
    primary: get('--primary', '#f5a524'),
    ok: get('--ok', '#2dd4bf'),
    err: get('--err', '#ff7a6b'),
    warn: get('--warn', '#f2d94e'),
    info: get('--info', '#4cc2ff'),
    text: get('--text', '#f7f0e8'),
    dim: get('--text-dim', '#c2b6a8'),
    faint: get('--text-faint', '#978a7b'),
    surface: get('--surface', '#1e1a17'),
    surface3: get('--surface-3', '#342d28'),
    font: cssVar('--font', '') || 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  };
}

function resultColor(C, kind) {
  switch (kind) {
    case 'perfect': case 'good': case 'ok': case 'hit': case 'success': return C.ok;
    case 'early': case 'late': case 'warn': return C.warn;
    case 'wrong': case 'miss': case 'err': case 'error': return C.err;
    case 'beat': case 'tick': return C.text;
    default: return C.primary;
  }
}

/** Smallest number of equal slots per beat that every event time falls on (1, 2, 3, 4 or 6). */
function detectSubdivision(events) {
  for (const sub of [1, 2, 3, 4, 6]) {
    if (events.every((e) => Math.abs(e.t * sub - Math.round(e.t * sub)) < 1e-3)) return sub;
  }
  return 4;
}

/** Draws a chord box into a rectangle. Used for the travelling chord cards and the side panels. */
function drawChordBox(ctx, shape, x, y, w, h, { C, leftHanded = false, showFingers = true } = {}) {
  const lay = chordLayout(shape);
  const labelW = lay.baseFret > 1 ? w * 0.2 : 0;
  const gw = (w - labelW) * 0.84;
  const sp = gw / 5;
  const left = x + (w - labelW - gw) / 2;
  const top = y + h * 0.17;
  const fh = (h - (top - y) - h * 0.03) / lay.rows;
  const xOf = (idx) => left + (leftHanded ? 5 - idx : idx) * sp;
  const yRow = (row) => top + (row - 0.5) * fh;
  const r = Math.min(sp, fh) * 0.4;
  const lw = Math.max(1, w / 90);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(C.dim, 0.85);
  ctx.lineWidth = lw;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { ctx.moveTo(xOf(i), top); ctx.lineTo(xOf(i), top + lay.rows * fh); }
  for (let rr = lay.baseFret === 1 ? 1 : 0; rr <= lay.rows; rr++) { ctx.moveTo(left, top + rr * fh); ctx.lineTo(left + gw, top + rr * fh); }
  ctx.stroke();
  if (lay.baseFret === 1) {
    ctx.strokeStyle = rgba(C.text, 1);
    ctx.lineWidth = lw * 3;
    ctx.beginPath(); ctx.moveTo(left, top - lw); ctx.lineTo(left + gw, top - lw); ctx.stroke();
  } else {
    ctx.fillStyle = rgba(C.dim, 1);
    ctx.font = `700 ${Math.max(8, w * 0.12)}px ${C.font}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`${lay.baseFret}fr`, left + gw + r * 1.2, yRow(1));
  }
  const my = top - Math.max(r * 1.35, h * 0.075);
  const mr = Math.min(r * 0.72, sp * 0.3);
  ctx.lineWidth = Math.max(1, lw * 1.2);
  for (const idx of lay.open) {
    ctx.strokeStyle = rgba(C.text, 0.95);
    ctx.beginPath(); ctx.arc(xOf(idx), my, mr, 0, TAU); ctx.stroke();
  }
  for (const idx of lay.muted) {
    ctx.strokeStyle = rgba(C.faint, 1);
    const cx = xOf(idx);
    ctx.beginPath(); ctx.moveTo(cx - mr, my - mr); ctx.lineTo(cx + mr, my + mr); ctx.moveTo(cx + mr, my - mr); ctx.lineTo(cx - mr, my + mr); ctx.stroke();
  }
  ctx.fillStyle = rgba(C.primary, 1);
  if (lay.barre && lay.barre.row >= 1 && lay.barre.row <= lay.rows) {
    const xa = Math.min(xOf(lay.barre.from), xOf(lay.barre.to));
    const xb = Math.max(xOf(lay.barre.from), xOf(lay.barre.to));
    roundRect(ctx, xa - r, yRow(lay.barre.row) - r * 0.82, xb - xa + r * 2, r * 1.64, r);
    ctx.fill();
  }
  const numbers = showFingers && r >= 6.5;
  ctx.font = `800 ${r * 1.35}px ${C.font}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const d of lay.dots) {
    if (d.row < 1 || d.row > lay.rows) continue;
    if (!d.inBarre) {
      ctx.fillStyle = rgba(C.primary, 1);
      ctx.beginPath(); ctx.arc(xOf(d.idx), yRow(d.row), r, 0, TAU); ctx.fill();
    }
    if (numbers && d.finger && (!d.inBarre || d.idx === lay.barre.from)) {
      ctx.fillStyle = rgba(INK, 1);
      ctx.fillText(String(d.finger), xOf(d.idx), yRow(d.row) + r * 0.06);
    }
  }
  ctx.restore();
}

/**
 * createHighway(canvas, { chart, leftHanded=false, lookaheadBeats=4, reducedMotion=false })
 *   render(beatNow)                 draw the frame for this beat position (negative during the count-in)
 *   setResult(eventIndex, result)   'perfect'|'good'|'early'|'late'|'wrong'|'miss' → effect at the strike line
 *   flash(kind)                     whole-track flash: a result name, 'ok'|'warn'|'err', or 'beat'
 *   resize()                        re-measure the canvas (also done automatically when its box changes)
 *   reset()                         forget all results and effects (restart)
 *   destroy()
 */
export function createHighway(canvas, { chart, leftHanded = false, lookaheadBeats = 4, reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  const song = expandChart(chart || { kind: 'chords', bars: [] });
  const events = song.events || [];
  const bpb = song.beatsPerBar || 4;
  const totalBeats = song.totalBeats || 0;
  const LA = Math.max(1, Number(lookaheadBeats) || 4);
  const mode = events.some((e) => e.type === 'note') ? 'notes' : 'strum';
  const sub = detectSubdivision(events);
  const maxDur = events.reduce((m, e) => Math.max(m, e.dur || 0), 0);
  let minGap = Infinity;
  for (let i = 1; i < events.length; i++) {
    const g = events[i].t - events[i - 1].t;
    if (g > 1e-3 && g < minGap) minGap = g;
  }
  if (!Number.isFinite(minGap)) minGap = 1;

  // chord changes (strum events only)
  const changes = [];
  let prevChord = null;
  for (const e of events) {
    if (e.type !== 'strum' || !e.chord) continue;
    if (e.chord !== prevChord) changes.push({ t: e.t, chord: e.chord, i: e.i });
    prevChord = e.chord;
  }
  changes.forEach((c, n) => { c.gap = n + 1 < changes.length ? changes[n + 1].t - c.t : Infinity; });

  let C = readColors();
  let W = 0;
  let H = 0;
  let dpr = 1;
  let geo = null;
  let sprites = new Map();
  const results = new Map();          // event index → { result, at }
  let particles = [];
  let rings = [];
  let flashes = [];                   // { color, at, dur, strength }
  let chordPop = { name: null, at: 0 };
  let lastBeat = 0;
  let lastDrawAt = 0;
  let lastExternalAt = 0;
  let raf = 0;
  let destroyed = false;
  let observer = null;

  // ---------------------------------------------------------------- geometry

  function measure() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width) || canvas.clientWidth || 0;
    const h = Math.round(rect.height) || canvas.clientHeight || 0;
    const ratio = clamp((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1, 3);
    if (w === W && h === H && ratio === dpr && geo) return;
    W = w; H = h; dpr = ratio;
    if (!W || !H) { geo = null; return; }
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    C = readColors();
    sprites = new Map();
    layout();
  }

  function layout() {
    const compact = W < 560;
    const k = compact ? 1.15 : 1.5;
    const padBottom = clamp(H * 0.17, 58, 92);
    const yStrike = H - padBottom;
    const yHorizon = clamp(H * 0.075, 30, 44);
    const span = yStrike - yHorizon;
    const sideRoom = mode === 'strum' ? 210 : 190;
    const wide = W >= 620 + sideRoom * 2 - 40;
    const nearW = mode === 'notes'
      ? Math.min(W - (compact ? 40 : 64), 620)
      : Math.min(W - 14, wide ? 560 : 600);
    const norm = 1 - 1 / (1 + k);
    const g = { compact, k, padBottom, yStrike, yHorizon, span, nearW, cx: W / 2, norm, wide, sideW: wide ? Math.min(210, (W - nearW) / 2 - 28) : 0 };
    // how far apart the two closest events are when the first is on the strike line
    const z = 1 + k * (minGap / LA);
    const spacing = ((1 - 1 / z) / norm) * span;
    if (mode === 'notes') {
      g.laneW = nearW / 6;
      g.gem = clamp(Math.min(g.laneW * 0.84, 66, Math.max(30, spacing * 1.02)), 24, 66);
    } else {
      // u-ranges of the columns across the track
      g.cols = { chord: [0, 0.36], count: [0.36, 0.48], down: [0.48, 0.74], up: [0.74, 1] };
      const laneW = nearW * 0.26;
      g.arrow = clamp(Math.min(laneW * 0.8, 78, Math.max(30, spacing * 1.05)), 26, 78);
      const colW = nearW * 0.36;
      g.cardW = Math.min(colW - 12, 150);
      g.cardH = g.cardW * 1.18 + 6;
      g.chipH = clamp(g.cardW * 0.34, 28, 40);
    }
    geo = g;
  }

  /** depth d: 0 on the strike line, 1 at the horizon; negative once it has passed. → { y, s } */
  function project(d) {
    const g = geo;
    if (d >= 0) {
      const s = 1 / (1 + g.k * d);
      return { y: g.yStrike - g.span * ((1 - s) / g.norm), s };
    }
    return { y: g.yStrike + g.span * (1 + g.k) * -d, s: 1 };
  }
  const xAt = (u, s) => geo.cx + (u - 0.5) * geo.nearW * s;
  const fog = (d) => clamp((1.03 - d) / 0.14, 0, 1);
  const depthOf = (t, beat) => (t - beat) / LA;
  /** Things that have crossed the line fade out: quickly if nobody judged them, slower for a miss. */
  const passFade = (d, judged) => (d >= 0 ? 1 : clamp(1 + (d * LA) / (judged ? 0.6 : 0.22), 0, 1));

  // ---------------------------------------------------------------- sprites

  function sprite(key, w, h, paint) {
    let s = sprites.get(key);
    if (s) return s;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * dpr));
    cv.height = Math.max(1, Math.ceil(h * dpr));
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    paint(c, w, h);
    s = { cv, w, h };
    sprites.set(key, s);
    return s;
  }

  function blit(s, cx, cy, scale = 1, alpha = 1) {
    if (alpha <= 0.01) return;
    const w = s.w * scale;
    const h = s.h * scale;
    ctx.globalAlpha = alpha;
    ctx.drawImage(s.cv, cx - w / 2, cy - h / 2, w, h);
    ctx.globalAlpha = 1;
  }

  // `finger` (p, i, m, a: the picking finger of a fingerstyle note) is drawn as a small tab above the gem.
  function gemSprite(idx, fret, ghost, finger = '') {
    const size = geo.gem;
    const tab = finger ? Math.round(size * 0.5) : 0;
    return sprite(`gem:${idx}:${fret}:${ghost ? 1 : 0}:${finger}`, size + 8, size + 8 + tab * 2, (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      if (finger) {
        const tw = size * 0.62;
        const ty = cy - size / 2 - tab + 1;
        c.fillStyle = rgba(INK, 0.9);
        c.beginPath();
        if (typeof c.roundRect === 'function') c.roundRect(cx - tw / 2, ty, tw, tab + 4, 5);
        else c.rect(cx - tw / 2, ty, tw, tab + 4);
        c.fill();
        c.font = `800 italic ${size * 0.42}px ${C.font}`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = rgba(ghost ? C.dim : WHITE, 0.98);
        c.fillText(finger, cx, ty + tab * 0.5 + 1);
      }
      const r = size / 2;
      const col = ghost ? mix(C.faint, INK, 0.25) : C.strings[idx];
      const open = Number(fret) === 0;
      c.fillStyle = rgba(INK, 0.55);
      c.beginPath(); c.arc(cx, cy + 2, r + 1.5, 0, TAU); c.fill();
      c.fillStyle = rgba(INK, 1);
      c.beginPath(); c.arc(cx, cy, r + 1, 0, TAU); c.fill();
      if (open) {
        c.fillStyle = rgba(mix(col, INK, 0.82), 1);
        c.beginPath(); c.arc(cx, cy, r - 1, 0, TAU); c.fill();
        c.strokeStyle = rgba(col, 1);
        c.lineWidth = Math.max(3, size * 0.11);
        c.beginPath(); c.arc(cx, cy, r - 1 - c.lineWidth / 2, 0, TAU); c.stroke();
      } else {
        const grad = c.createRadialGradient(cx - r * 0.3, cy - r * 0.38, r * 0.1, cx, cy, r);
        grad.addColorStop(0, rgba(mix(col, WHITE, 0.5), 1));
        grad.addColorStop(0.55, rgba(col, 1));
        grad.addColorStop(1, rgba(mix(col, INK, 0.32), 1));
        c.fillStyle = grad;
        c.beginPath(); c.arc(cx, cy, r - 1, 0, TAU); c.fill();
        c.strokeStyle = rgba(WHITE, 0.45);
        c.lineWidth = 1.4;
        c.beginPath(); c.arc(cx, cy, r - 2.6, Math.PI * 1.05, Math.PI * 1.75); c.stroke();
      }
      const label = String(fret);
      c.font = `900 ${size * (label.length > 1 ? 0.44 : 0.56)}px ${C.font}`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = open ? rgba(ghost ? C.dim : mix(col, WHITE, 0.25), 1) : rgba(INK, 1);
      c.fillText(label, cx, cy + size * 0.035);
    });
  }

  function arrowPath(c, cx, cy, size, up) {
    const hw = size * 0.4;      // half width of the head
    const sw = size * 0.16;     // half width of the shaft
    const top = cy - size / 2;
    const bottom = cy + size / 2;
    const neck = up ? top + size * 0.46 : bottom - size * 0.46;
    c.beginPath();
    if (up) {
      c.moveTo(cx, top); c.lineTo(cx + hw, neck); c.lineTo(cx + sw, neck); c.lineTo(cx + sw, bottom);
      c.lineTo(cx - sw, bottom); c.lineTo(cx - sw, neck); c.lineTo(cx - hw, neck);
    } else {
      c.moveTo(cx, bottom); c.lineTo(cx + hw, neck); c.lineTo(cx + sw, neck); c.lineTo(cx + sw, top);
      c.lineTo(cx - sw, top); c.lineTo(cx - sw, neck); c.lineTo(cx - hw, neck);
    }
    c.closePath();
  }

  function crossPath(c, cx, cy, size) {
    const k = size * 0.3;
    c.beginPath();
    c.moveTo(cx - k, cy - k); c.lineTo(cx + k, cy + k);
    c.moveTo(cx + k, cy - k); c.lineTo(cx - k, cy + k);
  }

  function arrowSprite(dir, muted, ghost) {
    const size = geo.arrow;
    return sprite(`arrow:${dir}:${muted ? 1 : 0}:${ghost ? 1 : 0}`, size + 10, size + 10, (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const base = ghost ? mix(C.faint, INK, 0.3) : muted ? C.warn : dir === 'U' ? C.info : C.primary;
      c.lineJoin = 'round'; c.lineCap = 'round';
      if (muted) {
        crossPath(c, cx, cy, size);
        c.strokeStyle = rgba(INK, 1); c.lineWidth = size * 0.3; c.stroke();
        c.strokeStyle = rgba(base, 1); c.lineWidth = size * 0.19; c.stroke();
        return;
      }
      const up = dir === 'U';
      arrowPath(c, cx, cy + 2, size * 0.94, up);
      c.fillStyle = rgba(INK, 0.5); c.fill();
      arrowPath(c, cx, cy, size * 0.94, up);
      c.strokeStyle = rgba(INK, 1); c.lineWidth = size * 0.1; c.stroke();
      const grad = c.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
      grad.addColorStop(0, rgba(mix(base, WHITE, 0.38), 1));
      grad.addColorStop(1, rgba(mix(base, INK, 0.18), 1));
      c.fillStyle = grad; c.fill();
      c.strokeStyle = rgba(WHITE, 0.4); c.lineWidth = 1.2; c.stroke();
    });
  }

  function cardSprite(name, compactCard) {
    const g = geo;
    const label = chordLabel(name);
    const shape = getChord(name);
    const chip = compactCard || !shape || g.cardW < 70;
    const w = g.cardW;
    const h = chip ? g.chipH : g.cardH;
    return sprite(`card:${name}:${chip ? 1 : 0}`, w + 6, h + 6, (c) => {
      const x = 3;
      const y = 3;
      roundRect(c, x, y + 2, w, h, 10); c.fillStyle = rgba(INK, 0.5); c.fill();
      roundRect(c, x, y, w, h, 10);
      c.fillStyle = rgba(mix(C.surface, C.primary, 0.1), 0.97); c.fill();
      c.strokeStyle = rgba(C.primary, 1); c.lineWidth = 2; c.stroke();
      const nameSize = chip ? h * 0.62 : Math.min(w * 0.27, 30) * (label.length > 4 ? 0.78 : 1);
      c.font = `900 ${nameSize}px ${C.font}`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = rgba(C.primary, 1);
      if (chip) {
        c.fillText(label, x + w / 2, y + h / 2 + 1);
        return;
      }
      const headH = Math.min(w * 0.27, 30) + 8;
      c.fillText(label, x + w / 2, y + headH / 2 + 3);
      drawChordBox(c, shape, x + w * 0.08, y + headH, w * 0.84, h - headH - 6, { C, leftHanded });
    });
  }

  function panelSprite(title, name, w, h) {
    return sprite(`panel:${title}:${name}:${Math.round(w)}`, w, h, (c) => {
      const label = chordLabel(name);
      const shape = getChord(name);
      roundRect(c, 1, 1, w - 2, h - 2, 14);
      c.fillStyle = rgba(C.surface, 0.72); c.fill();
      c.strokeStyle = rgba(title === 'NOW' ? C.primary : C.dim, title === 'NOW' ? 0.9 : 0.35); c.lineWidth = 1.5; c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 11px ${C.font}`;
      c.fillStyle = rgba(C.dim, 1);
      c.fillText(title, w / 2, 16);
      c.font = `900 ${label.length > 4 ? 28 : 36}px ${C.font}`;
      c.fillStyle = rgba(title === 'NOW' ? C.primary : C.text, 1);
      c.fillText(label, w / 2, 46);
      if (shape) drawChordBox(c, shape, w * 0.12, 66, w * 0.76, h - 78, { C, leftHanded });
    });
  }

  // ---------------------------------------------------------------- drawing helpers

  function firstVisible(tMin) {
    let lo = 0;
    let hi = events.length;
    const target = tMin - maxDur;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (events[mid].t < target) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  function laneU(e) {
    if (mode === 'notes') {
      if (e.type !== 'note') return 0.5;
      const idx = 6 - e.string;
      return ((leftHanded ? 5 - idx : idx) + 0.5) / 6;
    }
    const col = e.dir === 'U' ? geo.cols.up : geo.cols.down;
    return (col[0] + col[1]) / 2;
  }

  function trackPath(uA, uB) {
    const g = geo;
    const far = project(1);
    ctx.beginPath();
    ctx.moveTo(xAt(uA, far.s), far.y);
    ctx.lineTo(xAt(uB, far.s), far.y);
    ctx.lineTo(xAt(uB, 1), g.yStrike);
    ctx.lineTo(xAt(uB, 1), H);
    ctx.lineTo(xAt(uA, 1), H);
    ctx.lineTo(xAt(uA, 1), g.yStrike);
    ctx.closePath();
  }

  function railLine(u, color, alpha, width) {
    const far = project(1);
    const grad = ctx.createLinearGradient(0, far.y, 0, geo.yStrike);
    grad.addColorStop(0, rgba(color, 0));
    grad.addColorStop(0.35, rgba(color, alpha * 0.6));
    grad.addColorStop(1, rgba(color, alpha));
    ctx.strokeStyle = grad;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(xAt(u, far.s), far.y);
    ctx.lineTo(xAt(u, 1), geo.yStrike);
    ctx.lineTo(xAt(u, 1), H);
    ctx.stroke();
  }

  function activeFlash(t) {
    let best = null;
    for (const f of flashes) {
      const age = (t - f.at) / f.dur;
      if (age < 0 || age >= 1) continue;
      const a = (1 - age) * f.strength;
      if (!best || a > best.a) best = { a, color: f.color };
    }
    return best;
  }

  function drawTrack(beat, t) {
    const g = geo;
    const far = project(1);
    // surface
    trackPath(0, 1);
    const surf = ctx.createLinearGradient(0, far.y, 0, H);
    surf.addColorStop(0, 'rgba(255,255,255,0)');
    surf.addColorStop(0.3, 'rgba(255,255,255,0.035)');
    surf.addColorStop(1, 'rgba(255,255,255,0.075)');
    ctx.fillStyle = surf;
    ctx.fill();

    if (mode === 'notes') {
      for (let lane = 0; lane < 6; lane++) {
        const idx = leftHanded ? 5 - lane : lane;
        const col = C.strings[idx];
        trackPath(lane / 6, (lane + 1) / 6);
        const tint = ctx.createLinearGradient(0, far.y, 0, g.yStrike);
        tint.addColorStop(0, rgba(col, 0));
        tint.addColorStop(1, rgba(col, lane % 2 ? 0.1 : 0.06));
        ctx.fillStyle = tint;
        ctx.fill();
      }
      for (let lane = 1; lane < 6; lane++) railLine(lane / 6, C.dim, 0.16, 1);
      // the "string" down the middle of each lane
      for (let lane = 0; lane < 6; lane++) {
        const idx = leftHanded ? 5 - lane : lane;
        const u = (lane + 0.5) / 6;
        const grad = ctx.createLinearGradient(0, far.y, 0, g.yStrike);
        grad.addColorStop(0, rgba(C.strings[idx], 0));
        grad.addColorStop(0.5, rgba(C.strings[idx], 0.35));
        grad.addColorStop(1, rgba(C.strings[idx], 0.7));
        ctx.strokeStyle = grad;
        ctx.lineWidth = STRING_WIDTH[idx] * (g.compact ? 0.8 : 1);
        ctx.beginPath(); ctx.moveTo(xAt(u, far.s), far.y); ctx.lineTo(xAt(u, 1), g.yStrike); ctx.stroke();
      }
    } else {
      const { chord, count, down, up } = g.cols;
      trackPath(chord[0], chord[1]);
      let tint = ctx.createLinearGradient(0, far.y, 0, g.yStrike);
      tint.addColorStop(0, rgba(C.primary, 0)); tint.addColorStop(1, rgba(C.primary, 0.07));
      ctx.fillStyle = tint; ctx.fill();
      trackPath(up[0], up[1]);
      tint = ctx.createLinearGradient(0, far.y, 0, g.yStrike);
      tint.addColorStop(0, rgba(C.info, 0)); tint.addColorStop(1, rgba(C.info, 0.07));
      ctx.fillStyle = tint; ctx.fill();
      trackPath(count[0], count[1]);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
      railLine(count[0], C.dim, 0.2, 1);
      railLine(down[0], C.dim, 0.2, 1);
      railLine(up[0], C.dim, 0.2, 1);
    }

    // beat and bar lines
    const pastBeats = 0.6;
    const first = Math.ceil(beat - pastBeats - 1e-6);
    const last = Math.floor(beat + LA + 1e-6);
    for (let b = first; b <= last; b++) {
      if (totalBeats && b > totalBeats) break;
      const d = depthOf(b, beat);
      const p = project(d);
      if (p.y > H) continue;
      const isBar = ((b % bpb) + bpb) % bpb === 0;
      const isEnd = totalBeats > 0 && b === totalBeats;
      const a = fog(d) * (d < 0 ? clamp(1 + d * 8, 0, 1) : 1);
      ctx.strokeStyle = isEnd ? rgba(C.ok, 0.9 * a) : rgba(C.text, (isBar ? 0.42 : 0.13) * a);
      ctx.lineWidth = isEnd ? 3 : isBar ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(xAt(0, p.s), p.y); ctx.lineTo(xAt(1, p.s), p.y); ctx.stroke();
      if (isEnd && d >= 0) {
        ctx.font = `800 ${Math.max(9, 12 * p.s)}px ${C.font}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = rgba(C.ok, a);
        ctx.fillText('END', xAt(mode === 'notes' ? 0.5 : 0.18, p.s), p.y - 3 * p.s);
      } else if (isBar && d >= 0 && b >= 0 && b < totalBeats) {
        // bar number riding on the right-hand rail
        ctx.font = `700 ${Math.max(8, 11 * p.s)}px ${C.font}`;
        ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = rgba(C.dim, 0.75 * a);
        ctx.fillText(`bar ${Math.floor(b / bpb) + 1}`, xAt(1, p.s) - 5 * p.s, p.y - 2 * p.s);
      }
      if (mode === 'notes' && d >= 0 && !isEnd) {
        ctx.font = `800 ${Math.max(8, 13 * p.s)}px ${C.font}`;
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillStyle = rgba(isBar ? C.primary : C.dim, (isBar ? 0.95 : 0.7) * a);
        ctx.fillText(String((((b % bpb) + bpb) % bpb) + 1), xAt(0, p.s) - 7 * p.s, p.y);
      }
    }

    // outer rails + strike line
    const fl = activeFlash(t);
    const railColor = fl ? mix(C.primary, fl.color, clamp(fl.a * 1.4, 0, 1)) : C.primary;
    railLine(0, railColor, 0.85, 2.5);
    railLine(1, railColor, 0.85, 2.5);

    const frac = beat - Math.floor(beat);
    const pulse = reducedMotion ? 0 : Math.exp(-frac * 5.5);
    const x0 = xAt(0, 1);
    const x1 = xAt(1, 1);
    if (fl) {
      const glow = ctx.createLinearGradient(0, g.yStrike - g.span * 0.5, 0, g.yStrike);
      glow.addColorStop(0, rgba(fl.color, 0));
      glow.addColorStop(1, rgba(fl.color, 0.3 * fl.a));
      trackPath(0, 1);
      ctx.fillStyle = glow; ctx.fill();
    }
    const glowH = 16 + pulse * 10;
    const halo = ctx.createLinearGradient(0, g.yStrike - glowH, 0, g.yStrike + glowH);
    const lineColor = fl ? mix(C.primary, fl.color, clamp(fl.a * 1.5, 0, 1)) : C.primary;
    halo.addColorStop(0, rgba(lineColor, 0));
    halo.addColorStop(0.5, rgba(lineColor, 0.28 + pulse * 0.22));
    halo.addColorStop(1, rgba(lineColor, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(x0, g.yStrike - glowH, x1 - x0, glowH * 2);
    ctx.strokeStyle = rgba(mix(lineColor, WHITE, 0.35 + pulse * 0.4), 1);
    ctx.lineWidth = 3 + pulse * 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, g.yStrike); ctx.lineTo(x1, g.yStrike); ctx.stroke();
    ctx.lineCap = 'butt';
  }

  /** A soft white ring where an event that nobody has judged (listen mode) crosses the line. */
  function passGlow(e, beat, x, size) {
    if (results.has(e.i)) return;
    const age = (beat - e.t) / 0.3;
    if (age < 0 || age >= 1) return;
    ctx.strokeStyle = rgba(WHITE, (1 - age) * 0.75);
    ctx.lineWidth = 3 * (1 - age) + 1;
    ctx.beginPath();
    ctx.arc(x, geo.yStrike, size * (0.5 + (reducedMotion ? 0.1 : age * 0.45)), 0, TAU);
    ctx.stroke();
  }

  // ---------------------------------------------------------------- note charts

  function drawNoteTargets() {
    const g = geo;
    const r = g.gem / 2;
    for (let lane = 0; lane < 6; lane++) {
      const idx = leftHanded ? 5 - lane : lane;
      const x = xAt((lane + 0.5) / 6, 1);
      const col = C.strings[idx];
      ctx.fillStyle = rgba(INK, 0.6);
      ctx.beginPath(); ctx.arc(x, g.yStrike, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(col, 0.95);
      ctx.lineWidth = Math.max(2.5, g.gem * 0.07);
      ctx.beginPath(); ctx.arc(x, g.yStrike, r - 1, 0, TAU); ctx.stroke();
      ctx.font = `900 ${clamp(g.laneW * 0.36, 13, 20)}px ${C.font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba(col, 1);
      ctx.fillText(STRING_NAMES[idx], x, g.yStrike + r + (g.padBottom - r) * 0.5);
    }
  }

  function drawStrumBar(e, beat) {
    // a strum inside a note chart: one bar across all six lanes
    const d = depthOf(e.t, beat);
    const res = results.get(e.i);
    if (res && HIT.has(res.result)) return;
    const p = project(d);
    const a = fog(d) * passFade(d, Boolean(res));
    if (a <= 0.01 || p.y > H + 20) return;
    const ghost = Boolean(res);
    const col = ghost ? C.faint : e.muted ? C.warn : e.dir === 'U' ? C.info : C.primary;
    const h = Math.max(6, geo.gem * 0.36 * p.s);
    ctx.globalAlpha = a * (ghost ? 0.5 : 1);
    roundRect(ctx, xAt(0.03, p.s), p.y - h / 2, (xAt(0.97, p.s) - xAt(0.03, p.s)), h, h / 2);
    ctx.fillStyle = rgba(col, 0.9); ctx.fill();
    ctx.strokeStyle = rgba(INK, 1); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = `900 ${Math.max(8, h * 0.82)}px ${C.font}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(INK, 1);
    ctx.fillText(`${e.muted ? '✕' : e.dir === 'U' ? '↑' : '↓'} ${chordLabel(e.chord || '')}`, geo.cx, p.y + h * 0.04);
    ctx.globalAlpha = 1;
  }

  function drawNotes(beat) {
    const g = geo;
    drawNoteTargets();
    const tMin = beat - LA * 0.2;
    const tMax = beat + LA * 1.02;
    const start = firstVisible(tMin);
    let end = start;
    while (end < events.length && events[end].t <= tMax) end++;

    // sustain tails first (far → near)
    for (let n = end - 1; n >= start; n--) {
      const e = events[n];
      if (e.type !== 'note' || e.dur <= 0.5) continue;
      const res = results.get(e.i);
      const held = res && HIT.has(res.result);
      const tailEnd = e.t + e.dur - Math.min(0.25, e.dur * 0.25);
      if (tailEnd <= beat) continue;
      if (res && !held) continue;
      const t0 = Math.max(e.t, beat);
      const d0 = clamp(depthOf(t0, beat), -0.2, 1);
      const d1 = clamp(depthOf(tailEnd, beat), -0.2, 1);
      if (d1 <= d0) continue;
      const a = project(d0);
      const b = project(d1);
      const idx = 6 - e.string;
      const u = laneU(e);
      const half = g.gem * 0.17;
      const col = held ? mix(C.strings[idx], WHITE, 0.35) : C.strings[idx];
      const grad = ctx.createLinearGradient(0, b.y, 0, a.y);
      grad.addColorStop(0, rgba(col, 0.08 * fog(d1)));
      grad.addColorStop(1, rgba(col, held ? 0.95 : 0.6));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(xAt(u, a.s) - half * a.s, a.y);
      ctx.lineTo(xAt(u, a.s) + half * a.s, a.y);
      ctx.lineTo(xAt(u, b.s) + half * b.s, b.y);
      ctx.lineTo(xAt(u, b.s) - half * b.s, b.y);
      ctx.closePath();
      ctx.fill();
      if (held) {
        // the string is ringing: light up its target
        const x = xAt(u, 1);
        ctx.strokeStyle = rgba(WHITE, 0.85);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, g.yStrike, g.gem / 2 + 2, 0, TAU); ctx.stroke();
      }
    }

    // gems (far → near so the next one to play is on top)
    for (let n = end - 1; n >= start; n--) {
      const e = events[n];
      if (e.type === 'strum') { drawStrumBar(e, beat); continue; }
      if (e.type !== 'note') continue;
      const res = results.get(e.i);
      const u = laneU(e);
      passGlow(e, beat, xAt(u, 1), g.gem * 1.5);
      if (res && HIT.has(res.result)) continue;
      const d = depthOf(e.t, beat);
      if (d > 1.02) continue;
      const p = project(d);
      if (p.y > H + g.gem) continue;
      const a = fog(d) * passFade(d, Boolean(res));
      blit(gemSprite(6 - e.string, e.fret, Boolean(res), typeof e.finger === 'string' ? e.finger.slice(0, 1) : ''), xAt(u, p.s), p.y, p.s, a * (res ? 0.6 : 1));
    }
  }

  // ---------------------------------------------------------------- strum charts

  function chordAt(beat) {
    let current = changes.length ? changes[0] : null;
    let next = null;
    for (let n = 0; n < changes.length; n++) {
      if (changes[n].t <= beat + 1e-6) current = changes[n];
      else { next = changes[n]; break; }
    }
    if (current && changes.length && beat < changes[0].t - 1e-6) next = changes.length > 1 ? changes[1] : null;
    return { current, next };
  }

  function drawStrumTargets(beat, t) {
    const g = geo;
    const { down, up, chord, count } = g.cols;
    // arrow sockets
    for (const [col, isUp, color, word] of [[down, false, C.primary, 'DOWN'], [up, true, C.info, 'UP']]) {
      const x = xAt((col[0] + col[1]) / 2, 1);
      arrowPath(ctx, x, g.yStrike, g.arrow * 0.94, isUp);
      ctx.fillStyle = rgba(INK, 0.55); ctx.fill();
      ctx.strokeStyle = rgba(color, 0.9); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.font = `800 ${clamp(g.nearW * 0.032, 10, 13)}px ${C.font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = rgba(color, 1);
      ctx.fillText(word, x, H - 7);
    }
    // the chord you are on
    const { current } = chordAt(beat);
    if (current) {
      const x = xAt((chord[0] + chord[1]) / 2, 1);
      const label = chordLabel(current.chord);
      if (chordPop.name !== current.chord) chordPop = { name: current.chord, at: chordPop.name === null ? 0 : t };
      const popAge = (t - chordPop.at) / 260;
      const pop = reducedMotion || popAge >= 1 ? 1 : 1 + 0.28 * (1 - popAge) * (1 - popAge);
      const room = g.padBottom - 8;
      ctx.textAlign = 'center';
      ctx.font = `800 ${clamp(room * 0.2, 9, 12)}px ${C.font}`;
      ctx.textBaseline = 'top';
      ctx.fillStyle = rgba(C.dim, 1);
      ctx.fillText(beat < changes[0].t - 1e-6 ? 'FIRST CHORD' : 'NOW', x, g.yStrike + 7);
      const size = clamp(Math.min(room * 0.62, (g.nearW * 0.34) / Math.max(2.2, label.length * 0.62)), 20, 52) * pop;
      ctx.font = `900 ${size}px ${C.font}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = rgba(C.primary, 1);
      ctx.fillText(label, x, H - 8);
    }
    // the count you are on
    if (beat >= -bpb - 1e-6 && (!totalBeats || beat < totalBeats)) {
      const slot = Math.floor(beat * sub + 1e-6);
      const within = ((slot % sub) + sub) % sub;
      const beatInBar = ((Math.floor(slot / sub) % bpb) + bpb) % bpb;
      const label = within === 0 ? String(beatInBar + 1) : (SUB_LABELS[sub] && SUB_LABELS[sub][within]) || '';
      const x = xAt((count[0] + count[1]) / 2, 1);
      ctx.font = `900 ${clamp(g.padBottom * 0.42, 20, 34)}px ${C.font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba(within === 0 ? C.text : C.dim, 1);
      ctx.fillText(label, x, g.yStrike + g.padBottom * 0.52);
    }
  }

  function drawCounts(beat) {
    const g = geo;
    const u = (g.cols.count[0] + g.cols.count[1]) / 2;
    const useSub = SUB_LABELS[sub] ? sub : 1;
    const first = Math.ceil((beat + 0.02) * useSub);
    const last = Math.floor((beat + LA) * useSub + 1e-6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let slot = last; slot >= first; slot--) {
      const tt = slot / useSub;
      if (totalBeats && tt >= totalBeats - 1e-6) continue;
      const d = depthOf(tt, beat);
      const p = project(d);
      const within = ((slot % useSub) + useSub) % useSub;
      const beatInBar = ((Math.floor(slot / useSub) % bpb) + bpb) % bpb;
      const onBeat = within === 0;
      const label = onBeat ? String(beatInBar + 1) : SUB_LABELS[useSub][within];
      if (!label) continue;
      const size = (onBeat ? clamp(g.nearW * 0.058, 17, 26) : clamp(g.nearW * 0.046, 14, 20)) * p.s;
      if (size < 6.5) continue;
      ctx.font = `${onBeat ? 900 : 700} ${size}px ${C.font}`;
      const col = onBeat ? (beatInBar === 0 ? C.primary : C.text) : C.dim;
      ctx.fillStyle = rgba(col, fog(d) * (onBeat ? 1 : 0.85));
      ctx.fillText(label, xAt(u, p.s), p.y);
    }
  }

  function drawChordCards(beat) {
    const g = geo;
    const u = (g.cols.chord[0] + g.cols.chord[1]) / 2;
    for (let n = changes.length - 1; n >= 0; n--) {
      const ch = changes[n];
      const d = depthOf(ch.t, beat);
      if (d > 1.02 || d < -0.08) continue;
      const p = project(Math.max(d, 0));
      // does a full card fit before the next change arrives?
      const zGap = 1 + g.k * (Math.min(ch.gap, LA) / LA);
      const roomPx = ((1 - 1 / zGap) / g.norm) * g.span;
      const s = cardSprite(ch.chord, g.cardH > roomPx * 0.98);
      // cards are tall: let them fade in a little later than arrows so they never poke above the horizon
      const a = clamp((0.96 - d) / 0.16, 0, 1) * (d < 0 ? clamp(1 + d / 0.08, 0, 1) : 1);
      // marker line: this is the exact moment of the change
      ctx.strokeStyle = rgba(C.primary, 0.75 * a);
      ctx.lineWidth = Math.max(1.5, 3 * p.s);
      ctx.beginPath(); ctx.moveTo(xAt(g.cols.chord[0], p.s), p.y); ctx.lineTo(xAt(g.cols.count[1], p.s), p.y); ctx.stroke();
      blit(s, xAt(u, p.s), p.y - (s.h * p.s) / 2 + 2 * p.s, p.s, a);
    }
  }

  /** Faint chord name at every bar line where the chord carries on, so the chord lane is never a blank. */
  function drawChordReminders(beat) {
    const g = geo;
    const u = (g.cols.chord[0] + g.cols.chord[1]) / 2;
    const firstBar = Math.max(0, Math.ceil((beat + 0.3) / bpb));
    const lastBar = Math.floor((beat + LA) / bpb + 1e-6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (let bar = lastBar; bar >= firstBar; bar--) {
      const tt = bar * bpb;
      if (totalBeats && tt >= totalBeats - 1e-6) continue;
      let name = null;
      let isChange = false;
      for (const ch of changes) {
        if (ch.t > tt + 1e-6) break;
        name = ch.chord;
        isChange = Math.abs(ch.t - tt) < 1e-6;
      }
      if (!name || isChange) continue;
      const d = depthOf(tt, beat);
      const p = project(d);
      const size = clamp(g.nearW * 0.075, 20, 34) * p.s;
      if (size < 7) continue;
      ctx.font = `900 ${size}px ${C.font}`;
      ctx.fillStyle = rgba(C.primary, 0.42 * fog(d));
      ctx.fillText(chordLabel(name), xAt(u, p.s), p.y - 4 * p.s);
    }
  }

  function drawStrums(beat, t) {
    const g = geo;
    drawCounts(beat);
    drawChordReminders(beat);
    drawStrumTargets(beat, t);
    drawChordCards(beat);
    const tMin = beat - LA * 0.2;
    const tMax = beat + LA * 1.02;
    const start = firstVisible(tMin);
    let end = start;
    while (end < events.length && events[end].t <= tMax) end++;
    for (let n = end - 1; n >= start; n--) {
      const e = events[n];
      if (e.type !== 'strum') continue;
      const res = results.get(e.i);
      const u = laneU(e);
      passGlow(e, beat, xAt(u, 1), g.arrow * 1.3);
      if (res && HIT.has(res.result)) continue;
      const d = depthOf(e.t, beat);
      if (d > 1.02) continue;
      const p = project(d);
      if (p.y > H + g.arrow) continue;
      const a = fog(d) * passFade(d, Boolean(res));
      blit(arrowSprite(e.dir, e.muted, Boolean(res)), xAt(u, p.s), p.y, p.s, a * (res ? 0.6 : 1));
    }
  }

  // ---------------------------------------------------------------- effects + HUD

  function drawEffects(t, dt) {
    if (rings.length) {
      rings = rings.filter((r) => t - r.at < r.dur);
      for (const r of rings) {
        const age = (t - r.at) / r.dur;
        const ease = 1 - (1 - age) * (1 - age);
        ctx.strokeStyle = rgba(r.color, (1 - age) * 0.95);
        ctx.lineWidth = r.width * (1 - age) + 1;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (reducedMotion ? 0.3 : ease), 0, TAU); ctx.stroke();
        if (r.beam && !reducedMotion) {
          const beamH = geo.span * 0.42;
          const grad = ctx.createLinearGradient(0, r.y - beamH, 0, r.y);
          grad.addColorStop(0, rgba(r.color, 0));
          grad.addColorStop(1, rgba(r.color, 0.4 * (1 - age)));
          ctx.fillStyle = grad;
          ctx.fillRect(r.x - r.r0 * 0.9, r.y - beamH, r.r0 * 1.8, beamH);
        }
        if (r.cross) {
          crossPath(ctx, r.x, r.y, r.r0 * 1.5);
          ctx.strokeStyle = rgba(r.color, 1 - age);
          ctx.lineWidth = Math.max(3, r.r0 * 0.24);
          ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
        }
      }
    }
    if (particles.length) {
      const step = dt / 1000;
      particles = particles.filter((p) => t - p.at < p.life);
      for (const p of particles) {
        p.vy += 900 * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        const age = (t - p.at) / p.life;
        ctx.fillStyle = rgba(p.color, 1 - age);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - age * 0.6), 0, TAU); ctx.fill();
      }
    }
    if (flashes.length) flashes = flashes.filter((f) => t - f.at < f.dur);
  }

  function drawHud(beat) {
    const g = geo;
    // progress
    if (totalBeats > 0) {
      const frac = clamp(beat / totalBeats, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 0, W, 3);
      ctx.fillStyle = rgba(C.primary, 1);
      ctx.fillRect(0, 0, W * frac, 3);
    }
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${g.compact ? 11 : 12}px ${C.font}`;
    const totalBars = Math.max(1, Math.ceil(totalBeats / bpb - 1e-6));
    const bar = clamp(Math.floor(beat / bpb + 1e-6) + 1, 1, totalBars);
    ctx.textAlign = 'right';
    ctx.fillStyle = rgba(C.dim, 0.95);
    ctx.fillText(beat < 0 ? 'Get ready' : `Bar ${bar} of ${totalBars}`, W - 10, 17);
    if (song.capo > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = rgba(C.info, 1);
      ctx.fillText(`Capo ${song.capo}`, W / 2, 17);
    }
    if (mode === 'strum') {
      const { current, next } = chordAt(beat);
      if (g.wide && g.sideW >= 120) {
        const pw = g.sideW;
        const ph = Math.min(pw * 1.5, H - g.yHorizon - 24);
        const py = g.yHorizon + (H - g.yHorizon - ph) / 2 - 6;
        const leftX = (g.cx - g.nearW / 2) / 2;
        const rightX = W - leftX;
        if (current) blit(panelSprite('NOW', current.chord, pw, ph), leftX, py + ph / 2);
        if (next) blit(panelSprite('NEXT', next.chord, pw, ph), rightX, py + ph / 2);
      } else if (next) {
        ctx.textAlign = 'left';
        ctx.font = `700 ${g.compact ? 11 : 12}px ${C.font}`;
        ctx.fillStyle = rgba(C.dim, 0.95);
        ctx.fillText('Next chord', 10, 17);
        const off = ctx.measureText('Next chord ').width;
        ctx.font = `900 ${g.compact ? 15 : 16}px ${C.font}`;
        ctx.fillStyle = rgba(C.text, 1);
        ctx.fillText(chordLabel(next.chord), 10 + off, 17.5);
      }
    } else {
      // the next note in words, for when the lanes are still unfamiliar
      let upcoming = null;
      for (let n = firstVisible(beat); n < events.length; n++) {
        const e = events[n];
        if (e.type === 'note' && e.t >= beat - 0.05 && !results.has(e.i)) { upcoming = e; break; }
      }
      if (upcoming) {
        const idx = 6 - upcoming.string;
        ctx.textAlign = 'left';
        ctx.font = `700 ${g.compact ? 11 : 12}px ${C.font}`;
        ctx.fillStyle = rgba(C.dim, 0.95);
        ctx.fillText('Next', 10, 17);
        const off = ctx.measureText('Next ').width;
        ctx.font = `800 ${g.compact ? 12.5 : 13.5}px ${C.font}`;
        ctx.fillStyle = rgba(C.strings[idx], 1);
        const where = `${STRING_NAMES[idx]} string, ${upcoming.fret === 0 ? 'open' : 'fret ' + upcoming.fret}`;
        ctx.fillText(where, 10 + off, 17);
        if (upcoming.hold) {
          const off2 = off + ctx.measureText(`${where}  `).width;
          ctx.font = `700 ${g.compact ? 11 : 12}px ${C.font}`;
          ctx.fillStyle = rgba(C.dim, 0.95);
          ctx.fillText('· hold', 10 + off2, 17);
          const off3 = off2 + ctx.measureText('· hold ').width;
          ctx.font = `800 ${g.compact ? 12.5 : 13.5}px ${C.font}`;
          ctx.fillStyle = rgba(C.primary || C.text, 1);
          ctx.fillText(chordLabel(upcoming.hold), 10 + off3, 17);
        }
      }
    }
  }

  function draw(beat) {
    if (destroyed) return;
    if (!geo) { measure(); if (!geo) return; }
    const t = now();
    const dt = Math.min(50, lastDrawAt ? t - lastDrawAt : 16);
    lastDrawAt = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawTrack(beat, t);
    if (mode === 'notes') drawNotes(beat); else drawStrums(beat, t);
    drawEffects(t, dt);
    drawHud(beat);
  }

  // ---------------------------------------------------------------- self-driven repaint for effects

  function effectsActive(t) {
    if (rings.length || particles.length || flashes.length) return true;
    return chordPop.at > 0 && t - chordPop.at < 300;
  }

  function loop() {
    raf = 0;
    if (destroyed) return;
    const t = now();
    if (t - lastExternalAt > 48) draw(lastBeat);
    if (effectsActive(t)) raf = requestAnimationFrame(loop);
  }

  function kick() {
    if (!raf && !destroyed && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
  }

  function burst(x, y, color, count, power) {
    if (reducedMotion) return;
    const t = now();
    for (let n = 0; n < count; n++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      const speed = power * (0.45 + Math.random() * 0.75);
      particles.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - power * 0.25, at: t, life: 380 + Math.random() * 260, size: 2 + Math.random() * 2.6, color: Math.random() < 0.3 ? mix(color, WHITE, 0.6) : color });
    }
    if (particles.length > 160) particles = particles.slice(-160);
  }

  // ---------------------------------------------------------------- public API

  function render(beatNow) {
    lastBeat = Number.isFinite(beatNow) ? beatNow : 0;
    lastExternalAt = now();
    draw(lastBeat);
  }

  function setResult(eventIndex, result) {
    const e = events[eventIndex];
    if (!e || destroyed) return;
    const t = now();
    results.set(eventIndex, { result, at: t });
    if (!geo) { measure(); if (!geo) return; }
    const size = mode === 'notes' ? geo.gem : geo.arrow;
    const x = xAt(laneU(e), 1);
    const y = geo.yStrike;
    const laneColor = mode === 'notes' && e.type === 'note' ? C.strings[6 - e.string] : e.dir === 'U' ? C.info : C.primary;
    if (result === 'perfect' || result === 'good') {
      const perfect = result === 'perfect';
      rings.push({ x, y, at: t, dur: perfect ? 420 : 320, r0: size * 0.5, r1: size * (perfect ? 1.25 : 0.95), width: perfect ? 6 : 4, color: perfect ? mix(C.ok, WHITE, 0.25) : C.ok, beam: true });
      if (perfect) rings.push({ x, y, at: t + 60, dur: 420, r0: size * 0.4, r1: size * 1.6, width: 3, color: mix(laneColor, WHITE, 0.3) });
      burst(x, y, mix(laneColor, WHITE, 0.2), perfect ? 14 : 7, perfect ? 300 : 210);
      flashes.push({ color: C.ok, at: t, dur: 260, strength: perfect ? 0.8 : 0.45 });
    } else if (result === 'early' || result === 'late') {
      rings.push({ x, y, at: t, dur: 340, r0: size * 0.5, r1: size * 0.9, width: 4, color: C.warn });
      flashes.push({ color: C.warn, at: t, dur: 240, strength: 0.4 });
    } else {
      rings.push({ x, y, at: t, dur: 480, r0: size * 0.5, r1: size * 0.62, width: 4, color: C.err, cross: true });
      flashes.push({ color: C.err, at: t, dur: 300, strength: result === 'wrong' ? 0.7 : 0.5 });
    }
    kick();
  }

  function flash(kind) {
    if (destroyed) return;
    const beatTick = kind === 'beat' || kind === 'tick';
    if (beatTick && reducedMotion) return;
    flashes.push({ color: resultColor(C, kind), at: now(), dur: beatTick ? 160 : 340, strength: beatTick ? 0.3 : 0.9 });
    if (flashes.length > 12) flashes = flashes.slice(-12);
    kick();
  }

  function resize() {
    if (destroyed) return;
    geo = null;
    W = 0; H = 0;
    measure();
    if (geo) draw(lastBeat);
  }

  function reset() {
    results.clear();
    particles = []; rings = []; flashes = [];
    chordPop = { name: null, at: 0 };
    if (geo) draw(lastBeat);
  }

  function destroy() {
    destroyed = true;
    if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
    raf = 0;
    if (observer) observer.disconnect();
    observer = null;
    sprites = new Map();
    particles = []; rings = []; flashes = [];
    results.clear();
  }

  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(() => {
      if (destroyed) return;
      const rect = canvas.getBoundingClientRect();
      if (Math.round(rect.width) !== W || Math.round(rect.height) !== H) resize();
    });
    observer.observe(canvas);
  }
  measure();
  if (geo) draw(0);

  return { render, setResult, flash, resize, reset, destroy, get mode() { return mode; } };
}
