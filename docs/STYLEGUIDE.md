# Guitar Teacher — Style Guide

Everything visual lives in `css/styles.css` (owner: FOUNDATION). Other builders **use these classes and
tokens** instead of writing colours or sizes by hand. If a component needs CSS that is not here, add it
from your own module with `injectStyles('my-component', css)` from `js/core/dom.js`, prefix the selectors
with your component name, and build it from the tokens below.

## Rules

- Dark "stage" theme only. Never hard-code a colour; use a token (`var(--primary)`).
- Amber (`--primary`) = action / current. Teal (`--ok`) = correct. Coral (`--err`) = wrong.
  Yellow (`--warn`) = early / late / caution. Blue (`--info`) = neutral hint.
- One colour per string everywhere: `--string-6` (low E, red) … `--string-1` (high e, violet).
- Touch targets are at least 44px (`--tap`); `.btn`, `.chip` (as button/link), `.tab`, `.list-item` already are.
- Every control has visible text or an `aria-label`. Never use colour or an emoji as the only signal.
- Animations must be decorative only: both `prefers-reduced-motion` and Settings → reduce motion
  (`html[data-reduced-motion="true"]`) switch all CSS animation and transition off. Canvas/JS animation
  must check `store.get().settings.reducedMotion` (or the `reducedMotion` option it is given) itself.
- Layout is mobile-first. Breakpoints: `640px` (two columns), `900px` (sidebar replaces the bottom tab bar),
  `1100px` (three columns / split). Everything must work at 360px wide.

## Tokens (`:root`)

| Group | Tokens |
| --- | --- |
| Surfaces | `--bg` `--surface` `--surface-2` `--surface-3` `--border` `--border-strong` |
| Text | `--text` `--text-dim` `--text-faint` `--on-primary` (text on amber) |
| Brand | `--primary` `--primary-hover` `--primary-soft` |
| Feedback | `--ok` `--ok-soft` `--err` `--err-soft` `--warn` `--warn-soft` `--info` `--info-soft` |
| Strings | `--string-6` `#e5484d` · `--string-5` `#f5a524` · `--string-4` `#f2d94e` · `--string-3` `#3dd68c` · `--string-2` `#4cc2ff` · `--string-1` `#b18cff` |
| Diagrams | `--diagram-line` `--diagram-nut` `--diagram-dot` `--diagram-dot-text` `--diagram-muted` |
| Spacing | `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 24 · `--s-6` 32 · `--s-7` 48 (px) |
| Type | `--fs-xs` 12 · `--fs-sm` 14 · `--fs-md` 16 · `--fs-lg` 18 · `--fs-xl` 22 · `--fs-2xl` 28 · `--fs-3xl` 36 · `--fs-play` (fluid 40–80px) · `--font` · `--font-mono` |
| Shape | `--radius-sm` 8 · `--radius` 12 · `--radius-lg` 18 · `--radius-pill` · `--shadow` · `--shadow-lg` |
| Layout | `--tap` 44px · `--nav-h` 64px · `--header-h` 56px · `--sidebar-w` 236px · `--content-max` 1040px · `--safe-top/bottom/left/right` |
| Motion | `--ease` · `--dur-fast` 120ms · `--dur` 220ms |

In canvas code read them with `cssVar('--string-6')` from `js/core/dom.js`.

## Page skeleton

`app.js` mounts each view into `<main id="view" class="view view--<routeId>">`, which is already a padded,
centred flex column with a gap. A typical view:

```js
container.append(
  el('header', { class: 'page-header' },
    el('h1', { class: 'page-title' }, 'Songs'),
    el('p', { class: 'page-subtitle' }, 'Play along and earn stars.')),
  el('section', { class: 'section' },
    el('h2', { class: 'section-title' }, 'Traditional'),
    el('div', { class: 'grid grid--auto' }, cards)),
);
```

| Class | Use |
| --- | --- |
| `.page-header` `.page-title` `.page-subtitle` `.page-actions` | Title block at the top of a view |
| `.back-link` | "‹ Back to …" link above a title |
| `.section` `.section-title` | A titled group inside a page |
| `.stack` (`--sm` `--lg`) | Vertical flow with a gap |
| `.row` | Horizontal, vertically centred, no wrap |
| `.cluster` (`--center` `--end`) | Horizontal, wraps (button rows, chip rows) |
| `.spread` | Two ends of a line (label left, value right) |
| `.grid` + `--2` `--3` `--4` `--auto` `--auto-sm` | Responsive grids (`--auto` ≈ 260px cards, `--auto-sm` ≈ 140px tiles, `--4` is 2 columns on phones) |
| `.split` | Main + side column from 1100px, stacked below |
| `.action-bar` | Sticky bar at the bottom of a view (lesson Back / Next); sits above the tab bar |
| `.divider` | `<hr class="divider">` |

## Surfaces

| Class | Use |
| --- | --- |
| `.card` | The basic panel (flex column, gap). Modifiers: `--interactive` (whole card is a link/button), `--accent` (amber highlight, e.g. "Continue"), `--ok` (teal, success), `--flat`, `--tight` |
| `.card-kicker` `.card-title` `.card-footer` | Small caps label, title, bottom row of a card |
| `.callout` + `--tip` `--ok` `--warn` `--error` | Inline note. Default is blue/info. Start it with `<strong>` for a title |
| `.empty-state` `.empty-state-title` | Centred "nothing here yet" content (combine with `.card`) |

## Buttons and labels

```html
<button class="btn btn--primary btn--lg">Start lesson</button>
<a class="btn btn--secondary" href="#/tuner">Open tuner</a>
<button class="btn btn--ghost btn--icon" aria-label="Close">…svg…</button>
```

| Class | Use |
| --- | --- |
| `.btn` + `--primary` `--secondary` `--ghost` `--ok` `--danger` | Kinds. One primary button per screen area |
| `.btn--sm` `--lg` `--block` `--icon` | Sizes / full width / square icon button |
| `.btn[aria-pressed="true"]` | Toggle button "on" state. `disabled`, `.is-disabled` → dimmed, not clickable |
| `.btn-group` | Buttons joined into one control |
| `.link` | A button that looks like a text link |
| `.chip` (`--active`, or `aria-pressed="true"`) | Filter pills |
| `.badge` + `--primary` `--ok` `--err` `--warn` `--info` | Small status label |
| `.tag` | Tiny uppercase caption |
| `.kbd` | Keyboard key |
| `.dot` + `--ok` `--err` `--warn` | Status dot (always next to text) |
| `.stars` > `.star` (`.is-on`) | Star rating: put a `★` character in each `.star`, add `aria-label="2 of 3 stars"` on `.stars` |
| `.difficulty` > `.difficulty-pip` (`.is-on`) | 1–5 difficulty pips, with an `aria-label` |
| `.icon` | Inline SVG icon sized to the text (1.5em) |

## Forms

```html
<div class="field">
  <label class="label" for="bpm">Tempo</label>
  <input class="input" id="bpm" type="number">
  <p class="hint">Beats per minute.</p>
