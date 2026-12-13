// Interactive notes use local examples and data from the posts, with no account access.
(() => {
  const select = (box, update) => {
    const toolbar = box.querySelector('.demo-choices');
    const buttons = [...toolbar.querySelectorAll('button')];
    const cases = [...box.querySelectorAll('[data-case]')];
    const show = index => {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      cases.forEach((panel, i) => { panel.hidden = i !== index; });
      update?.(index);
    };
    buttons.forEach((button, index) => button.addEventListener('click', () => show(index)));
    show(0);
    toolbar.hidden = false;
  };
  const clock = box => {
    let seconds = 12 * 3600 - 1;
    let format12 = true;
    const time = box.querySelector('time');
    const meridiem = box.querySelector('[data-meridiem]');
    const display = box.querySelector('.demo-segments');
    const digits = display.querySelectorAll('use');
    const format = box.querySelector('[data-format]');
    const alarm = box.querySelector('[data-alarm]');
    const pad = x => String(x).padStart(2, '0');
    function render() {
      const hour = Math.floor(seconds / 3600);
      const rest = ':' + pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60);
      time.dateTime = pad(hour) + rest;
      time.textContent = pad(format12 ? (hour % 12 || 12) : hour) + rest;
      meridiem.textContent = format12 ? (hour >= 12 ? 'P' : 'A') : '';
      const values = time.textContent.replaceAll(':', '') + meridiem.textContent;
      digits.forEach((digit, i) => digit.setAttribute('href', '#time-' + (values[i] || 'off')));
      display.removeAttribute('hidden');
      format.textContent = format12 ? '切到 24 小时制' : '切到 12 小时制';
      const ringing = seconds >= 43200 && seconds < 43205;
      alarm.classList.toggle('ringing',ringing);
      alarm.textContent = ringing ? '正午闹钟已触发 · 第 ' + (seconds - 43199) + ' 个节拍'
        : seconds < 5 ? '已经过了午夜 · 正午闹钟不响'
        : seconds >= 43205 && seconds < 43260 ? '五个节拍结束 · 指示灯已熄灭'
        : '闹钟设在正午 · 等待中';
    }
    box.querySelector('[data-tick]').onclick = () => { seconds = (seconds + 1) % 86400; render(); };
    box.querySelectorAll('[data-reset]').forEach(button => {
      button.onclick = () => { seconds = Number(button.dataset.reset) * 3600 + 3599; render(); };
    });
    format.onclick = () => { format12 = !format12; render(); };
    box.querySelector('.demo-choices').hidden = false;
    render();
  };
  const vision = box => {
    // Coordinates for the three synthetic camera readings shown in the article.
    const examples = [
      [[[96,65],[98,64],[97,66]],'三帧稳定','取平均是 (97, 65)，刚好落在参照点上。'],
      [[[97,65],[103,65],[110,64]],'中心点移动了','第二帧横向相差 6 个像素，超过 2 个像素的范围。要重新计数。'],
      [[[33,28],[33,28],[33,28]],'背景也很稳定','三次都指向左上角的色块。只看连续三帧，仍然可能认错目标。']
    ];
    const cube = box.querySelector('[data-cube]');
    const dots = box.querySelectorAll('circle');
    select(box,i=>{
      const [points,title,caption] = examples[i];
      cube.style.display = i === 2 ? 'none' : '';
      cube.setAttribute('x', String(points[2][0] - 11));
      cube.setAttribute('y', String(points[2][1] - 11));
      dots.forEach((dot,n) => {
        dot.setAttribute('cx',points[n][0]); dot.setAttribute('cy',points[n][1]);
      });
      box.querySelector('[data-frames]').textContent = points.map(p=>'('+p.join(', ')+')').join(' · ');
      box.querySelector('[data-result]').textContent = title;
      box.querySelector('[data-caption]').textContent = caption;
    });
  };
  const pairs = box => {
    const buttons = box.querySelectorAll('button');
    const cells = box.querySelectorAll('[data-result]');
    for (const button of buttons) {
      button.disabled = false;
      button.onclick = () => {
        const active = button.getAttribute('aria-pressed') !== 'true';
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(active && b === button)));
        cells.forEach(c=>c.classList.toggle('dim',active && c.dataset.result !== button.value));
      };
    }
    box.querySelector('[data-hint]').hidden = false;
  };
  const queue = box => {
    const search = box.querySelector('input[type=search]');
    const rows = [...box.querySelectorAll('.queue-rows label')];
    const footer = box.querySelector('.queue-footer');
    const clear = footer.querySelector('button');
    const normalize = value => value.trim().normalize('NFKC').toLowerCase();
    const render = () => {
      const term = normalize(search.value);
      let matches = 0;
      const selected = [];
      for(const row of rows){
        row.hidden = !normalize(row.textContent).includes(term);
        if(!row.hidden) matches++;
        if(row.querySelector('input').checked) selected.push(row.querySelector('strong').textContent);
      }
      clear.disabled = !selected.length;
      footer.querySelector('span').textContent = (matches ? matches + ' 条匹配' : '没有匹配的视频') +
        ' · 已选 ' + selected.length + (selected.length ? ' 条，' + selected.join('、') : ' 条');
    };
    clear.onclick = () => { rows.forEach(r=>r.querySelector('input').checked = false); render(); };
    box.addEventListener('input',render);
    box.querySelectorAll('[hidden]').forEach(n=>n.hidden = false);
    render();
  };
  const init = {clock, vision, math:pairs, depth:pairs, queue};
  for (const box of document.querySelectorAll('[data-field-demo]')) {
    const setup = init[box.dataset.fieldDemo];
    if (setup) setup(box);
    else if (box.querySelector('.demo-choices')) select(box);
  }
})();
