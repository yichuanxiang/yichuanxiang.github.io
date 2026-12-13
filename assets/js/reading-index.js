// Native links and <details> continue to work without this enhancement.
(() => {
  const details = document.querySelector('.reading-index details');
  if (!details) return;
  const desktop = matchMedia('(min-width: 60rem)');
  const adapt = () => { details.open = desktop.matches; };
  desktop.addEventListener('change', adapt);
  adapt();

  const sections = [...details.querySelectorAll('a[href^="#"]')].map(link => ({
    link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))
  })).filter(section => section.heading);
  let active;
  let frame;
  const sync = () => {
    const offset = Math.max(0, document.querySelector('.header')?.getBoundingClientRect().bottom || 0);
    let next = sections[0];
    for (const section of sections) {
      if (section.heading.getBoundingClientRect().top > offset + 60) break;
      next = section;
    }
    // The last section can be too short to reach the top of the viewport.
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      next = sections.at(-1);
    }
    if (next === active || !next) return;
    active?.link.removeAttribute('aria-current');
    active = next;
    active.link.setAttribute('aria-current', 'location');
    if (!desktop.matches || !details.open) return;
    const box = details.getBoundingClientRect();
    const item = active.link.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      details.scrollTop += item.top - box.top - box.height / 3;
    }
  };
  const queue = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; sync(); });
  };
  // Collapse before the theme scrolls to the anchor, keeping the target in place.
  details.addEventListener('click', event => {
    if (desktop.matches || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = sections.find(section => section.link === event.target.closest('a'));
    if (!target) return;
    details.open = false;
    target.heading.tabIndex = -1;
    target.heading.focus({preventScroll:true});
  }, true);
  // PaperMod jumps on the link itself. Reflect instant jumps in the same event.
  details.addEventListener('click', event => {
    if (event.target.closest('a') && matchMedia('(prefers-reduced-motion: reduce)').matches) sync();
  });
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', queue);
  addEventListener('pageshow', queue);
  queue();
})();
