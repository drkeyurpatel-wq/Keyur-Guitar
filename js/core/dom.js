// core/dom.js — tiny DOM helpers shared by every view. Class names used here are defined in css/styles.css.

const SVG_NS = 'http://www.w3.org/2000/svg';

function appendChildren(node, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === true) continue;
    if (Array.isArray(child)) appendChildren(node, child);
    else if (child instanceof Node) node.appendChild(child);
    else node.appendChild(document.createTextNode(String(child)));
  }
}

function applyAttrs(node, attrs, isSvg) {
  if (!attrs) return;
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class' || key === 'className') {
      const cls = Array.isArray(value) ? value.filter(Boolean).join(' ') : String(value);
      if (cls) node.setAttribute('class', cls);
    } else if (key === 'dataset') {
      for (const [k, v] of Object.entries(value)) if (v !== null && v !== undefined) node.dataset[k] = v;
    } else if (key === 'style') {
      if (typeof value === 'string') node.setAttribute('style', value);
      else {
        for (const [k, v] of Object.entries(value)) {
          if (v === null || v === undefined) continue;
          if (k.startsWith('--')) node.style.setProperty(k, v);
          else node.style[k] = v;
        }
      }
    } else if (key === 'html') {
      node.innerHTML = value;
    } else if (key === 'text') {
      node.textContent = value;
    } else if (key.length > 2 && key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (!isSvg && (key === 'value' || key === 'checked' || key === 'selected' || key === 'disabled' || key === 'hidden')) {
      node[key] = value;
      if (value === true) node.setAttribute(key, '');
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }
}

/**
 * Create an HTML element.
 *   el('button', { class: 'btn btn--primary', onClick: fn, 'aria-label': 'Play' }, 'Play')
 * attrs: class (string | array), dataset {…}, style (string | object, supports --custom-props),
 *        on<Event> handlers, html (innerHTML), text (textContent), boolean attributes, anything else → setAttribute.
 * children: nodes, strings, numbers, arrays; null / undefined / false are skipped.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  if (attrs instanceof Node || typeof attrs === 'string' || Array.isArray(attrs)) {
    children.unshift(attrs);
  } else {
    applyAttrs(node, attrs, false);
  }
  appendChildren(node, children);
  return node;
}

/** Create an SVG element (same attrs/children rules as el()). */
export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs instanceof Node || typeof attrs === 'string' || Array.isArray(attrs)) {
    children.unshift(attrs);
  } else {
    applyAttrs(node, attrs, true);
  }
  appendChildren(node, children);
  return node;
}

/** Remove every child of a node. Returns the node. */
export function clear(node) {
  if (node) node.replaceChildren();
  return node;
}

/** Go to a route: navigate('#/learn') or navigate('/lesson/l1-01'). */
export function navigate(hash) {
  let target = String(hash || '');
  if (!target.startsWith('#')) target = '#' + (target.startsWith('/') ? target : '/' + target);
  if (location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = target;
  }
}

/**
 * Show a short message at the bottom of the screen. kind: 'info' | 'success' | 'error' | 'warn'.
 * Returns the toast element. Messages are announced to screen readers.
 */
export function toast(message, kind = 'info', { duration = 3500 } = {}) {
  let host = document.getElementById('toasts');
  if (!host) {
    host = el('div', { id: 'toasts', class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(host);
  }
  const node = el('div', { class: `toast toast--${kind}` }, message);
  host.appendChild(node);
  while (host.children.length > 3) host.firstElementChild.remove();
  const remove = () => {
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 220);
  };
  setTimeout(remove, duration);
  node.addEventListener('click', remove);
  return node;
}

/**
 * Open a modal dialog. Returns close().
 *   openModal({ title: 'Reset progress?', content: el('p', {}, '…'),
 *               actions: [{ label: 'Cancel' }, { label: 'Reset', kind: 'danger', onClick: () => store.reset() }] })
 * An action closes the dialog unless its onClick returns false. Escape and a backdrop click also close it.
 */
export function openModal({ title = '', content = null, actions = [], onClose = null, dismissible = true } = {}) {
  const previousFocus = document.activeElement;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    backdrop.remove();
    if (!document.querySelector('.modal-backdrop')) document.body.classList.remove('has-modal');
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
    if (onClose) onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && dismissible) {
      e.stopPropagation();
      close();
    }
  };
  const titleId = `modal-title-${Math.random().toString(36).slice(2, 8)}`;
  const dialog = el(
    'div',
    { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': title ? titleId : null, tabindex: '-1' },
    title ? el('h2', { class: 'modal-title', id: titleId }, title) : null,
    el('div', { class: 'modal-body' }, typeof content === 'string' ? el('p', {}, content) : content),
    actions.length
      ? el(
          'div',
          { class: 'modal-actions' },
          actions.map((a) =>
            el(
              'button',
              {
                type: 'button',
                class: `btn btn--${a.kind || 'secondary'}`,
                onClick: () => {
                  const result = a.onClick ? a.onClick() : undefined;
                  if (result !== false) close();
                },
              },
              a.label,
            ),
          ),
        )
      : null,
  );
  const backdrop = el('div', {
    class: 'modal-backdrop',
    onClick: (e) => {
      if (e.target === backdrop && dismissible) close();
    },
  }, dialog);
  document.body.appendChild(backdrop);
  document.body.classList.add('has-modal');
  document.addEventListener('keydown', onKey, true);
  dialog.focus();
  return close;
}

/**
 * Circular progress indicator (SVG). value is 0..1.
 *   progressRing(0.6, { size: 56, label: '60%' })   — add class 'ring--ok' via opts.class for the teal variant.
 */
export function progressRing(value, { size = 56, stroke = 6, label = '', class: cls = '', title = '' } = {}) {
  const v = Math.min(1, Math.max(0, Number(value) || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const half = size / 2;
  return svg(
    'svg',
    {
      class: ['ring', cls],
      width: size,
      height: size,
      viewBox: `0 0 ${size} ${size}`,
      role: 'img',
      'aria-label': title || `${Math.round(v * 100)}% complete`,
    },
    svg('circle', { class: 'ring-track', cx: half, cy: half, r, 'stroke-width': stroke, fill: 'none' }),
    svg('circle', {
      class: 'ring-value',
      cx: half,
      cy: half,
      r,
      'stroke-width': stroke,
      fill: 'none',
      'stroke-linecap': 'round',
      'stroke-dasharray': `${(c * v).toFixed(2)} ${c.toFixed(2)}`,
      transform: `rotate(-90 ${half} ${half})`,
    }),
    label !== '' && label !== null
      ? svg('text', { class: 'ring-label', x: half, y: half, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': Math.round(size * 0.26) }, label)
      : null,
  );
}

/**
 * Add a block of CSS to the page once (keyed by id). For component-specific styles that are not in
 * css/styles.css — keep selectors prefixed with your component name and use the design tokens (var(--…)).
 */
export function injectStyles(id, cssText) {
  const domId = `style-${id}`;
  if (document.getElementById(domId)) return;
  const style = document.createElement('style');
  style.id = domId;
  style.textContent = cssText;
  document.head.appendChild(style);
}

/** Read a CSS custom property from :root, e.g. cssVar('--string-6') → '#e5484d' (handy for canvas drawing). */
export function cssVar(name, fallback = '') {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}
