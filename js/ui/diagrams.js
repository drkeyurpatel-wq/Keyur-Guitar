// ui/diagrams.js — every static teaching picture in the app, as live SVG / HTML elements.
//
//   chordDiagram(name, opts)        chord box: nut, barre, x / o, finger numbers, base fret, capo, left-handed mirror
//   fretboardView(opts)             horizontal fretboard with coloured strings and markers
//   strumPatternView(pattern, opts) arrows + count ("1 & 2 &") using the .strum classes from css/styles.css
//   tabView(notes, opts)            guitar tab, wrapped onto as many rows as it needs
//   guitarAnatomy(), postureDiagram(), handDiagram(kind)   labelled teaching illustrations
//   figure(kind, opts)              maps a lesson step's `figure` name to the right illustration
//
// Colours come from the design tokens (var(--token, fallback)) so the pictures follow the theme and still
// render correctly outside the app. Nothing here touches the DOM at import time, so the pure helpers
// (chordLayout, strumSlots, chordLabel, wrapText) can be unit-tested in node.

import { svg as S, el } from '../core/dom.js';
import { getChord, STANDARD_TUNING, STRING_NAMES, NOTE_NAMES } from '../core/music.js';

// ---------------------------------------------------------------------------------------------
// Shared palette and small helpers
// ---------------------------------------------------------------------------------------------

const P = {
  text: 'var(--text, #f7f0e8)',
  dim: 'var(--text-dim, #c2b6a8)',
  faint: 'var(--text-faint, #978a7b)',
  bg: 'var(--bg, #14110f)',
  surface: 'var(--surface, #1e1a17)',
  surface2: 'var(--surface-2, #28231f)',
  surface3: 'var(--surface-3, #342d28)',
  border: 'var(--border-strong, #5a4e43)',
  primary: 'var(--primary, #f5a524)',
  onPrimary: 'var(--on-primary, #1d1200)',
  ok: 'var(--ok, #2dd4bf)',
  err: 'var(--err, #ff7a6b)',
  warn: 'var(--warn, #f2d94e)',
  info: 'var(--info, #4cc2ff)',
  line: 'var(--diagram-line, #b9ad9f)',
  nut: 'var(--diagram-nut, #f7f0e8)',
  dot: 'var(--diagram-dot, #f5a524)',
  dotText: 'var(--diagram-dot-text, #1d1200)',
  muted: 'var(--diagram-muted, #978a7b)',
  // illustration materials (no design token exists for wood or skin)
  top: '#dcaa63',
  topDark: '#b67a33',
  side: '#6e4222',
  board: '#2c2019',
  head: '#4d311d',
  metal: '#d9d3c9',
  ink: '#0d0b09',
  skin: '#eab98f',
  skinDark: '#b9825a',
  cloth: '#3f6f93',
  clothDark: '#2a4a66',
  trouser: '#4b4a5c',
  stool: '#6b5a4c',
};

const FONT = 'var(--font, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)';
const STRING_FALLBACK = { 6: '#e5484d', 5: '#f5a524', 4: '#f2d94e', 3: '#3dd68c', 2: '#4cc2ff', 1: '#b18cff' };
/** Line width per string, index 0 = string 6 (thickest). */
const STRING_WIDTH = [2.5, 2.1, 1.75, 1.4, 1.15, 0.95];
const COLOR_NAMES = { ok: P.ok, err: P.err, error: P.err, warn: P.warn, info: P.info, primary: P.primary, dim: P.faint, text: P.text };

export function stringColor(string) {
  const n = Math.min(6, Math.max(1, Math.round(Number(string)) || 1));
  return `var(--string-${n}, ${STRING_FALLBACK[n]})`;
}

function resolveColor(color, fallback) {
  if (!color) return fallback;
  return COLOR_NAMES[color] || color;
}

/** 'F_barre' → 'F', 'Em_easy' → 'Em'. The part after "_" names a fingering, not a different chord. */
export function chordLabel(name) {
  return String(name ?? '').split('_')[0];
}

/** Break a sentence into lines of at most maxChars characters (words are never split). */
export function wrapText(str, maxChars) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (line && (line + ' ' + w).length > maxChars) {
      lines.push(line);
      line = w;
    } else {
      line = line ? line + ' ' + w : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function T(x, y, str, { size = 12, weight = 600, fill = P.text, anchor = 'start', base = null, cls = null, spacing = null, opacity = null } = {}) {
  return S('text', {
    x, y, class: cls, 'text-anchor': anchor, 'dominant-baseline': base, opacity,
    style: `font-family:${FONT};font-size:${size}px;font-weight:${weight};fill:${fill}${spacing ? `;letter-spacing:${spacing}` : ''}`,
  }, str);
}

function badge(n, x, y, r = 9.5) {
  return S('g', {},
    S('circle', { cx: x, cy: y, r: r + 1.5, style: `fill:${P.ink};opacity:0.55` }),
    S('circle', { cx: x, cy: y, r, style: `fill:${P.primary}` }),
    T(x, y + 0.5, String(n), { size: r * 1.2, weight: 800, fill: P.onPrimary, anchor: 'middle', base: 'central' }),
  );
}

/** Numbered legend under an illustration. Returns { node, height }. */
function legend(items, x, y, width, { size = 12.5, start = 1 } = {}) {
  const g = S('g', {});
  const lineH = size * 1.34;
  const maxChars = Math.floor((width - 26) / (size * 0.495));
  let cy = y;
  items.forEach((item, i) => {
    const lines = wrapText(item, maxChars);
    g.appendChild(badge(start + i, x + 9.5, cy + 9.5));
    lines.forEach((ln, j) => g.appendChild(T(x + 26, cy + 13.5 + j * lineH, ln, { size, weight: 500, fill: P.text })));
    cy += Math.max(22, lines.length * lineH + 3) + 6;
  });
  return { node: g, height: cy - y };
}

/**
 * A left-handed figure is the right-handed drawing mirrored (`scale(-1 1)` on its art group). Lettering
 * inside that group must not be mirrored with it: each text is flipped back about its own anchor point.
 */
function uprightText(group) {
  if (!group || typeof group.querySelectorAll !== 'function') return;
  if (!/scale\(-1 1\)/.test(group.getAttribute('transform') || '')) return;
  group.querySelectorAll('text').forEach((t) => {
    const x = Number(t.getAttribute('x')) || 0;
    t.setAttribute('transform', `translate(${2 * x} 0) scale(-1 1)`);
    const anchor = t.getAttribute('text-anchor');
    if (anchor === 'start') t.setAttribute('text-anchor', 'end');
    else if (anchor === 'end') t.setAttribute('text-anchor', 'start');
  });
}

function illustration(kind, W, H, label, ...children) {
  children.forEach(uprightText);
  return S('svg', {
    class: `dgx dgx-${kind}`, viewBox: `0 0 ${W} ${Math.ceil(H)}`, role: 'img', 'aria-label': label,
    preserveAspectRatio: 'xMidYMid meet', style: 'display:block;width:100%;height:auto;max-width:520px',
  }, S('title', {}, label), ...children);
}

/** A limb / finger drawn as a fat rounded stroke with a darker outline. */
function limb(d, width, color, outline = P.ink) {
  const common = 'fill:none;stroke-linecap:round;stroke-linejoin:round';
  return S('g', {},
    S('path', { d, style: `${common};stroke:${outline};stroke-width:${width + 2.4}` }),
    S('path', { d, style: `${common};stroke:${color};stroke-width:${width}` }),
  );
}

function tick(x, y, size = 9) {
  return S('g', {},
    S('circle', { cx: x, cy: y, r: size, style: `fill:${P.ok}` }),
    S('path', { d: `M${x - size * 0.45} ${y + size * 0.05} l${size * 0.3} ${size * 0.32} l${size * 0.6} ${-size * 0.7}`, style: `fill:none;stroke:${P.ink};stroke-width:${size * 0.24};stroke-linecap:round;stroke-linejoin:round` }),
  );
}

function cross(x, y, size = 9) {
  const k = size * 0.38;
  return S('g', {},
    S('circle', { cx: x, cy: y, r: size, style: `fill:${P.err}` }),
    S('path', { d: `M${x - k} ${y - k} L${x + k} ${y + k} M${x + k} ${y - k} L${x - k} ${y + k}`, style: `fill:none;stroke:${P.ink};stroke-width:${size * 0.24};stroke-linecap:round` }),
  );
}

// ---------------------------------------------------------------------------------------------
// Chord diagram
// ---------------------------------------------------------------------------------------------

/**
 * Pure geometry of a chord shape, shared by the SVG chord box and the canvas one in the highway.
 * idx is 0..5 for string 6..1. row is 1-based from the top of the box.
 */
export function chordLayout(shape) {
  const frets = Array.isArray(shape?.frets) && shape.frets.length === 6 ? shape.frets : [-1, -1, -1, -1, -1, -1];
  const fingers = Array.isArray(shape?.fingers) && shape.fingers.length === 6 ? shape.fingers : [0, 0, 0, 0, 0, 0];
  const fretted = frets.filter((f) => f > 0);
  const maxFret = fretted.length ? Math.max(...fretted) : 0;
  const minFret = fretted.length ? Math.min(...fretted) : 1;
  const baseFret = Number.isInteger(shape?.baseFret) && shape.baseFret > 0 ? shape.baseFret : maxFret > 4 ? minFret : 1;
  const rows = Math.max(4, maxFret - baseFret + 1);
  let barre = null;
  if (shape?.barre && Number.isInteger(shape.barre.fret)) {
    const a = 6 - shape.barre.fromString;
    const b = 6 - shape.barre.toString;
    barre = { fret: shape.barre.fret, row: shape.barre.fret - baseFret + 1, from: Math.min(a, b), to: Math.max(a, b), finger: shape.barre.finger ?? 1 };
  }
  const dots = [];
  const open = [];
  const muted = [];
  frets.forEach((f, idx) => {
    if (f < 0) muted.push(idx);
    else if (f === 0) open.push(idx);
    else {
      const inBarre = Boolean(barre) && f === barre.fret && idx >= barre.from && idx <= barre.to && (fingers[idx] === barre.finger || !fingers[idx]);
      dots.push({ idx, string: 6 - idx, fret: f, row: f - baseFret + 1, finger: fingers[idx] || 0, inBarre });
    }
  });
  return { frets, fingers, baseFret, rows, barre, dots, open, muted };
}

const FINGER_NAMES = ['', 'index finger', 'middle finger', 'ring finger', 'little finger'];

function describeChord(label, layout, capo, known) {
  if (!known) return `${label}: no fingering available for this chord`;
  const parts = layout.frets.map((f, idx) => {
    const s = `string ${6 - idx}`;
    if (f < 0) return `${s} not played`;
    if (f === 0) return `${s} open`;
    const finger = layout.fingers[idx];
    return `${s} fret ${f}${finger ? ` with ${FINGER_NAMES[finger] || 'finger ' + finger}` : ''}`;
  });
  return `${label} chord${capo ? `, capo on fret ${capo}` : ''}: ${parts.join(', ')}`;
}

const CHORD_SIZES = { xs: 56, sm: 84, md: 120, lg: 168, xl: 220 };

/** Builds the chord box as a <g> in a 114-unit-wide coordinate space. */
function chordBoxGroup(name, shape, { showFingers = true, leftHanded = false, highlightStrings = [], capo = 0, showName = true, showStringNames = true, highlightKind = 'ok' } = {}) {
  const known = Boolean(shape);
  const lay = chordLayout(shape);
  const W = 114;
  const left = 22;
  const sp = 14;
  const fh = 17;
  const capoLine = capo > 0 ? 9 : 0;
  const top = (showName ? 40 : 18) + capoLine;
  const bottom = top + lay.rows * fh;
  const H = bottom + (showStringNames ? 17 : 7);
  const xOf = (idx) => left + (leftHanded ? 5 - idx : idx) * sp;
  const yRow = (row) => top + (row - 0.5) * fh;
  const hi = new Set((highlightStrings || []).map(Number));
  const hiColor = resolveColor(highlightKind, P.ok);
  const g = S('g', {});

  if (showName) g.appendChild(S('text', { x: left + 2.5 * sp, y: 17, class: 'dg-title', 'text-anchor': 'middle', style: `font-size:${chordLabel(name).length > 5 ? 14 : 18}px` }, chordLabel(name)));

  // frets
  for (let r = 0; r <= lay.rows; r++) {
    if (r === 0 && lay.baseFret === 1) continue;
    g.appendChild(S('line', { class: 'dg-fret', x1: left, x2: left + 5 * sp, y1: top + r * fh, y2: top + r * fh }));
  }
  // strings (thicker for the low ones)
  for (let idx = 0; idx < 6; idx++) {
    const highlighted = hi.has(6 - idx);
    g.appendChild(S('line', {
      class: highlighted ? 'dg-string dg-highlight' : 'dg-string', x1: xOf(idx), x2: xOf(idx), y1: top, y2: bottom,
      style: highlighted ? `stroke:${hiColor};stroke-width:3` : `stroke-width:${STRING_WIDTH[idx] * 0.78}`,
    }));
  }
  // nut, capo or position marker
  if (lay.baseFret === 1) {
    if (capo > 0) {
      g.appendChild(S('rect', { class: 'dg-capo', x: left - 5, y: top - 6.5, width: 5 * sp + 10, height: 7, rx: 3.5, style: `fill:${P.info}` }));
    } else {
      g.appendChild(S('line', { class: 'dg-nut', x1: left - 0.5, x2: left + 5 * sp + 0.5, y1: top - 1, y2: top - 1 }));
    }
  } else {
    g.appendChild(S('text', { class: 'dg-label', x: left - 8, y: yRow(1) + 3.5, 'text-anchor': 'end', style: 'font-size:10px;font-weight:700' }, `${lay.baseFret}fr`));
  }
  if (capo > 0) g.appendChild(T(left + 2.5 * sp, showName ? 28 : 8, `capo on fret ${capo}`, { size: 8, weight: 800, fill: P.info, anchor: 'middle' }));
  // open / muted markers
  const markY = top - (capo > 0 && lay.baseFret === 1 ? 13 : 8.5);
  for (const idx of lay.open) {
    g.appendChild(S('circle', { class: 'dg-open', cx: xOf(idx), cy: markY, r: 3.6, style: hi.has(6 - idx) ? `stroke:${hiColor};stroke-width:2.2` : null }));
  }
  for (const idx of lay.muted) {
    if (!known) break;
    const x = xOf(idx);
    g.appendChild(S('path', { class: 'dg-mute', d: `M${x - 3.2} ${markY - 3.2} L${x + 3.2} ${markY + 3.2} M${x + 3.2} ${markY - 3.2} L${x - 3.2} ${markY + 3.2}`, style: hi.has(6 - idx) ? `stroke:${hiColor};stroke-width:2.2` : null }));
  }
  // barre
  if (lay.barre && lay.barre.row >= 1 && lay.barre.row <= lay.rows) {
    const xa = Math.min(xOf(lay.barre.from), xOf(lay.barre.to));
    const xb = Math.max(xOf(lay.barre.from), xOf(lay.barre.to));
    const y = yRow(lay.barre.row);
    g.appendChild(S('rect', { class: 'dg-barre', x: xa - 5.4, y: y - 4.6, width: xb - xa + 10.8, height: 9.2, rx: 4.6 }));
    if (showFingers) g.appendChild(S('text', { class: 'dg-dot-text', x: xOf(lay.barre.from), y: y + 0.4, style: 'font-size:8px' }, String(lay.barre.finger)));
  }
  // finger dots
  for (const d of lay.dots) {
    if (d.row < 1 || d.row > lay.rows) continue;
    const x = xOf(d.idx);
    const y = yRow(d.row);
    if (hi.has(d.string)) g.appendChild(S('circle', { cx: x, cy: y, r: 7.6, style: `fill:none;stroke:${hiColor};stroke-width:2` }));
    if (d.inBarre) continue;
    g.appendChild(S('circle', { class: 'dg-dot', cx: x, cy: y, r: 5.6 }));
    if (showFingers && d.finger) g.appendChild(S('text', { class: 'dg-dot-text', x, y: y + 0.4, style: 'font-size:8px' }, String(d.finger)));
  }
  if (!known) {
    g.appendChild(T(left + 2.5 * sp, top + (lay.rows * fh) / 2, '?', { size: 30, weight: 800, fill: P.faint, anchor: 'middle', base: 'central' }));
  }
  // string letters under the box
  if (showStringNames) {
    for (let idx = 0; idx < 6; idx++) {
      g.appendChild(T(xOf(idx), bottom + 11.5, STRING_NAMES[idx], { size: 8, weight: 700, fill: hi.has(6 - idx) ? hiColor : P.faint, anchor: 'middle' }));
    }
  }
  return { g, W, H, lay, known, xOf, yRow, top, bottom, left, sp, fh, markY };
}

/**
 * Chord box. `name` is a key of CHORDS (enharmonic spellings work) or a ChordShape object.
 * opts: size 'xs'|'sm'|'md'|'lg'|'xl'|number(px wide), showFingers, leftHanded (mirror), highlightStrings (string
 * numbers to ring, e.g. the ones that sounded quiet), highlightKind 'ok'|'warn'|'err', capo, showName.
 * An unknown chord still returns a valid (empty, "?") box rather than throwing.
 */
export function chordDiagram(name, opts = {}) {
  const shape = name && typeof name === 'object' ? name : getChord(name);
  const label = chordLabel(typeof name === 'object' ? name?.name : name);
  const size = opts.size ?? 'md';
  const px = typeof size === 'number' && size > 0 ? size : CHORD_SIZES[size] || CHORD_SIZES.md;
  const small = px < 76;
  const box = chordBoxGroup(label, shape, {
    showFingers: opts.showFingers !== false && !small,
    leftHanded: Boolean(opts.leftHanded),
    highlightStrings: opts.highlightStrings,
    highlightKind: opts.highlightKind,
    capo: Number(opts.capo) || 0,
    showName: opts.showName !== false,
    showStringNames: opts.showStringNames ?? !small,
  });
  const node = S('svg', {
    class: `dg dg-chord dg-chord--${typeof size === 'string' ? size : 'custom'}`, viewBox: `0 0 ${box.W} ${box.H}`,
    width: px, height: Math.round((px * box.H) / box.W), role: 'img',
    'aria-label': describeChord(label, box.lay, Number(opts.capo) || 0, box.known),
    style: 'max-width:100%;height:auto;display:block',
    'data-chord': label, 'data-known': box.known ? 'true' : 'false',
  }, box.g);
  return node;
}

// ---------------------------------------------------------------------------------------------
// Fretboard
// ---------------------------------------------------------------------------------------------

const INLAYS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);

