// views/reference.js — the Handbook: every "everything else" article from data/reference.js, searchable.
//   #/reference          the index (grouped by category, with search)
//   #/reference/<id>     one article

import { el, clear } from '../core/dom.js';
import reference from '../data/reference.js';
import { ensureShellStyles, ui, plainText, linkAppNames } from './shell-common.js';
import { figure } from '../ui/diagrams.js';
import store from '../core/store.js';

const articles = Array.isArray(reference) ? reference : [];
let textCache = null;
function searchIndex() {
  if (!textCache) {
    textCache = articles.map((a) => {
      const text = plainText(a.html);
      return { article: a, title: fold(a.title), text, lower: text.toLowerCase(), folded: `${fold(text)} ${fold(a.keywords)} ${fold(a.category)}` };
    });
  }
  return textCache;
}

/** Lower case, hyphens and punctuation as spaces: "Left-handed" and "left handed" are the same search. */
function fold(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9#]+/g, ' ').trim();
}

/** The forms of a search word worth trying: the word itself, and without a plural or -ing / -ed ending. */
function stems(word) {
  const out = [word];
  for (const end of ['ing', 'ed', 'es', 's']) {
    if (word.length > end.length + 3 && word.endsWith(end)) out.push(word.slice(0, -end.length));
  }
  return out;
}

/** Articles matching every word of the query; title matches first. → [{ article, snippet }] */
function search(query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const entry of searchIndex()) {
    // every word must be found: in the title, the text, the category or the article's extra keywords
    // (so "restring" finds "Changing strings" and "lefty" finds the posture page)
    if (!words.every((w) => stems(w).some((v) => entry.title.includes(v) || entry.folded.includes(v)))) continue;
    const inTitle = words.filter((w) => entry.title.includes(w)).length;
    const first = words.map((w) => entry.lower.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
    let snippet = '';
    if (first !== undefined) {
      const from = Math.max(0, entry.text.lastIndexOf(' ', Math.max(0, first - 60)) + 1);
      snippet = `${from > 0 ? '… ' : ''}${entry.text.slice(from, from + 170).trim()}${from + 170 < entry.text.length ? ' …' : ''}`;
    } else {
      snippet = `${entry.text.slice(0, 150).trim()} …`;
    }
    hits.push({ article: entry.article, snippet, score: inTitle * 10 + (first !== undefined ? 1 : 0) });
  }
  return hits.sort((a, b) => b.score - a.score);
}

/** Text with the query words wrapped in <mark>, built from DOM nodes (never from HTML strings). */
function highlighted(text, query) {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [text];
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'gi'));
  return parts.map((part, i) => (i % 2 === 1 ? el('mark', { class: 'sh-mark' }, part) : part));
}

function readingMinutes(article) {
  return Math.max(1, Math.round(plainText(article.html).split(/\s+/).length / 200));
}

