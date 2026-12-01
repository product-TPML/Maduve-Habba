// The antarapata: a silk cloth held between bride and groom until the muhurta.
// Verlet cloth, drawn with WebGL. It stops all work once it has fallen.
(function () {
  'use strict';

  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.hero__cloth');
  const rain = hero.querySelector('.hero__akshate');
  const action = hero.querySelector('.hero__action');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const AUTO_DROP_MS = 7000;   // nobody has to interact to see the couple
  const DRAG_TO_DROP = 120;    // px of pull before the cloth gives way
  const STEP = 1 / 60;
  const ITERATIONS = 7;
  const GRAVITY_HELD = 520;
  const GRAVITY_FALL = 2300;

  const VERT = `
    attribute vec3 aPos; attribute vec3 aNormal; attribute vec2 aUv;
    uniform vec2 uSize;
    varying vec3 vNormal; varying vec2 vUv;
    void main() {
      vNormal = aNormal; vUv = aUv;
      vec2 c = (aPos.xy / uSize) * 2.0 - 1.0;
      float w = 1.0 - aPos.z / 1600.0;
      gl_Position = vec4(c.x, -c.y, -aPos.z / 2000.0 * w, w);
    }`;

  const FRAG = `
    precision mediump float;
    varying vec3 vNormal; varying vec2 vUv;
    uniform sampler2D uColor; uniform sampler2D uZari;
    void main() {
      vec3 n = normalize(vNormal);
      bool back = n.z < 0.0;
      if (back) n = -n;
      vec3 silk = texture2D(uColor, vUv).rgb;
      // Mask: white is gold thread, green is the sponsor panel.
      vec2 mask = texture2D(uZari, vUv).rg;
      float zari = mask.r;
      float label = clamp(mask.g - mask.r, 0.0, 1.0);
      if (back) { silk = mix(silk, vec3(0.80, 0.50, 0.05), 0.55); zari *= 0.4; }

      vec3 l = normalize(vec3(-0.55, -0.35, 0.76));
      vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
      float diff = max(dot(n, l), 0.0);
      float edge = 1.0 - n.z;

      // Shot silk: the kumkum weft shows where the cloth turns away.
      vec3 base = mix(silk, vec3(0.74, 0.13, 0.10), smoothstep(0.04, 0.55, edge) * 0.55 * (1.0 - 0.9 * label));
      // Shadows lean orange. Plain darkening turns yellow silk olive.
      vec3 shade = mix(vec3(0.70, 0.42, 0.30), vec3(1.05), smoothstep(0.30, 0.92, diff));
      // Folds stay soft and neutral on the panel, so the logo keeps its colours.
      vec3 lit = base * mix(shade, vec3(mix(0.84, 1.0, smoothstep(0.30, 0.92, diff))), label);
      float sheen = pow(max(dot(n, h), 0.0), 26.0);
      float glint = pow(max(dot(n, h), 0.0), 90.0);
      lit += vec3(1.0, 0.62, 0.30) * sheen * 0.10 * (1.0 - label);
      lit += vec3(1.0, 0.84, 0.50) * zari * (sheen * 0.12 + glint * 0.26);
      gl_FragColor = vec4(lit, 1.0);
    }`;

  let run = null; // the cloth currently on screen

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function remember() {
    try { sessionStorage.setItem('mh-unveiled', '1'); } catch (e) { /* private mode */ }
  }

  /* ---------- the weave ---------- */

  function tinted(img, color) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // Draws the cloth twice: once in colour, once as a mask of the gold thread.
  function weave(w, h, art, mask) {
    const scale = Math.min(Math.min(devicePixelRatio || 1, 2), 2048 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);

    const gold = mask ? '#fff' : '#f6cd68';
    const red = mask ? '#000' : '#a81029';
    g.fillStyle = mask ? '#000' : '#f2ab0c';
    g.fillRect(0, 0, w, h);

    const unit = clamp(w / 46, 15, 30);
    const border = unit * 3.2;
    const borderTop = h - border;

    // Small woven buttas, leaving the middle clear for the emblem.
    // Sizes are fractions of the artwork width, so it all shrinks together to fit.
    const emblemRatio = 0.78 * (art.emblem.height / art.emblem.width);
    const wordRatio = art.word.height / art.word.width;
    const panelWidth = 0.66;
    const panelPad = 0.035;
    const panelRatio = art.sponsor
      ? (panelWidth - panelPad * 2) * (art.sponsor.height / art.sponsor.width) + panelPad * 2
      : 0;
    const gaps = art.sponsor ? unit * 1.9 : unit;
    const room = (borderTop - unit * 1.35) * 0.9 - gaps;
    const artW = Math.min(w * 0.7, h * 0.74, 600, room / (emblemRatio + wordRatio + panelRatio));
    const emblemH = artW * emblemRatio;
    const wordH = artW * wordRatio;
    const artH = emblemH + wordH + artW * panelRatio + gaps;
    const artY = (borderTop - unit * 1.35 - artH) * 0.5;
    const stepX = unit * 3.4;
    const stepY = unit * 2.7;
    g.fillStyle = gold;
    for (let row = 0; row * stepY < borderTop - unit * 2.4; row++) {
      for (let x = (row % 2 ? stepX / 2 : 0); x < w + stepX; x += stepX) {
        const y = unit + row * stepY;
        const inX = Math.abs(x - w / 2) < artW / 2 + unit;
        const inY = y > artY - unit && y < artY + artH + unit;
        if (inX && inY) continue;
        // An eight-petalled flower.
        for (let p = 0; p < 8; p++) {
          const a = (p * Math.PI) / 4;
          g.beginPath();
          g.ellipse(x + Math.cos(a) * unit * .31, y + Math.sin(a) * unit * .31,
            unit * .17, unit * .085, a, 0, Math.PI * 2);
          g.fill();
        }
        g.beginPath();
        g.arc(x, y, unit * .09, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Border with temple points.
    g.fillStyle = red;
    g.fillRect(0, borderTop, w, border);
    const points = Math.round(w / unit);
    const pw = w / points;
    for (let i = 0; i < points; i++) {
      g.beginPath();
      g.moveTo(i * pw, borderTop + 1);
      g.lineTo((i + .5) * pw, borderTop - unit * 1.35);
      g.lineTo((i + 1) * pw, borderTop + 1);
      g.fill();
    }
    g.fillStyle = gold;
    g.fillRect(0, borderTop + unit * .3, w, unit * .16);
    g.fillRect(0, borderTop + unit * .62, w, unit * .62);
    g.fillRect(0, h - unit * .95, w, unit * .95);
    for (let i = 0; i < points; i++) {
      const x = (i + .5) * pw;
      const y = borderTop + unit * 1.74;
      g.beginPath();
      g.moveTo(x, y - unit * .34);
      g.lineTo(x + unit * .3, y);
      g.lineTo(x, y + unit * .34);
      g.lineTo(x - unit * .3, y);
      g.fill();
    }

    if (art.sponsor) {
      // A cream silk panel with a gold edge. It keeps the sponsor's colours true.
      const pw2 = artW * panelWidth;
      const ph = artW * panelRatio;
      const px = (w - pw2) / 2;
      const py = artY + emblemH + wordH + gaps;
      const edge = Math.max(2, unit * 0.14);
      g.fillStyle = gold;
      g.fillRect(px - edge * 3, py - edge * 3, pw2 + edge * 6, ph + edge * 6);
      g.fillStyle = red;
      g.fillRect(px - edge * 2, py - edge * 2, pw2 + edge * 4, ph + edge * 4);
      g.fillStyle = gold;
      g.fillRect(px - edge, py - edge, pw2 + edge * 2, ph + edge * 2);
      g.fillStyle = mask ? '#0f0' : '#fff6e0'; // green marks the panel for the shader
      g.fillRect(px, py, pw2, ph);
      if (!mask) {
        const pad = artW * panelPad;
        g.drawImage(art.sponsor, px + pad, py + pad, pw2 - pad * 2, ph - pad * 2);
      }
    }

    if (!mask) {
      g.drawImage(tinted(art.emblem, '#7d1650'), (w - artW * .78) / 2, artY, artW * .78, emblemH);
      g.drawImage(art.word, (w - artW) / 2, artY + emblemH + unit, artW, wordH);
    }
    return c;
  }

  /* ---------- the cloth ---------- */

  function buildCloth(W, H) {
    const small = W < 700;
    const cols = small ? 40 : 72;
    const rows = small ? 34 : 36;
    const n = (cols + 1) * (rows + 1);
    const pos = new Float32Array(n * 3);
    const prev = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const held = new Uint8Array(n);
    const clothW = W * 1.1;
    const clothH = H * 0.88 + 12;
    const folds = small ? 4.5 : 8;
    const depth = small ? 9 : 15;

    for (let r = 0, i = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++, i++) {
        const u = c / cols;
        const v = r / rows;
        pos[i * 3] = (W - clothW) / 2 + u * clothW;
        pos[i * 3 + 1] = -12 + v * clothH;
        pos[i * 3 + 2] = Math.sin(u * folds * Math.PI * 2 + Math.sin(u * 9) * .8) * depth * (.75 + .25 * v);
        uv[i * 2] = u;
        uv[i * 2 + 1] = v;
        held[i] = r === 0 ? 1 : 0;
      }
    }
    prev.set(pos);

    // Rest lengths come from the folded shape, so the folds hold.
    const a = [], b = [], rest = [];
    const tie = (i, j) => {
      a.push(i); b.push(j);
      rest.push(Math.hypot(
        pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]));
    };
    const at = (r, c) => r * (cols + 1) + c;
    const index = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        if (r > 0) tie(at(r - 1, c), at(r, c));
        if (c > 0) tie(at(r, c - 1), at(r, c));
        if (r > 0 && c > 0) {
          tie(at(r - 1, c - 1), at(r, c));
          tie(at(r - 1, c), at(r, c - 1));
          index.push(at(r - 1, c - 1), at(r, c - 1), at(r - 1, c), at(r - 1, c), at(r, c - 1), at(r, c));
        }
      }
    }
    return {
      cols, rows, n, pos, prev, uv, held, clothW, clothH,
      a: Uint16Array.from(a), b: Uint16Array.from(b), rest: Float32Array.from(rest),
      index: Uint16Array.from(index), normal: new Float32Array(n * 3)
    };
  }

  function simulate(cloth, t, falling, grab) {
    const { pos, prev, held, n, a, b, rest } = cloth;
    const gravity = (falling ? GRAVITY_FALL : GRAVITY_HELD) * STEP * STEP;
    const drag = falling ? .992 : .975;
    const wind = (falling ? 150 : 95) * STEP * STEP;

    for (let i = 0; i < n; i++) {
      if (held[i]) continue;
      const k = i * 3;
      const x = pos[k], y = pos[k + 1], z = pos[k + 2];
      const gust = Math.sin(x * .006 + t * 1.5) + Math.sin(y * .009 - t * 1.1 + x * .003);
      pos[k] = x + (x - prev[k]) * drag;
      pos[k + 1] = y + (y - prev[k + 1]) * drag + gravity;
      pos[k + 2] = z + (z - prev[k + 2]) * drag + gust * wind;
      prev[k] = x; prev[k + 1] = y; prev[k + 2] = z;
    }

    for (let it = 0; it < ITERATIONS; it++) {
      for (let c = 0; c < rest.length; c++) {
        const i = a[c] * 3, j = b[c] * 3;
        const wi = held[a[c]] ? 0 : 1, wj = held[b[c]] ? 0 : 1;
        if (wi + wj === 0) continue;
        const dx = pos[j] - pos[i], dy = pos[j + 1] - pos[i + 1], dz = pos[j + 2] - pos[i + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
        const f = (d - rest[c]) / d / (wi + wj);
        pos[i] += dx * f * wi; pos[i + 1] += dy * f * wi; pos[i + 2] += dz * f * wi;
        pos[j] -= dx * f * wj; pos[j + 1] -= dy * f * wj; pos[j + 2] -= dz * f * wj;
      }
      if (grab) {
        for (const g of grab.nodes) {
          const k = g.i * 3;
          pos[k] += (g.x + grab.dx - pos[k]) * g.w;
          pos[k + 1] += (g.y + grab.dy - pos[k + 1]) * g.w;
        }
      }
    }
  }

  function computeNormals({ cols, rows, pos, normal }) {
    const stride = cols + 1;
    for (let r = 0, i = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++, i++) {
        const l = (c > 0 ? i - 1 : i) * 3, rt = (c < cols ? i + 1 : i) * 3;
        const u = (r > 0 ? i - stride : i) * 3, d = (r < rows ? i + stride : i) * 3;
        const ax = pos[rt] - pos[l], ay = pos[rt + 1] - pos[l + 1], az = pos[rt + 2] - pos[l + 2];
        const bx = pos[d] - pos[u], by = pos[d + 1] - pos[u + 1], bz = pos[d + 2] - pos[u + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const len = Math.hypot(nx, ny, nz) || 1;
        normal[i * 3] = nx / len; normal[i * 3 + 1] = ny / len; normal[i * 3 + 2] = nz / len;
      }
    }
  }

  function createRenderer(gl, cloth, art, W, H) {
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    const attribute = (name, size, data, usage) => {
      const buffer = gl.createBuffer();
      const loc = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buffer;
    };
    const posBuffer = attribute('aPos', 3, cloth.pos, gl.DYNAMIC_DRAW);
    const normalBuffer = attribute('aNormal', 3, cloth.normal, gl.DYNAMIC_DRAW);
    attribute('aUv', 2, cloth.uv, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cloth.index, gl.STATIC_DRAW);

    ['uColor', 'uZari'].forEach((name, slot) => {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE,
        weave(cloth.clothW, cloth.clothH, art, slot === 1));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, name), slot);
    });
    gl.uniform2f(gl.getUniformLocation(program, 'uSize'), W, H);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    return function draw() {
      computeNormals(cloth);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloth.pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloth.normal);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, cloth.index.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  /* ---------- akshate: the rice thrown as the cloth comes down ---------- */

  function throwAkshate() {
    const W = hero.clientWidth, H = hero.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const g = rain.getContext('2d');
    rain.width = W * dpr;
    rain.height = H * dpr;
    hero.classList.add('has-akshate');

    const colors = ['#ffd24a', '#ffe9a3', '#fff6dc', '#f2ae12', '#d3263f'];
    const count = W < 700 ? 130 : 280;
    const speed = clamp(H / 760, .7, 1.3);
    const grains = Array.from({ length: count }, (_, i) => {
      const left = i % 2 === 0;
      return {
        x: left ? -10 : W + 10,
        y: H * (.45 + Math.random() * .4),
        vx: (left ? 1 : -1) * (.12 + Math.random() * .75) * W,
        vy: -(500 + Math.random() * 720) * speed,
        wait: Math.random() * .7,
        turn: Math.random() * 6.3,
        spin: (Math.random() - .5) * 14,
        size: 3 + Math.random() * 3.2,
        color: colors[(Math.random() * colors.length) | 0]
      };
    });

    let last = performance.now();
    (function frame(now) {
      const dt = clamp((now - last) / 1000, 0, .05);
      last = now;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      let alive = false;
      for (const p of grains) {
        if (p.wait > 0) { p.wait -= dt; alive = true; continue; }
        p.vy += 980 * dt;
        p.vx *= 1 - .7 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        if (p.y > H + 20) continue;
        alive = true;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.turn);
        g.fillStyle = p.color;
        g.beginPath();
        g.ellipse(0, 0, p.size, p.size * .36, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      if (alive) requestAnimationFrame(frame);
      else hero.classList.remove('has-akshate');
    })(last);
  }

  /* ---------- putting it together ---------- */

  function showReplay() {
    if (calm.matches) { action.hidden = true; return; }
    action.textContent = 'ಅಂತರಪಟ ಮತ್ತೆ ನೋಡಿ';
    action.classList.add('is-replay');
    action.hidden = false;
  }

  function unveilWithoutCloth() {
    clearTimeout(window.__mhVeilGuard);
    root.classList.remove('is-veiled');
  }

  function finish() {
    if (!run) return;
    const ended = run;
    run = null;
    cancelAnimationFrame(ended.frame);
    clearTimeout(ended.auto);
    ended.controller.abort();
    hero.classList.remove('has-cloth', 'is-falling');
    showReplay();
  }

  function drop(originX) {
    if (!run || run.falling) return;
    const { cloth } = run;
    run.falling = true;
    hero.classList.add('is-falling');
    run.grab = null;
    run.fallStart = run.time;
    run.origin = originX === undefined ? hero.clientWidth / 2 : originX;
    clearTimeout(run.auto);
    action.hidden = true;
    remember();
    // A small outward push, so the cloth billows as it is let go.
    for (let i = 0; i < cloth.n; i++) {
      cloth.prev[i * 3 + 2] -= 3.5 * Math.sin((i % (cloth.cols + 1)) / cloth.cols * Math.PI);
    }
    throwAkshate();
  }

  // The hands let go from the origin outwards.
  function releaseEdge() {
    const { cloth } = run;
    const reach = ((run.time - run.fallStart) / .45) * hero.clientWidth;
    for (let c = 0; c <= cloth.cols; c++) {
      if (cloth.held[c] && Math.abs(cloth.pos[c * 3] - run.origin) <= reach) cloth.held[c] = 0;
    }
  }

  function hasLanded() {
    if (run.time - run.fallStart > 3.5) return true;
    const limit = hero.clientHeight + 40;
    const { pos, n } = run.cloth;
    for (let i = 0; i < n; i++) if (pos[i * 3 + 1] < limit) return false;
    return true;
  }

  function tick(now) {
    if (!run) return;
    run.frame = requestAnimationFrame(tick);
    run.pending += clamp((now - run.last) / 1000, 0, .05);
    run.last = now;
    while (run.pending >= STEP) {
      run.pending -= STEP;
      run.time += STEP;
      if (run.falling) releaseEdge();
      simulate(run.cloth, run.time, run.falling, run.grab);
    }
    run.draw();
    if (run.falling && hasLanded()) finish();
  }

  function listen(signal) {
    const point = (e) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const on = (target, type, fn, options) => target.addEventListener(type, fn, { signal, ...options });
    let start = null;

    on(canvas, 'pointerdown', (e) => {
      if (!run || run.falling || e.button !== 0) return;
      start = point(e);
      // On touch, a vertical swipe must scroll the page, so only a tap acts.
      if (e.pointerType === 'touch') return;
      canvas.setPointerCapture(e.pointerId);
      clearTimeout(run.auto);
      const { pos, held, n } = run.cloth;
      const radius = 130;
      const nodes = [];
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(pos[i * 3] - start.x, pos[i * 3 + 1] - start.y);
        if (!held[i] && d < radius) {
          nodes.push({ i, x: pos[i * 3], y: pos[i * 3 + 1], w: (1 - d / radius) ** 2 * .9 });
        }
      }
      run.grab = { nodes, dx: 0, dy: 0 };
    });

    on(canvas, 'pointermove', (e) => {
      if (!run || run.falling) return;
      const p = point(e);
      if (run.grab && start) {
        run.grab.dx = p.x - start.x;
        run.grab.dy = p.y - start.y;
        if (Math.hypot(run.grab.dx, run.grab.dy) > DRAG_TO_DROP) drop(p.x);
        return;
      }
      if (e.pointerType !== 'mouse') return;
      // The cloth gives a little where the cursor passes.
      const push = clamp(Math.hypot(e.movementX, e.movementY) * .05, 0, 1.4);
      const { pos, prev, held, n } = run.cloth;
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(pos[i * 3] - p.x, pos[i * 3 + 1] - p.y);
        if (!held[i] && d < 150) prev[i * 3 + 2] += push * (1 - d / 150);
      }
    });

    on(canvas, 'pointerup', (e) => {
      if (!start) return;
      const p = point(e);
      start = null;
      drop(p.x);
    });
    on(canvas, 'pointercancel', () => { start = null; if (run) run.grab = null; });

    on(window, 'scroll', () => { if (window.scrollY > 50) drop(); }, { passive: true });
    on(hero, 'focusin', (e) => { if (e.target !== action && e.target.matches(':focus-visible')) drop(); });
    on(canvas, 'webglcontextlost', finish);
    let width = window.innerWidth;
    on(window, 'resize', () => {
      // Phone address bars change the height while scrolling; only react to width.
      if (window.innerWidth !== width) { width = window.innerWidth; remember(); finish(); }
    });
  }

  async function hang() {
    if (run) return;
    const { sponsor: deal } = window.MH_CONFIG || {};
    const [emblem, word, sponsor] = await Promise.all([
      loadImage('assets/emblem.webp'),
      loadImage('assets/wordmark.webp'),
      // A missing sponsor image must not stop the curtain.
      deal && deal.curtain ? loadImage(deal.curtain.src).catch(() => null) : null
    ]);
    if (run) return;
    const W = hero.clientWidth, H = hero.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl || gl.isContextLost()) throw new Error('WebGL is not available');
    gl.viewport(0, 0, canvas.width, canvas.height);

    const cloth = buildCloth(W, H);
    const draw = createRenderer(gl, cloth, { emblem, word, sponsor }, W, H);
    for (let i = 0; i < 90; i++) simulate(cloth, i * STEP, false, null); // settle first

    const controller = new AbortController();
    run = {
      cloth, draw, controller, falling: false, grab: null,
      time: 90 * STEP, pending: 0, last: performance.now(),
      auto: setTimeout(() => drop(), AUTO_DROP_MS)
    };
    draw();
    hero.classList.add('has-cloth');
    unveilWithoutCloth(); // the real cloth now covers the couple
    action.textContent = 'ಅಂತರಪಟ ಸರಿಸಿ';
    action.classList.remove('is-replay');
    action.hidden = false;
    listen(controller.signal);
    run.frame = requestAnimationFrame(tick);
  }

  function fallback(error) {
    console.warn('Maduve Habba: showing the couple without the cloth', error);
    hero.classList.remove('has-cloth');
    unveilWithoutCloth();
    action.hidden = true;
  }

  action.addEventListener('click', () => {
    if (run) drop();
    else hang().catch(fallback);
  });

  if (root.classList.contains('is-veiled')) hang().catch(fallback);
  else if (window.WebGLRenderingContext) showReplay();
})();
