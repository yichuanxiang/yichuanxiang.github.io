import * as params from '@params';

const box = document.getElementById('searchbox');
const input = document.getElementById('searchInput');
const results = document.getElementById('searchResults');
const status = box.querySelector('.station-search-status');
const retry = document.getElementById('searchRetry');
const browse = document.getElementById('searchBrowse');
const options = params.fuseOpts || {};
let index;
let timer;

function highlight(node, text, query) {
  const match = text.toLowerCase().indexOf(query.toLowerCase());
  if (match < 0) {
    node.textContent = text;
    return;
  }
  const mark = document.createElement('mark');
  const end = match + query.length;
  mark.textContent = text.slice(match, end);
  node.append(text.slice(0, match), mark, text.slice(end));
}

function resultLink(item, query) {
  const link = document.createElement('a');
  link.className = 'entry-link';
  link.href = item.permalink;
  const title = document.createElement('strong');
  highlight(title, item.title, query);
  link.append(title);

  const text = (item.content || '').replace(/\s+/g, ' ').trim();
  if (text) {
    const match = text.toLowerCase().indexOf(query.toLowerCase());
    const start = match < 54 ? 0 : match - 24;
    const end = Math.max(start + 84, match + query.length + 20);
    const excerpt = document.createElement('span');
    highlight(excerpt, (start ? '…' : '') + text.slice(start, end) + (text.length > end ? '…' : ''), query);
    link.append(excerpt);
  }
  return link;
}

function search() {
  clearTimeout(timer);
  if (!index) return;
  const query = input.value.trim();
  const matches = query ? index.search(query, options.limit ? { limit: options.limit } : undefined) : [];
  const fragment = document.createDocumentFragment();
  for (const { item } of matches) {
    const row = document.createElement('li');
    row.append(resultLink(item, query));
    fragment.append(row);
  }
  results.replaceChildren(fragment);
  browse.hidden = !query || matches.length > 0;
  status.textContent = !query ? '输入关键词后会自动搜索。'
    : matches.length ? `找到 ${matches.length} 条相关内容` : '没找到相关内容，试试更短的关键词。';
}

async function loadIndex() {
  retry.hidden = browse.hidden = true;
  status.textContent = '正在加载搜索索引，可以先输入关键词。';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('../index.json', { signal: controller.signal });
    if (!response.ok) throw new Error('Index unavailable');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Invalid search index');
    const site = new URL(document.querySelector('link[rel="canonical"]')?.href || location.href);
    for (const item of data) {
      if (typeof item?.title !== 'string' || typeof item.content !== 'string' || !item.permalink) {
        throw new Error('Invalid search entry');
      }
      // A local preview may serve an index built with the public domain.
      const target = new URL(item.permalink, document.baseURI);
      if (!['https:', 'http:'].includes(target.protocol) ||
          (target.origin !== location.origin && target.origin !== site.origin)) throw new Error('Invalid search URL');
      target.host = location.host;
      target.protocol = location.protocol;
      item.permalink = target.href;
    }
    index = new Fuse(data, {
      keys: options.keys ?? ['title', 'permalink', 'summary', 'content'],
      threshold: options.threshold ?? 0.4,
      distance: options.distance ?? 100,
      ignoreLocation: options.ignorelocation ?? true,
      isCaseSensitive: options.iscasesensitive ?? false,
      minMatchCharLength: options.minmatchcharlength ?? 1,
      location: options.location ?? 0,
      shouldSort: options.shouldsort ?? true,
      findAllMatches: options.findallmatches ?? false,
      includeMatches: options.includematches ?? false,
      includeScore: options.includescore ?? false
    });
  } catch {
    status.textContent = '搜索索引加载失败，请重试或直接浏览手记。';
    retry.hidden = browse.hidden = false;
    return;
  } finally {
    clearTimeout(timeout);
  }
  // The reader may already have typed while the request was in flight.
  search();
}

input.addEventListener('input', event => {
  clearTimeout(timer);
  if (!event.isComposing) timer = setTimeout(search, 150);
});
input.addEventListener('compositionend', search);
retry.addEventListener('click', () => {
  input.focus();
  loadIndex();
});
box.addEventListener('keydown', event => {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const active = event.target;
  const row = active.closest('#searchResults li');
  if (active !== input && !row) return;
  if (event.key === 'Escape' && (input.value || row)) {
    event.preventDefault();
    event.stopPropagation(); // Keep the surrounding desk dialog open on the first Escape.
    input.value = '';
    search();
    input.focus();
  } else if (event.key === 'ArrowDown' || (event.key === 'ArrowUp' && row)) {
    if (active === input) search();
    const next = event.key === 'ArrowDown'
      ? (row ? row.nextElementSibling : results.firstElementChild)
      : row.previousElementSibling;
    event.preventDefault();
    if (next) next.querySelector('a').focus();
    else if (event.key === 'ArrowUp') input.focus();
  } else if (event.key === 'ArrowRight' && row) {
    event.preventDefault();
    active.click();
  }
});

input.disabled = false;
if (!window.frameElement && document.activeElement === document.body) input.focus({ preventScroll: true });
loadIndex();
