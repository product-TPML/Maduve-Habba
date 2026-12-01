// What each collection does once its stories are on the page:
// bangles that roll (bride), pleats that open (groom), a garland that strings
// itself (experience) and a jewellery box that opens (showcase).
// stories.js fires "mh:stories" on a section after its stories load.
(function () {
  'use strict';

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 900px)');
  const SVG = 'http://www.w3.org/2000/svg';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function svg(tag, attributes, parent) {
    const node = document.createElementNS(SVG, tag);
    for (const name in attributes) node.setAttribute(name, attributes[name]);
    if (parent) parent.append(node);
    return node;
  }

  /* ---------- ವಧು: bangles ---------- */

  // Returns the group that turns. The highlight stays still, as light does.
  function drawBangle(holder) {
    const art = svg('svg', { viewBox: '0 0 200 200', class: 'bangle__ring', 'aria-hidden': 'true' }, holder);
    const turn = svg('g', {}, art);
    const ring = (r, width, color, extra) =>
      svg('circle', { cx: 100, cy: 100, r, fill: 'none', stroke: color, 'stroke-width': width, ...extra }, turn);
    const beads = (r, size, count, color) => ring(r, size, color, {
      'stroke-linecap': 'round', pathLength: count, 'stroke-dasharray': '0 1'
    });

    ring(94.5, 8, '#0c6b41');           // green glass, the bride's colour
    beads(94.5, 7, 16, '#d99a1c');
    beads(94.5, 4.2, 16, '#fff0bf');    // stones
    ring(88.6, 4, '#8a5a0c');
    beads(88.6, 4, 108, '#f3c04a');     // gold beads
    ring(84, 5.4, '#b0142c');           // red glass
    beads(84, 1.8, 48, '#ffd873');
    ring(80.2, 2.6, '#dca22e');         // gold edge

    [[96.6, 1.6, 0.6], [85.6, 1.1, 0.5]].forEach(([r, width, opacity]) => {
      svg('circle', {
        cx: 100, cy: 100, r, fill: 'none', stroke: '#fff', 'stroke-width': width, opacity,
        'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '13 87',
        transform: 'rotate(205 100 100)'
      }, art);
    });
    return turn;
  }

  function arrowButton(label, path) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    const icon = svg('svg', { viewBox: '0 0 24 24', width: 26, height: 26, 'aria-hidden': 'true' }, button);
    svg('path', {
      d: path, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }, icon);
    return button;
  }

  function bangles(section, list) {
    const items = [...list.children].map((link) => {
      const holder = document.createElement('span');
      holder.className = 'bangle';
      const frame = link.querySelector('.story__image');
      frame.before(holder);
      holder.append(frame);
      const title = link.querySelector('.story__title');
      return { link, holder, title, turn: drawBangle(holder), width: 1, x: 0, v: 0, target: 0 };
    });

    const row = document.createElement('div');
    row.className = 'bangles';
    list.before(row);
    const back = arrowButton('ಹಿಂದಿನ ಲೇಖನ', 'M15 4 7 12l8 8');
    const next = arrowButton('ಮುಂದಿನ ಲೇಖನ', 'm9 4 8 8-8 8');
    back.className = 'roller roller--back';
    next.className = 'roller roller--next';
    row.append(back, list, next);

    let index = 0, goal = 0, animation = 0, touched = false;
    let frame = 0, last = 0, lastScroll = 0, direction = 1;
    const home = () => (wide.matches ? Math.min(1, items.length - 1) : 0);
    const leftFor = (i) => {
      const link = items[i].link;
      return link.offsetLeft + link.offsetWidth / 2 - list.clientWidth / 2;
    };

    // Scrolling only sets where each bangle should be. Each one then rolls there
    // on its own spring. x is its distance from the middle of the row.
    function readScroll() {
      const middle = list.scrollLeft + list.clientWidth / 2;
      if (list.scrollLeft !== lastScroll) direction = list.scrollLeft > lastScroll ? 1 : -1;
      lastScroll = list.scrollLeft;
      let nearest = Infinity;
      items.forEach((item, i) => {
        item.width = item.link.offsetWidth;
        item.target = item.link.offsetLeft + item.width / 2 - middle;
        if (Math.abs(item.target) < nearest) { nearest = Math.abs(item.target); index = i; }
      });
      items.forEach((item, i) => item.link.classList.toggle('is-near', i === index));
      back.disabled = index === 0;
      next.disabled = index === items.length - 1;
    }

    const scaleAt = (item) => 1 - Math.min(Math.abs(item.x) / item.width, 1.6) * 0.2;

    // By place in line: 0 leads, 1 is the middle bangle, 2 and 3 trail behind.
    const STIFFNESS = [230, 120, 58, 32];
    const SLACK = [0.1, 0.24, 0.42, 0.58]; // the most each may lag, in bangle widths

    function move(dt) {
      let moving = false;
      items.forEach((item, i) => {
        const place = clamp((i - index) * direction + 1, 0, 3);
        const k = STIFFNESS[place];
        item.v += ((item.target - item.x) * k - item.v * 1.6 * Math.sqrt(k)) * dt;
        item.x += item.v * dt;
        const slack = SLACK[place] * item.width;
        item.x = clamp(item.x, item.target - slack, item.target + slack);
        if (Math.abs(item.v) > 2 || Math.abs(item.target - item.x) > 0.3) moving = true;
      });
      // Bangles stand on one floor, so two of them touch at 2 * sqrt(r1 * r2).
      // The one behind is held back by the one in front.
      for (let n = 1; n < items.length; n++) {
        const front = items[direction > 0 ? n - 1 : items.length - n];
        const behind = items[direction > 0 ? n : items.length - n - 1];
        const touch = front.width * Math.sqrt(scaleAt(front) * scaleAt(behind));
        if ((behind.x - front.x) * direction < touch) {
          behind.x = front.x + touch * direction;
          behind.v = front.v;
        }
      }
      return moving;
    }

    // Each bangle turns by exactly the distance it travels, so it rolls and never slides.
    function paint() {
      for (const item of items) {
        const scale = scaleAt(item);
        const lag = item.x - item.target;
        item.holder.style.transform = `translateX(${lag.toFixed(2)}px) scale(${scale.toFixed(4)})`;
        item.title.style.transform = `translateX(${lag.toFixed(2)}px)`;
        const degrees = (item.x / ((item.width / 2) * scale)) * (180 / Math.PI);
        item.turn.setAttribute('transform', `rotate(${degrees.toFixed(2)} 100 100)`);
      }
    }

    function settle() {
      cancelAnimationFrame(frame);
      frame = 0;
      readScroll();
      items.forEach((item) => { item.x = item.target; item.v = 0; });
      paint();
    }

    function tick(now) {
      const dt = clamp((now - last) / 1000, 0, 0.034) / 4;
      last = now;
      readScroll();
      let moving = false;
      for (let step = 0; step < 4; step++) moving = move(dt);
      if (!moving && !animation) { settle(); return; }
      paint();
      frame = requestAnimationFrame(tick);
    }

    function wake() {
      if (calm.matches) { settle(); return; }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(animation);
      animation = 0;
      list.style.scrollSnapType = '';
    }

    function rollTo(i, duration = 750) {
      stop();
      goal = clamp(i, 0, items.length - 1);
      const to = leftFor(goal);
      if (calm.matches) { list.scrollLeft = to; return; }
      const from = list.scrollLeft;
      const start = performance.now();
      list.style.scrollSnapType = 'none';
      animation = requestAnimationFrame(function step(now) {
        const t = clamp((now - start) / duration, 0, 1);
        list.scrollLeft = from + (to - from) * (1 - (1 - t) ** 3);
        if (t < 1) animation = requestAnimationFrame(step);
        else stop();
      });
    }

    const userRoll = (i) => { touched = true; rollTo(i); };
    // While still rolling, count from where it is heading, so quick clicks add up.
    const heading = () => (animation && touched ? goal : index);
    back.addEventListener('click', () => userRoll(heading() - 1));
    next.addEventListener('click', () => userRoll(heading() + 1));
    list.addEventListener('scroll', wake, { passive: true });
    ['wheel', 'touchstart'].forEach((type) =>
      list.addEventListener(type, (e) => {
        if (type === 'wheel' && Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
        touched = true;
        stop();
      }, { passive: true }));
    items.forEach((item, i) => item.link.addEventListener('focus', () => {
      if (item.link.matches(':focus-visible')) userRoll(i);
    }));

    // Mouse drag. Touch already scrolls natively.
    let drag = null, suppressClick = false;
    list.addEventListener('dragstart', (e) => e.preventDefault());
    list.addEventListener('pointerdown', (e) => {
      suppressClick = false;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      touched = true;
      stop();
      drag = { x: e.clientX, left: list.scrollLeft, lastX: e.clientX, speed: 0, moved: false };
    });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        list.classList.add('is-dragging');
        list.style.scrollSnapType = 'none';
      }
      if (!drag.moved) return;
      drag.speed = drag.speed * 0.6 + (e.clientX - drag.lastX) * 0.4;
      drag.lastX = e.clientX;
      list.scrollLeft = drag.left - dx;
    });
    const release = () => {
      if (!drag) return;
      const { moved, speed } = drag;
      drag = null;
      if (!moved) return;
      suppressClick = true;
      list.classList.remove('is-dragging');
      const landing = list.scrollLeft - speed * 14;
      let best = 0;
      items.forEach((_, i) => {
        if (Math.abs(leftFor(i) - landing) < Math.abs(leftFor(best) - landing)) best = i;
      });
      rollTo(best);
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    list.addEventListener('click', (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      suppressClick = false;
    }, true);

    let width = 0;
    new ResizeObserver(() => {
      if (list.clientWidth === width) return;
      const first = width === 0;
      width = list.clientWidth;
      stop();
      list.scrollLeft = leftFor(first ? (calm.matches ? home() : Math.min(3, items.length - 1)) : index);
      settle();
    }).observe(list);

    // They roll in once, the first time the row is seen.
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      if (!touched) rollTo(home(), 1700);
    }, { threshold: 0.45 });
    seen.observe(list);
  }

  /* ---------- ವರ: pleats ---------- */

  // One pleat is open at a time. The last one chosen stays open.
  function pleats(section, list) {
    const links = [...list.children];
    const open = (target) => links.forEach((l) => l.classList.toggle('is-open', l === target));
    links.forEach((link) => {
      link.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(link); });
      link.addEventListener('focus', () => open(link));
    });
    open(links[0]);
  }

  /* ---------- ಮದುವೆ ಅನುಭೂತಿ: garland ---------- */

  // Rings of petals from the outside in, each ring a little lighter.
  function marigold(size, [dark, mid, light]) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const R = size / 2;
    g.translate(R, R);
    const rings = 6;
    for (let k = 0; k < rings; k++) {
      const radius = R * (0.8 - k * 0.145);
      const petals = Math.max(5, 17 - k * 2);
      const length = R * (0.2 - k * 0.012);
      for (let p = 0; p < petals; p++) {
        const a = ((p + (k % 2) / 2) / petals) * Math.PI * 2;
        g.save();
        g.rotate(a);
        g.translate(radius, 0);
        const fill = g.createLinearGradient(-length, 0, length, 0);
        fill.addColorStop(0, dark);
        fill.addColorStop(0.55, mid);
        fill.addColorStop(1, light);
        g.fillStyle = fill;
        g.beginPath();
        g.ellipse(0, 0, length, R * 0.17, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
    return c;
  }

  const ORANGE = ['#b83a05', '#f0730d', '#ffa033'];
  const YELLOW = ['#c77b00', '#f9b90f', '#ffdf5c'];

  function garland(section, list) {
    const layer = document.createElement('div');
    layer.className = 'garland';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.setProperty('--orange', `url(${marigold(96, ORANGE).toDataURL()})`);
    layer.style.setProperty('--yellow', `url(${marigold(96, YELLOW).toDataURL()})`);
    section.prepend(layer);

    const links = [...list.children];
    let flowers = [], centres = [], shown = 0, frame = 0, reach = 0;

    // The string runs behind each photo and stays in empty space between them,
    // so it never crosses a headline. It only ever moves down the page.
    function route() {
      const origin = section.getBoundingClientRect();
      const boxes = links.map((link) => {
        const b = link.querySelector('.story__image').getBoundingClientRect();
        return {
          left: b.left - origin.left, right: b.right - origin.left,
          top: b.top - origin.top, x: b.left - origin.left + b.width / 2,
          y: b.top - origin.top + b.height / 2
        };
      });
      centres = boxes.map((b) => b.y);
      const total = origin.width;
      let d = '';
      if (wide.matches) {
        // Photos alternate sides. The string tucks in behind each one, then
        // hangs in an S through the gutter to the next.
        const middle = total / 2;
        const inner = (b) => (b.x < middle ? b.right : b.left);
        const tuck = (b) => inner(b) + (b.x < middle ? -50 : 50);
        const slack = 44;
        const first = boxes[0];
        d = `M${middle} ${first.top + 12} C${middle} ${first.y} ${middle} ${first.y - slack} ${tuck(first)} ${first.y - slack}`;
        for (let i = 0; i < boxes.length; i++) {
          const a = boxes[i], b = boxes[i + 1];
          d += ` L${tuck(a)} ${a.y + slack}`;
          if (!b) break;
          const swing = (inner(b) - inner(a)) * 1.9;
          d += ` C${tuck(a) + swing} ${a.y + slack} ${tuck(b) - swing} ${b.y - slack} ${tuck(b)} ${b.y - slack}`;
        }
        // A free end hangs below the last photo, in the gutter.
        const end = boxes[boxes.length - 1];
        d += ` C${middle} ${end.y + slack} ${middle} ${end.y + slack + 40} ${middle} ${end.y + slack + 170}`;
      } else {
        // Photos leave a margin on alternate sides. Run down it past the headline.
        const margin = (b) => (b.x < total / 2 ? (b.right + total) / 2 : b.left / 2);
        d = `M${boxes[0].x} ${boxes[0].top + 10} Q${margin(boxes[0])} ${boxes[0].top + 10} ${margin(boxes[0])} ${boxes[0].y}`;
        for (let i = 1; i < boxes.length; i++) {
          const x = margin(boxes[i - 1]), b = boxes[i], to = margin(b);
          d += ` L${x} ${b.top + 8} C${x} ${b.y} ${to} ${b.top + 8} ${to} ${b.y}`;
        }
      }
      return svg('path', { d });
    }

    function build() {
      const path = route();
      const size = wide.matches ? 42 : 25;
      const gap = size * 0.7;
      const length = path.getTotalLength();
      const count = Math.floor(length / gap);
      layer.replaceChildren();
      flowers = [];
      for (let i = 0; i <= count; i++) {
        const point = path.getPointAtLength(i * gap);
        const flower = document.createElement('i');
        if (i % 6 > 3) flower.className = 'is-yellow';
        const s = i === count ? size * 1.9 : size;
        flower.style.cssText =
          `left:${(point.x - s / 2).toFixed(1)}px;top:${(point.y - s / 2).toFixed(1)}px;` +
          `width:${s}px;height:${s}px;rotate:${(i * 47) % 360}deg`;
        flowers.push({ node: flower, y: point.y });
      }
      layer.append(...flowers.map((f) => f.node));
      shown = 0;
      advance(true);
    }

    function bloom(upTo) {
      for (; shown < upTo; shown++) flowers[shown].node.classList.add('is-on');
      const y = shown ? flowers[shown - 1].y : -1;
      links.forEach((link, i) => { if (y >= centres[i] - 2) link.classList.add('is-strung'); });
    }

    function target() {
      let n = shown;
      while (n < flowers.length && flowers[n].y < reach) n++;
      return n;
    }

    function advance(instant) {
      // Once strung, flowers stay, so the reach never goes back up.
      const line = innerHeight * 0.8 - section.getBoundingClientRect().top;
      reach = calm.matches ? Infinity : Math.max(reach, line);
      if (instant) { bloom(target()); return; }
      if (frame) return;
      frame = requestAnimationFrame(function step() {
        const goal = target();
        if (shown >= goal) { frame = 0; return; }
        bloom(Math.min(goal, shown + Math.max(1, Math.ceil((goal - shown) / 16))));
        frame = requestAnimationFrame(step);
      });
    }

    let timer = 0, size = '';
    new ResizeObserver(() => {
      const now = `${list.clientWidth}x${list.clientHeight}`;
      if (now === size) return;
      size = now;
      clearTimeout(timer);
      timer = setTimeout(build, flowers.length ? 200 : 0);
    }).observe(list);
    addEventListener('scroll', () => { if (flowers.length) advance(false); }, { passive: true });
  }

  /* ---------- ಮದುವೆಯ ಶೋಕೇಸ್: jewellery box ---------- */

  function jewelBox(section) {
    const body = section.querySelector('.showcase__body');
    const box = section.querySelector('.box');
    if (calm.matches) return; // the box is open by default
    box.classList.add('is-closed');
    const open = () => {
      box.classList.remove('is-closed');
      seen.disconnect();
    };
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) open();
    }, { rootMargin: '0px 0px -50% 0px' });
    seen.observe(body);
    box.addEventListener('click', (e) => {
      if (!box.classList.contains('is-closed')) return;
      e.preventDefault(); // the first tap opens the box; it must not follow a hidden link
      open();
    }, true);
    box.addEventListener('focusin', open);
  }

  /* ---------- start ---------- */

  const effects = {
    bride: bangles,
    bridegroom: pleats,
    'the-wedding-experience': garland
  };
  document.querySelectorAll('[data-collection]').forEach((section) => {
    const effect = effects[section.dataset.collection];
    if (effect) {
      section.addEventListener('mh:stories', () => effect(section, section.querySelector('.stories')), { once: true });
    }
    if (section.dataset.collection === 'the-wedding-shopping') jewelBox(section);
  });
})();