</div>
<label class="switch"><input type="checkbox"><span class="switch-track"></span><span>Left-handed</span></label>
<div class="segmented" role="group" aria-label="Mode">
  <button class="segmented-option" aria-pressed="true">Wait for me</button>
  <button class="segmented-option" aria-pressed="false">Play</button>
</div>
```

`.input` `.select` `.textarea` (monospace, for JSON import/export) `.range` (slider) `.checkbox` `.switch`
`.segmented` / `.segmented-option` (`aria-pressed="true"` or `.is-active`) `.search`.

## Navigation pieces

- `.tabs` > `.tab` (`.is-active` or `aria-selected="true"`): horizontal tabs that scroll on phones.
- `.list` > `.list-item` > `.list-item-main` (`.list-item-title`, `.list-item-sub`) + `.list-item-end`: settings-style rows; `.list-item` may be an `<a>` or `<button>`.
- `.stepper` > `.stepper-dot` (`.is-done`, `.is-current`): lesson step progress.
- `.path` > `.path-level` > `.path-node` (`.is-done`, `.is-current`, `.is-locked`): the course path.

## Feedback

| Helper / class | Use |
| --- | --- |
| `toast(message, kind)` | `kind`: `'info'` `'success'` `'error'` `'warn'`. Auto-dismisses, announced to screen readers |
| `openModal({ title, content, actions, onClose, dismissible })` → `close()` | Bottom sheet on phones, dialog on desktop. `actions: [{ label, kind, onClick }]`; an action closes the modal unless `onClick` returns `false` |
| `progressRing(value, { size, stroke, label, class, title })` | SVG ring, `value` 0..1. `class: 'ring--ok'` for teal |
| `.progress` > `.progress-bar` (set `style.width`) | Linear progress; `.progress--ok` for teal |
| `.meter` > `.meter-fill` (set `style.width`) | Microphone level |
| `.stat` > `.stat-value` + `.stat-label` | Big number with a caption |
| `.spinner` | Loading indicator (give it `role="status"` and an `aria-label`) |
| `.mic-status` (`.is-live`, `.is-error`) | "Microphone on / off / blocked" line |

## Learning content

- `.prose`: wrap lesson `html` and handbook `html` in `<div class="prose">`. It styles `h2`–`h4`, `p`, `ul`, `ol`, `strong`, `em`, `code`, `pre` (ASCII tab), `blockquote`, `table`, `dl`.
- `.figure` + `.figure-caption`: frame for a teaching illustration (the SVG scales to the frame).
- `.lesson-step`: one step of a lesson (fades in).
- `.tip-list` (teal ticks) and `.mistake-list` (yellow "!") for `tips` / `commonMistakes` arrays.
- `.quiz-option` (`.is-selected`, `.is-correct`, `.is-wrong`): a quiz answer button.
- `.chord-name` (`--lg`, `--xl`): chord names in display type.
- `.string-swatch` + `.string-N`: a round coloured string number, e.g. `<span class="string-swatch string-6">6</span>`. `.string-N` alone sets `color` and `--string-color`.

### Strum pattern

```html
<div class="strum" style="--slots: 8" role="img" aria-label="Down, rest, down, up, rest, up, down, up">
  <div class="strum-slot is-beat is-active"><span class="strum-arrow">↓</span><span class="strum-count">1</span></div>
  <div class="strum-slot is-rest"><span class="strum-arrow">↓</span><span class="strum-count">&amp;</span></div>
  <div class="strum-slot is-muted"><span class="strum-arrow">✕</span><span class="strum-count">2</span></div>