function fretboardGroup({ W = 360, frets = 12, fromFret = 0, markers = [], leftHanded = false, showNoteNames = false, openLabels = true, capo = 0, padL = 32, padR = 8, top = 8, sp = 22 } = {}) {
  const n = Math.max(1, Math.min(24, Math.round(frets)));
  const first = Math.max(0, Math.round(fromFret));
  const boardTop = top;
  const boardH = sp * 6;
  const boardBottom = boardTop + boardH;
  const fretW = (W - padL - padR) / n;
  const mx = (x) => (leftHanded ? W - x : x);
  const xNut = padL;
  const xWire = (k) => xNut + (k - first) * fretW;            // metal bar of fret k
  const xPos = (fret) => (fret <= first ? xNut - 15 : xWire(fret) - Math.max(fretW * 0.3, 11.5)); // just behind the fret wire
  const yOf = (string) => boardTop + sp / 2 + (Math.min(6, Math.max(1, string)) - 1) * sp;
  const H = boardBottom + 20;
  const g = S('g', {});

  const x0 = Math.min(mx(xNut), mx(xNut + n * fretW));
  g.appendChild(S('rect', { class: 'dg-board', x: x0, y: boardTop, width: n * fretW, height: boardH, rx: 3, style: `fill:${P.board};stroke:${P.border};stroke-width:1` }));
  // inlay dots
  for (let k = first + 1; k <= first + n; k++) {
    const cx = mx(xWire(k) - fretW / 2);
    if (INLAYS.has(k)) g.appendChild(S('circle', { cx, cy: boardTop + boardH / 2, r: 4.2, style: `fill:${P.dim};opacity:0.28` }));
    if (k % 12 === 0) {
      g.appendChild(S('circle', { cx, cy: boardTop + sp * 1.5, r: 4.2, style: `fill:${P.dim};opacity:0.28` }));
      g.appendChild(S('circle', { cx, cy: boardTop + sp * 4.5, r: 4.2, style: `fill:${P.dim};opacity:0.28` }));
    }
  }
  // fret wires + numbers
  for (let k = first; k <= first + n; k++) {
    const x = mx(xWire(k));
    if (k === 0) g.appendChild(S('line', { class: 'dg-nut', x1: x, x2: x, y1: boardTop - 1, y2: boardBottom + 1, style: 'stroke-width:5' }));
    else g.appendChild(S('line', { class: 'dg-fret', x1: x, x2: x, y1: boardTop, y2: boardBottom, style: `stroke:${P.metal};stroke-width:${k === first ? 1 : 2};opacity:0.75` }));
    if (k > first) {
      const important = INLAYS.has(k) || k % 12 === 0 || n <= 6 || k === 1;
      g.appendChild(T(mx(xWire(k) - fretW / 2), boardBottom + 14, String(k), { size: n > 14 ? 9 : 10.5, weight: important ? 800 : 500, fill: important ? P.dim : P.faint, anchor: 'middle' }));
    }
  }
  if (first > 0) g.appendChild(T(mx(xNut - 15), boardBottom + 14, `fret ${first + 1} →`, { size: 8, weight: 600, fill: P.faint, anchor: 'middle' }));
  // capo
  if (capo > first && capo <= first + n) {
    const cx = mx(xWire(capo) - fretW * 0.4);
    g.appendChild(S('rect', { class: 'dg-capo', x: cx - 4, y: boardTop - 5, width: 8, height: boardH + 10, rx: 4, style: `fill:${P.info};opacity:0.9` }));
  }
  // strings
  for (let s = 1; s <= 6; s++) {
    const y = yOf(s);
    g.appendChild(S('line', { class: `dg-fb-string string-${s}`, x1: mx(xNut - (first === 0 ? 4 : 0)), x2: mx(xNut + n * fretW), y1: y, y2: y, style: `stroke:${stringColor(s)};stroke-width:${STRING_WIDTH[6 - s] * 1.05};opacity:0.9` }));
  }
  // every note name, faintly
  const clean = (Array.isArray(markers) ? markers : []).filter((m) => m && m.string >= 1 && m.string <= 6 && Number.isFinite(m.fret) && m.fret >= 0);
  const taken = new Set(clean.map((m) => `${m.string}:${m.fret}`));
  const noteAt = (string, fret) => NOTE_NAMES[(((STANDARD_TUNING[6 - string] + fret) % 12) + 12) % 12];
  if (showNoteNames) {
    for (let s = 1; s <= 6; s++) {
      for (let f = first === 0 ? 0 : first + 1; f <= first + n; f++) {
        if (taken.has(`${s}:${f}`)) continue;
        const nm = noteAt(s, f);
        const natural = nm.length === 1;
        const x = mx(xPos(f));
        const y = yOf(s);
        g.appendChild(S('circle', { cx: x, cy: y, r: natural ? 8 : 6.6, style: `fill:${P.surface3};stroke:${stringColor(s)};stroke-width:0.8;opacity:${natural ? 0.95 : 0.7}` }));
        g.appendChild(T(x, y + 0.5, nm, { size: natural ? 9 : 6.8, weight: 700, fill: natural ? P.text : P.dim, anchor: 'middle', base: 'central' }));
      }
    }
  } else if (openLabels && first === 0) {
    for (let s = 1; s <= 6; s++) {
      if (taken.has(`${s}:0`)) continue;
      g.appendChild(T(mx(xNut - 15), yOf(s) + 0.5, STRING_NAMES[6 - s], { size: 11, weight: 800, fill: stringColor(s), anchor: 'middle', base: 'central' }));
    }
  }
  // markers
  for (const m of clean) {
    if (m.fret > first + n || (m.fret !== 0 && m.fret <= first)) continue;
    const x = mx(xPos(m.fret));
    const y = yOf(m.string);
    const fill = resolveColor(m.color, stringColor(m.string));
    const label = m.label !== undefined && m.label !== null ? String(m.label) : showNoteNames ? noteAt(m.string, m.fret) : '';
    const mg = S('g', { class: m.pulse ? 'dg-marker dg-pulse' : 'dg-marker', 'data-string': m.string, 'data-fret': m.fret });
    mg.appendChild(S('circle', { cx: x, cy: y, r: 11, style: `fill:${P.ink};opacity:0.6` }));
    // A root note is marked by shape, not colour (amber is also the colour of the A string): a white ring.
    if (m.root) mg.appendChild(S('circle', { class: 'dg-root-ring', cx: x, cy: y, r: 12.4, style: `fill:none;stroke:${P.text};stroke-width:2.4` }));
    if (m.fret === 0) {
      mg.appendChild(S('circle', { cx: x, cy: y, r: 8.6, style: `fill:${P.surface};stroke:${fill};stroke-width:2.6` }));
      if (label) mg.appendChild(T(x, y + 0.5, label, { size: label.length > 1 ? 8 : 10, weight: 800, fill: P.text, anchor: 'middle', base: 'central' }));
    } else {
      mg.appendChild(S('circle', { cx: x, cy: y, r: 9.6, style: `fill:${fill}` }));
      if (label) mg.appendChild(T(x, y + 0.5, label, { size: label.length > 2 ? 7 : label.length > 1 ? 8.5 : 10.5, weight: 800, fill: P.ink, anchor: 'middle', base: 'central' }));
    }
    g.appendChild(mg);
  }
  return { g, W, H, xWire, xPos, yOf, mx, fretW, boardTop, boardBottom, xNut };
}

