(() => {
  const catalogue = JSON.parse(document.getElementById('station-posts').textContent);
  const byPath = new Map(catalogue.map(post => [post.path, post]));
  const key = 'yichuanxiang-reading-v1';
  const template = document.getElementById('station-save-template');
  const reading = document.querySelector('[data-station-kind="reading"]');
  const notice = document.querySelector('.station-storage-message');
  let noticeTimer;
  let saved = new Set();
  let filter = 'all';
  const more = document.querySelector('[data-home-more]');
  const menu = document.querySelector('.journal-menu');
  if (menu) {
    document.addEventListener('click', event => {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    });
    document.addEventListener('focusin', event => {
      if (!menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    window.addEventListener('pagehide', () => { menu.open = false; });
  }
  const topicToggle = document.querySelector('.station-filter-more');
  topicToggle?.addEventListener('click', () => {
    const expanded = topicToggle.getAttribute('aria-expanded') === 'true';
    const current = document.querySelector('.station-filter-more ~ [aria-pressed="true"]');
    topicToggle.setAttribute('aria-expanded', String(!expanded));
    topicToggle.firstChild.textContent = expanded ? (current?.firstChild.textContent.trim() || '更多主题') : '收起主题';
  });
  const readSaved = () => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      saved = new Set(Array.isArray(value) ? value.filter(path => byPath.has(path)) : []);
    } catch { saved = new Set(); }
  };
  const makeSave = path => {
    const button = template.content.firstElementChild.cloneNode(true);
    button.dataset.bookmark = path;
    return button;
  };
  document.querySelectorAll('.main > .post-entry').forEach(card => {
    const link = card.querySelector('.entry-link');
    if (!link) return;
    const path = new URL(link.href).pathname;
    if (!byPath.has(path)) return;
    card.dataset.postPath = path;
    const button = makeSave(path);
    button.classList.add('station-card-save');
    card.appendChild(button);
  });
  const rows = [...document.querySelectorAll('[data-post-path]')];
  const render = () => {
    document.querySelectorAll('[data-bookmark]').forEach(button => {
      const active = saved.has(button.dataset.bookmark);
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('span').textContent = active ? '已收藏' : (button.classList.contains('station-card-save') ? '收藏' : '收藏文章');
      button.setAttribute('aria-label', `${active ? '取消收藏' : '收藏'}：${document.querySelector(`[data-post-path="${CSS.escape(button.dataset.bookmark)}"] :is(h2,h3)`)?.textContent || document.querySelector('.post-title')?.textContent.trim() || '文章'}`);
    });
    document.querySelectorAll('.station-saved-count').forEach(node => { node.textContent = saved.size; });
    let visible = 0;
    rows.forEach(row => {
      const post = byPath.get(row.dataset.postPath);
      const show = reading ? saved.has(post.path) : filter === 'all' || post.tags.includes(filter);
      row.hidden = !show || (filter === 'all' && row.hasAttribute('data-older'));
      if (show) visible++;
    });
    if (more) more.hidden = filter !== 'all' || !document.querySelector('[data-older]');
    document.querySelectorAll('[data-post-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.postFilter === filter)));
    document.querySelectorAll('[data-filter-count]').forEach(count => {
      count.textContent = rows.filter(row => count.dataset.filterCount === 'all' || byPath.get(row.dataset.postPath).tags.includes(count.dataset.filterCount)).length;
    });
    document.querySelectorAll('.station-filter-status').forEach(node => {
      node.textContent = more && !more.hidden ? `共 ${visible} 篇手记，已显示最近 5 篇` : `${visible} 篇手记`;
    });
    const empty = document.querySelector('[data-station-empty]');
    if (empty && rows.length) empty.hidden = visible > 0;
  };
  more?.addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const older = document.querySelectorAll('[data-older]');
    older.forEach(row => row.removeAttribute('data-older'));
    render();
    older[0]?.querySelector('h3 a')?.focus({ preventScroll: true });
    window.StationMotion?.reveal(older);
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-bookmark]');
    if (button) {
      event.preventDefault();
      const path = button.dataset.bookmark;
      if (!byPath.has(path)) return;
      readSaved();
      const next = new Set(saved);
      next.has(path) ? next.delete(path) : next.add(path);
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
        notice.hidden = true;
        saved = next;
        render();
        window.StationMotion?.bookmark(button, saved.has(path));
      } catch {
        clearTimeout(noticeTimer);
        notice.textContent = '收藏暂时无法保存，请允许此浏览器保存网站数据。';
        notice.hidden = false;
        noticeTimer = setTimeout(() => { notice.hidden = true; }, 5500);
      }
      return;
    }
    const tab = event.target.closest('[data-post-filter]');
    if (tab && tab.dataset.postFilter !== filter) {
      filter = tab.dataset.postFilter;
      if (topicToggle?.getAttribute('aria-expanded') === 'false') topicToggle.firstChild.textContent = '更多主题';
      render();
      window.StationMotion?.reveal(rows);
    }
  });
  document.addEventListener('keydown', event => {
    if (!event.defaultPrevented && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const panel = document.querySelector('.journal-panel[open]');
      const frame = panel?.querySelector('iframe[data-journal-frame]');
      const scope = panel ? frame?.contentDocument : document;
      if (!scope || scope.querySelector('dialog[open]')) return;
      const input = scope.getElementById('searchInput');
      if (input) { input.focus(); return; }
      const url = new URL(document.querySelector('.header a[href$="/search/"]').href);
      if (frame || document.documentElement.classList.contains('journal-embedded')) url.searchParams.set('panel', '1');
      scope.defaultView.location.assign(url.href);
    }
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) { readSaved(); render(); } });
  window.addEventListener('pageshow', () => { readSaved(); render(); });
  readSaved();
  render();
})();