</div>
```

`--slots` = number of pattern characters. States: `.is-beat` (on a beat), `.is-rest` (ghost / missed strum,
shown faint), `.is-muted`, `.is-active` (now playing).

### Diagrams (SVG)

Wrap in `.diagram`. Either use the `--diagram-*` variables or these part classes:
`.dg-string` `.dg-fret` `.dg-nut` `.dg-dot` `.dg-barre` `.dg-dot-text` `.dg-open` `.dg-mute` `.dg-label`
`.dg-title` `.dg-highlight` (teal outline) `.dg-dim` `.dg-pulse` (gentle pulsing marker).

## Play mode

Add `document.body.classList.add('play-mode')` while a session is running: on phones the header and tab
bar are hidden and the stage grows. `app.js` removes the class on every navigation; remove it yourself
when the session ends.

```html
<div class="play">
  <div class="play-top">…title, mode selector, <span class="mic-status is-live">Listening</span>…</div>
  <div class="play-stage">
    <canvas class="play-canvas"></canvas>
    <div class="judge judge--perfect">Perfect</div>
    <div class="countin">3</div>
  </div>
  <div class="play-side">
    <div class="play-now">
      <div><div class="play-now-label">Now</div><div class="play-now-chord">Em</div></div>
      <div class="play-next">Next: Am</div>
    </div>
    <div class="play-hud">
      <div class="hud-stat"><span class="hud-value">1,240</span><span class="hud-label">Score</span></div>
      …
    </div>
    <div class="play-controls">…buttons…</div>
  </div>
</div>
```

- `.play--wide` puts `.play-side` in a right-hand column from 1000px.
- `.play-stage` is `position: relative` with a fixed, responsive height; size the canvas backing store from
  its `getBoundingClientRect()` × `devicePixelRatio`.
- `.judge` + `--perfect` `--good` `--early` `--late` `--wrong` `--miss`: pops and fades by itself; create a
  new element per judgement and remove it after ~600ms. Always include the word, not just the colour.
- `.results` > `.results-stars`, `.results-score`, `.results-grid` (three `.hud-stat`s), `.results-tips`.

## Utilities

`.hidden` `.sr-only` · `.text-dim` `.text-faint` `.text-ok` `.text-err` `.text-warn` `.text-primary` ·
`.text-xs` `.text-sm` `.text-lg` `.text-xl` `.text-center` `.text-right` `.bold` `.mono` `.nowrap` `.truncate` ·
`.mt-0…5` `.mb-0…5` `.gap-1…5` · `.w-full` `.grow` `.center` `.scroll-x` · `.only-wide` (≥900px) `.only-narrow` (<900px)

State classes used across components: `.is-active` `.is-done` `.is-current` `.is-locked` `.is-disabled` `.is-leaving`.

## `js/core/dom.js` helpers

```js
el(tag, attrs, ...children)   // attrs: class (string|array), dataset, style (string|object), on<Event>, html, text, …
svg(tag, attrs, ...children)  // same, in the SVG namespace
clear(node)                   // remove all children
navigate('#/learn')           // change route
toast(message, kind)
openModal({ title, content, actions }) → close()
progressRing(value, opts) → SVGElement
injectStyles(id, cssText)     // add component CSS once
cssVar('--primary')           // read a token (for canvas)
```

## Hooks set by the shell

| Hook | Meaning |
| --- | --- |
| `html[data-route="lesson"]` | Current route id |
| `html[data-reduced-motion="true"]` | Settings → reduce motion is on |
| `html[data-left-handed="true"]` | Settings → left-handed is on |
| `body.play-mode` | A play session is on screen (set by the player) |
| `body.has-modal` | A modal is open (scroll locked) |