/**
 * Horizontal fretboard, drawn like tab: thinnest string (1) on top, nut on the left (mirrored when leftHanded).
 * markers: [{ string 1..6, fret 0.., label?, color? ('ok'|'err'|'warn'|'info'|'primary'| any CSS colour), pulse?, root? (white ring) }]
 * Extra opts: fromFret (show a window higher up the neck), capo, openLabels (string letters beside the nut).
 */
export function fretboardView(opts = {}) {
  const fb = fretboardGroup({
    frets: opts.frets ?? 12, fromFret: opts.fromFret ?? 0, markers: opts.markers || [], leftHanded: Boolean(opts.leftHanded),
    showNoteNames: Boolean(opts.showNoteNames), openLabels: opts.openLabels !== false, capo: Number(opts.capo) || 0,
  });
  const count = (opts.markers || []).length;
  return S('svg', {
    class: 'dg dg-fretboard', viewBox: `0 0 ${fb.W} ${fb.H}`, role: 'img', preserveAspectRatio: 'xMidYMid meet',
    'aria-label': opts.label || `Guitar fretboard, ${opts.frets ?? 12} frets${count ? `, ${count} marked ${count === 1 ? 'note' : 'notes'}` : ''}`,
    style: 'display:block;width:100%;height:auto;max-width:720px',
  }, fb.g);
}

// ---------------------------------------------------------------------------------------------
// Strum pattern
// ---------------------------------------------------------------------------------------------

const SUB_LABELS = { 1: [''], 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'], 6: ['', '', '&', '', 'a', ''] };
const STRUM_WORDS = { D: 'down', U: 'up', x: 'muted', '-': 'rest' };

/**
 * Pure: one entry per pattern character.
 * → [{ char, kind:'down'|'up'|'muted'|'rest', arrow:'↓'|'↑'|'✕', count:'1'|'&'|'e'|'a'|…, isBeat, beat }]
 * A rest shows the direction the hand is moving anyway (down on the beat, up in between) as a faint arrow.
 */
export function strumSlots(pattern, beatsPerBar = 4) {
  const chars = [...String(pattern || '')].filter((c) => 'DUx-'.includes(c));
  const bpb = Number.isInteger(beatsPerBar) && beatsPerBar > 0 ? beatsPerBar : 4;
  const per = chars.length / bpb;
  const regular = Number.isInteger(per) && per >= 1;
  return chars.map((char, i) => {
    const within = regular ? i % per : 0;
    const beat = regular ? Math.floor(i / per) + 1 : i + 1;
    const isBeat = regular ? within === 0 : true;
    let count = String(beat);
    if (regular && !isBeat) {
      const labels = SUB_LABELS[per];
      count = labels ? labels[within] : within === per / 2 ? '&' : '';
    }
    const natural = regular && per > 1 ? (within % 2 === 0 ? '↓' : '↑') : '↓';
    const arrow = char === 'D' ? '↓' : char === 'U' ? '↑' : char === 'x' ? '✕' : natural;
    return { char, kind: STRUM_WORDS[char], arrow, count: count || '·', isBeat, beat };
  });
}

/**
 * Strum pattern as a row of arrows with the count under each ("1 & 2 &").
 * The returned element has setActive(index) for cheap highlighting while a pattern plays.
 */
export function strumPatternView(pattern, { activeIndex = -1, beatsPerBar = 4 } = {}) {
  const slots = strumSlots(pattern, beatsPerBar);
  const node = el('div', {
    class: 'strum', role: 'img', style: { '--slots': String(Math.max(1, slots.length)) },
    'aria-label': slots.length ? `Strumming pattern: ${slots.map((s) => s.kind).join(', ')}` : 'Empty strumming pattern',
  });
  const cells = slots.map((s, i) => {
    const cls = ['strum-slot'];
    if (s.isBeat) cls.push('is-beat');
    if (s.kind === 'rest') cls.push('is-rest');
    if (s.kind === 'muted') cls.push('is-muted');
    if (i === activeIndex) cls.push('is-active');
    return el('div', { class: cls, dataset: { kind: s.kind } },
      el('span', { class: 'strum-arrow', 'aria-hidden': 'true' }, s.arrow),
      el('span', { class: 'strum-count', 'aria-hidden': 'true' }, s.count));
  });
  node.append(...cells);
  let current = activeIndex;
  node.setActive = (index) => {
    if (index === current) return;
    if (cells[current]) cells[current].classList.remove('is-active');
    if (cells[index]) cells[index].classList.add('is-active');
    current = index;
  };
  return node;
}

// ---------------------------------------------------------------------------------------------
// Tab
// ---------------------------------------------------------------------------------------------

function readTabNotes(notes) {
  const items = [];
  let t = 0;
  let end = 0;
  for (const n of Array.isArray(notes) ? notes : []) {
    if (Array.isArray(n)) {
      if (n[0] === 'r') {
        t += Number(n[1]) || 0;
      } else {
        const dur = Number(n[2]) || 0;
        if (n[0] >= 1 && n[0] <= 6) items.push({ t, dur, string: n[0], fret: n[1] });
        t += dur;
      }
      end = Math.max(end, t);
    } else if (n && typeof n === 'object' && (n.type === undefined || n.type === 'note') && n.string >= 1 && n.string <= 6) {
      const at = Number.isFinite(n.t) ? n.t : t;
      const dur = Number(n.dur) || 0;
      items.push({ t: at, dur, string: n.string, fret: n.fret });
      t = at + dur;
      end = Math.max(end, t);
    }
  }
  return { items, end };
}

function tabRowGroup({ W, y, startBeat, beats, beatsPerBar, left = 24, right = 8, lineGap = 13, showCounts = true }) {
  const g = S('g', {});
  const usable = W - left - right - 14;
  const xOf = (t) => left + 14 + ((t - startBeat) / beats) * usable;
  const yOf = (string) => y + (string - 1) * lineGap;
  for (let s = 1; s <= 6; s++) {
    g.appendChild(S('line', { x1: left, x2: W - right, y1: yOf(s), y2: yOf(s), style: `stroke:${stringColor(s)};stroke-width:1.1;opacity:0.55` }));
    g.appendChild(T(left - 7, yOf(s) + 0.5, STRING_NAMES[6 - s], { size: 9.5, weight: 800, fill: stringColor(s), anchor: 'middle', base: 'central' }));
  }
  for (let b = 0; b <= beats; b += beatsPerBar) {
    const x = b === 0 ? left : b >= beats ? W - right : xOf(startBeat + b) - 9;
    g.appendChild(S('line', { x1: x, x2: x, y1: yOf(1), y2: yOf(6), style: `stroke:${P.line};stroke-width:${b === 0 || b >= beats ? 1.6 : 1};opacity:0.8` }));
  }
  if (showCounts) {
    for (let b = 0; b < beats; b++) {
      g.appendChild(T(xOf(startBeat + b), yOf(6) + 17, String((b % beatsPerBar) + 1), { size: 8.5, weight: 700, fill: P.faint, anchor: 'middle' }));
    }
  }
  return { g, xOf, yOf, bottom: yOf(6) + (showCounts ? 22 : 8) };
}

function tabNumber(x, y, string, fret, active) {
  const label = String(fret);
  const w = label.length > 1 ? 17 : 13.5;
  const g = S('g', { class: active ? 'dg-tab-note is-active' : 'dg-tab-note' });
  const ring = S('rect', { class: 'dg-tab-ring', x: x - w / 2 - 3, y: y - 9.2, width: w + 6, height: 18.4, rx: 6, style: `fill:none;stroke:${P.text};stroke-width:2;opacity:${active ? 1 : 0}` });
  g.append(
    ring,
    S('rect', { x: x - w / 2, y: y - 6.2, width: w, height: 12.4, rx: 3.5, style: `fill:${stringColor(string)}` }),
    T(x, y + 0.5, label, { size: 10.5, weight: 800, fill: P.ink, anchor: 'middle', base: 'central' }),
  );
  g._ring = ring;
  return g;
}

/**
 * Guitar tab. `notes` is the compact form ([[string, fret, beats], ['r', beats], …]) or normalized note events.
 * activeIndex counts played notes only (rests are skipped), so it matches event.i of an expanded 'notes' chart.
 * Extra opts: beatsPerBar (bar lines + counts, default 4). The element has setActive(index).
 */
export function tabView(notes, { activeIndex = -1, beatsPerBar = 4 } = {}) {
  const { items, end } = readTabNotes(notes);
  const bpb = Number.isInteger(beatsPerBar) && beatsPerBar > 0 ? beatsPerBar : 4;
  const W = 360;
  const minDur = items.reduce((m, n) => (n.dur > 0 ? Math.min(m, n.dur) : m), 1);
  const barsPerRow = minDur >= 0.5 ? (bpb <= 4 ? 2 : 1) : 1;
  const rowBeats = barsPerRow * bpb;
  const totalBeats = Math.max(bpb, Math.ceil(end / bpb - 1e-9) * bpb);
  const rowCount = Math.max(1, Math.ceil(totalBeats / rowBeats - 1e-9));
  const rowH = 108;
  const node = S('svg', {
    class: 'dg dg-tab', viewBox: `0 0 ${W} ${rowCount * rowH + 2}`, role: 'img', preserveAspectRatio: 'xMidYMid meet',
    'aria-label': items.length
      ? `Guitar tab: ${items.slice(0, 32).map((n) => `string ${n.string} fret ${n.fret}`).join(', ')}${items.length > 32 ? ', and more' : ''}`
      : 'Empty guitar tab',
    style: 'display:block;width:100%;height:auto;max-width:720px',
  });
  const rows = [];
  for (let r = 0; r < rowCount; r++) {
    const beats = Math.min(rowBeats, totalBeats - r * rowBeats);
    const row = tabRowGroup({ W: beats < rowBeats ? 24 + 8 + 14 + ((W - 46) * beats) / rowBeats : W, y: r * rowH + 16, startBeat: r * rowBeats, beats, beatsPerBar: bpb });
    rows.push(row);
    node.appendChild(row.g);
  }
  const marks = items.map((n, i) => {
    const r = Math.min(rowCount - 1, Math.floor(n.t / rowBeats + 1e-9));
    const mark = tabNumber(rows[r].xOf(n.t), rows[r].yOf(n.string), n.string, n.fret, i === activeIndex);
    node.appendChild(mark);
    return mark;
  });
  let current = activeIndex;
  node.setActive = (index) => {
    if (index === current) return;
    for (const [i, on] of [[current, false], [index, true]]) {
      const m = marks[i];
      if (!m) continue;
      m.classList.toggle('is-active', on);
      m._ring.style.opacity = on ? '1' : '0';
    }
    current = index;
  };
  return node;
}

// ---------------------------------------------------------------------------------------------
// Illustration: parts of the guitar
// ---------------------------------------------------------------------------------------------

function woodDefs(id) {
  return S('defs', {},
    S('radialGradient', { id: `${id}-top`, cx: '50%', cy: '38%', r: '75%' },
      S('stop', { offset: '0%', 'stop-color': '#e9bd7b' }),
      S('stop', { offset: '62%', 'stop-color': P.top }),
      S('stop', { offset: '100%', 'stop-color': P.topDark })),
    S('linearGradient', { id: `${id}-board`, x1: '0', y1: '0', x2: '1', y2: '0' },
      S('stop', { offset: '0%', 'stop-color': '#3a2a21' }),
      S('stop', { offset: '50%', 'stop-color': P.board }),
      S('stop', { offset: '100%', 'stop-color': '#221812' })),
  );
}

let uid = 0;

/** Labelled front view of a steel-string acoustic guitar. opts.leftHanded mirrors the instrument. */
export function guitarAnatomy({ leftHanded = false } = {}) {
  const W = 320;
  const id = `dgx${++uid}`;
  const cx = 160;
  const nutY = 96;
  const scale = 356;
  const fretY = (k) => nutY + scale * (1 - 2 ** (-k / 12));
  const sY = nutY + scale;                           // the vibrating length ends at the saddle
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});

  // body
  const body = 'M160 290 C186 290 222 292 222 326 C222 350 209 362 209 381 C209 401 245 420 245 470 C245 514 206 541 160 541 C114 541 75 514 75 470 C75 420 111 401 111 381 C111 362 98 350 98 326 C98 292 134 290 160 290 Z';
  art.append(
    S('path', { d: body, transform: 'translate(0 3)', style: `fill:${P.ink};opacity:0.5` }),
    S('path', { d: body, style: `fill:url(#${id}-top);stroke:${P.side};stroke-width:4;stroke-linejoin:round` }),
    S('path', { d: body, style: 'fill:none;stroke:#f3dcae;stroke-width:1;opacity:0.55', transform: 'translate(160 415.5) scale(0.955 0.965) translate(-160 -415.5)' }),
  );
  // sound hole + rosette
  art.append(
    S('circle', { cx, cy: 368, r: 32, style: `fill:none;stroke:${P.side};stroke-width:3;opacity:0.8` }),
    S('circle', { cx, cy: 368, r: 29, style: 'fill:none;stroke:#f3dcae;stroke-width:1;opacity:0.7' }),
    S('circle', { cx, cy: 368, r: 25, style: `fill:${P.ink}` }),
  );
  // bridge, saddle, pins
  art.append(
    S('rect', { x: 122, y: sY - 7, width: 76, height: 19, rx: 5, style: `fill:${P.board};stroke:${P.ink};stroke-width:1` }),
    S('rect', { x: 136, y: sY - 2.2, width: 48, height: 3.4, rx: 1.5, style: 'fill:#f4efe6' }),
  );
  // neck + fretboard + headstock
  art.append(
    S('path', { d: 'M143 98 L138 44 Q139 31 160 28 Q181 31 182 44 L177 98 Z', style: `fill:${P.head};stroke:${P.ink};stroke-width:1.2;stroke-linejoin:round` }),
    S('path', { d: `M146 ${nutY} L174 ${nutY} L179.5 338 L140.5 338 Z`, style: `fill:url(#${id}-board);stroke:${P.ink};stroke-width:1` }),
  );
  for (let k = 1; k <= 19; k++) {
    const y = fretY(k);
    const half = 14 + ((y - nutY) / (338 - nutY)) * 5.5;
    art.appendChild(S('line', { x1: cx - half, x2: cx + half, y1: y, y2: y, style: `stroke:${P.metal};stroke-width:1.3;opacity:0.85` }));
  }
  for (const k of [3, 5, 7, 9, 12, 15, 17]) {
    const y = (fretY(k) + fretY(k - 1)) / 2;
    if (k === 12) {
      art.append(S('circle', { cx: cx - 6, cy: y, r: 1.9, style: 'fill:#efe7da' }), S('circle', { cx: cx + 6, cy: y, r: 1.9, style: 'fill:#efe7da' }));
    } else {
      art.appendChild(S('circle', { cx, cy: y, r: 2, style: 'fill:#efe7da' }));
    }
  }
  art.appendChild(S('rect', { x: 144.5, y: nutY - 3, width: 31, height: 4.4, rx: 1.4, style: 'fill:#f4efe6' }));
  // tuners
  const pegY = [80, 63, 46];
  pegY.forEach((y) => {
    for (const side of [-1, 1]) {
      const edge = cx + side * (21.5 - (80 - y) * 0.02);
      art.append(
        S('rect', { x: side < 0 ? edge - 9 : edge, y: y - 1.6, width: 9, height: 3.2, style: `fill:${P.metal}` }),
        S('ellipse', { cx: edge + side * 12.5, cy: y, rx: 5, ry: 6.6, style: `fill:${P.metal};stroke:${P.ink};stroke-width:1` }),
        S('circle', { cx: cx + side * 10, cy: y, r: 3, style: `fill:${P.metal};stroke:${P.ink};stroke-width:0.8` }),
      );
    }
  });
  // strings: 6-5-4 go to the three pegs on one side, 3-2-1 to the other
  for (let idx = 0; idx < 6; idx++) {
    const string = 6 - idx;
    const xNut = 149 + idx * 4.4;
    const xSaddle = 143 + idx * 6.8;
    const post = idx < 3 ? [cx - 10, pegY[idx]] : [cx + 10, pegY[5 - idx]];
    const style = `fill:none;stroke:${stringColor(string)};stroke-width:${STRING_WIDTH[idx] * 0.72};stroke-linecap:round`;
    art.append(
      S('path', { d: `M${post[0]} ${post[1]} L${xNut} ${nutY - 1} L${xSaddle} ${sY - 0.5} L${xSaddle} ${sY + 6}`, style }),
      S('circle', { cx: xSaddle, cy: sY + 7, r: 2.1, style: `fill:#f4efe6;stroke:${P.ink};stroke-width:0.7` }),
    );
  }

  // labels: [text, side, labelY, targetX, targetY]
  const labels = [
    ['Tuning pegs', 'L', 50, 123, 63],
    ['Nut', 'L', 100, 146, 95],
    ['Frets', 'L', 150, 147.5, fretY(3)],
    ['Neck', 'L', 222, 143, 222],
    ['Sound hole', 'L', 318, 143, 356],
    ['Saddle', 'L', 432, 139, sY - 0.5],
    ['Body', 'L', 548, 104, 518],
    ['Headstock', 'R', 36, 176, 40],
    ['Strings', 'R', 122, 168, 122],
    ['Fretboard', 'R', 186, 175, 186],
    ['Fret markers', 'R', 250, 161, (fretY(9) + fretY(8)) / 2],
    ['Waist', 'R', 372, 209, 381],
    ['Bridge', 'R', 430, 194, sY - 2],
    ['Bridge pins', 'R', 548, 178, sY + 8],
  ];
  const overlay = S('g', {});
  for (const [text, side0, ly, tx0, ty] of labels) {
    const side = leftHanded ? (side0 === 'L' ? 'R' : 'L') : side0;
    const tx = leftHanded ? W - tx0 : tx0;
    const tw = text.length * 6.5;
    const lx = side === 'L' ? 4 : W - 4;
    const elbow = side === 'L' ? lx + tw + 5 : lx - tw - 5;
    overlay.append(
      S('path', { d: `M${elbow} ${ly - 4} L${tx} ${ty}`, style: `fill:none;stroke:${P.text};stroke-width:1;opacity:0.6` }),
      S('circle', { cx: tx, cy: ty, r: 2.6, style: `fill:${P.text};stroke:${P.ink};stroke-width:0.8` }),
      T(lx, ly, text, { size: 12, weight: 700, fill: P.text, anchor: side === 'L' ? 'start' : 'end' }),
    );
  }
  // string colour key
  const keyY = 574;
  overlay.appendChild(T(W / 2, keyY, 'String colours used everywhere in this app', { size: 11, weight: 600, fill: P.dim, anchor: 'middle' }));
  for (let idx = 0; idx < 6; idx++) {
    const string = 6 - idx;
    const x = 45 + idx * 46;
    overlay.append(
      S('circle', { cx: x, cy: keyY + 20, r: 9.5, style: `fill:${stringColor(string)}` }),
      T(x, keyY + 20.5, String(string), { size: 11, weight: 800, fill: P.ink, anchor: 'middle', base: 'central' }),
      T(x + 13, keyY + 24.5, STRING_NAMES[idx], { size: 12.5, weight: 800, fill: P.text }),
    );
  }
  overlay.appendChild(T(W / 2, keyY + 46, '6 = thickest, lowest sound   ·   1 = thinnest, highest', { size: 10.5, weight: 500, fill: P.faint, anchor: 'middle' }));

  return illustration('anatomy', W, keyY + 56,
    'Parts of an acoustic guitar: headstock, tuning pegs, nut, neck, frets, fretboard, fret markers, strings, body, waist, sound hole, bridge, saddle and bridge pins',
    woodDefs(id), art, overlay);
}

