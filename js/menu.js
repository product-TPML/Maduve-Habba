// The menu: a small silk panel unrolls behind the section being read, and
// slides to whichever link is pointed at.
(function () {
  'use strict';

  const header = document.querySelector('.top');
  const nav = header.querySelector('.top__nav');
  const links = [...nav.querySelectorAll('a')];
  const silk = document.createElement('span');
  silk.className = 'top__silk';
  silk.setAttribute('aria-hidden', 'true');
  nav.prepend(silk);

  let current = null;   // section being read
  let preview = null;   // link being pointed at
  let lastLeft = 0;

  function place() {
    const link = preview && !preview.hidden ? preview : current;
    links.forEach((l) => l.classList.toggle('is-lit', l === link));
    if (!link) {
      silk.classList.remove('is-down');
      return;
    }
    const pad = innerWidth < 900 ? 8 : 18;
    // offsetLeft rounds to whole pixels, which leaves the panel off-centre.
    const box = link.getBoundingClientRect();
    const start = box.left - nav.getBoundingClientRect().left + nav.scrollLeft;
    const left = start - pad;
    const right = nav.clientWidth - start - box.width - pad;
    const down = silk.classList.contains('is-down');
    // While rolled up it moves unseen. Once down, its leading edge goes first,
    // so the silk stretches and then catches up.
    silk.classList.toggle('is-still', !down);
    if (left !== lastLeft) silk.classList.toggle('is-leftward', left < lastLeft);
    silk.style.left = `${left}px`;
    silk.style.right = `${right}px`;
    lastLeft = left;
    if (!down) {
      void silk.offsetWidth; // apply the position before it unrolls
      silk.classList.remove('is-still');
      silk.classList.add('is-down');
    }
  }

  function readSection() {
    const line = header.offsetHeight + innerHeight * 0.3;
    let found = null;
    for (const link of links) {
      const section = document.querySelector(link.getAttribute('href'));
      if (!link.hidden && section && !section.hidden && section.getBoundingClientRect().top <= line) found = link;
    }
    if (found === current) return;
    current = found;
    links.forEach((l) => {
      if (l === current) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
    // On narrow phones the menu can scroll sideways. Keep the current item in view.
    if (current && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    }
    place();
  }

  links.forEach((link) => {
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') { preview = link; place(); }
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) { preview = link; place(); }
    });
    link.addEventListener('blur', () => { if (preview === link) { preview = null; place(); } });
  });
  // Cleared on leaving the whole menu, so the silk does not flick back between links.
  nav.addEventListener('pointerleave', () => { preview = null; place(); });

  addEventListener('scroll', readSection, { passive: true });
  new ResizeObserver(place).observe(nav);
  if (document.fonts) document.fonts.ready.then(place); // link positions move when the font arrives
  readSection();
})();
