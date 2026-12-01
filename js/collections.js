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

  // Two bangles around each photo: green glass outside, red glass inside.
  // Each is its own layer, drawn once and then only turned. The shine is a
  // third layer that stays still, as light does.
  function drawBangles(holder) {
    const layer = (name) =>
      svg('svg', { viewBox: '0 0 200 200', class: `bangle__ring ${name}`, 'aria-hidden': 'true' }, holder);
    const ring = (parent, r, width, color, extra) =>
      svg('circle', { cx: 100, cy: 100, r, fill: 'none', stroke: color, 'stroke-width': width, ...extra }, parent);
    const beads = (parent, r, size, count, color) => ring(parent, r, size, color, {
      'stroke-linecap': 'round', pathLength: count, 'stroke-dasharray': '0 1'
    });

    const red = layer('bangle__red');
    ring(red, 82.7, 7.4, '#b0142c');
    ring(red, 86, 1, '#e0a733');
    ring(red, 79.5, 1.6, '#e0a733');
    beads(red, 82.7, 4.6, 12, '#f3c04a');
    beads(red, 82.7, 2.4, 12, '#7c0f31');
    // Gold dashes between the stones make the red bangle's own turning easy to see.
    ring(red, 82.7, 1.5, '#ffd873', {
      pathLength: 12, 'stroke-dasharray': '.36 .64', 'stroke-dashoffset': '-.32'
    });

    const green = layer('bangle__green');
    ring(green, 94.5, 8, '#0c6b41');
    beads(green, 94.5, 7, 16, '#d99a1c');
    beads(green, 94.5, 4.2, 16, '#fff0bf');
    ring(green, 89, 3.6, '#8a5a0c');
    beads(green, 89, 3.6, 108, '#f3c04a');

    const shine = layer('bangle__shine');
    ring(shine, 86.9, 0.9, 'rgba(44,16,37,.55)'); // the gap between the two bangles
    [[96.6, 1.6, 0.6], [84.6, 1.1, 0.5]].forEach(([r, width, opacity]) => {
      ring(shine, r, width, '#fff', {
        opacity, 'stroke-linecap': 'round', pathLength: 100,
        'stroke-dasharray': '13 87', transform: 'rotate(205 100 100)'
      });
    });
    return { green, red };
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

  // Size of a bangle x widths from the middle. Smooth everywhere, with no corners.
  const FAR = 0.34, BEND = 1.43;
  const sizeAt = (x) => 1 - FAR * (1 - 1 / (1 + BEND * x * x));

  // How far a bangle has turned (radians) after rolling x widths from the middle.
  // This is distance divided by radius, added up as its size changes, so it
  // rolls without slipping.
  function turnAt(x) {
    const flat = BEND * (1 - FAR);
    const root = Math.sqrt(flat);
    return 2 * ((BEND / flat) * x + ((1 - BEND / flat) * Math.atan(root * x)) / root);
  }

  // One number, `pos`, drives everything: which story is in the middle (2.5 is
  // halfway from the third to the fourth). Every transform comes from it in the
  // same frame. Native scrolling is not used, because the browser moves it out
  // of step with scripts, which made the bangles shake.
  function bangles(section, list) {
    const items = [...list.children].map((link) => {
      const holder = document.createElement('span');
      holder.className = 'bangle';
      const image = link.querySelector('.story__image');
      image.before(holder);
      holder.append(image);
      return { link, holder, ...drawBangles(holder), redTurn: 0, redSpeed: 0 };
    });
    const end = items.length - 1;

    const row = document.createElement('div');
    row.className = 'bangles';
    list.before(row);
    const back = arrowButton('ಹಿಂದಿನ ಲೇಖನ', 'M15 4 7 12l8 8');
    const next = arrowButton('ಮುಂದಿನ ಲೇಖನ', 'm9 4 8 8-8 8');
    back.className = 'roller roller--back';
    next.className = 'roller roller--next';
    row.append(back, list, next);
    list.classList.add('is-live');
    list.scrollLeft = 0;

    const PACE = 7.5;       // how briskly the row reaches its goal
    const ENTRANCE = 3;     // slower, for rolling in
    const RED_PULL = 16;    // how strongly the red bangle is drawn after the green one
    const RED_GRIP = 3;     // friction that brings the red bangle to rest

    const home = () => (wide.matches ? Math.min(1, end) : 0);
    let width = 1, pos = calm.matches ? home() : Math.min(3, end);
    let goal = pos, speed = 0, pace = PACE;
    let held = false, touched = false;
    let frame = 0, last = 0, near = -1, backOff = null, nextOff = null;

    function paint() {
      items.forEach((item, i) => {
        const x = i - pos;
        item.link.style.transform = `translate3d(${(-pos * width).toFixed(3)}px,0,0)`;
        item.holder.style.transform = `scale(${sizeAt(x).toFixed(5)})`;
        item.green.style.transform = `rotate(${turnAt(x).toFixed(5)}rad)`;
        item.red.style.transform = `rotate(${item.redTurn.toFixed(5)}rad)`;
      });
      // Only touch classes and buttons when something has changed.
      const middle = clamp(Math.round(pos), 0, end);
      if (middle !== near) {
        near = middle;
        items.forEach((item, i) => item.link.classList.toggle('is-near', i === near));
      }
      const target = Math.round(goal);
      if (backOff !== (target <= 0)) back.disabled = backOff = target <= 0;
      if (nextOff !== (target >= end)) next.disabled = nextOff = target >= end;
    }

    function rest() {
      cancelAnimationFrame(frame);
      frame = 0;
      pos = goal;
      speed = 0;
      items.forEach((item, i) => { item.redTurn = turnAt(i - pos); item.redSpeed = 0; });
      paint();
    }

    // The red bangle is loose inside the green one. It starts late, keeps going
    // after the green one stops, then swings back and settles.
    function turnRed(dt) {
      let moving = false;
      const steps = Math.max(1, Math.ceil(dt / 0.005));
      const h = dt / steps;
      items.forEach((item, i) => {
        const target = turnAt(i - pos);
        for (let n = 0; n < steps; n++) {
          item.redSpeed += ((target - item.redTurn) * RED_PULL - item.redSpeed * RED_GRIP) * h;
          item.redTurn += item.redSpeed * h;
        }
        if (Math.abs(item.redSpeed) > 0.004 || Math.abs(target - item.redTurn) > 0.002) moving = true;
      });
      return moving;
    }

    function tick(now) {
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      if (held) {
        pos = goal;
      } else if (dt > 0) {
        // An exact critically damped spring. It keeps its speed when the goal
        // changes, and gives the same motion at any frame rate.
        const gap = pos - goal;
        const pull = (speed + pace * gap) * dt;
        const fade = Math.exp(-pace * dt);
        speed = (speed - pace * pull) * fade;
        pos = goal + (gap + pull) * fade;
      }
      const redMoving = turnRed(dt);
      const rowMoving = held || Math.abs(pos - goal) * width > 0.05 || Math.abs(speed) * width > 1;
      if (!rowMoving && !redMoving) { rest(); return; }
      paint();
      frame = requestAnimationFrame(tick);
    }

    function wake() {
      if (calm.matches) { rest(); return; }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function rollTo(i, newPace = PACE) {
      goal = clamp(i, 0, end);
      pace = newPace;
      wake();
    }
    const userRoll = (i) => { touched = true; rollTo(i); };

    back.addEventListener('click', () => userRoll(Math.round(goal) - 1));
    next.addEventListener('click', () => userRoll(Math.round(goal) + 1));
    items.forEach((item, i) => item.link.addEventListener('focus', () => {
      if (item.link.matches(':focus-visible')) userRoll(i);
    }));

    // Dragging, by mouse or finger. Vertical swipes still scroll the page,
    // through touch-action in the CSS.
    let drag = null, suppressClick = false;
    const soften = (p) => (p < 0 ? p * 0.3 : p > end ? end + (p - end) * 0.3 : p);
    list.addEventListener('dragstart', (e) => e.preventDefault());
    list.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      suppressClick = false;
      touched = true;
      drag = { id: e.pointerId, x: e.clientX, from: 0, moved: false, trail: [] };
    });
    list.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x) < 6) return;
        drag.moved = true;
        drag.x = e.clientX; // start from here, so nothing jumps
        drag.from = pos;
        held = true;
        speed = 0;
        list.classList.add('is-dragging');
        list.setPointerCapture(e.pointerId);
      }
      goal = soften(drag.from - (e.clientX - drag.x) / width);
      drag.trail.push({ t: e.timeStamp, p: goal });
      while (drag.trail.length > 2 && e.timeStamp - drag.trail[0].t > 90) drag.trail.shift();
      wake();
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, trail } = drag;
      drag = null;
      if (!moved) return;
      suppressClick = true;
      held = false;
      list.classList.remove('is-dragging');
      // Carry the speed of the throw into the roll.
      const first = trail[0], final = trail[trail.length - 1];
      const time = (final.t - first.t) / 1000;
      const fresh = e.timeStamp - final.t < 80;
      speed = fresh && time > 0.01 ? clamp((final.p - first.p) / time, -9, 9) : 0;
      pos = goal;
      rollTo(Math.round(pos + speed * 0.22));
    };
    list.addEventListener('pointerup', release);
    list.addEventListener('pointercancel', release);
    list.addEventListener('click', (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      suppressClick = false;
    }, true);

    // Sideways trackpad or wheel movement.
    let wheelTimer = 0;
    list.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      touched = true;
      const pixels = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      rollTo(goal + pixels / width, 16);
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => rollTo(Math.round(goal)), 140);
    }, { passive: false });

    new ResizeObserver(() => {
      const now = items[0].link.getBoundingClientRect().width; // offsetWidth rounds, and the error adds up
      if (!now || now === width) return;
      const first = width === 1;
      width = now;
      if (first) rest();
      else paint();
    }).observe(list);

    // They roll in once, the first time the row is seen.
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      if (!touched) rollTo(home(), ENTRANCE);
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