// ---------------------------------------------------------------------------------------------
// Illustration: sitting posture
// ---------------------------------------------------------------------------------------------

/** Small guitar drawn lying on its side (neck to the right), origin at the middle of the body. */
function miniGuitar(id) {
  const g = S('g', {});
  const body = 'M-66 0 C-66 -34 -40 -45 -18 -43 C-6 -42 0 -34 12 -34 C26 -34 46 -36 46 0 C46 36 26 34 12 34 C0 34 -6 42 -18 43 C-40 45 -66 34 -66 0 Z';
  g.append(
    S('path', { d: body, style: `fill:url(#${id}-top);stroke:${P.side};stroke-width:3;stroke-linejoin:round` }),
    S('circle', { cx: 12, cy: 0, r: 12.5, style: `fill:${P.ink};stroke:${P.side};stroke-width:2` }),
    S('rect', { x: -40, y: -15, width: 7, height: 30, rx: 2, style: `fill:${P.board}` }),
    S('path', { d: 'M24 -6.5 L140 -5 L140 5 L24 6.5 Z', style: `fill:${P.board};stroke:${P.ink};stroke-width:0.8` }),
    S('path', { d: 'M140 -6 L163 -9.5 Q168 0 163 9.5 L140 6 Z', style: `fill:${P.head};stroke:${P.ink};stroke-width:0.8;stroke-linejoin:round` }),
  );
  for (const x of [52, 66, 79, 91, 102, 112, 121, 129, 136]) g.appendChild(S('line', { x1: x, x2: x, y1: -5.6, y2: 5.6, style: `stroke:${P.metal};stroke-width:0.8;opacity:0.7` }));
  for (let i = 0; i < 6; i++) {
    const y = -4 + i * 1.6;
    g.appendChild(S('line', { x1: -36, x2: 158, y1: y * 1.9, y2: y, style: `stroke:${stringColor(6 - i)};stroke-width:0.6;opacity:0.9` }));
  }
  for (const y of [-6.5, 0, 6.5]) g.appendChild(S('circle', { cx: 157, cy: y * 1.05, r: 1.3, style: `fill:${P.metal}` }));
  return g;
}

