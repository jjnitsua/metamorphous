// Particle creature that metamorphoses: caterpillar -> chrysalis -> butterfly.
// Normal mode: click to advance (can be locked until a quiz is answered).
// Grand mode: a bigger, more colourful butterfly, used for completing a series.

type RGB = [number, number, number];

export interface StageOptions {
  canvas: HTMLCanvasElement;
  hint?: HTMLElement | null;
  grand?: boolean;
  locked?: boolean;
  hints?: Partial<Record<'caterpillar' | 'locked' | 'chrysalis' | 'butterfly' | 'grand' | 'done', string>>;
  /** Called each time the creature becomes a butterfly (normal mode). */
  onButterfly?: () => void;
}

interface Palette {
  edge: RGB; a: RGB; b: RGB; spot: RGB;
  cbody: RGB; cbody2: RGB; chead: RGB;
  chry: RGB; stripe: RGB; line: RGB;
  gold: RGB; terra: RGB;
}

// Site palette: cream #FFF8E8, tan #F7EED3, sage #AAB396, brown #674636, dark #251913
const PAL: { light: Palette; dark: Palette } = {
  light: {
    edge: [37, 25, 19], a: [103, 70, 54], b: [170, 179, 150], spot: [247, 238, 211],
    cbody: [170, 179, 150], cbody2: [132, 143, 112], chead: [103, 70, 54],
    chry: [103, 70, 54], stripe: [170, 179, 150], line: [103, 70, 54],
    gold: [201, 162, 74], terra: [184, 104, 76],
  },
  dark: {
    edge: [255, 248, 232], a: [170, 179, 150], b: [247, 238, 211], spot: [103, 70, 54],
    cbody: [170, 179, 150], cbody2: [215, 220, 200], chead: [255, 248, 232],
    chry: [247, 238, 211], stripe: [170, 179, 150], line: [170, 179, 150],
    gold: [230, 196, 110], terra: [222, 140, 108],
  },
};

const DEFAULT_HINTS = {
  caterpillar: 'Click the caterpillar',
  locked: 'Answer the questions above to wake the caterpillar',
  chrysalis: 'Something is happening…',
  butterfly: 'Butterfly collected! Move around, it will follow you',
  grand: 'Move around, it will follow you. Click to scatter it',
  done: 'Butterfly collected!',
};