function mountIndex(container) {
  const results = el('div', { class: 'stack stack--lg' });
  const status = el('p', { class: 'sr-only', role: 'status' });
  const input = el('input', {
    class: 'input', type: 'search', id: 'ref-search', placeholder: 'Search the handbook, e.g. "sore fingers" or "capo"', autocomplete: 'off',
    value: ui.get('refQuery', ''),
    onInput: () => draw(),
  });

  const row = (article, sub) => el('a', { class: 'list-item', href: `#/reference/${encodeURIComponent(article.id)}`, dataset: { article: article.id } },
    el('span', { class: 'list-item-main' }, el('span', { class: 'list-item-title' }, article.title), sub ? el('span', { class: 'list-item-sub sh-ref-hit' }, sub) : null),
    el('span', { class: 'list-item-end text-sm text-dim nowrap' }, `${readingMinutes(article)} min`));

  function draw() {
    const query = input.value.trim();
    ui.set('refQuery', query);
    clear(results);
    if (query) {
      const hits = search(query);
      status.textContent = `${hits.length} ${hits.length === 1 ? 'article' : 'articles'} found`;
      if (!hits.length) {
        results.append(el('div', { class: 'card empty-state' },
          el('h2', { class: 'empty-state-title' }, 'Nothing found'),
          el('p', { class: 'text-dim' }, 'Try one simpler word, such as "tuning", "strings", "barre" or "rhythm".'),
          el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => {
            input.value = '';
            draw();
            input.focus();
          } }, 'Show all articles')));
        return;
      }
      results.append(el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, `${hits.length} ${hits.length === 1 ? 'result' : 'results'}`),
        el('div', { class: 'list' }, hits.map((h) => row(h.article, highlighted(h.snippet, query))))));
      return;
    }
    status.textContent = '';
    const groups = new Map();
    for (const article of articles) {
      const key = article.category || 'More';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(article);
    }
    for (const [category, list] of groups) {
      results.append(el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, category),
        el('div', { class: 'list' }, list.map((a) => row(a, null)))));
    }
  }

  container.append(
    el('header', { class: 'page-header' },
      el('h1', { class: 'page-title' }, 'Handbook'),
      el('p', { class: 'page-subtitle' }, 'Everything around the lessons: buying and caring for a guitar, practice habits, troubleshooting, theory and a glossary.')),
    el('div', { class: 'field' }, el('label', { class: 'label', for: 'ref-search' }, 'Search'), input),
    status,
    articles.length ? results : el('div', { class: 'card empty-state' }, el('h2', { class: 'empty-state-title' }, 'The handbook is empty'), el('p', { class: 'text-dim' }, 'No articles are installed in this copy of the app.')),
  );
  draw();
}

function mountArticle(container, id) {
  const index = articles.findIndex((a) => a.id === id);
  if (index < 0) {
    container.append(el('section', { class: 'card empty-state' },
      el('h1', { class: 'empty-state-title' }, 'Article not found'),
      el('p', { class: 'text-dim' }, 'This handbook page does not exist. It may have been renamed.'),
      el('a', { class: 'btn btn--primary', href: '#/reference' }, 'Open the handbook')));
    return;
  }
  const article = articles[index];
  document.title = `${article.title} · Guitar Teacher`;
  const prev = articles[index - 1];
  const next = articles[index + 1];
  const related = articles.filter((a) => a.category === article.category && a.id !== article.id).slice(0, 4);
  const link = (a, kicker) => el('a', { class: 'card card--interactive card--tight', href: `#/reference/${encodeURIComponent(a.id)}` },
    el('span', { class: 'card-kicker' }, kicker), el('span', { class: 'bold' }, a.title));
  container.append(...[
    el('a', { class: 'back-link', href: '#/reference' }, '‹ Handbook'),
    el('header', { class: 'page-header' },
      el('p', { class: 'tag' }, article.category || 'Handbook'),
      el('h1', { class: 'page-title' }, article.title),
      el('p', { class: 'page-subtitle' }, `About ${readingMinutes(article)} min to read`)),
    article.figure ? el('figure', { class: 'figure' }, figure(article.figure, { leftHanded: Boolean(store.get().settings.leftHanded) })) : null,
    el('article', { class: 'prose', html: linkAppNames(article.html) }),
    el('hr', { class: 'divider' }),
    el('div', { class: 'grid grid--2' }, prev ? link(prev, 'Previous') : el('span', {}), next ? link(next, 'Next') : null),
    related.length
      ? el('section', { class: 'section' }, el('h2', { class: 'section-title' }, `More in ${article.category}`),
        el('div', { class: 'list' }, related.map((a) => el('a', { class: 'list-item', href: `#/reference/${encodeURIComponent(a.id)}` }, el('span', { class: 'list-item-main' }, el('span', { class: 'list-item-title' }, a.title))))))
      : null,
  ].filter(Boolean));
}

export default {
  id: 'reference',
  title: 'Handbook',

  mount(container, params = []) {
    ensureShellStyles();
    if (params[0]) mountArticle(container, params[0]);
    else mountIndex(container);
    return null;
  },
};