/** How to sit with the guitar. opts.leftHanded mirrors the picture and the wording. */
export function postureDiagram({ leftHanded = false } = {}) {
  const W = 320;
  const id = `dgx${++uid}`;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  const strumSide = leftHanded ? 'left' : 'right';
  const fretSide = leftHanded ? 'left' : 'right';

  // floor + stool
  art.append(
    S('ellipse', { cx: 160, cy: 286, rx: 118, ry: 9, style: `fill:${P.ink};opacity:0.45` }),
    S('path', { d: 'M118 212 L108 282 M202 212 L212 282 M118 250 L202 250', style: `fill:none;stroke:${P.stool};stroke-width:6;stroke-linecap:round` }),
    S('rect', { x: 104, y: 200, width: 112, height: 13, rx: 6, style: `fill:${P.stool};stroke:${P.ink};stroke-width:1` }),
  );
  // far (fretting) arm upper part, behind the torso edge
  art.appendChild(limb('M197 92 C214 112 232 140 236 168', 16, P.cloth));
  // torso + neck + head
  art.append(
    S('path', { d: 'M152 62 L168 62 L168 80 L152 80 Z', style: `fill:${P.skinDark}` }),
    S('path', { d: 'M126 84 Q128 74 146 74 L174 74 Q192 74 194 84 L198 198 Q160 208 122 198 Z', style: `fill:${P.cloth};stroke:${P.ink};stroke-width:1.2;stroke-linejoin:round` }),
    S('circle', { cx: 160, cy: 46, r: 21, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }),
    S('path', { d: 'M139.5 44 C138 24 152 22 162 23 C176 24 183 32 180.5 46 C176 38 168 33 158 34 C150 35 144 38 139.5 44 Z', style: 'fill:#2a1f1a' }),
    S('path', { d: 'M152 54 Q160 59 168 54', style: `fill:none;stroke:${P.ink};stroke-width:1.5;stroke-linecap:round` }),
    S('circle', { cx: 152.5, cy: 45, r: 1.7, style: `fill:${P.ink}` }),
    S('circle', { cx: 167.5, cy: 45, r: 1.7, style: `fill:${P.ink}` }),
  );
  // legs: thighs come towards the viewer, shins drop to the floor
  art.append(
    limb('M140 204 L132 214 L128 270', 25, P.trouser),
    limb('M180 204 L190 214 L194 270', 25, P.trouser),
    S('path', { d: 'M108 284 Q108 270 124 270 L138 270 Q142 284 136 286 L112 286 Z', style: `fill:#2a2420;stroke:${P.ink};stroke-width:1` }),
    S('path', { d: 'M212 284 Q212 270 198 270 L184 270 Q180 284 186 286 L208 286 Z', style: `fill:#2a2420;stroke:${P.ink};stroke-width:1` }),
  );
  // fretting forearm reaches up to the neck from below
  art.appendChild(limb('M236 168 C240 156 244 146 247 137', 14, P.skin));
  // guitar across the lap, neck tilted up
  const guitar = miniGuitar(id);
  guitar.setAttribute('transform', 'translate(138 162) rotate(-13)');
  art.appendChild(guitar);
  // fretting fingers curl over the fretboard, thumb stays behind
  art.append(
    limb('M243 126 L247 138', 5.5, P.skin), limb('M249.5 124.5 L253.5 136.5', 5.5, P.skin), limb('M256 123 L260 135', 5.5, P.skin),
  );
  // strumming arm: upper arm, elbow hooked over the body's top edge, hand above the sound hole
  art.append(
    limb('M124 92 C108 104 98 116 96 130', 16, P.cloth),
    limb('M96 130 C110 136 128 146 146 154', 14, P.skin),
    S('ellipse', { cx: 149, cy: 156, rx: 8.5, ry: 7, transform: 'rotate(25 149 156)', style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }),
  );

  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  [[1, 196, 30], [2, 86, 196], [3, 286, 104], [4, 78, 112], [5, 262, 162], [6, 232, 262]].forEach(([n, x, y]) => overlay.appendChild(badge(n, mx(x), y)));
  const lg = legend([
    'Sit tall on the front half of the chair, shoulders loose. Lean in slightly, don’t hunch over to look.',
    `The guitar’s waist sits on your ${strumSide} thigh, with the back of the body against your ribs.`,
    'Tilt the neck up a little, like the hand of a clock pointing between 2 and 3. Never let it droop.',
    `Hook your ${strumSide} forearm over the top edge of the body so the hand hangs over the sound hole. The arm holds the guitar steady, not the fretting hand.`,
    `Fretting hand: thumb behind the neck, wrist relaxed, elbow hanging free of your side.`,
    `Both feet flat on the floor. A small footstool under the ${fretSide} foot can raise the guitar if it feels low.`,
  ], 6, 304, W - 12);
  overlay.appendChild(lg.node);
  return illustration('posture', W, 304 + lg.height,
    `How to sit with the guitar${leftHanded ? ' (left-handed)' : ''}: back straight, guitar waist on the ${strumSide} thigh, neck tilted up, strumming forearm resting on the body, thumb behind the neck, feet flat`,
    woodDefs(id), art, overlay);
}

// ---------------------------------------------------------------------------------------------
// Illustration: fretting hand
// ---------------------------------------------------------------------------------------------

function pressPanel(x, y, good) {
  const root = S('g', { transform: `translate(${x} ${y})` });
  const g = S('g', { transform: 'translate(0 22)' });
  const tipX = good ? 98 : 62;
  root.append(
    S('rect', { x: 0, y: 0, width: 150, height: 150, rx: 10, style: `fill:${P.surface};stroke:${good ? P.ok : P.err};stroke-width:1.5` }),
    good ? tick(17, 17, 9) : cross(17, 17, 9),
    T(31, 21.5, good ? 'Clear note' : 'Buzzes', { size: 12.5, weight: 800, fill: good ? P.ok : P.err }),
    g,
    T(75, 143, good ? 'right behind the fret' : 'too far from the fret', { size: 10.5, weight: 700, fill: P.text, anchor: 'middle' }),
  );
  g.append(
    S('rect', { x: 8, y: 82, width: 134, height: 15, rx: 2, style: `fill:${P.board};stroke:${P.border};stroke-width:1` }),
  );
  for (const fx of [30, 114]) g.appendChild(S('rect', { x: fx - 2.5, y: 76, width: 5, height: 7, rx: 2, style: `fill:${P.metal}` }));
  g.append(T(30, 109, 'fret', { size: 9, weight: 600, fill: P.faint, anchor: 'middle' }), T(114, 109, 'fret', { size: 9, weight: 600, fill: P.faint, anchor: 'middle' }));
  // string, pushed down by the fingertip
  const stringPath = good
    ? `M8 70 L30 74.5 L${tipX - 7} 79 L${tipX + 7} 79 L114 75 L142 72`
    : `M8 70 L30 74.5 L${tipX - 7} 79 L${tipX + 7} 79 L114 76.5 L142 73`;
  g.appendChild(S('path', { d: stringPath, style: `fill:none;stroke:${stringColor(3)};stroke-width:2;stroke-linejoin:round;stroke-linecap:round` }));
  // arched finger coming down onto the string
  g.appendChild(limb(`M${tipX + 44} 14 C${tipX + 20} 12 ${tipX + 3} 34 ${tipX} 68`, 19, P.skin));
  g.appendChild(S('path', { d: `M${tipX + 7.5} 52 Q${tipX + 9.5} 62 ${tipX + 6} 70`, style: 'fill:none;stroke:#fbe9d8;stroke-width:2.6;stroke-linecap:round;opacity:0.9' }));
  if (!good) {
    // buzz marks at the fret the string should be resting on
    g.appendChild(S('path', { d: 'M104 66 l4 -5 M112 64 l1 -6 M121 66 l-3 -5', style: `fill:none;stroke:${P.err};stroke-width:1.8;stroke-linecap:round` }));
  }
  return root;
}

function frettingHand({ leftHanded = false } = {}) {
  const W = 320;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  // open hand, palm towards you: the fretting hand as you see it when you turn it over
  art.append(
    limb('M150 226 L150 196', 54, P.skin),
    S('rect', { x: 106, y: 106, width: 92, height: 96, rx: 30, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }),
    limb('M112 168 C98 158 86 142 78 124', 21, P.skin),
    limb('M121 122 L112 54', 18.5, P.skin),
    limb('M142 116 L140 36', 19, P.skin),
    limb('M163 118 L168 46', 18.5, P.skin),
    limb('M184 128 L196 74', 16, P.skin),
    S('rect', { x: 108, y: 120, width: 88, height: 60, rx: 26, style: `fill:${P.skin}` }),
    S('path', { d: 'M122 150 Q146 138 178 148 M120 170 Q150 160 184 170', style: `fill:none;stroke:${P.skinDark};stroke-width:1.6;stroke-linecap:round;opacity:0.8` }),
  );
  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  [['1', 112, 54], ['2', 140, 36], ['3', 168, 46], ['4', 196, 74], ['T', 78, 124]].forEach(([n, x, y]) => overlay.appendChild(badge(n, mx(x), y, 11.5)));
  const names = [['1', 'index'], ['2', 'middle'], ['3', 'ring'], ['4', 'little finger'], ['T', 'thumb, stays behind the neck']];
  const lx = leftHanded ? 8 : 214;
  names.forEach(([n, name], i) => {
    const y = 60 + i * 27;
    overlay.appendChild(badge(n, lx + 9, y, 9));
    wrapText(name, 13).forEach((ln, j) => overlay.appendChild(T(lx + 24, y + 4 + j * 12.5, ln, { size: 12, weight: 700, fill: P.text })));
  });
  overlay.appendChild(T(W / 2, 18, 'Finger numbers', { size: 14, weight: 800, fill: P.text, anchor: 'middle' }));
  overlay.appendChild(T(W / 2, 262, 'Where to press (seen from the side)', { size: 14, weight: 800, fill: P.text, anchor: 'middle' }));
  overlay.append(pressPanel(6, 274, true), pressPanel(164, 274, false));
  const lg = legend([
    'Press with the very tip of the finger, right behind the metal fret, not on top of it and not in the middle of the gap.',
    'Keep every knuckle bent, like holding a small ball, so the finger does not lean on the string next door.',
    'Squeeze only as hard as it takes to get a clear note. Short nails on this hand help a lot.',
  ], 6, 438, W - 12);
  overlay.appendChild(lg.node);
  return illustration('fretting-hand', W, 438 + lg.height,
    'Fretting hand: fingers are numbered 1 index, 2 middle, 3 ring, 4 little finger, T thumb. Press with the fingertip right behind the fret for a clear note; too far from the fret buzzes',
    art, overlay);
}

// ---------------------------------------------------------------------------------------------
// Illustration: strumming hand
// ---------------------------------------------------------------------------------------------

function pickShape(x, y, rot = 0, scale = 1) {
  return S('path', {
    d: 'M-17 -15 Q0 -29 17 -15 Q15 8 0 25 Q-15 8 -17 -15 Z', transform: `translate(${x} ${y}) rotate(${rot}) scale(${scale})`,
    style: `fill:${P.primary};stroke:${P.ink};stroke-width:1.4;stroke-linejoin:round`,
  });
}

function blockArrow(x, y1, y2, color, width = 26) {
  const dir = y2 > y1 ? 1 : -1;
  const head = width * 0.95;
  const neck = y2 - dir * head;
  const hw = width / 2;
  const d = `M${x - hw * 0.5} ${y1} L${x + hw * 0.5} ${y1} L${x + hw * 0.5} ${neck} L${x + hw * 1.15} ${neck} L${x} ${y2} L${x - hw * 1.15} ${neck} L${x - hw * 0.5} ${neck} Z`;
  return S('path', { d, style: `fill:${color};stroke:${P.ink};stroke-width:1.6;stroke-linejoin:round` });
}

function strummingHand() {
  const W = 320;
  const id = `dgx${++uid}`;
  const art = S('g', {});
  const yOf = (string) => 52 + (6 - string) * 22;
  art.append(
    S('rect', { x: 6, y: 26, width: 308, height: 172, rx: 16, style: `fill:url(#${id}-top);stroke:${P.side};stroke-width:3` }),
    S('circle', { cx: 160, cy: 107, r: 66, style: `fill:none;stroke:${P.side};stroke-width:3;opacity:0.7` }),
    S('circle', { cx: 160, cy: 107, r: 58, style: `fill:${P.ink}` }),
  );
  for (let s = 6; s >= 1; s--) {
    art.append(
      S('line', { x1: 6, x2: 314, y1: yOf(s) + 1.2, y2: yOf(s) + 1.2, style: `stroke:${P.ink};stroke-width:${STRING_WIDTH[6 - s] * 1.3};opacity:0.5` }),
      S('line', { x1: 6, x2: 314, y1: yOf(s), y2: yOf(s), style: `stroke:${stringColor(s)};stroke-width:${STRING_WIDTH[6 - s] * 1.3}` }),
      S('circle', { cx: 22, cy: yOf(s), r: 9, style: `fill:${stringColor(s)};stroke:${P.ink};stroke-width:1` }),
      T(22, yOf(s) + 0.5, STRING_NAMES[6 - s], { size: 10.5, weight: 800, fill: P.ink, anchor: 'middle', base: 'central' }),
    );
  }
  art.append(
    blockArrow(108, 36, 190, P.primary, 30),
    blockArrow(212, 188, 102, P.info, 30),
    pickShape(108, 24, 0, 0.62),
  );
  const overlay = S('g', {});
  overlay.append(
    T(8, 18, 'thickest string', { size: 10.5, weight: 700, fill: P.dim }),
    T(8, 214, 'thinnest string', { size: 10.5, weight: 700, fill: P.dim }),
    T(108, 214, 'DOWN', { size: 13, weight: 800, fill: P.primary, anchor: 'middle' }),
    T(212, 214, 'UP', { size: 13, weight: 800, fill: P.info, anchor: 'middle' }),
    T(276, 18, 'sound hole', { size: 10.5, weight: 700, fill: P.dim, anchor: 'middle' }),
    S('path', { d: 'M262 22 L226 58', style: `fill:none;stroke:${P.dim};stroke-width:1;opacity:0.8` }),
    badge(1, 136, 60), badge(2, 240, 150),
  );
  const lg = legend([
    'Down-strum: brush from the thickest string towards the floor, through all the strings of the chord. Downs land on the counts 1, 2, 3, 4.',
    'Up-strum: come back up on the “&” in between. Catching only the thinnest three or four strings is exactly right.',
    'The swing comes from a loose wrist and forearm, like shaking water off your hand. Keep it moving down-up all the time, even when it misses the strings on purpose.',
    'Strum over the sound hole. Let the pick (or the nail side of your index finger) glide across the strings instead of digging in.',
  ], 6, 232, W - 12);
  overlay.appendChild(lg.node);
  return illustration('strumming-hand', W, 232 + lg.height,
    'Strumming: a down-strum travels from the thickest string to the thinnest across the sound hole; an up-strum comes back and only needs the thinnest three or four strings',
    woodDefs(id), art, overlay);
}

