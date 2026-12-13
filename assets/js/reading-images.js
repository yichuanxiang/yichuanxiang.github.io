(() => {
  const tables = document.querySelectorAll('.reading-table');
  for (const table of tables) {
    const hint = document.createElement('small');
    hint.className = 'table-directions';
    hint.textContent = '左右滑动查看完整表格 ↔';
    const resize = () => {
      if (table.scrollWidth > table.clientWidth + 1) {
        table.tabIndex = 0;
        table.setAttribute('role', 'region');
        table.setAttribute('aria-label', '可左右滚动的表格');
        table.after(hint);
      } else {
        table.removeAttribute('tabindex');
        table.removeAttribute('role');
        table.removeAttribute('aria-label');
        hint.remove();
      }
    };
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(table);
  }
  const box = document.querySelector('.cappu-lightbox');
  if (!box?.showModal) return;
  const view = box.querySelector('.cappu-lightbox__view');
  const frame = box.querySelector('.cappu-lightbox__frame');
  const picture = box.querySelector('img');
  const title = box.querySelector('[role="status"]');
  const raw = box.querySelector('a');
  const rotate = box.querySelector('.cappu-lightbox__rotate');
  const zoom = box.querySelector('.cappu-lightbox__zoom');
  const plus = box.querySelector('[data-zoom-in]');
  const minus = box.querySelector('[data-zoom-out]');
  let angle = 0, level = 0;
  let dragging, moved = false;
  const enlarged = () => level > 0;
  const center = () => [
    view.scrollWidth > view.clientWidth ? (view.scrollLeft + view.clientWidth / 2) / view.scrollWidth : .5,
    view.scrollHeight > view.clientHeight ? (view.scrollTop + view.clientHeight / 2) / view.scrollHeight : .5
  ];

  function layout(x = .5, y = .5) {
    if (!box.open || !picture.naturalWidth) return;
    const swapped = angle % 180 !== 0;
    const width = swapped ? picture.naturalHeight : picture.naturalWidth;
    const height = swapped ? picture.naturalWidth : picture.naturalHeight;
    const fit = Math.min(1, view.clientWidth / width, view.clientHeight / height);
    const scale = fit * [1, 2.5, 5, 10][level];
    const w = Math.floor(width * scale), h = Math.floor(height * scale);
    frame.style.width = w + 'px';
    frame.style.height = h + 'px';
    picture.style.width = (swapped ? h : w) + 'px';
    picture.style.height = (swapped ? w : h) + 'px';
    picture.style.setProperty('--rotation', angle + 'deg');
    view.scrollLeft = w * x - view.clientWidth / 2;
    view.scrollTop = h * y - view.clientHeight / 2;
  }

  function setZoom(next, x, y) {
    level = Math.min(3, Math.max(0, next));
    const enabled = enlarged();
    plus.disabled = level === 3;
    box.toggleAttribute('data-zoom', enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    zoom.textContent = enabled ? '适屏' : '放大';
    layout(x, y);
  }

  const open = source => {
    dragging = null;
    moved = false;
    angle = 0;
    picture.className = '';
    title.textContent = source.alt || '图片';
    picture.alt = source.alt;
    raw.href = source.dataset.full || source.currentSrc || source.src;
    source.focus({preventScroll: true});
    // Show the existing preview instantly while the full-resolution file loads.
    picture.src = source.currentSrc || source.src;
    box.showModal();
    setZoom(0);
    if (raw.href === picture.src) return;
    const original = new Image();
    original.onload = () => {
      if (box.open && raw.href === original.src) picture.src = original.src;
    };
    original.onerror = () => {
      if (box.open && raw.href === original.src) title.textContent = '原图暂时无法加载，正在显示预览图。';
    };
    original.src = raw.href;
  };

  picture.addEventListener('load', () => {
    layout(...center());
  });
  if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(box);
  else addEventListener('resize', () => requestAnimationFrame(() => layout()));
  box.querySelector('.cappu-lightbox__close').addEventListener('click', () => box.close());
  box.addEventListener('close', () => {
    picture.removeAttribute('src');
    dragging = null;
  });
  box.addEventListener('click', event => {
    if (event.target === box || event.target.matches('.cappu-lightbox__stage,.cappu-lightbox__view')) box.close();
  });
  rotate.addEventListener('click', () => {
    angle = (angle + 90) % 360;
    picture.className = angle ? 'rot-' + angle : '';
    layout();
  });
  zoom.addEventListener('click', () => setZoom(enlarged() ? 0 : 1));
  plus.addEventListener('click', () => setZoom(level + 1, ...center()));
  minus.addEventListener('click', () => setZoom(level - 1, ...center()));
  box.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '+' || event.key === '=') setZoom(level + 1, ...center());
    if (event.key === '-') setZoom(level - 1, ...center());
    if (event.key === '0') setZoom(0);
    if (enlarged() && event.key.startsWith('Arrow')) {
      const distance = {ArrowUp:[0,-90], ArrowDown:[0,90], ArrowLeft:[-90,0], ArrowRight:[90,0]}[event.key];
      if (!distance) return;
      event.preventDefault();
      view.scrollBy(...distance);
    }
  });
  picture.addEventListener('click', event => {
    if (moved) return;
    const rect = picture.getBoundingClientRect();
    setZoom(enlarged() ? 0 : 1, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  });
  // Touch uses the browser's native panning and pinch gesture.
  picture.addEventListener('pointerdown', event => {
    moved = false;
    if (!enlarged() || event.pointerType !== 'mouse' || event.button !== 0) return;
    dragging = {x:event.clientX, y:event.clientY, left:view.scrollLeft, top:view.scrollTop};
    picture.setPointerCapture(event.pointerId);
  });
  picture.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx = dragging.x - event.clientX, dy = dragging.y - event.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    if (moved) {
      view.scrollLeft = dragging.left + dx;
      view.scrollTop = dragging.top + dy;
    }
  });
  picture.addEventListener('lostpointercapture', () => { dragging = null; });

  const images = document.querySelectorAll(':is(.post-content,.md-content) img:not([data-journal-decoration]), img[data-enlarge]');
  for (const source of images) {
    if (source.closest('a,button')) continue;
    source.tabIndex = 0;
    source.setAttribute('role', 'button');
    source.setAttribute('aria-haspopup', 'dialog');
    source.setAttribute('aria-label', '放大查看' + (source.alt || '图片'));
    source.addEventListener('click', () => open(source));
    source.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(source);
      }
    });
  }
})();