export function createButterflyStage(o: StageOptions) {
  const canvas = o.canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setLocked() {} };

  const grand = !!o.grand;
  const H_ = { ...DEFAULT_HINTS, ...o.hints };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => document.documentElement.classList.contains('dark');

  // ---- Particles ---------------------------------------------------------
  // role: 0 body, 1 upper wing, 2 lower wing, 3 antenna
  const N = Math.round((window.innerWidth < 640 ? 2400 : 3800) * (grand ? 1.4 : 1));
  const U = new Float32Array(N), V = new Float32Array(N), RAD = new Float32Array(N);
  const T = new Float32Array(N), K = new Float32Array(N);
  const seg = new Uint8Array(N), role = new Uint8Array(N), side = new Int8Array(N);
  const px = new Float32Array(N), py = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N);
  const cr = new Float32Array(N), cg = new Float32Array(N), cb = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    const r = Math.random();
    role[i] = r < 0.10 ? 0 : r < 0.64 ? 1 : r < 0.94 ? 2 : 3;
    side[i] = Math.random() < 0.5 ? -1 : 1;
    const rad = Math.sqrt(Math.random()), ang = Math.random() * Math.PI * 2;
    U[i] = rad * Math.cos(ang); V[i] = rad * Math.sin(ang); RAD[i] = rad;
    T[i] = Math.random();
    seg[i] = Math.floor(Math.random() * 8);
    K[i] = 0.7 + Math.random() * 0.45;
  }

  // ---- Scene state -------------------------------------------------------
  let W = 0, H = 0, dpr = 1, Us = 1, dot = 2;
  let stage = grand ? 2 : 0; // 0 caterpillar, 1 chrysalis, 2 butterfly
  let stageT = 0, time = 0;
  let locked = !!o.locked;
  const cat = { hx: 0, dir: 1, phase: 0 };
  const segX = new Float32Array(8), segY = new Float32Array(8), segR = new Float32Array(8);
  const bf = { x: 0, y: 0, fl: 0, vel: 0 };
  let groundA = 0.5, twigA = 0;
  const pointer = { x: 0, y: 0, t: -99, left: true };
  const follows = () => !pointer.left && time - pointer.t < 4;

  function refreshHint() {
    if (!o.hint) return;
    let t: string;
    if (grand) t = H_.grand;
    else if (reduceMotion) t = locked ? H_.locked : H_.done;
    else if (locked && stage === 0) t = H_.locked;
    else t = [H_.caterpillar, H_.chrysalis, H_.butterfly][stage];
    o.hint.textContent = t;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = rect.width, nh = rect.height;
    canvas.width = Math.round(nw * dpr);
    canvas.height = Math.round(nh * dpr);
    if (W) {
      const sx = nw / W, sy = nh / H;
      for (let i = 0; i < N; i++) { px[i] *= sx; py[i] *= sy; }
      cat.hx *= sx; bf.x *= sx; bf.y *= sy;
    }
    W = nw; H = nh;
    Us = Math.min(H, W * 0.55);
    dot = Math.max(1.5, Us * 0.0076 * Math.sqrt(3800 / N));
  }

  function burst(power: number) {
    for (let i = 0; i < N; i++) {
      vx[i] += (Math.random() - 0.5) * power;
      vy[i] += (Math.random() - 0.5) * power;
    }
  }

  function setStage(s: number) {
    stage = s; stageT = 0;
    refreshHint();
    burst(s === 2 ? 6 : 4);
    if (s === 2) { bf.x = W / 2; bf.y = H * 0.45; bf.fl = Math.PI * 0.9; bf.vel = 0; }
    if (s === 0) { cat.hx = W * (0.35 + Math.random() * 0.3); cat.dir = Math.random() < 0.5 ? -1 : 1; cat.phase = 0; }
    if (s === 2 && !grand) o.onButterfly?.();
  }

  // ---- Targets -----------------------------------------------------------
  function updateTargets(f: number) {
    if (stage === 0) {
      const r = Us * 0.055, sp = r * 1.35, unit = Us / 260;
      cat.phase += 0.075 * f;
      let move = (0.35 + 1.2 * Math.max(0, Math.sin(cat.phase))) * 1.6;
      if (follows()) {
        const diff = pointer.x - (cat.hx - cat.dir * 4 * sp);
        if (Math.abs(diff) > sp * 3) cat.dir = diff > 0 ? 1 : -1; else move *= 0.1;
      }
      cat.hx += cat.dir * move * unit * f;
      const lo = W * 0.06 + 8 * sp, hi = W * 0.94;
      if (cat.hx > hi) { cat.hx = hi; if (!follows()) cat.dir = -1; }
      if (cat.hx < lo) { cat.hx = lo; if (!follows()) cat.dir = 1; }

      let x = cat.hx;
      for (let s = 0; s < 8; s++) {
        const rs = r * (s === 0 ? 1.15 : 1 - 0.03 * s);
        if (s > 0) x -= cat.dir * sp * (1 + 0.2 * Math.sin(cat.phase - s * 0.6));
        segX[s] = x; segR[s] = rs;
        segY[s] = H * 0.8 - rs - Math.max(0, Math.sin(cat.phase - s * 0.6 - 0.8)) * r * 0.7;
      }
      const r0 = segR[0];
      const ax = segX[0] + cat.dir * r0 * 0.55, ay = segY[0] - r0 * 0.55;
      for (let i = 0; i < N; i++) {
        if (role[i] === 3) {
          const t = T[i];
          const wig = Math.sin(time * 4 + t * 3 + side[i]) * r * 0.12 * t;
          tx[i] = ax + cat.dir * r * (0.25 + t) + side[i] * r * 0.3 * t + wig;
          ty[i] = ay - r * (0.9 * t + 0.4 * t * t);
        } else {
          const s = seg[i];
          tx[i] = segX[s] + U[i] * segR[s];
          ty[i] = segY[s] + V[i] * segR[s];
        }
      }
    } else if (stage === 1) {
      const cx = W / 2, top = H * 0.15, Lc = H * 0.6, wc = Us * 0.1;
      const ang = 0.07 * Math.sin(time * 1.4);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const pulse = 1 + 0.04 * Math.sin(time * 3.2);
      const shake = Math.max(0, (stageT - 2500) / 1300);
      for (let i = 0; i < N; i++) {
        const lx = U[i] * wc * pulse * (1 - 0.22 * V[i]);
        const ly = (V[i] + 1) * 0.5 * Lc;
        tx[i] = cx + lx * ca - ly * sa + (Math.random() - 0.5) * 6 * shake;
        ty[i] = top + lx * sa + ly * ca + (Math.random() - 0.5) * 6 * shake;
      }
    } else {
      const S = Us * (grand ? 0.5 : 0.42);
      let gx: number, gy: number;
      if (follows()) { gx = pointer.x; gy = pointer.y; }
      else { gx = W / 2 + Math.sin(time * 0.6) * W * 0.25; gy = H * 0.5 + Math.sin(time * 0.9 + 1) * H * 0.12; }
      gx = Math.min(Math.max(gx, S * 1.15), W - S * 1.15);
      gy = Math.min(Math.max(gy, S * 0.8), H - S * (grand ? 1.0 : 0.7));
      const dx = (gx - bf.x) * 0.04 * f;
      bf.x += dx; bf.y += (gy - bf.y) * 0.04 * f;
      bf.vel += (dx / f - bf.vel) * 0.1;
      bf.fl += ((grand ? 0.11 : 0.17) + Math.min(0.2, Math.abs(bf.vel) * 0.05)) * f;
      const fsx = 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(bf.fl));
      const bob = Math.sin(bf.fl) * S * 0.04;
      const tilt = Math.max(-0.35, Math.min(0.35, bf.vel * 0.03));
      const ct = Math.cos(tilt), st = Math.sin(tilt);

      for (let i = 0; i < N; i++) {
        const s = side[i];
        let x: number, y: number;
        const rl = role[i];
        if (rl === 1) {
          const th = -s * 0.45, c = Math.cos(th), sn = Math.sin(th);
          const lx = U[i] * 0.6 * S, ly = V[i] * 0.42 * S;
          x = (s * 0.5 * S + lx * c - ly * sn) * fsx;
          y = -0.3 * S + lx * sn + ly * c;
        } else if (rl === 2) {
          const th = s * 0.5, c = Math.cos(th), sn = Math.sin(th);
          let lx = U[i] * 0.38 * S, ly = V[i] * 0.34 * S;
          if (grand && V[i] > 0.55) { // swallowtail: pull the lower tip into a tail
            const k = V[i] - 0.55;
            lx *= 1 - k * 1.1;
            ly *= 1 + k * 2.2;
          }
          x = (s * 0.36 * S + lx * c - ly * sn) * fsx;
          y = 0.28 * S + lx * sn + ly * c;
        } else if (rl === 0) {
          x = U[i] * 0.06 * S; y = V[i] * 0.45 * S;
        } else {
          const t = T[i];
          x = s * (0.06 + 0.3 * t) * S; y = -0.45 * S - 0.38 * S * t;
        }
        tx[i] = bf.x + x * ct - y * st;
        ty[i] = bf.y + bob + x * st + y * ct;
      }
    }
  }

  // ---- Colors ------------------------------------------------------------
  function updateColors() {
    const P = isDark() ? PAL.dark : PAL.light;
    for (let i = 0; i < N; i++) {
      let c: RGB;
      if (stage === 0) {
        if (role[i] === 3 || seg[i] === 0) c = P.chead;
        else c = seg[i] % 2 === 0 ? P.cbody : P.cbody2;
      } else if (stage === 1) {
        c = Math.sin(V[i] * 11) > 0.55 ? P.stripe : P.chry;
      } else if (role[i] === 0 || role[i] === 3) {
        c = P.edge;
      } else {
        const rad = RAD[i], up = role[i] === 1;
        if (grand) {
          // concentric colour rings, upper and lower wings offset from each other
          if (rad > 0.86) c = P.edge;
          else if (rad > 0.72) c = up ? P.terra : P.gold;
          else if (rad > 0.56) c = up ? P.gold : P.terra;
          else if (rad > 0.4) c = P.b;
          else if (rad > 0.2) c = P.a;
          else c = P.spot;
        } else if (rad > 0.8) c = P.edge;
        else if (rad < 0.2) c = P.spot;
        else if (rad > 0.45 && rad < 0.55) c = up ? P.b : P.a;
        else c = up ? P.a : P.b;
      }
      cr[i] += (c[0] - cr[i]) * 0.08;
      cg[i] += (c[1] - cg[i]) * 0.08;
      cb[i] += (c[2] - cb[i]) * 0.08;
    }
  }

  // ---- Frame -------------------------------------------------------------
  function draw() {
    const P = isDark() ? PAL.dark : PAL.light;
    const c = ctx!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.lineCap = 'round';
    const line = `${P.line[0]},${P.line[1]},${P.line[2]}`;
    if (groundA > 0.02) {
      c.strokeStyle = `rgba(${line},${groundA * 0.6})`;
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(W * 0.08, H * 0.8); c.lineTo(W * 0.92, H * 0.8); c.stroke();
    }
    if (twigA > 0.02) {
      c.strokeStyle = `rgba(${line},${twigA * 0.8})`;
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(W / 2 - Us * 0.3, H * 0.15 - 3); c.lineTo(W / 2 + Us * 0.3, H * 0.15 - 3); c.stroke();
    }
    const half = dot / 2;
    for (let i = 0; i < N; i++) {
      c.fillStyle = `rgb(${cr[i] | 0},${cg[i] | 0},${cb[i] | 0})`;
      c.fillRect(px[i] - half, py[i] - half, dot, dot);
    }
  }

  let last = 0, raf = 0, visible = true, started = false;
  function loop(now: number) {
    const dtMs = last ? Math.min(now - last, 50) : 16.7;
    last = now;
    const f = dtMs / 16.667;
    time += dtMs / 1000; stageT += dtMs;

    if (stage === 1 && stageT > 3800) setStage(2);
    updateTargets(f);
    updateColors();
    groundA += ((stage === 0 ? 1 : 0) - groundA) * 0.08;
    twigA += ((stage === 1 ? 1 : 0) - twigA) * 0.08;

    const ease = Math.min(1, 0.2 + stageT / 1500);
    const kk = (stage === 2 ? 0.17 : stage === 1 ? 0.1 : 0.13) * ease;
    for (let i = 0; i < N; i++) {
      vx[i] = vx[i] * 0.78 + (tx[i] - px[i]) * kk * K[i];
      vy[i] = vy[i] * 0.78 + (ty[i] - py[i]) * kk * K[i];
      px[i] += vx[i]; py[i] += vy[i];
    }
    draw();
    raf = visible ? requestAnimationFrame(loop) : 0;
  }

  function snapStatic() {
    stage = 2; bf.x = W / 2; bf.y = H / 2; bf.fl = 0;
    updateTargets(0.0001);
    for (let k = 0; k < 40; k++) updateColors();
    for (let i = 0; i < N; i++) { px[i] = tx[i]; py[i] = ty[i]; }
    draw();
  }

  // ---- Input -------------------------------------------------------------
  function setP(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.t = time;
  }
  let down: { x: number; y: number; t: number } | null = null;

  function begin() {
    resize();
    if (!W) return;
    started = true;
    refreshHint();

    if (reduceMotion) { snapStatic(); return; }

    const P = isDark() ? PAL.dark : PAL.light;
    for (let i = 0; i < N; i++) {
      px[i] = Math.random() * W; py[i] = Math.random() * H;
      cr[i] = P.cbody[0]; cg[i] = P.cbody[1]; cb[i] = P.cbody[2];
    }
    setStage(stage);
    for (let i = 0; i < N; i++) { vx[i] = 0; vy[i] = 0; }
    raf = requestAnimationFrame(loop);

    canvas.addEventListener('pointermove', (e) => { setP(e); pointer.left = false; });
    canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pointer.left = true; });
    canvas.addEventListener('pointerdown', (e) => {
      setP(e); pointer.left = false;
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && performance.now() - down.t < 600) {
        if (locked) burst(2.5); // gentle wiggle: not unlocked yet
        else if (grand) setStage(2);
        else setStage((stage + 1) % 3);
      }
      down = null;
    });
    canvas.addEventListener('pointercancel', () => { down = null; });
  }

  // Start only when the canvas first scrolls into view; pause when offscreen.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      if (!started) begin();
      else if (!raf && !reduceMotion) { last = 0; raf = requestAnimationFrame(loop); }
    }
  }).observe(canvas);

  window.addEventListener('resize', () => {
    if (!started) return;
    resize();
    if (reduceMotion) snapStatic();
  });

  return {
    setLocked(value: boolean) {
      const wasLocked = locked;
      locked = value;
      refreshHint();
      if (wasLocked && !value) {
        if (reduceMotion) o.onButterfly?.(); // no animation to click through
        else if (started) burst(3);
      }
    },
  };
}