// ---------------------------------------------------------------------------------------------
// Illustration: holding a pick
// ---------------------------------------------------------------------------------------------

function pickGrip({ leftHanded = false } = {}) {
  const W = 320;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  const panel = (x, withThumb) => {
    const g = S('g', { transform: `translate(${x} 30)` });
    g.appendChild(S('rect', { x: 0, y: 0, width: 150, height: 150, rx: 10, style: `fill:${P.surface};stroke:${P.border};stroke-width:1.2` }));
    // loosely curled other fingers behind
    g.appendChild(limb('M-2 66 C40 62 74 70 84 96 C88 108 78 118 66 112', 20, P.skinDark));
    // index finger, curled so its side faces up
    g.appendChild(limb('M-2 40 C46 34 92 40 102 70 C106 84 100 94 92 96', 22, P.skin));
    // pick on the side of the fingertip, point sticking out
    g.appendChild(pickShape(101, 92, -18, 1.05));
    if (withThumb) {
      g.appendChild(limb('M-2 104 C30 100 62 94 96 84', 24, P.skin));
      g.appendChild(S('path', { d: 'M82 79 Q94 75 102 82', style: 'fill:none;stroke:#fbe9d8;stroke-width:3;stroke-linecap:round;opacity:0.9' }));
      g.appendChild(S('path', { d: 'M118 112 L132 126 M108 121 L113 139', style: `fill:none;stroke:${P.text};stroke-width:1.2;opacity:0.8` }));
      g.appendChild(T(146, 144, 'only the tip shows', { size: 10, weight: 700, fill: P.text, anchor: 'end' }));
    }
    return g;
  };
  art.append(panel(6, false), panel(164, true));
  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  overlay.append(
    T(mx(81), 20, 'Step 1', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }),
    T(mx(239), 20, 'Step 2', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }),
    badge(1, mx(28), 52), badge(2, mx(186), 52),
  );
  const lg = legend([
    'Curl your index finger and lay the pick on the side of its last joint, point facing away from your palm.',
    'Put the pad of your thumb flat on top. Only 2 to 3 mm of the point should peek out.',
    'Grip about 3 out of 10: firm enough not to drop it, loose enough that it can give a little. If it spins or flies off, that is normal at first.',
    'Let the other fingers curl loosely. A thin pick (about 0.5 to 0.6 mm) is the easiest for strumming an acoustic.',
  ], 6, 194, W - 12);
  overlay.appendChild(lg.node);
  return illustration('pick-grip', W, 194 + lg.height,
    'Holding a pick: rest it on the side of the curled index finger, then put the thumb pad flat on top so only the tip shows',
    art, overlay);
}

// ---------------------------------------------------------------------------------------------
// Illustrations: fretboard, tab and chord box explained
// ---------------------------------------------------------------------------------------------

function fretboardExplained({ markers = null, leftHanded = false } = {}) {
  const W = 320;
  const custom = Array.isArray(markers) && markers.length > 0;
  const shown = custom ? markers : [{ string: 3, fret: 2, label: 'A' }, { string: 5, fret: 0, label: 'A' }];
  const maxFret = shown.reduce((m, k) => Math.max(m, Number(k.fret) || 0), 0);
  const minFret = shown.reduce((m, k) => Math.min(m, Number(k.fret) || 0), 99);
  // Shapes that live high on the neck (scale boxes) get a window there instead of twelve cramped frets.
  const from = custom && minFret >= 5 ? minFret - 2 : 0;
  const fb = fretboardGroup({ W, frets: Math.max(5, Math.min(12, maxFret - from + 1)), fromFret: from, markers: shown, leftHanded, padL: 34, padR: 30, top: 46, sp: 23 });
  const overlay = S('g', {});
  const nutX = fb.mx(fb.xNut);
  overlay.append(
    T(nutX, 14, from ? `from fret ${from + 1}` : 'Nut', { size: 12, weight: 800, fill: P.text, anchor: from ? (leftHanded ? 'end' : 'start') : 'middle' }),
    from ? S('g', {}) : S('path', { d: `M${nutX} 18 L${nutX} 42`, style: `fill:none;stroke:${P.text};stroke-width:1;opacity:0.7` }),
    T(fb.mx(fb.xWire(from + 2) + fb.fretW * 0.5), 14, from ? '' : 'Frets (metal bars)', { size: 12, weight: 800, fill: P.text, anchor: 'middle' }),
    from ? S('g', {}) : S('path', { d: `M${fb.mx(fb.xWire(2) + fb.fretW * 0.1)} 18 L${fb.mx(fb.xWire(2))} 42 M${fb.mx(fb.xWire(2) + fb.fretW * 0.9)} 18 L${fb.mx(fb.xWire(3))} 42`, style: `fill:none;stroke:${P.text};stroke-width:1;opacity:0.7` }),
  );
  // thin / thick bracket on the far side
  const bx = fb.mx(W - 20);
  overlay.append(
    T(bx, fb.yOf(1) + 4, '1', { size: 12, weight: 800, fill: stringColor(1), anchor: 'middle' }),
    T(bx, fb.yOf(6) + 4, '6', { size: 12, weight: 800, fill: stringColor(6), anchor: 'middle' }),
    S('path', { d: `M${bx} ${fb.yOf(1) + 10} L${bx} ${fb.yOf(6) - 12}`, style: `fill:none;stroke:${P.faint};stroke-width:1;stroke-dasharray:2 3` }),
    T(W / 2, fb.boardBottom + 32, 'fret numbers', { size: 10.5, weight: 600, fill: P.faint, anchor: 'middle' }),
  );
  const items = [
    'Strings are numbered 1 (thinnest, on top here, the high e) to 6 (thickest, the low E). The letters by the nut are the notes of the open strings.',
    'Frets are counted from the nut. “Fret 2” means: press in the space just behind the 2nd metal bar.',
    custom
      ? 'A filled dot is a place to press. A ring beside the nut is an open string: play it without pressing anything.'
      : 'The filled dot is string 3, fret 2. The ring beside the nut is string 5 played open (fret 0). Both are the note A.',
    'The pale dots on frets 3, 5, 7, 9 and 12 are also on your guitar’s neck. They help you find your place quickly.',
  ];
  const lg = legend(items, 6, fb.boardBottom + 44, W - 12);
  overlay.appendChild(lg.node);
  return illustration('fretboard', W, fb.boardBottom + 44 + lg.height,
    'The fretboard: strings numbered 1 (thinnest) to 6 (thickest), frets counted from the nut, press just behind the metal bar',
    fb.g, overlay);
}

function tabExplained() {
  const W = 320;
  const row = tabRowGroup({ W, y: 44, startBeat: 0, beats: 8, beatsPerBar: 4, left: 30, right: 10, lineGap: 16, showCounts: false });
  const art = S('g', {}, row.g);
  const example = [[0, 6, 0], [1, 6, 3], [2, 5, 0], [3, 5, 2], [4, 4, 0], [5, 4, 2]];
  for (const [t, s, f] of example) art.appendChild(tabNumber(row.xOf(t), row.yOf(s), s, f, false));
  // a chord: numbers stacked on top of each other
  for (const [s, f] of [[1, 0], [2, 1], [3, 0], [4, 2], [5, 3]]) art.appendChild(tabNumber(row.xOf(6.6), row.yOf(s), s, f, false));
  const overlay = S('g', {});
  overlay.append(
    T(30, 20, 'thinnest string (1) on top', { size: 10.5, weight: 700, fill: stringColor(1) }),
    T(30, row.yOf(6) + 26, 'thickest string (6) at the bottom', { size: 10.5, weight: 700, fill: stringColor(6) }),
    S('path', { d: `M196 ${row.yOf(6) + 22} L296 ${row.yOf(6) + 22} l-7 -4.5 M296 ${row.yOf(6) + 22} l-7 4.5`, style: `fill:none;stroke:${P.text};stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round` }),
    T(246, row.yOf(6) + 38, 'read this way', { size: 10.5, weight: 700, fill: P.text, anchor: 'middle' }),
    badge(1, 14, 24), badge(2, row.xOf(1), row.yOf(6) - 17), badge(3, row.xOf(2), row.yOf(5) - 17), badge(4, row.xOf(6.6), row.yOf(1) - 17),
  );
  const top = row.yOf(6) + 52;
  const lg = legend([
    'Six lines = six strings. It is upside down compared with how the guitar sits in your lap: the top line is the thinnest string, the bottom line is the thickest.',
    'A number tells you which fret to press on that string. This 3 means: string 6, fret 3.',
    '0 means an open string: pluck it without pressing anything.',
    'Numbers stacked above each other are played together, as a chord.',
    'Read left to right, one note after another. Tab shows what to play; the count under the staff, or your ear, tells you when.',
  ], 6, top, W - 12);
  overlay.appendChild(lg.node);
  return illustration('tab-explained', W, top + lg.height,
    'How to read guitar tab: six lines for six strings with the thinnest on top, numbers are frets, 0 is an open string, stacked numbers are played together, read left to right',
    art, overlay);
}

function chordDiagramExplained({ leftHanded = false } = {}) {
  const W = 320;
  const k = 1.72;
  const box = chordBoxGroup('C', getChord('C') || { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] }, { leftHanded, showName: true, showStringNames: true });
  const ox = 70;
  const oy = 4;
  box.g.setAttribute('transform', `translate(${ox} ${oy}) scale(${k})`);
  const px = (x) => ox + x * k;
  const py = (y) => oy + y * k;
  const overlay = S('g', {});
  const call = (n, bx, by, tx, ty) => {
    overlay.append(
      S('path', { d: `M${bx} ${by} L${tx} ${ty}`, style: `fill:none;stroke:${P.text};stroke-width:1;opacity:0.55` }),
      badge(n, bx, by),
    );
  };
  const xMute = px(box.xOf(0));
  const farLeft = 26;
  const farRight = W - 26;
  const sideOf = (x) => (x < W / 2 ? farLeft : farRight);
  call(1, sideOf(xMute), py(box.markY) - 4, xMute + (xMute < W / 2 ? -8 : 8), py(box.markY));
  call(2, sideOf(px(box.xOf(5))), py(box.markY) - 4, px(box.xOf(5)) + (px(box.xOf(5)) < W / 2 ? -8 : 8), py(box.markY));
  call(3, sideOf(px(box.xOf(5))), py(box.top) + 20, px(box.xOf(5)) + (px(box.xOf(5)) < W / 2 ? -5 : 5), py(box.top) - 1);
  const dot = box.lay.dots.find((d) => d.string === 5) || box.lay.dots[0];
  if (dot) call(4, sideOf(px(box.xOf(dot.idx))), py(box.yRow(dot.row)), px(box.xOf(dot.idx)) + (px(box.xOf(dot.idx)) < W / 2 ? -11 : 11), py(box.yRow(dot.row)));
  call(5, sideOf(px(box.xOf(5))), py(box.yRow(4)), px(box.xOf(5)) + (px(box.xOf(5)) < W / 2 ? -3 : 3), py(box.yRow(4)));
  call(6, sideOf(xMute), py(box.bottom) + 16, xMute + (xMute < W / 2 ? -6 : 6), py(box.bottom) + 16);
  const top = py(box.H) + 10;
  const thick = leftHanded ? 'right' : 'left';
  const lg = legend([
    '✕ above a string: do not play it. Skip it, or let a fingertip rest against it so it stays silent.',
    '○ above a string: play it open, with no finger on it.',
    'The thick bar at the top is the nut. Picture the guitar standing upright, facing you.',
    'A dot is a fingertip. The number inside says which finger: 1 index, 2 middle, 3 ring, 4 little finger.',
    'Lines going across are the frets. A dot sits in the space between two of them: press there, close to the lower line.',
    `Lines going down are the six strings, thickest (low E) on the ${thick}, thinnest (high e) on the ${thick === 'left' ? 'right' : 'left'}.`,
  ], 6, top, W - 12);
  overlay.appendChild(lg.node);
  return illustration('chord-diagram-explained', W, top + lg.height,
    'How to read a chord box, using C major: a cross means do not play the string, a ring means play it open, dots are fingertips with finger numbers, the thick top line is the nut',
    box.g, overlay);
}

function genericFigure(kind) {
  const W = 320;
  const art = S('g', {},
    S('rect', { x: 6, y: 6, width: 308, height: 108, rx: 14, style: `fill:${P.surface};stroke:${P.border};stroke-width:1.2` }),
    pickShape(160, 52, 0, 1.5),
    S('path', { d: 'M40 96 L280 96', style: `fill:none;stroke:${P.faint};stroke-width:1;stroke-dasharray:3 5` }),
  );
  for (let s = 1; s <= 6; s++) art.appendChild(S('circle', { cx: 85 + (6 - s) * 30, cy: 96, r: 5, style: `fill:${stringColor(s)}` }));
  return illustration('generic', W, 120, kind ? `Illustration: ${String(kind).replace(/[-_]/g, ' ')}` : 'Illustration', art);
}

// ---------------------------------------------------------------------------------------------
// Illustrations drawn for one technique each: barre, palm mute, fingerstyle hand, capo, restringing
// ---------------------------------------------------------------------------------------------

/** A stretch of neck seen from the front: strings run left–right, thickest at the top (as the player looks down at it). */
function neckPiece(x, y, w, h, { frets = 3, firstLabel = 1, nut = true } = {}) {
  const g = S('g', {});
  g.appendChild(S('rect', { x, y, width: w, height: h, rx: 4, style: `fill:${P.board};stroke:${P.border};stroke-width:1` }));
  const fw = w / frets;
  for (let k = 0; k <= frets; k++) {
    const fx = x + k * fw;
    if (k === 0 && nut) g.appendChild(S('rect', { x: fx - 3, y: y - 2, width: 6, height: h + 4, rx: 2, style: `fill:${P.nut}` }));
    else g.appendChild(S('line', { x1: fx, x2: fx, y1: y, y2: y + h, style: `stroke:${P.metal};stroke-width:3;opacity:0.85` }));
    if (k > 0) g.appendChild(T(fx - fw / 2, y + h + 14, `fret ${firstLabel + k - 1}`, { size: 10.5, weight: 700, fill: P.dim, anchor: 'middle' }));
  }
  const sy = (string) => y + (h / 6) * (6 - string + 0.5);
  for (let st = 6; st >= 1; st--) {
    g.appendChild(S('line', { x1: x - 8, x2: x + w + 8, y1: sy(st), y2: sy(st), style: `stroke:${stringColor(st)};stroke-width:${STRING_WIDTH[6 - st] * 1.25}` }));
  }
  return { g, sy, fx: (fret) => x + (fret - firstLabel + 1) * fw, mid: (fret) => x + (fret - firstLabel + 0.5) * fw, fw };
}

function barreFigure({ leftHanded = false } = {}) {
  const W = 320;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  const neck = neckPiece(34, 38, 252, 120, { frets: 3 });
  art.appendChild(neck.g);
  // finger 1 lying across all six strings, right behind fret 1
  const bx = neck.fx(1) - 15;
  art.appendChild(limb(`M${bx + 3} 34 L${bx} 172`, 19, P.skin));
  art.appendChild(S('path', { d: `M${bx - 6} 40 L${bx - 9} 166`, style: `fill:none;stroke:${P.skinDark};stroke-width:2.2;stroke-linecap:round;opacity:0.9` }));
  // the other three fingers of the F shape
  const dot = (string, fret, n) => {
    const cx = neck.fx(fret) - 14;
    const cy = neck.sy(string);
    art.append(S('circle', { cx, cy, r: 10.5, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }));
    return [n, cx, cy];
  };
  const dots = [dot(3, 2, '2'), dot(5, 3, '3'), dot(4, 3, '4')];
  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  overlay.appendChild(T(W / 2, 16, 'A full barre (the F shape), seen from the front', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }));
  dots.forEach(([n, x, y]) => overlay.appendChild(T(mx(x), y + 0.5, n, { size: 11, weight: 800, fill: P.ink, anchor: 'middle', base: 'central' })));
  overlay.appendChild(badge('1', mx(bx + 2), 40, 10));
  overlay.appendChild(T(W / 2, 198, 'Seen from the headstock: roll the finger', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }));
  // cross-sections: the neck as a D shape, the finger as an oval on top, the thumb underneath
  const section = (cx, good) => {
    const g = S('g', {});
    g.appendChild(S('path', { d: `M${cx - 50} 250 L${cx + 50} 250 Q${cx + 50} 296 ${cx} 300 Q${cx - 50} 296 ${cx - 50} 250 Z`, style: `fill:${P.head};stroke:${P.ink};stroke-width:1.2` }));
    g.appendChild(S('rect', { x: cx - 50, y: 243, width: 100, height: 8, style: `fill:${P.board}` }));
    for (let k = 0; k < 6; k++) g.appendChild(S('circle', { cx: cx - 40 + k * 16, cy: 240, r: 2.6 - k * 0.25, style: `fill:${stringColor(6 - k)}` }));
    // finger: flat pad (soft, strings sink into the creases) or rolled onto its bony edge
    g.appendChild(S('ellipse', { cx, cy: good ? 228 : 229, rx: 56, ry: good ? 8.5 : 11, transform: good ? `rotate(-4 ${cx} 228)` : null, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }));
    if (good) g.appendChild(S('path', { d: `M${cx - 50} 232 L${cx + 50} 226`, style: `fill:none;stroke:${P.skinDark};stroke-width:2.4;stroke-linecap:round` }));
    // thumb
    g.appendChild(S('ellipse', { cx: good ? cx : cx - 44, cy: good ? 308 : 262, rx: good ? 15 : 10, ry: good ? 9 : 16, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }));
    return g;
  };
  overlay.append(section(86, true), section(234, false));
  overlay.append(
    S('g', { transform: 'translate(86 338)' }, tick(0, 0, 10)),
    T(86, 362, 'on its bony edge,', { size: 11, weight: 700, fill: P.ok, anchor: 'middle' }),
    T(86, 375, 'thumb low, behind', { size: 11, weight: 700, fill: P.ok, anchor: 'middle' }),
    S('g', { transform: 'translate(234 338)' }, cross(0, 0, 10)),
    T(234, 362, 'flat on the soft pad,', { size: 11, weight: 700, fill: P.err, anchor: 'middle' }),
    T(234, 375, 'thumb hooked over', { size: 11, weight: 700, fill: P.err, anchor: 'middle' }),
  );
  const lg = legend([
    'Lay finger 1 straight across all six strings, as close to the fret wire as you can get without sitting on it.',
    'Roll it a little towards the headstock, so the strings meet the bony side of the finger and not the soft creases of the pad.',
    'Drop the thumb low on the back of the neck, roughly behind finger 2, and pull the elbow in towards your side. The squeeze comes from the weight of the arm as much as from the thumb.',
    'The other fingers stand on their tips as always. Squeeze only while you strum, then let go: strength comes from short tries on many days.',
  ], 6, 392, W - 12);
  overlay.appendChild(lg.node);
  return illustration('barre', W, 392 + lg.height,
    'Barre chord: finger 1 lies straight across all six strings just behind the fret, rolled slightly onto its bony edge, with the thumb low behind the neck',
    art, overlay);
}

function palmMuteFigure({ leftHanded = false } = {}) {
  const W = 320;
  const id = `dgx${++uid}`;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  const yOf = (string) => 60 + (6 - string) * 20;
  art.append(
    S('rect', { x: 6, y: 30, width: 308, height: 160, rx: 16, style: `fill:url(#${id}-top);stroke:${P.side};stroke-width:3` }),
    S('circle', { cx: 78, cy: 110, r: 56, style: `fill:${P.ink}` }),
    // bridge and saddle
    S('rect', { x: 226, y: 44, width: 44, height: 132, rx: 8, style: `fill:${P.head};stroke:${P.ink};stroke-width:1.2` }),
    S('rect', { x: 238, y: 50, width: 6, height: 120, rx: 2, style: `fill:${P.nut}` }),
  );
  for (let st = 6; st >= 1; st--) {
    art.append(
      S('line', { x1: 6, x2: 241, y1: yOf(st), y2: yOf(st), style: `stroke:${stringColor(st)};stroke-width:${STRING_WIDTH[6 - st] * 1.3}` }),
      S('circle', { cx: 258, cy: yOf(st), r: 4, style: `fill:${P.metal};stroke:${P.ink};stroke-width:1` }),
    );
  }
  // the edge of the palm resting on the saddle, over the bass strings
  art.append(
    S('ellipse', { cx: 236, cy: 84, rx: 17, ry: 44, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2;opacity:0.93` }),
    S('path', { d: 'M236 46 Q230 84 236 124', style: `fill:none;stroke:${P.skinDark};stroke-width:2;stroke-linecap:round` }),
    blockArrow(150, 44, 136, P.primary, 24),
    pickShape(150, 34, 0, 0.55),
  );
  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  overlay.append(
    T(W / 2, 18, 'Palm muting, looking down at the bridge', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }),
    badge(1, mx(236), 150), badge(2, mx(150), 162), badge(3, mx(196), 64),
    T(mx(78), 204, 'sound hole', { size: 10.5, weight: 700, fill: P.dim, anchor: 'middle' }),
    T(mx(246), 204, 'bridge and saddle', { size: 10.5, weight: 700, fill: P.dim, anchor: 'middle' }),
  );
  const lg = legend([
    'Rest the fleshy edge of your picking hand (the "karate chop" side) on the strings exactly where they cross the white saddle. Half the hand is on the bridge, half just over the strings.',
    'Pick short down-strokes on the thick strings only, close to the bridge. The notes should sound chunky and short but still have a pitch.',
    'Slide the hand a centimetre towards the sound hole and the notes die to a dull thud; slide it back onto the bridge and they ring fully. The good spot is the narrow strip in between: find it by ear.',
  ], 6, 216, W - 12);
  overlay.appendChild(lg.node);
  return illustration('palm-mute', W, 216 + lg.height,
    'Palm muting: the edge of the picking hand rests on the strings where they cross the saddle of the bridge, covering the thick strings, while the pick plays short down-strokes',
    woodDefs(id), art, overlay);
}

function fingerstyleHandFigure({ leftHanded = false } = {}) {
  const W = 320;
  const id = `dgx${++uid}`;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  const yOf = (string) => 150 + (6 - string) * 19;
  art.append(
    S('rect', { x: 6, y: 124, width: 308, height: 140, rx: 16, style: `fill:url(#${id}-top);stroke:${P.side};stroke-width:3` }),
    S('circle', { cx: 150, cy: 197, r: 52, style: `fill:${P.ink}` }),
  );
  for (let st = 6; st >= 1; st--) {
    art.append(
      S('line', { x1: 6, x2: 314, y1: yOf(st), y2: yOf(st), style: `stroke:${stringColor(st)};stroke-width:${STRING_WIDTH[6 - st] * 1.3}` }),
      S('circle', { cx: 22, cy: yOf(st), r: 8.5, style: `fill:${stringColor(st)};stroke:${P.ink};stroke-width:1` }),
      T(22, yOf(st) + 0.5, String(st), { size: 10, weight: 800, fill: P.ink, anchor: 'middle', base: 'central' }),
    );
  }
  // the hand hovers above the strings: wrist top right, thumb reaching left to the bass strings,
  // three fingers curling down onto strings 3, 2 and 1
  art.append(
    limb('M262 26 L226 74', 46, P.skin),
    S('ellipse', { cx: 204, cy: 96, rx: 44, ry: 34, style: `fill:${P.skin};stroke:${P.ink};stroke-width:1.2` }),
    limb(`M172 96 C140 104 118 122 104 ${yOf(5)}`, 17, P.skin),
    limb(`M186 122 C182 150 176 176 172 ${yOf(3)}`, 14.5, P.skin),
    limb(`M206 126 C206 160 204 190 202 ${yOf(2)}`, 14.5, P.skin),
    limb(`M226 122 C230 160 232 200 232 ${yOf(1)}`, 14, P.skin),
    limb('M240 108 C252 124 258 140 258 156', 11, P.skin),
  );
  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  overlay.appendChild(T(mx(8), 16, 'One finger per string', { size: 13, weight: 800, fill: P.text, anchor: leftHanded ? 'end' : 'start' }));
  [['p', 104, yOf(5)], ['i', 172, yOf(3)], ['m', 202, yOf(2)], ['a', 232, yOf(1)]].forEach(([n, x, y]) => {
    overlay.append(
      S('circle', { cx: mx(x), cy: y, r: 11, style: `fill:${P.primary};stroke:${P.ink};stroke-width:1.4` }),
      T(mx(x), y + 0.5, n, { size: 13, weight: 900, fill: P.onPrimary, anchor: 'middle', base: 'central' }),
    );
  });
  // the thumb's three strings
  overlay.append(
    S('path', { d: `M${mx(96)} ${yOf(6)} L${mx(96)} ${yOf(4)}`, style: `fill:none;stroke:${P.primary};stroke-width:3;stroke-linecap:round;stroke-dasharray:2 6` }),
    T(mx(8), 36, 'the thumb covers strings 6, 5 and 4', { size: 10.5, weight: 800, fill: P.text, anchor: leftHanded ? 'end' : 'start' }),
  );
  const lg = legend([
    'p is the thumb. It looks after the three thick strings (6, 5 and 4) and plucks downwards, towards the floor.',
    'i (index) plays string 3, m (middle) string 2 and a (ring) string 1. They pluck upwards, into the palm, with a small movement from the big knuckle.',
    'The thumb stays in front of the fingers (nearer the neck), so thumb and index never bump into each other.',
    'Let the wrist arch slightly and the forearm rest on the edge of the guitar. The little finger does nothing; let it move along with the ring finger.',
  ], 6, 276, W - 12);
  overlay.appendChild(lg.node);
  return illustration('fingerstyle-hand', W, 276 + lg.height,
    'Fingerstyle picking hand: the thumb (p) plays strings 6, 5 and 4; the index (i) plays string 3, the middle finger (m) string 2 and the ring finger (a) string 1',
    woodDefs(id), art, overlay);
}

function capoFigure({ leftHanded = false } = {}) {
  const W = 320;
  const art = S('g', leftHanded ? { transform: `translate(${W} 0) scale(-1 1)` } : {});
  const neck = neckPiece(30, 44, 264, 108, { frets: 4 });
  art.appendChild(neck.g);
  const good = neck.fx(2) - 11;
  art.append(
    S('rect', { x: good - 8, y: 34, width: 16, height: 128, rx: 7, style: `fill:${P.info};stroke:${P.ink};stroke-width:1.4` }),
    S('rect', { x: good - 4, y: 40, width: 8, height: 116, rx: 4, style: `fill:${P.ink};opacity:0.35` }),
  );
  const bad = neck.mid(4);
  art.append(S('rect', { x: bad - 8, y: 34, width: 16, height: 128, rx: 7, style: `fill:none;stroke:${P.err};stroke-width:2;stroke-dasharray:5 4` }));
  const mx = (x) => (leftHanded ? W - x : x);
  const overlay = S('g', {});
  overlay.append(
    T(W / 2, 16, 'Where the capo goes (here: capo on fret 2)', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }),
    S('g', { transform: `translate(${mx(good)} 186)` }, tick(0, 0, 9)),
    T(mx(good), 208, 'just behind the fret wire', { size: 11, weight: 700, fill: P.ok, anchor: 'middle' }),
    S('g', { transform: `translate(${mx(bad)} 186)` }, cross(0, 0, 9)),
    T(mx(W - 6), 208, 'mid-fret: buzzes', { size: 11, weight: 700, fill: P.err, anchor: leftHanded ? 'start' : 'end' }),
    T(mx(22), 36, 'nut', { size: 10.5, weight: 700, fill: P.dim, anchor: 'middle' }),
  );
  const lg = legend([
    'Clamp the capo straight across all six strings, as close to the fret wire as a fingertip would sit: just behind it, never on top.',
    'Squeeze it only as hard as it takes for every string to ring. Too much pressure pulls the strings sharp.',
    'Check the tuning afterwards. Then count frets from the capo: it is your new nut, and "fret 1" is the first fret after it.',
  ], 6, 222, W - 12);
  overlay.appendChild(lg.node);
  return illustration('capo', W, 222 + lg.height,
    'Capo placement: the capo sits straight across all six strings just behind the fret wire, not in the middle of the fret',
    art, overlay);
}

function restringFigure() {
  const W = 320;
  const art = S('g', {});
  const overlay = S('g', {});
  const panel = (x, y, title) => {
    art.appendChild(S('rect', { x, y, width: 150, height: 118, rx: 10, style: `fill:${P.surface2};stroke:${P.border};stroke-width:1` }));
    overlay.appendChild(T(x + 75, y + 110, title, { size: 10.5, weight: 700, fill: P.dim, anchor: 'middle' }));
  };
  // 1. bridge pin: side view through the bridge
  panel(6, 26, 'ball end under the bridge plate');
  art.append(
    S('rect', { x: 20, y: 62, width: 122, height: 16, style: `fill:${P.top};stroke:${P.ink};stroke-width:1` }),
    S('rect', { x: 52, y: 52, width: 60, height: 10, rx: 3, style: `fill:${P.head};stroke:${P.ink};stroke-width:1` }),
    S('rect', { x: 46, y: 78, width: 72, height: 8, style: `fill:${P.side};stroke:${P.ink};stroke-width:1` }),
    S('path', { d: 'M82 40 L78 96 L86 96 Z', style: `fill:${P.nut};stroke:${P.ink};stroke-width:1` }),
    S('circle', { cx: 82, cy: 40, r: 6, style: `fill:${P.nut};stroke:${P.ink};stroke-width:1` }),
    S('path', { d: 'M20 50 L74 50 Q77 52 77 60 L76 90', style: `fill:none;stroke:${stringColor(5)};stroke-width:2.4` }),
    S('circle', { cx: 74, cy: 93, r: 4.5, style: `fill:${P.metal};stroke:${P.ink};stroke-width:1` }),
  );
  // 2. through the post with slack
  panel(164, 26, 'through the hole, leave slack');
  art.append(
    S('circle', { cx: 240, cy: 78, r: 13, style: `fill:${P.metal};stroke:${P.ink};stroke-width:1.2` }),
    S('line', { x1: 228, x2: 252, y1: 78, y2: 78, style: `stroke:${P.ink};stroke-width:3` }),
    S('path', { d: 'M176 96 Q208 52 228 78 L252 78 L300 70', style: `fill:none;stroke:${stringColor(5)};stroke-width:2.4` }),
    S('path', { d: 'M196 60 L196 46 M190 52 L196 46 L202 52', style: `fill:none;stroke:${P.primary};stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round` }),
  );
  // 3. winding direction on a three-a-side headstock, seen from the front
  panel(6, 152, 'strings leave on the inside');
  art.append(
    S('path', { d: 'M56 164 L106 164 L112 256 L50 256 Z', style: `fill:${P.head};stroke:${P.ink};stroke-width:1.2` }),
  );
  [[66, 184], [66, 210], [66, 236], [96, 184], [96, 210], [96, 236]].forEach(([cx, cy], k) => {
    art.appendChild(S('circle', { cx, cy, r: 6, style: `fill:${P.metal};stroke:${P.ink};stroke-width:1` }));
    const left = k < 3;
    const st = left ? 4 + (2 - k) : 3 - (k - 3);
    art.appendChild(S('path', { d: left ? `M${cx + 6} ${cy} L76 256` : `M${cx - 6} ${cy} L86 256`, style: `fill:none;stroke:${stringColor(st)};stroke-width:1.8` }));
  });
  art.append(
    S('path', { d: 'M30 200 A16 16 0 1 0 46 184', style: `fill:none;stroke:${P.primary};stroke-width:2.4;stroke-linecap:round` }),
    S('path', { d: 'M40 180 L47 184 L42 191', style: `fill:none;stroke:${P.primary};stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round` }),
    S('path', { d: 'M132 200 A16 16 0 1 1 116 184', style: `fill:none;stroke:${P.primary};stroke-width:2.4;stroke-linecap:round` }),
    S('path', { d: 'M122 180 L115 184 L120 191', style: `fill:none;stroke:${P.primary};stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round` }),
  );
  // 4. wraps go downwards on the post
  panel(164, 152, 'two or three wraps, downwards');
  art.append(
    S('rect', { x: 232, y: 166, width: 16, height: 62, rx: 3, style: `fill:${P.metal};stroke:${P.ink};stroke-width:1.2` }),
    S('rect', { x: 196, y: 228, width: 88, height: 12, style: `fill:${P.head};stroke:${P.ink};stroke-width:1` }),
  );
  [186, 198, 210].forEach((y) => art.appendChild(S('path', { d: `M230 ${y} Q240 ${y + 7} 250 ${y}`, style: `fill:none;stroke:${stringColor(5)};stroke-width:2.6;stroke-linecap:round` })));
  art.append(
    S('path', { d: 'M176 222 L230 214', style: `fill:none;stroke:${stringColor(5)};stroke-width:2.4` }),
    S('path', { d: 'M268 180 L268 212 M262 205 L268 212 L274 205', style: `fill:none;stroke:${P.primary};stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round` }),
  );
  overlay.append(
    T(W / 2, 16, 'Fitting a new string', { size: 13, weight: 800, fill: P.text, anchor: 'middle' }),
    badge(1, 22, 42), badge(2, 180, 42), badge(3, 22, 168), badge(4, 180, 168),
  );
  const lg = legend([
    'At the bridge: drop the ball end into the hole, push the pin in with its groove facing the sound hole, then pull the string up gently until the ball seats against the wood underneath. The pin holds the ball sideways; it does not need force.',
    'At the headstock: turn the post so its hole points down the neck, thread the string through and pull it back about a hand\'s width so there is slack to wind.',
    'Wind so that every string leaves its post on the inside, towards the middle of the headstock. On the usual three-a-side headstock that means the posts on the bass side turn anticlockwise and those on the treble side clockwise, as you look at the front.',
    'Guide the string so each wrap goes below the last: two or three wraps for the thick strings, four or five for the thin ones. Tune up, stretch the string gently, retune, and snip the spare end.',
  ], 6, 282, W - 12);
  overlay.appendChild(lg.node);
  return illustration('restring', W, 282 + lg.height,
    'Fitting a new string in four steps: seat the ball end under the bridge with the pin, thread the post leaving slack, wind so the string leaves on the inside of the headstock, and guide two or three wraps downwards',
    art, overlay);
}

const FIGURES = {
  anatomy: guitarAnatomy,
  'guitar-anatomy': guitarAnatomy,
  posture: postureDiagram,
  'fretting-hand': frettingHand,
  'strumming-hand': strummingHand,
  'pick-grip': pickGrip,
  fretboard: fretboardExplained,
  'tab-explained': tabExplained,
  'chord-diagram-explained': chordDiagramExplained,
  barre: barreFigure,
  'palm-mute': palmMuteFigure,
  'fingerstyle-hand': fingerstyleHandFigure,
  capo: capoFigure,
  restring: restringFigure,
};

/** Names accepted by handDiagram() / figure(). */
export const FIGURE_KINDS = Object.freeze(Object.keys(FIGURES));

/**
 * Teaching illustration by name: 'fretting-hand' | 'strumming-hand' | 'pick-grip' | 'fretboard' | 'tab-explained' |
 * 'chord-diagram-explained' (and 'anatomy' / 'posture', so a lesson's figure name can be passed straight in).
 * opts: leftHanded, markers (for 'fretboard'). An unknown kind returns a small neutral picture, never throws.
 */
export function handDiagram(kind, opts = {}) {
  const make = Object.prototype.hasOwnProperty.call(FIGURES, kind) ? FIGURES[kind] : null;
  if (!make) return genericFigure(kind);
  try {
    return make(opts || {});
  } catch {
    return genericFigure(kind);
  }
}

/** Alias of handDiagram(): figure(step.figure, { markers: step.markers, leftHanded }). */
export function figure(kind, opts = {}) {
  return handDiagram(kind, opts);
}
